# Checks BETA SX's top 10 and puts back any missing public replay from the rider's saved run.
# Run in Google Cloud Shell (signed in as the Firebase owner):  python3 repair_replays.py
import json, os, subprocess, urllib.request, urllib.error, datetime
PROJECT = "bmxel-f6895"; ED = os.environ.get("ED", "pro-20261220")
B = os.environ.get("FS", "https://firestore.googleapis.com") + f"/v1/projects/{PROJECT}/databases/(default)/documents/"
tok = os.environ.get("TOKEN") or subprocess.check_output(["gcloud", "auth", "print-access-token"]).decode().strip()
def req(path, data=None, method="GET"):
    r = urllib.request.Request(B + path, data=json.dumps(data).encode() if data else None, method=method,
        headers={"Authorization": "Bearer " + tok, "Content-Type": "application/json", "x-goog-user-project": PROJECT})
    try: return json.load(urllib.request.urlopen(r))
    except urllib.error.HTTPError as e:
        if e.code == 404: return None
        raise SystemExit(f"Firestore said {e.code}: {e.read().decode()[:300]}")
val = lambda f: list(f.values())[0] if f else None
best = (req(f"best-{ED}?pageSize=300") or {}).get("documents", [])
best.sort(key=lambda d: float(val(d["fields"]["time"])))
print(f"{len(best)} riders on the board")
for d in best[:10]:
    uid = d["name"].split("/")[-1]; f = d["fields"]; name = val(f.get("name")); t = float(val(f["time"]))
    top = req(f"top-{ED}/{uid}")
    if top and "replay" in top["fields"] and float(val(top["fields"]["time"])) == t:
        print(f"  {name:16} {t:7.3f}  replay OK"); continue
    run = req(f"runs-{ED}/{uid}")
    if not run: print(f"  {name:16} {t:7.3f}  NO SAVED RUN (no replay to restore)"); continue
    rf = run["fields"]; rt = float(val(rf["time"]))
    if "replay" not in rf or rt != t: print(f"  {name:16} {t:7.3f}  saved run is {rt:.3f}, doesn't match"); continue
    keep = {k: rf[k] for k in ("track", "name", "country", "time", "gear", "hz", "frames", "replay") if k in rf}
    keep["postedAt"] = {"timestampValue": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")}
    req(f"top-{ED}/{uid}", {"fields": keep}, "PATCH")
    print(f"  {name:16} {t:7.3f}  replay RESTORED")
print("done")
