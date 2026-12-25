# Gives a rider a chest item (a jersey, helmet or bike) on their account.
# Run in Google Cloud Shell, signed in as the Firebase owner:  python3 tools/give_item.py <item id> "RIDER NAME" ["ANOTHER RIDER" ...]
# The rider must have signed in at least once. Safe to run again: anyone who already has the item is left as they are.
# DRY=1 only shows who would get it.
import json, os, re, subprocess, sys, time, urllib.error, urllib.parse, urllib.request
ROOT = f"projects/{os.environ.get('FS_PROJECT', 'bmxel-f6895')}/databases/(default)/documents"
B = os.environ.get("FS", "https://firestore.googleapis.com") + "/v1/" + ROOT; DRY = os.environ.get("DRY") == "1"
if len(sys.argv) < 3: raise SystemExit('Use it like this:  python3 tools/give_item.py tbkj "RIDER NAME"')
ITEM, NAMES = sys.argv[1], sys.argv[2:]
game = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "index.html"), encoding="utf-8").read()
m = re.search(r'\{ id: "%s", n: "([^"]+)"' % re.escape(ITEM), game)
if not m: raise SystemExit(f"NOT DONE: there is no item called {ITEM} in the game.")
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
def b36(n):
    s = ""
    while n: n, r = divmod(n, 36); s = "0123456789abcdefghijklmnopqrstuvwxyz"[r] + s
    return s or "0"
key = lambda n: "".join(c if re.match(r"[a-z0-9]", c) else "" if c.isspace() else "~" + b36(ord(c)) for c in n.lower())[:120] # same as nameKey in the game
print("Logging in...", flush=True); ok = False
for tok, quota in logins():
    try: req("/data/users/none/profile"); ok = True; break # private, so only the owner's login gets a "not found" here
    except PermissionError: pass
if not ok: raise SystemExit("NOT DONE: couldn't log in as the owner. Run  npx firebase login  and then run this again.")
left = 0
for n in NAMES:
    d = req("/names/" + urllib.parse.quote(key(n), safe="~"))
    if not d: print(f"  {n}: no signed-in rider has this name. Check the spelling."); left += 1; continue
    u, shown = d["fields"]["uid"]["stringValue"], d["fields"].get("name", {}).get("stringValue", n); path = f"/data/users/{u}/profile"
    has = lambda p: ITEM in ((((p or {}).get("fields", {}).get("bag", {}).get("mapValue", {}).get("fields") or {}).get("it") or {}).get("mapValue", {}).get("fields") or {})
    p = req(path)
    if not p: print(f"  {shown}: hasn't got an account profile yet. They need to sign in once first."); left += 1; continue
    if has(p): print(f"  {shown}: already has {m.group(1)}."); continue
    if DRY: print(f"  {shown}: would get {m.group(1)}."); continue
    # only this one item is written: everything else on the account is left alone
    req(path + f"?updateMask.fieldPaths=bag.it.{ITEM}&currentDocument.exists=true", {"fields": {"bag": {"mapValue": {"fields": {"it": {"mapValue": {"fields": {ITEM: {"integerValue": str(int(time.time() * 1000))}}}}}}}}}, "PATCH")
    if has(req(path)): print(f"  {shown}: now has {m.group(1)}!")
    else: print(f"  {shown}: it didn't save. Run this again."); left += 1
print("DONE." if not left else f"DONE, except {left} above.")
