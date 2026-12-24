# Builds the track-tester page from the real game file. Usage: python3 tools/tester/build.py <out.html>
import sys,os
H=os.path.dirname(os.path.abspath(__file__))
s=open(H+'/../../public/index.html',encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:80]; s=s.replace(a,b)
rep('<script src="vendor/three.min.js"></script>','<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>')
rep('<script src="firebase-config.js?v=1.34"></script>\n','')
rep('<script src="vendor/firebase-bridge.js?v=1.34"></script>\n','')
rep('<script>if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});</script>\n','')
for l in ['<link rel="manifest" href="manifest.webmanifest">\n','<link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png">\n','<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n','<meta property="og:image" content="icons/icon-512.png">\n']:
    rep(l,'')
rep('const BOARD_EDITIONS = true;', 'const BOARD_EDITIONS = false; // the Claude copy keeps fixed board names')
rep('const SHOW_TEST_TRACKS = false;','const SHOW_TEST_TRACKS = true; // track-tester link')
rep('const GEAR_OPEN = false;','const GEAR_OPEN = true; // track-tester link: all gear unlocked')
rep('const TRACKS = SHOW_TEST_TRACKS ? ALL_TRACKS : ALL_TRACKS.slice(0, 1);','const TRACKS = [COAST, XMAS, SHEP, DUNES, EMBER, NEON, HARBOUR, SERPENT, VOLCANO, MOON, RIDGE, ...MORE_TRACKS.filter(d => d !== SHEP)].map(d => ALL_TRACKS.find(t => t.def === d)); // tester: race order from tomorrow, then today; tracks already raced are left out')
rep('''  { track: "pro", name: "BETA SX", ends: Date.UTC(2026, 11, 20, 14, 0, 0) },
  { track: "bigsky", name: "JAWS", ends: Date.UTC(2026, 11, 21, 14, 0, 0) }, // midnight Monday 21 Dec, Brisbane time''',
'''  { track: "tester", get name() { return CUR_TRACK.name; }, ends: Date.UTC(2099, 0, 1) }, // track-tester link: no race, no end''')
rep('try { const k = localStorage.getItem(TRACK_PICK_KEY);','try { const k = new URLSearchParams(location.search).get("track") || localStorage.getItem(TRACK_PICK_KEY);')
# the 20 newest tracks have no shared leaderboard here: times stay on the player's own device
rep('if (!window.claude || typeof window.claude.use !== "function") {','if (!window.claude || typeof window.claude.use !== "function" || MORE_TRACKS.includes(TRACK_DEF)) {')
rep('</head>','<style>div:has(> #trkClock){display:none!important}</style>\n</head>')
open(sys.argv[1],'w',encoding='utf-8').write(s)

s=open(sys.argv[1],encoding='utf-8').read()
a='const COL = n => n + "-" + TRACK_DEF.key +'
if a in s: s=s.replace(a,'const TESTER_COL = { dunes: "valley", summit: "club", coast: "", ember: "am", neon: "pro", ridge: "bigsky", harbour: "", xmas: "club", serpent: "bigsky", volcano: "pitrow", moon: "" };\nconst COL = n => ((c => c ? n + "-" + c : n)(TESTER_COL[TRACK_DEF.key] ?? TRACK_DEF.key)) +'); open(sys.argv[1],'w',encoding='utf-8').write(s)


# a button that opens test chests: the Beta chest, then one of each rarity, then random
s=open(sys.argv[1],encoding='utf-8').read()
a='<button class="btn ride" id="rideBtn">RACE</button>'; assert s.count(a)==1
s=s.replace(a,a+'\n    <button class="btn alt" id="tChest">\U0001F381 OPEN A TEST CHEST</button>')
a="setInterval(chestTick, 5000);"; assert s.count(a)==1
s=s.replace(a,"""let tChestN = 0;
$("tChest").addEventListener("click", () => {
  const n = tChestN++; if (n === 0) return giveChest("", "BETA CHEST", ITEM.beta, "You raced BETA SX. Crash test approved.");
  if (n === 1) return giveChest("", "SANTA'S PRESENT", ITEM.santa, "Merry Christmas from BMXle! Only given out on Christmas Day.", "present");
  let it = pickItem(["common", "rare", "legendary"][n - 2]);
  if (!it) { bag = { it: {}, ch: {} }; it = pickItem(); } // got them all: start again
  giveChest("", "STREAK CHEST", it, "Test chest. It's in THE SHED now.", "mystery");
});
"""+a)
open(sys.argv[1],'w',encoding='utf-8').write(s)

# sample weekly standings (the tester has no race database)
s=open(sys.argv[1],encoding='utf-8').read()
a='WK_DEMO = null;'; assert s.count(a)==1
s=s.replace(a,'WK_DEMO = '+open(H+'/week-sample.json',encoding='utf-8').read()+';')
open(sys.argv[1],'w',encoding='utf-8').write(s)
