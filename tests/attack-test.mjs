// Tries the ways a spammer could abuse the leaderboard, against the local Firebase emulator.
// Run the emulators first (npm run emulators), then: npm run attack-test
import { initializeApp } from "firebase/app";
import {
  initializeFirestore, connectFirestoreEmulator, doc, collection, query, where, orderBy, limit,
  getDocs, setDoc, updateDoc, serverTimestamp, writeBatch,
} from "firebase/firestore";
import { getAuth, connectAuthEmulator, GoogleAuthProvider, signInWithCredential } from "firebase/auth";

const TODAY = new Date(Date.now() + 10 * 3600e3).toISOString().slice(0, 10).replace(/-/g, ""), BEST = "best-pro-" + TODAY, RUNS = "runs-pro-" + TODAY; // boards are open for their own day only
const cfg = { apiKey: "demo-key", projectId: "demo-bmxel", authDomain: "demo-bmxel.firebaseapp.com" };
let n = 0;
async function client(email) {
  const app = initializeApp(cfg, "a" + n++), db = initializeFirestore(app, {}), auth = getAuth(app);
  connectFirestoreEmulator(db, "127.0.0.1", 8080); connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  if (!email) return { db, uid: null };
  const tok = JSON.stringify({ sub: email.replace(/\W/g, ""), email, email_verified: true });
  const { user } = await signInWithCredential(auth, GoogleAuthProvider.credential(tok));
  return { db, uid: user.uid };
}
const run = (t, extra = {}) => ({ v: 2, track: "brisbane-pro", name: "SPAM", country: "AUS", time: t, splits: [], date: new Date().toISOString(), stats: {}, frames: 800, postedAt: serverTimestamp(), ...extra });
const tryIt = async f => { try { await f(); return true; } catch (e) { return false; } };
const results = [];
const report = (attack, got) => results.push({ attack, result: got });

const guest = await client(null), spam = await client("spammer@example.com"), victim = await client("victim@example.com");
// Taking a name the way the game does: the name plus this rider's name ticket, in one go.
const takeName = (c, key, name) => { const b = writeBatch(c.db); b.set(doc(c.db, "nameTickets", c.uid), { at: serverTimestamp() }); b.set(doc(c.db, "names", key), { uid: c.uid, name }); return b.commit(); };
await takeName(victim, "victim", "VICTIM"); await takeName(spam, "spam", "SPAM");
await setDoc(doc(victim.db, BEST, victim.uid), run(50, { name: "VICTIM" }));

report("Guest posts a time with no account", (await tryIt(() => setDoc(doc(guest.db, BEST, "x"), run(40)))) ? "ALLOWED" : "blocked", true);
report("Fake 10-second time", (await tryIt(() => setDoc(doc(spam.db, BEST, spam.uid), run(10)))) ? "ALLOWED" : "blocked", true);
report("Overwrite another rider's time", (await tryIt(() => setDoc(doc(spam.db, BEST, victim.uid), run(31)))) ? "ALLOWED" : "blocked", true);

// Spam writes: one account posting over and over, as fast as it can, for 10 seconds.
let ok = 0, tries = 0; const end = Date.now() + 10000;
while (Date.now() < end) { tries++; if (await tryIt(() => setDoc(doc(spam.db, BEST, spam.uid), run(800 - tries * 0.01)))) ok++; }
report(`Spam posts for 10 s (${tries} tries)`, `${ok} got through`, ok <= 2);

report("Invent a new leaderboard (best-junk)", (await tryIt(() => setDoc(doc(spam.db, "best-junk", spam.uid), run(40)))) ? "ALLOWED" : "blocked", false);
const big = "x".repeat(390000), s2 = await client("blob@example.com"), s3 = await client("forger@example.com");
await new Promise(r => setTimeout(r, 1500));
report("Stuff a 390 KB blob into the public board", (await tryIt(() => setDoc(doc(s2.db, BEST, s2.uid), run(40, { replay: big })))) ? "ALLOWED" : "blocked", false);
report("Forge the post time to dodge the limit", (await tryIt(() => setDoc(doc(s3.db, RUNS, s3.uid), run(40, { postedAt: new Date(0) })))) ? "ALLOWED" : "blocked", false);

let names = 0;
for (let i = 0; i < 30; i++) if (await tryIt(() => takeName(spam, "squat" + i, "SQUAT" + i))) names++;
report("Reserve 30 rider names with one account", `${names} reserved`);
report("Reserve a name without the ticket", (await tryIt(() => setDoc(doc(spam.db, "names", "sneaky"), { uid: spam.uid, name: "SNEAKY" }))) ? "ALLOWED" : "blocked");
let prof = 0;
for (let i = 0; i < 50; i++) if (await tryIt(() => setDoc(doc(spam.db, "data/users/" + spam.uid + "/profile"), { runs: i, postedAt: serverTimestamp() }))) prof++;
report("Spam the private profile 50 times", `${prof} got through`);
report("Normal rider takes a name", (await tryIt(() => takeName(s3, "newbie", "NEWBIE"))) ? "works" : "BROKEN");

for (let i = 0; i < 40; i++) { const r = await client("filler" + i + "@example.com"); await takeName(r, "r" + i, "R" + i); await setDoc(doc(r.db, BEST, r.uid), run(40 + i, { name: "R" + i })); }
const whole = await tryIt(() => getDocs(query(collection(guest.db, BEST), where("track", "==", "brisbane-pro"), orderBy("time"))));
report("Guest downloads the whole board in one go", whole ? "ALLOWED" : "blocked", false);
const ten = await tryIt(() => getDocs(query(collection(guest.db, BEST), where("track", "==", "brisbane-pro"), orderBy("time"), limit(10))));
report("Normal top-10 read still works", ten ? "works" : "BROKEN", ten);

console.table(results);
process.exit(0);
