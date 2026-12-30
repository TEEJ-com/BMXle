# Clears the saved attempts of riders who tapped "Delete my account" in the app (everything else goes the moment they tap it).
# Run in Google Cloud Shell, signed in as the Firebase owner, at least once a month:  python3 tools/clear_deleted.py
# Safe to run again. DRY=1 only shows what would go.
import json, os, subprocess, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
ROOT = f"projects/{os.environ.get('FS_PROJECT', 'bmxel-f6895')}/databases/(default)/documents"
B = os.environ.get("FS", "https://firestore.googleapis.com") + "/v1/" + ROOT; DRY = os.environ.get("DRY") == "1"
def logins(): # the login "firebase deploy" uses, then Google Cloud Shell's own
    if os.environ.get("TOKEN"): yield os.environ["TOKEN"], False; return
    try: subprocess.run(["npx", "firebase", "projects:list"], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=60) # refreshes it
    except Exception: pass
    try:
        t = json.load(open(os.path.expanduser("~/.config/configstore/firebase-tools.json"))).get("tokens", {}).get("access_token")
        if t: yield t, False
    except Exception: pass
    try: t = subprocess.run(["gcloud", "auth", "print-access-token"], capture_output=True, timeout=60).stdout.decode().strip()
    except Exception: t = ""
    if t: yield t, True; yield t, False
tok, quota = None, False
def req(path, data=None, method="GET"):
    for go in range(5):
        r = urllib.request.Request(B + path, data=json.dumps(data).encode() if data is not None else None, method=method,
            headers=dict({"Authorization": "Bearer " + tok, "Content-Type": "application/json"}, **({"x-goog-user-project": "bmxel-f6895"} if quota else {})))
        try: return json.loads(urllib.request.urlopen(r, timeout=20).read() or b"{}")
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            if e.code < 500 and e.code != 429: raise PermissionError(f"{e.code}: {e.read().decode()[:200]}")
        except OSError: pass
        print("  slow connection, trying again...", flush=True); time.sleep(2 * go + 1)
    raise SystemExit("NOT DONE: the connection keeps timing out. Run the same command again.")
print("Logging in...", flush=True); ok = False
for tok, quota in logins():
    try: req("/data/users/none/profile"); ok = True; break # private, so only the owner's login gets a "not found" here
    except PermissionError: pass
if not ok: raise SystemExit("NOT DONE: couldn't log in as the owner. Run  npx firebase login  and then run this again.")
gone = (req("/deletedAccounts?pageSize=300") or {}).get("documents", [])
if not gone: raise SystemExit("DONE. Nobody has deleted their account since last time.")
cols, page = [], ""
while True: # every day's list of attempts
    r = req(":listCollectionIds", {"pageSize": 300, **({"pageToken": page} if page else {})}, "POST") or {}
    cols += [c for c in r.get("collectionIds", []) if c.startswith("tries-")]; page = r.get("nextPageToken")
    if not page: break
total = 0
for g in gone:
    uid, n = g["name"].split("/")[-1], 0
    for c in cols:
        while True:
            q = {"structuredQuery": {"from": [{"collectionId": c}], "where": {"fieldFilter": {"field": {"fieldPath": "uid"}, "op": "EQUAL", "value": {"stringValue": uid}}}, "select": {"fields": [{"fieldPath": "__name__"}]}, "limit": 300}}
            docs = [x["document"]["name"].split("/documents")[1] for x in req(":runQuery", q, "POST") or [] if "document" in x]; n += len(docs)
            if not docs or DRY: break
            with ThreadPoolExecutor(10) as ex: list(ex.map(lambda p: req(p, None, "DELETE"), docs))
    if not DRY: req("/deletedAccounts/" + uid, None, "DELETE")
    total += n
print(f"DONE. {'Would clear' if DRY else 'Cleared'} {total} saved attempts from {len(gone)} deleted account{'s' if len(gone) != 1 else ''}.")
