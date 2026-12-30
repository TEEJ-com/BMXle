// Every lock on the leaderboard, checked both ways: real riders get through, cheats don't.
// Run the emulators first (npm run emulators), then: npm run rules-test
const FS = "http://127.0.0.1:8080/v1/projects/demo-bmxel/databases/(default)/documents", AU = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts";
const post = async (u, b, t) => { const r = await fetch(u, { method: "POST", headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: JSON.stringify(b) }); return { ok: r.ok, body: await r.json().catch(() => ({})) }; };
const val = v => v === null ? { nullValue: null } : typeof v === "string" ? { stringValue: v } : typeof v === "boolean" ? { booleanValue: v } : typeof v === "number" ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, val(x)])) } };
const N = "projects/demo-bmxel/databases/(default)/documents/";
const w = (path, d, stamp) => ({ update: { name: N + path, fields: val(d).mapValue.fields }, ...(stamp ? { updateTransforms: [{ fieldPath: stamp, setToServerValue: "REQUEST_TIME" }] } : {}) });
const commit = async (who, ...writes) => (await post(FS + ":commit", { writes }, who && who.t)).ok;
const run0 = Date.now().toString(36);
const login = async (n, provider = "google.com") => { const sub = n + run0, r = await post(AU + ":signInWithIdp?key=x", { postBody: `id_token=${JSON.stringify({ sub, email: sub + "@example.com", email_verified: true })}&providerId=${provider}`, requestUri: "http://localhost", returnSecureToken: true }); return { id: r.body.localId, t: r.body.idToken }; };
const key = n => Array.from(n.toLowerCase()).map(ch => /[a-z0-9]/.test(ch) ? ch : /\s/.test(ch) ? "" : "~" + ch.codePointAt(0).toString(36)).join("").slice(0, 120); // same as nameKey() in the game
const take = (p, name, k = key(name)) => commit(p, w("nameTickets/" + p.id, {}, "at"), w("names/" + k, { uid: p.id, name }));
// race days run from midnight to midnight in Brisbane, and are named by the date they end on
const day = off => new Date(Date.now() + 10 * 3600e3 + off * 86400e3).toISOString().slice(0, 10).replace(/-/g, ""), TODAY = day(0);
const run = (name, x = {}) => ({ v: 2, track: "t-v1", name, country: "AUS", time: 38.892, splits: [7.1, 12, 20.5, 38.892], date: new Date().toISOString(), stats: { clean: 5, jumps: 9, perfect: 2, pickups: 1, cased: 0, crashes: 0, topKmh: 62 }, gear: { jersey: "AUS", helmet: "classic", bike: "red" }, frames: 1160, ...x });
const best = (p, d, col = "best-ruletest-" + TODAY) => commit(p, w(col + "/" + p.id, d, "postedAt"));
let bad = 0; const good = (n, v) => { console.log((v ? "ok    " : "BROKEN ") + n); if (!v) bad++; }, stop = (n, v) => { console.log((v ? "HOLE   " : "ok     ") + n); if (v) bad++; };

console.log("Real riders:");
const a = await login("a"), b = await login("b", "apple.com"), T = "R" + run0.slice(-5).toUpperCase();
good("Google rider takes a name", await take(a, T)); good("Google rider posts a time", await best(a, run(T)));
good("Apple rider takes a name with symbols", await take(b, `${T} .-_!`)); good("Apple rider posts a time", await best(b, run(`${T} .-_!`)));
for (const [i, n] of ["LØKE", "J@MES", "O'B#1&2", "ŽAK😂", "Two  Words"].entries()) { const p = await login("n" + i), nm = (n + T.slice(1)).slice(0, 16).replace(/\s+/g, " "); good("name like " + n, await take(p, nm) && await best(p, run(nm))); }
good("full replay saved", await commit(a, w("runs-ruletest-" + TODAY + "/" + a.id, run(T, { hz: 30, replay: "x".repeat(20000) }), "postedAt")));
good("top 10 replay saved", await commit(a, w("top-ruletest-" + TODAY + "/" + a.id, { track: "t-v1", name: T, country: "AUS", time: 38.892, gear: null, hz: 30, frames: 1160, replay: "x".repeat(20000) }, "postedAt")));
const t0 = { device: "abc", name: T, country: "AUS", finished: false, time: 3.2, crashes: 1, n: 90, replay: "xx" };
good("guest's attempt saved", await commit(null, w(`tries-ruletest-${TODAY}/g${run0}`, { ...t0, uid: "" }, "at")));
good("attempts counter goes up", await commit(null, w("attempts/" + TODAY, { n: 1 })) || await (async () => { const r = await (await fetch(FS + "/attempts/" + TODAY)).json(); return commit(null, w("attempts/" + TODAY, { n: +r.fields.n.integerValue + 1 })); })());
good("anyone can read the board", (await fetch(FS + "/best-ruletest-" + TODAY + "?pageSize=10")).ok);

console.log("Cheats:");
let k = 0; const C = "C" + T.slice(1), fresh = async () => { const p = await login("c" + k++); p.name = C + k; await take(p, p.name); return p; }; // a new account for each trick, so one can't hide another
const trick = async (n, f, col) => { const p = await fresh(); stop(n, await best(p, f(p.name), col)); };
await trick("post under someone else's name", () => run(T)); await trick("the same with spaces and lower case", () => run(T.toLowerCase().split("").join(" ")));
await trick("post under a name nobody holds", () => run("NOBODY" + T.slice(1)));
await trick("post to tomorrow's race early", run, "best-dunes-" + day(1)); await trick("post to a race far ahead", run, "best-dunes-" + day(30)); await trick("post to a finished race", run, "best-ember-" + day(-1)); await trick("post to a board with no date", run, "best-junk");
const J = "x".repeat(300000); await trick("stuff junk in a new field", n => run(n, { junk: J })); await trick("stuff junk in the kit", n => run(n, { gear: { jersey: J } })); await trick("stuff junk in the splits", n => run(n, { splits: [J] })); await trick("stuff junk in the stats", n => run(n, { stats: { clean: J } })); await trick("stuff junk in the date", n => run(n, { date: J }));
await trick("code in a name", () => run("<img src=x>")); await trick("an 8 second lap", n => run(n, { time: 8 }));
const c = await fresh(); stop("change another rider's time", await commit(c, w(`best-ruletest-${TODAY}/${a.id}`, run(c.name), "postedAt")));
stop("guest posts a time", await commit(null, w(`best-ruletest-${TODAY}/x`, run(C), "postedAt")));
const d = await login("d"); stop("hold a name under a different key", await take(d, "OTHER" + T.slice(1), "somekey" + run0)); stop("take a name that's taken", await take(d, T)); stop("read another rider's profile", (await fetch(FS + `/data/users/${a.id}/profile`, { headers: { Authorization: "Bearer " + d.t } })).ok);
stop("make yourself an owner", await commit(d, w("admins/" + d.id, { x: 1 }))); stop("unban yourself", await commit(d, { delete: N + "banned/" + d.id })); stop("read everyone's attempts", (await fetch(FS + "/tries-ruletest-" + TODAY, { headers: { Authorization: "Bearer " + d.t } })).ok);
stop("save attempts to another day", await commit(null, w(`tries-ruletest-${day(3)}/g${run0}`, { ...t0, uid: "" }, "at"))); stop("attempt in someone else's account", await commit(c, w(`tries-ruletest-${TODAY}/h${run0}`, { ...t0, uid: a.id }, "at")));
stop("jump the attempts counter", await commit(null, w("attempts/" + TODAY, { n: 99999 }))); stop("fill the counter with other days", await commit(null, w("attempts/" + day(5), { n: 1 })));
good("the cheat can still post properly", await best(c, run(c.name)));
console.log(bad ? bad + " PROBLEMS" : "ALL PASSED"); process.exit(bad ? 1 : 0);
