# COASTLINE, 24 Dec 2026: takes off any posted time that used the old short cut on straight 3 (from a copy of the game
# that was still open on someone's phone) and puts that rider's best fair attempt back in its place.
# Run in Google Cloud Shell, signed in as the Firebase owner:  python3 tools/fix_coast_times.py
# Safe to run again. DRY=1 only shows what it would do. Whatever it takes off is kept in ~/coast_removed.json.
import base64, json, os, struct, subprocess, urllib.error, urllib.request
ED = "coast-20261224"; ROOT = "projects/bmxel-f6895/databases/(default)/documents"
if os.environ.get("FS_PROJECT"): ROOT = ROOT.replace("bmxel-f6895", os.environ["FS_PROJECT"])
B = os.environ.get("FS", "https://firestore.googleapis.com") + "/v1/" + ROOT
DRY = os.environ.get("DRY") == "1"
def logins(): # the login "firebase deploy" uses, then Google Cloud Shell's own. Each is tried until one works.
    if os.environ.get("TOKEN"): yield os.environ["TOKEN"], True; return
    try: subprocess.run(["npx", "firebase", "projects:list"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=90) # refreshes it
    except Exception: pass
    try:
        t = json.load(open(os.path.expanduser("~/.config/configstore/firebase-tools.json"))).get("tokens", {}).get("access_token")
        if t: yield t, False
    except Exception: pass
    for c in (["gcloud", "auth", "print-access-token"], ["gcloud", "auth", "application-default", "print-access-token"]):
        try: t = subprocess.run(c, capture_output=True, timeout=60).stdout.decode().strip()
        except Exception: continue
        if t: yield t, True; yield t, False
tok, quota = None, False
def req(path, data=None, method=None):
    r = urllib.request.Request(B + path, data=json.dumps(data).encode() if data is not None else None, method=method or ("POST" if data is not None else "GET"),
        headers=dict({"Authorization": "Bearer " + tok, "Content-Type": "application/json"}, **({"x-goog-user-project": "bmxel-f6895"} if quota else {})))
    try: return json.loads(urllib.request.urlopen(r, timeout=60).read() or b"{}")
    except urllib.error.HTTPError as e:
        if e.code == 404: return None
        raise SystemExit(f"Firestore said {e.code}: {e.read().decode()[:300]}")
def val(f):
    if not f: return None
    k, v = next(iter(f.items()))
    return int(v) if k == "integerValue" else float(v) if k == "doubleValue" else v
def everything(col):
    out, page = [], ""
    while True:
        r = req(f"/{col}?pageSize=100" + (f"&pageToken={page}" if page else "")) or {}
        out += r.get("documents", []); page = r.get("nextPageToken")
        if not page: return out
def frames(b64): # 20 a second: (time, distance along the track, metres from the middle)
    q = base64.b64decode(b64); s = 0; out = []
    for i in range(len(q) // 12):
        d, u = struct.unpack_from("<2h", q, i * 12); s += d; out.append((i / 20, s / 100, u / 100))
    return out
# The track is 4 m from the middle to each edge and the game never lets you past it; the short cut was 10 m out.
def cut(F): return any(296 < s < 372 and abs(u) > 4.6 for _, s, u in F)
def when(F, at):
    for a, b in zip(F, F[1:]):
        if a[1] <= at < b[1]: return a[0] + (at - a[1]) / (b[1] - a[1]) / 20
SPLITS = (109.2, 234.5, 375.2)
uid = lambda d: d["name"].split("/")[-1]
clock = lambda t: float(val(t["fields"]["time"]))

for tok, quota in logins(): # the attempts list only opens for the owner, so reading it proves the login
    try: urllib.request.urlopen(urllib.request.Request(B + f"/tries-{ED}?pageSize=1", headers=dict({"Authorization": "Bearer " + tok}, **({"x-goog-user-project": "bmxel-f6895"} if quota else {}))), timeout=30); break
    except Exception as e: tok = None
if not tok: raise SystemExit("NOT DONE: couldn't log in as the owner. Run  npx firebase login  and then run this again.")
best = sorted(everything("best-" + ED), key=clock); runs = {uid(d): d for d in everything("runs-" + ED)}; tops = {uid(d): d for d in everything("top-" + ED)}
print(f"{len(best)} riders on COASTLINE. Checking every posted run...")
bad, unknown = [], []
for d in best:
    u = uid(d); src = next((x for x in (runs.get(u), tops.get(u)) if x and val(x["fields"].get("replay")) and abs(clock(x) - clock(d)) < 0.0015), None)
    if not src: unknown.append(d); continue
    if cut(frames(val(src["fields"]["replay"]))): bad.append(d)
kept = []
for d in bad:
    u = uid(d); f = d["fields"]; name = val(f["name"])
    rows = req(":runQuery", {"structuredQuery": {"from": [{"collectionId": "tries-" + ED}], "where": {"fieldFilter": {"field": {"fieldPath": "uid"}, "op": "EQUAL", "value": {"stringValue": u}}}}}) or []
    tries = [r["document"]["fields"] for r in rows if "document" in r]; done = [t for t in tries if val(t["finished"])]
    fair = sorted((t for t in done if not cut(frames(val(t["replay"])))), key=lambda t: float(val(t["time"])))
    kept.append({"best": d, "runs": runs.get(u), "top": tops.get(u)})
    print(f"  {name}: {clock(d):.3f} used the short cut. {len(tries)} attempts, {len(done)} finished, {len(fair)} of those fair.")
    if not fair:
        print("    No fair finish saved, so the time comes off and they need to set a new one.")
        if not DRY:
            for c in ("best", "top", "runs"): req(f"/{c}-{ED}/{u}", method="DELETE")
        continue
    t = fair[0]; F = frames(val(t["replay"])); tm = float(val(t["time"])); at = t["at"]["timestampValue"]
    print(f"    Best fair time: {tm:.3f}, put in its place.")
    if DRY: continue
    sp = [when(F, x) for x in SPLITS]; num = lambda x: {"doubleValue": round(x, 3)}
    base = {k: f[k] for k in ("v", "track", "name", "country", "gear") if k in f}
    base.update(time=num(tm), date={"stringValue": at}, postedAt={"timestampValue": at}, frames=t["n"], stats={"mapValue": {"fields": {"crashes": t["crashes"]}}})
    if all(x is not None for x in sp): base["splits"] = {"arrayValue": {"values": [num(x) for x in sp] + [num(tm)]}}
    full = dict(base, hz={"integerValue": "20"}, replay=t["replay"])
    req(f"/runs-{ED}/{u}", {"fields": full}, "PATCH"); runs[u] = {"name": d["name"], "fields": full}
    req(f"/best-{ED}/{u}", {"fields": base}, "PATCH"); req(f"/top-{ED}/{u}", method="DELETE")
if kept and not DRY:
    p = os.path.expanduser("~/coast_removed.json"); old = json.load(open(p)) if os.path.exists(p) else []
    json.dump(old + kept, open(p, "w"))
if not DRY: # everyone in the top 10 needs a public replay to watch
    best = sorted(everything("best-" + ED), key=clock); tops = {uid(d): d for d in everything("top-" + ED)}
    for d in best[:10]:
        u = uid(d); r = runs.get(u)
        if (u not in tops or abs(clock(tops[u]) - clock(d)) > 0.0015) and r and abs(clock(r) - clock(d)) < 0.0015:
            req(f"/top-{ED}/{u}", {"fields": {k: v for k, v in r["fields"].items() if k in ("track", "name", "country", "time", "gear", "hz", "frames", "replay", "postedAt")}}, "PATCH")
print(f"Short cut times {'found' if DRY else 'taken off'}: {len(bad)}")
if unknown: print("Couldn't check (no replay saved): " + ", ".join(f"{val(d['fields']['name'])} {clock(d):.3f}" for d in unknown[:12]))
print("Top 5 now:"); [print(f"  {i + 1}. {val(d['fields']['name'])} {clock(d):.3f}") for i, d in enumerate(best[:5])]
