// Load test: many signed-in riders post many runs at the same moment, using the same steps the game
// takes when a rider finishes (claim name, read best, write run + best, count place, top-10 replay copy),
// while every rider also watches the live leaderboard. Runs against the local Firebase emulators.
//   npm run emulators            (in one terminal)
//   node tests/load-test.mjs 100 10
import { initializeApp } from "firebase/app";
import {
  initializeFirestore, connectFirestoreEmulator, doc, collection, query, where, orderBy, limit,
  getDoc, setDoc, updateDoc, deleteDoc, onSnapshot, getCountFromServer, writeBatch, serverTimestamp,
} from "firebase/firestore";
import { getAuth, connectAuthEmulator, GoogleAuthProvider, signInWithCredential } from "firebase/auth";

const USERS = +process.argv[2] || 100, ATTEMPTS = +process.argv[3] || 10;
const TRACK = "brisbane-sx-2026-v4", DAY = new Date(Date.now() + 10 * 3600e3).toISOString().slice(0, 10).replace(/-/g, ""), BEST = "best-pro-" + DAY, RUNS = "runs-pro-" + DAY, TOP = "top-pro-" + DAY; // boards are open for their own day only
const NAMES = 70; // fewer names than riders, so riders fight over the same names
const cfg = { apiKey: "test-key", authDomain: "localhost", projectId: "demo-bmxel", appId: "1:1:web:1" };
const nameKey = n => n.toLowerCase().replace(/[^a-z0-9]/g, "");
const replay = "A".repeat(38000); // a real replay is about 38 KB
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p / 100 * s.length))] : NaN; };

const riders = [];
console.log(`Signing in ${USERS} riders with Google (test accounts)…`);
await Promise.all(Array.from({ length: USERS }, async (_, i) => {
  const app = initializeApp(cfg, "u" + i), db = initializeFirestore(app, {}), auth = getAuth(app);
  connectFirestoreEmulator(db, "127.0.0.1", 8080); connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const tok = JSON.stringify({ sub: "rider" + i, email: `rider${i}@example.com`, email_verified: true });
  const { user } = await signInWithCredential(auth, GoogleAuthProvider.credential(tok));
  riders.push({ i, db, uid: user.uid, name: "RIDER" + (i % NAMES), times: [], posted: [], errors: [], lat: [], nameOk: false, gotName: null, board: null, unsub: null });
}));

// every rider watches the live top 100, like the leaderboard screen
const lastSeen = new Map(); // uid -> time the most recent board update arrived
for (const r of riders) {
  r.unsub = onSnapshot(query(collection(r.db, BEST), where("track", "==", TRACK), orderBy("time", "asc"), limit(100)), s => {
    r.board = s.docs.map(d => ({ id: d.id, ...d.data() })); r.boardAt = Date.now(); r.updates = (r.updates || 0) + 1;
  }, e => r.errors.push("listen: " + e.code));
}
await new Promise(res => setTimeout(res, 1500));

async function claimName(r) {
  const ref = doc(r.db, "names", nameKey(r.name));
  const cur = (await getDoc(ref)).data();
  if (cur && cur.uid !== r.uid) return false;
  if (!cur) { // two riders racing for a free name: the rules let only one win. Like the game, it stamps a name ticket too.
    const b = writeBatch(r.db); b.set(doc(r.db, "nameTickets", r.uid), { at: serverTimestamp() }); b.set(ref, { uid: r.uid, name: r.name }); await b.commit();
  }
  return true;
}
async function post(r, t) {
  const t0 = Date.now();
  try {
    if (!r.nameOk) {
      let ok = false;
      try { ok = await claimName(r); } catch (e) { ok = false; }
      if (!ok) { r.name = r.name + "X" + r.i; ok = await claimName(r); } // name taken: pick another, like a real rider would
      r.nameOk = ok; r.gotName = r.name;
    }
    const bestRef = doc(r.db, BEST, r.uid), prev = (await getDoc(bestRef)).data();
    const run = { v: 2, track: TRACK, name: r.name, country: "AUS", time: t, splits: [9, 19, 31, t], date: new Date().toISOString(), stats: {}, frames: 800, postedAt: serverTimestamp() };
    if (!(prev && prev.time <= t)) {
      await setDoc(doc(r.db, RUNS, r.uid), { ...run, hz: 20, replay });
      await setDoc(bestRef, run);
      r.posted.push(t);
    }
    const base = query(collection(r.db, BEST), where("track", "==", TRACK));
    const [, faster] = await Promise.all([getCountFromServer(base), getCountFromServer(query(base, where("time", "<", t)))]);
    const rank = faster.data().count + 1, topRef = doc(r.db, TOP, r.uid);
    if (rank <= 10) await setDoc(topRef, { track: TRACK, name: r.name, country: "AUS", time: t, hz: 20, frames: 800, replay, postedAt: serverTimestamp() });
    else await deleteDoc(topRef).catch(() => {});
  } catch (e) { r.errors.push(e.code || e.message); }
  r.lat.push(Date.now() - t0); r.lastPost = Date.now();
}
// The rules allow one post per leaderboard entry every 30 s (a real race is longer), so riders race in rounds:
// all 100 post at the same moment, then again 31 s later, and so on.
const GAP = 31000, sleep = ms => new Promise(res => setTimeout(res, Math.max(0, ms)));

console.log(`GO: ${USERS} riders × ${ATTEMPTS} attempts, all at the same moment…`);
const start = Date.now();
await Promise.all(riders.map(async r => {
  for (let k = 0; k < ATTEMPTS; k++) {
    if (k) await sleep(Math.max(start + k * GAP, r.lastPost + GAP) - Date.now());
    const t = +(38 + Math.random() * 12).toFixed(3); // a finish time between 38 and 50 s
    r.times.push(t);
    await post(r, t);
  }
}));
const took = Date.now() - start;
await new Promise(res => setTimeout(res, 3000)); // let the live boards settle

// ---- checks ----
const admin = riders[0].db, allLat = riders.flatMap(r => r.lat), errs = riders.flatMap(r => r.errors);
let wrongBest = 0, missing = 0;
for (const r of riders) {
  const d = (await getDoc(doc(admin, BEST, r.uid))).data();
  if (!d) { missing++; continue; }
  if (Math.abs(d.time - Math.min(...r.times)) > 1e-9) wrongBest++;
}
const nameDocs = await Promise.all(riders.map(r => getDoc(doc(admin, "names", nameKey(r.gotName || r.name)))));
const nameOwners = new Map();
nameDocs.forEach((s, i) => { const d = s.data(); if (d) nameOwners.set(nameKey(riders[i].gotName), d.uid); });
const nameClash = riders.filter(r => r.gotName && nameOwners.get(nameKey(r.gotName)) !== r.uid).length;
const finalTop = (await Promise.all(riders.map(r => getDoc(doc(admin, BEST, r.uid))))).map(s => s.data()).filter(Boolean).sort((a, b) => a.time - b.time);
const staleBoards = riders.filter(r => !r.board || r.board.length !== Math.min(100, finalTop.length) || r.board[0].time !== finalTop[0].time).length;
const updates = riders.map(r => r.updates || 0);

console.log(`\nRESULTS (${USERS} riders, ${USERS * ATTEMPTS} finished runs, all started together)`);
console.log(`  whole test took:            ${(took / 1000).toFixed(1)} s`);
console.log(`  posting a run took:         median ${pct(allLat, 50)} ms, 95% under ${pct(allLat, 95)} ms, slowest ${Math.max(...allLat)} ms`);
console.log(`  errors:                     ${errs.length}${errs.length ? " " + JSON.stringify([...new Set(errs)]) : ""}`);
console.log(`  riders on the leaderboard:  ${USERS - missing}/${USERS}`);
console.log(`  wrong best time stored:     ${wrongBest}`);
console.log(`  name owned by someone else: ${nameClash} (riders fighting over ${NAMES} names)`);
console.log(`  live boards out of date:    ${staleBoards}/${USERS}`);
console.log(`  live updates per rider:     median ${pct(updates, 50)}, max ${Math.max(...updates)}`);
riders.forEach(r => r.unsub && r.unsub());
process.exit(0);
