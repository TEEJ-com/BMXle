// The whole app side, against the local Firebase copy (run `npm run emulators` in the main folder first): node test/app-test.mjs
// A pretend phone signs in with Apple, rides, posts, is seen on the leaderboard, then deletes the account.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const W = new URL("../www/", import.meta.url).pathname, type = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2" };
const sv = http.createServer((q, r) => { const f = W + (q.url.split("?")[0] === "/" ? "index.html" : q.url.split("?")[0].slice(1)); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  let b = fs.readFileSync(f); if (f.endsWith("firebase-config.js")) b = 'window.BMXEL_FIREBASE={apiKey:"demo-key",projectId:"demo-bmxel",authDomain:"demo-bmxel.firebaseapp.com",useEmulator:true};';
  if (f.endsWith("index.html")) b = b.toString().replace("\nfunction frame(now) {", "\nwindow.__e=c=>eval(c);function frame(now) {");
  r.setHeader("content-type", type[path.extname(f)] || "text/plain"); r.end(b); }).listen(0);
const url = "http://localhost:" + sv.address().port + "/"; let bad = 0; const ok = (n, v, x = "") => { console.log((v ? "ok   " : "FAIL ") + n + (x ? "  " + x : "")); if (!v) bad++; };
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
async function phone(who, feed) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(), er = [], out = []; p.on("pageerror", e => er.push(e.message.slice(0, 200))); p.on("console", m => { if (/delete account/.test(m.text())) console.log("     " + m.text()); });
  await p.route(/^https?:/, r => { const u = r.request().url(); if (/localhost|127\.0\.0\.1/.test(u)) return r.continue(); if (feed && u.endsWith("/app/latest.json")) return r.fulfill({ json: feed, headers: { "access-control-allow-origin": "*" } }); out.push(u); return r.abort(); });
  await p.addInitScript(who => { const L = window.__log = [], f = (n, v) => (...a) => { L.push([n, ...a]); return Promise.resolve(typeof v === "function" ? v(...a) : v); };
    const tok = k => () => { if (window.__cancel) throw Object.assign(new Error("The user canceled the sign-in flow."), {}); return { credential: { idToken: JSON.stringify({ sub: k + who, email: who + "@example.com", email_verified: true }), nonce: "n", authorizationCode: k === "apple" ? "code" : undefined } }; };
    const wrap = g => async (...a) => { L.push([g.n]); return g(...a); }; const A = tok("apple"), G = tok("google"); A.n = "apple"; G.n = "google"; A.toString = 0;
    window.__testPlugins = { App: { addListener: f("listen"), minimizeApp: f("min") }, Haptics: { impact: f("buzz") }, SplashScreen: { hide: f("splash") }, StatusBar: { hide: f("bar") }, FirebaseAuthentication: { signInWithApple: wrap(A), signInWithGoogle: wrap(G), signOut: f("out") },
      CapacitorUpdater: { notifyAppReady: f("ready"), list: f("list", { bundles: [] }), download: f("download", o => ({ id: "b1", version: o.version, status: "pending" })), set: f("set") } }; }, who);
  await p.goto(url); await p.waitForFunction(() => window.__e && window.__e("!!online.user"), null, { timeout: 20000 }); return { p, er, out, e: s => p.evaluate(s => window.__e(s), s), log: () => p.evaluate(() => window.__log.map(x => x[0])) };
}
const who = "rider" + Date.now();
const PART = process.env.PART;
if (!PART || PART === "3") { // 3: deleting when things go wrong
  const { p, e, er } = await phone("del" + who), name = "DEL " + String(Date.now()).slice(-6);
  await e("openAccount()"); await p.evaluate(() => document.getElementById("aAuthBtn").click()); await p.click('#signSheet [data-p="apple"]'); await p.waitForFunction(() => window.__e("!!online.uid && online.accReady"), null, { timeout: 15000 });
  await e("renderer.render=()=>{},pickCountry='AUS'"); await p.fill("#aName", name); await p.click("#aSave"); await p.waitForTimeout(2500); await e("openAccount()"); await p.waitForTimeout(300);
  await p.click("#aDelBtn"); await e("renderAccount()"); ok("a leaderboard change doesn't cancel the first tap", /Tap again/.test(await p.textContent("#aDelBtn")));
  await p.route(/127\.0\.0\.1:8080|localhost:8080/, r => r.abort()); const t0 = Date.now(); await p.click("#aDelBtn"); await p.waitForFunction(() => /is deleted|Couldn't/.test(document.getElementById("aMsg").textContent), null, { timeout: 40000 });
  ok("no internet: says so instead of hanging", /Couldn't/.test(await p.textContent("#aMsg")), ((Date.now() - t0) / 1000).toFixed(0) + " s"); await p.unroute(/127\.0\.0\.1:8080|localhost:8080/); await p.waitForTimeout(6000);
  await e("online.nameKey='somethingelse'"); await p.click("#aDelBtn"); await p.waitForTimeout(200); await p.click("#aDelBtn"); await p.waitForFunction(() => /is deleted/.test(document.getElementById("aMsg").textContent), null, { timeout: 70000 });
  ok("the name is freed even if the phone had it wrong", !(await (await fetch("http://127.0.0.1:8080/v1/projects/demo-bmxel/databases/(default)/documents/names?pageSize=300", { headers: { Authorization: "Bearer owner" } })).text()).includes(name)); ok("no errors (delete)", !er.length, er.join(" | "));
}
if (!PART || PART === "4") { // 4: an update that breaks halfway must not count as good
  const c = await b.newContext(), q = await c.newPage(); await q.addInitScript(() => { window.__r = 0; const f = () => Promise.resolve(); window.__testPlugins = { App: { addListener: f }, Haptics: { impact: f }, SplashScreen: { hide: f }, StatusBar: { hide: f }, FirebaseAuthentication: {}, CapacitorUpdater: { notifyAppReady: async () => { window.__r++; }, list: async () => ({ bundles: [] }) } }; });
  await q.route(/^https:/, r => r.abort()); await q.route(/\/$/, async r => { const t = await (await r.fetch()).text(); r.fulfill({ contentType: "text/html", body: t.replace("// ---------- info pages (menu links) ----------", "throw new Error('broken update');\n") }); });
  await q.goto(url); await q.waitForTimeout(3000); ok("a broken update never counts as good", await q.evaluate(() => window.__r) === 0);
}
if (!PART || PART === "1") { // 1: a normal phone
  const { p, er, out, e, log } = await phone(who); await p.waitForTimeout(500);
  ok("tells the phone it started", (await log()).includes("ready") && (await log()).includes("splash"));
  ok("asks nothing of outside sites", out.filter(u => !/app\/latest\.json/.test(u)).length === 0, out.slice(0, 3).join(" "));
  ok("fonts are built in", await p.evaluate(async () => (await Promise.all(["20px Anton", '20px "Bowlby One"', '700 20px "Space Mono"'].map(f => document.fonts.load(f)))).every(x => x.length)));
  ok("no version number on screen", !/v\d\.\d+/.test(await p.evaluate(() => document.body.innerText)));
  ok("nothing says Google only", !/Sign in with Google|SIGN IN WITH GOOGLE/.test(await p.evaluate(() => { const d = document.body.cloneNode(true); d.querySelectorAll("script").forEach(x => x.remove()); return d.textContent; })));
  await e("startRun()"); let whole = true; for (let i = 0; i < 6; i++) { await p.waitForTimeout(400); whole = whole && await e("(()=>{let ok=true;rider.root.traverse(o=>{const v=o.position.x+o.position.y+o.position.z+o.scale.y+o.quaternion.w;if(!isFinite(v))ok=false});return ok})()"); }
  ok("the whole rider is drawn", whole); await p.screenshot({ path: new URL("out/gate.png", import.meta.url).pathname, timeout: 15000 }).catch(() => {}); await e("backToMenu()");
  await e("openAccount && openAccount()"); await p.waitForTimeout(300);
  await p.evaluate(() => document.getElementById("aAuthBtn").click()); ok("asks Apple or Google", await p.locator("#signSheet .appbtn").count() === 2); fs.mkdirSync(new URL("out/", import.meta.url), { recursive: true }); await p.screenshot({ path: new URL("out/signin.png", import.meta.url).pathname });
  await p.click('#signSheet [data-p=""]'); await p.waitForTimeout(200); ok("not now: still a guest", await e("!online.uid") && !await p.locator("#signSheet").count());
  await p.evaluate(() => { window.__cancel = true; document.getElementById("aAuthBtn").click(); }); await p.click('#signSheet [data-p="apple"]'); await p.waitForTimeout(300); ok("cancelled: no scary message", !/Couldn't/.test(await p.textContent("#aMsg")));
  await p.evaluate(() => { window.__cancel = false; document.getElementById("aAuthBtn").click(); }); await p.click('#signSheet [data-p="apple"]'); await p.waitForFunction(() => window.__e("!!online.uid && online.accReady"), null, { timeout: 15000 }); ok("signed in with Apple", true);
  await e("renderer.render=()=>{},pickCountry='AUS'"); await p.fill("#aName", "APPLE TEST"); await p.click("#aSave"); await p.waitForTimeout(2500); ok("rider name saved", await e("online.nameOk === true"), await e("riderName") + " " + await p.textContent("#aMsg"));
  const posted = await e(`(async()=>{let r=newRun(T);r.phase='race';r.V=.5;recBuf=[];let hop=new Set();for(let i=0;i<40000&&!r.finished;i++){const L=T.lips.find(x=>x>r.s-.2);const inp={steer:r.u<-.3?1:r.u>.3?-1:0,manual:false,brake:false,jump:0};if(!r.air&&L!==undefined&&L-r.s<r.V*.07&&!hop.has(L)){hop.add(L);inp.jump=1}stepRun(r,T,inp,DT);r.events.length=0;if(i%Math.round(1/(DT*REC_HZ))===0)recBuf.push(...replayFrame(r))}lastRun={time:+r.t.toFixed(3),splits:r.splitTimes.slice(0,T.splits.length+1).map(x=>+x.toFixed(3)),n:Math.floor(recBuf.length/6),stats:{clean:1,jumps:1,perfect:0,pickups:0,cased:0,crashes:0,topKmh:50},replay:encodeReplay(recBuf),posted:false};await postRun(lastRun);return JSON.stringify([lastRun.posted,lastRun.time,online.uid,COL('best')])})()`);
  const [done, time, uid, col] = JSON.parse(posted); ok("time posted from the app", done, time + "s");
  const web = await phone("web" + who); await web.e("renderer.render=()=>{}"); await web.p.waitForTimeout(2500); ok("another phone sees it on the same leaderboard", await web.e(`online.rows.some(r=>r.id==='${uid}'&&r.time===${time}&&r.name==='APPLE TEST')`));
  await e("openAccount && openAccount()"); await p.waitForTimeout(400); ok("delete button is there", await p.isVisible("#aDelBtn")); await p.click("#aDelBtn"); ok("one tap doesn't delete", await e("!!online.uid") && /Tap again/.test(await p.textContent("#aDelBtn"))); await p.locator("#aDelBtn").scrollIntoViewIfNeeded(); await p.screenshot({ path: new URL("out/delete.png", import.meta.url).pathname });
  await p.click("#aDelBtn"); await p.waitForFunction(() => /is deleted|Couldn't|different/.test(document.getElementById("aMsg").textContent), null, { timeout: 50000 }); ok("account deleted", /is deleted/.test(await p.textContent("#aMsg")), await p.textContent("#aMsg"));
  await web.p.waitForTimeout(1500); ok("gone from the leaderboard", await web.e(`(async()=>!(await online.db.doc(COL('best')+'/${uid}').get()).exists&&!(await online.db.doc(COL('top')+'/${uid}').get()).exists&&!(await online.db.doc('names/'+nameKey('APPLE TEST')).get()).exists)()`));
  ok("no errors", !er.length && !web.er.length, er.concat(web.er).join(" | ")); 
}
if (!PART || PART === "2") { // 2: a new track comes out
  const v = "9.1", { p, e, log, er } = await phone("upd", { version: v, shell: 1, url: "https://bmxle.com/app/bmxle-9.1.zip", checksum: "a".repeat(64) }); await e("updAt=0,updCheck()"); await p.waitForTimeout(1500); const l = await log(); ok("new tracks download and swap in", l.includes("download") && l.includes("set"), l.join(","));
  const old = await phone("upd2", { version: v, shell: 2, url: "https://bmxle.com/app/x.zip", checksum: "a".repeat(64) }); await old.e("updAt=0,updCheck()"); await old.p.waitForTimeout(700); ok("skips one that needs a newer app", !(await old.log()).includes("download"));
  const evil = await phone("upd3", { version: v, shell: 1, url: "https://evil.example/x.zip", checksum: "a".repeat(64) }); await evil.e("updAt=0,updCheck()"); await evil.p.waitForTimeout(700); ok("refuses files from anywhere else", !(await evil.log()).includes("download"));
  await p.evaluate(() => navigator.vibrate(60)); ok("vibration uses the phone's own", (await log()).includes("buzz")); ok("no errors (updates)", !er.length, er.join(" | "));
}
if (!PART || PART === "2") { const { e } = await phone("n"); ok("rude names hidden, normal ones kept", await e(`cleanName('F U C K')==='RIDER'&&cleanName('n1gg3r')==='RIDER'&&['TJ','JBOB','NIGEL','SCUNTHORPE','PSYCHØØ','DICKSON','GRAPEFRUIT','RACCOON','HANCOCK'].every(n=>cleanName(n)===n)`)); }
await b.close(); sv.close(); console.log(bad ? bad + " FAILED" : "ALL PASSED"); process.exit(bad ? 1 : 0);
