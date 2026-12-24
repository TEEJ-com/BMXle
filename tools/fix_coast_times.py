# COASTLINE, 24 Dec 2026: takes a posted time out of the top 10 if it used the old short cut on straight 3 (from a copy of
# the game that was still open on someone's phone) and puts that rider's best fair attempt back in its place.
# Short cut times slower than the top 10 are left alone, and any that were taken off before are put back as they were.
# Run in Google Cloud Shell, signed in as the Firebase owner:  python3 tools/fix_coast_times.py
# Safe to run again: if it gets cut off it carries on where it stopped. DRY=1 only shows what it would do. Whatever it takes off is kept in ~/coast_removed.json.
import base64, json, os, socket, struct, subprocess, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
ED = "coast-20261224"; ROOT = "projects/bmxel-f6895/databases/(default)/documents"
if os.environ.get("FS_PROJECT"): ROOT = ROOT.replace("bmxel-f6895", os.environ["FS_PROJECT"])
B = os.environ.get("FS", "https://firestore.googleapis.com") + "/v1/" + ROOT
DRY = os.environ.get("DRY") == "1"
def logins(): # the login "firebase deploy" uses, then Google Cloud Shell's own. Each is tried until one works.
    if os.environ.get("TOKEN"): yield os.environ["TOKEN"], True; return
    try: subprocess.run(["npx", "firebase", "projects:list"], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=40) # refreshes it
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
_gai = socket.getaddrinfo
socket.getaddrinfo = lambda *a, **k: [x for x in _gai(*a, **k) if x[0] == socket.AF_INET] or _gai(*a, **k) # some machines hang on IPv6
def say(t): print(t, flush=True)
def req(path, data=None, method=None): # small requests, each tried up to 5 times
    for go in range(5):
        r = urllib.request.Request(B + path, data=json.dumps(data).encode() if data is not None else None, method=method or ("POST" if data is not None else "GET"),
            headers=dict({"Authorization": "Bearer " + tok, "Content-Type": "application/json"}, **({"x-goog-user-project": "bmxel-f6895"} if quota else {})))
        try: return json.loads(urllib.request.urlopen(r, timeout=60 if path == ":runQuery" else 20).read() or b"{}")
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            if e.code < 500 and e.code != 429: raise SystemExit(f"NOT DONE. Firestore said {e.code}: {e.read().decode()[:300]}")
        except OSError: pass
        say("  slow connection, trying again..."); time.sleep(2 * go + 1)
    raise SystemExit("NOT DONE: the connection keeps timing out. Run the same command again, it carries on from here.")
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

say("Logging in...")
for tok, quota in logins(): # the attempts list only opens for the owner, so reading it proves the login
    try: urllib.request.urlopen(urllib.request.Request(B + f"/tries-{ED}?pageSize=1&mask.fieldPaths=time", headers=dict({"Authorization": "Bearer " + tok}, **({"x-goog-user-project": "bmxel-f6895"} if quota else {}))), timeout=20); break
    except Exception as e: tok = None
if not tok: raise SystemExit("NOT DONE: couldn't log in as the owner. Run  npx firebase login  and then run this again.")
KEEP = os.path.expanduser("~/coast_removed.json"); kept = json.load(open(KEEP)) if os.path.exists(KEEP) else []
def save():
    if not DRY: json.dump(kept, open(KEEP, "w"))
name = lambda d: val(d["fields"]["name"])
best = sorted(everything("best-" + ED), key=clock)
say(f"{len(best)} riders on COASTLINE. Checking the fastest runs...")
def posted(d): # the replay behind a posted time
    for c in ("top", "runs"):
        x = req(f"/{c}-{ED}/{uid(d)}")
        if x and val(x["fields"].get("replay")) and abs(clock(x) - clock(d)) < 0.0015: return x
with ThreadPoolExecutor(6) as ex: src = list(ex.map(posted, best[:30]))
used = [(d, x) for d, x in zip(best, src) if x and cut(frames(val(x["fields"]["replay"])))]; unknown = [d for d, x in zip(best[:10], src) if not x]
gone = {uid(d) for d, _ in used}; fairs = [clock(d) for d in best[:30] if uid(d) not in gone]
LINE = fairs[9] if len(fairs) > 9 else 1e9 # 10th place without any short cuts
bad = [(d, x) for d, x in used if clock(d) < LINE]
for d, x in bad: # off the board straight away
    say(f"  {name(d)}: {clock(d):.3f} used the short cut." + ("" if DRY else " Taking it off..."))
    kept.append({"best": d, "run": x, "back": False}); save()
    if not DRY:
        for c in ("best", "top", "runs"): req(f"/{c}-{ED}/{uid(d)}", method="DELETE")
on = {uid(d) for d in best} - {uid(d) for d, _ in bad}
for k in kept: # taken off earlier but not a top 10 time: put it back exactly as it was
    d, x = k["best"], k["run"]; u = uid(d)
    if k.get("restored") or clock(d) < LINE: continue
    now = req(f"/best-{ED}/{u}")
    if now and clock(now) <= clock(d): say(f"  {name(d)} has already ridden {clock(now):.3f}, faster than {clock(d):.3f}, so that stays.")
    else:
        say(f"  Putting {name(d)} back on: {clock(d):.3f}")
        if not DRY: req(f"/runs-{ED}/{u}", {"fields": x["fields"]}, "PATCH"); req(f"/best-{ED}/{u}", {"fields": d["fields"]}, "PATCH")
    if not DRY: k["back"] = k["restored"] = True; save()
for k in kept: # then their best fair attempt goes in its place
    d = k["best"]; u = uid(d); f = d["fields"]
    if k["back"] or u in on: continue
    say(f"  Looking for {name(d)}'s best fair time...")
    q = {"from": [{"collectionId": "tries-" + ED}], "select": {"fields": [{"fieldPath": x} for x in ("time", "finished", "crashes", "n", "at")]}, "where": {"compositeFilter": {"op": "AND", "filters": [{"fieldFilter": {"field": {"fieldPath": a}, "op": "EQUAL", "value": b}} for a, b in (("uid", {"stringValue": u}), ("finished", {"booleanValue": True}))]}}}
    tries = [r["document"] for r in req(":runQuery", {"structuredQuery": q}) or [] if "document" in r]
    done = sorted((t for t in tries if val(t["fields"]["finished"])), key=clock); fair = None
    for t in done:
        x = req("/" + "/".join(t["name"].split("/")[-2:]))
        if x and not cut(frames(val(x["fields"]["replay"]))): fair = x["fields"]; break
    say(f"    {len(done)} finished runs.")
    if not fair: say("    None of them fair, so they need to set a new time."); k["back"] = True; save(); continue
    F = frames(val(fair["replay"])); tm = float(val(fair["time"])); at = fair["at"]["timestampValue"]
    say(f"    Best fair time: {tm:.3f}" + ("" if DRY else ", put on the board."))
    if DRY: continue
    sp = [when(F, x) for x in SPLITS]; num = lambda x: {"doubleValue": round(x, 3)}
    base = {k2: f[k2] for k2 in ("v", "track", "name", "country", "gear") if k2 in f}
    base.update(time=num(tm), date={"stringValue": at}, postedAt={"timestampValue": at}, frames=fair["n"], stats={"mapValue": {"fields": {"crashes": fair["crashes"]}}})
    if all(x is not None for x in sp): base["splits"] = {"arrayValue": {"values": [num(x) for x in sp] + [num(tm)]}}
    now = req(f"/best-{ED}/{u}")
    if not now or clock(now) > tm: # unless they've already ridden a better fair one
        req(f"/runs-{ED}/{u}", {"fields": dict(base, hz={"integerValue": "20"}, replay=fair["replay"])}, "PATCH"); req(f"/best-{ED}/{u}", {"fields": base}, "PATCH")
    k["back"] = True; save()
if not DRY: # everyone in the top 10 needs a public replay to watch
    best = sorted(everything("best-" + ED), key=clock)
    for d in best[:10]:
        u = uid(d); t = req(f"/top-{ED}/{u}")
        if t and abs(clock(t) - clock(d)) < 0.0015: continue
        r = req(f"/runs-{ED}/{u}")
        if r and abs(clock(r) - clock(d)) < 0.0015: req(f"/top-{ED}/{u}", {"fields": {k2: v for k2, v in r["fields"].items() if k2 in ("track", "name", "country", "time", "gear", "hz", "frames", "replay", "postedAt")}}, "PATCH")
if unknown: say("Couldn't check (no replay saved): " + ", ".join(f"{name(d)} {clock(d):.3f}" for d in unknown[:12]))
say(f"DONE. Short cut times {'found in' if DRY else 'taken out of'} the top 10: {len(bad)}")
say("Top 5 now:"); [say(f"  {i + 1}. {name(d)} {clock(d):.3f}") for i, d in enumerate(best[:5])]
