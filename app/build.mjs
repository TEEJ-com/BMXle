// Builds the app's copy of the game: node build.mjs  -> www/   (add --update to also make the website's app update file)
// It starts from ../public, so the website is never changed. Every change below must match exactly once, or the build stops.
import { readFileSync as rd, writeFileSync as wr, mkdirSync, rmSync, cpSync, copyFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url)); process.chdir(here);
const SRC = resolve(process.env.GAME || "../public"), OUT = "www";
const editor = (text, name) => ({
  get text() { return text; },
  rep(a, b) { const n = text.split(a).length - 1; if (n !== 1) throw new Error(`${name}: expected 1 match, found ${n}: ${a.slice(0, 90)}`); text = text.replace(a, () => b); return this; },
  all(a, b) { if (!text.includes(a)) throw new Error(`${name}: not found: ${a}`); text = text.split(a).join(b); return this; },
  re(a, b) { const m = text.match(new RegExp(a.source, a.flags.replace("g", "") + "g")) || []; if (m.length !== 1) throw new Error(`${name}: expected 1 match, found ${m.length}: ${a}`); text = text.replace(a, b); return this; },
});
const core = t => t.slice(t.indexOf("// ===== CORE START"), t.indexOf("// ===== CORE END"));

rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT + "/fonts", { recursive: true });
cpSync(SRC + "/icons", OUT + "/icons", { recursive: true }); cpSync(SRC + "/vendor", OUT + "/vendor", { recursive: true });

const original = rd(SRC + "/index.html", "utf8"), version = /BMXEL_VERSION = "([\d.]+)"/.exec(original)[1];
const h = editor(original, "index.html");

// fonts come with the app, so it looks right with no internet
h.re(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\n<link rel="preconnect"[^\n]*\n<link href="https:\/\/fonts\.googleapis[^\n]*\n/, '<link href="fonts/fonts.css" rel="stylesheet">\n<style>button.btn.appbtn{display:flex;align-items:center;justify-content:center;gap:10px;height:52px;padding:0 16px;margin-top:12px;border:0;border-radius:12px;background:#000;color:#fff;font:600 19px/1 -apple-system,system-ui,sans-serif;letter-spacing:0;text-transform:none;text-shadow:none;box-shadow:none}button.btn.appbtn.ggl{background:#fff;color:#1f1f1f;margin-bottom:12px}#fsBtn{display:none!important}#achDrop:not(.show){visibility:hidden}#aDelBtn{background:none;border:0;box-shadow:none;color:#ff9c8a;font:700 13px/1.4 "Space Mono",ui-monospace,monospace;text-decoration:underline;padding:12px;width:100%}body{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}input{-webkit-user-select:text;user-select:text}</style>\n');
const fonts = [["Anton", 400, "anton/files/anton-latin-400-normal"], ["Bowlby One", 400, "bowlby-one/files/bowlby-one-latin-400-normal"], ["Space Mono", 700, "space-mono/files/space-mono-latin-700-normal"]];
wr(OUT + "/fonts/fonts.css", fonts.map(([n, w, f]) => { const file = f.split("/").pop() + ".woff2"; copyFileSync(`node_modules/@fontsource/${f}.woff2`, `${OUT}/fonts/${file}`); return `@font-face{font-family:"${n}";font-weight:${w};font-display:block;src:url(${file}) format("woff2")}`; }).join("\n"));

h.re(/<script>if \("serviceWorker" in navigator[^\n]*<\/script>/, "");
h.re(/<link rel="manifest"[^\n]*\n/, "");
h.re(/<script src="firebase-config\.js[^\n]*/, '<script src="native.js"></script>\n<script src="firebase-config.js"></script>');
h.re(/<script src="vendor\/firebase-bridge\.js[^\n]*/, '<script src="vendor/firebase-bridge.js"></script>');
if (h.text.includes('v.textContent = "BMXle v" + window.BMXEL_VERSION')) h.re(/ \{ const v = document\.getElementById\("verTag"\);[^\n]*? \}<\/script>/, "</script>"); // no version number on screen

// updates come from the app's own feed
h.rep(`  try { const m = /bmxel-(\\d+\\.\\d+)/.exec(await (await fetch("sw.js", { cache: "no-store" })).text()); if (m && updNewer(m[1])) updReady = m[1]; } catch (e) {}`,
  `  updReady = (await BMXLE_APP.checkUpdate(updNewer)) || updReady;`);
h.rep("updReady = false; setTimeout(() => location.reload(), 700); // a moment", "updReady = false; setTimeout(() => BMXLE_APP.applyUpdate(), 700); // a moment");

// sign-in: Apple or Google, never a web page
h.rep('const IN_APP = /Instagram', 'const IN_APP = false && /Instagram');
h.rep("function signInStarted(btn, show) {", "function signInStarted(btn, show) { return;");
h.all("SIGN IN WITH GOOGLE", "SIGN IN").all("Sign in with Google", "Sign in");
h.rep('<button class="btn alt rider" id="aAuthBtn" hidden>SIGN IN</button>', '<button class="btn alt rider" id="aAuthBtn" hidden>SIGN IN</button>\n    <button class="rider" id="aDelBtn" hidden>Delete my account</button>');
h.rep('ab.textContent = on ? "SIGN OUT" : "SIGN IN";', 'ab.textContent = on ? "SIGN OUT" : "SIGN IN"; $("aDelBtn").hidden = !on && !delBusy; if (!on && !delBusy) { delAsked = false; $("aDelBtn").textContent = "Delete my account"; }');
h.rep('$("aAuthBtn").addEventListener("click", toggleSignIn);', rd("src/delete.js", "utf8") + '$("aAuthBtn").addEventListener("click", toggleSignIn);');

// tells the phone the game started properly: the very last thing the game runs, after the first picture is drawn, so a broken update never counts as good
h.re(/\n\}\)\(\);\n<\/script>\s*<\/body>/, "\nrequestAnimationFrame(() => requestAnimationFrame(() => { if (window.THREE) BMXLE_APP.started(); }));\n})();\n</script>\n</body>");

// rude names never show in the app
h.re(/const cleanName = v => (String\(v \|\| ""\)[^\n]*);\n/, (m, x) => rd("src/names.js", "utf8") + `const cleanName = v => { const n = ${x}; return rudeName(n) ? "RIDER" : n; };\n`);

// privacy page: what the app really does
h.re(/<p>(?:Nothing about you is sent to us\. Your rider name, country, kit|Your kit), best times, daily streak, achievements and settings are saved only in your browser[^\n]*(?:\n<p>Each time you ride,[^\n]*)?/,
  "<p>Your kit, best times, daily streak, achievements and settings are saved only on your phone. Deleting the app deletes them.</p>\n<p>Each time you ride, we save that attempt: the ride itself, your time and crashes, the rider name and country you picked, and a random number for your phone. We use these to check times, fix tracks and make videos about the day's racing. They don't include your real name, email or location.</p>");
h.rep("<h3>IF YOU CLAIM A TIME (SIGN IN)</h3>", "<h3>IF YOU SIGN IN WITH APPLE OR GOOGLE</h3>");
h.re(/<li><b>From Google:<\/b> an account ID, and the name and email address on your Google account\./, "<li><b>From Apple or Google:</b> an account ID, and the name and email address they share with us (Apple lets you hide your email).");
h.re(/<li><b>Google Fonts<\/b>[^\n]*\n/, "").rep("runs the Google sign-in and stores", "handles sign-in and stores");
h.re(/<p><b>Usage stats\.<\/b>[^\n]*\n<p><b>Bot protection\.<\/b>[^\n]*\n/, "<p>The app has no ads, no ad trackers and no usage tracking.</p>\n");
h.re(/<h3>COOKIES AND STORAGE<\/h3>\n<p>[^\n]*\n/, "");
h.rep("To see, fix or delete your rider name, times, replays and profile, email", "To delete your account, open your rider account and tap <b>Delete my account</b>: your rider name, times, replays and profile go straight away, and your saved attempts within 30 days. To see or fix what we hold, email");
h.re(/To sign in and post times you need a Google account; if/, "To sign in and post times you need an Apple or Google account; if");

// about page
h.rep("BMXle is a free BMX racing game you play in your browser, on your phone or your computer.", "BMXle is a free BMX racing game. Race it here in the app or at bmxle.com: it's the same track and the same leaderboard.");
h.re(/<p>(?:The plan is one|One) track for everyone, every day, changing at midnight Brisbane time\.[^\n]*/, "<p>One track for everyone, every day, changing at midnight Brisbane time.</p>");
h.rep("tap CLAIM YOUR TIME after a run and sign in with Google", "tap CLAIM YOUR TIME after a run and sign in with Apple or Google");
h.re(/\n<p class="upd">BMXle(?: v\$\{window\.BMXEL_VERSION\})?<\/p>/, "");
h.re(/PAGES_UPDATED = "[^"]*"/, 'PAGES_UPDATED = "30 December 2026"');
h.rep("By playing BMXle at bmxle.com you agree", "By playing BMXle you agree");

h.re(/(?:It's still being built, so t|T)racks, features, times and leaderboards may change[^.]*\./, "Tracks, features, times and leaderboards may change over time.");

// the moving rider (looks only)
{
  const a = h.text.indexOf("  // theta = crank angle (PI = right foot forward, level); bob"), b = h.text.indexOf("  // dress the rider in a national jersey");
  if (a < 0 || b < a) throw new Error("rider pose not found");
  h.rep(h.text.slice(a, b), rd("motion/body.js", "utf8"));
}
h.rep("shoe: [], pedal: [] };", "shoe: [], pedal: [], ball: [] };\n  { const J = new THREE.SphereGeometry(1, 8, 6), glove = lam(0x1b1e21); [[pants, 0.062], [jersey, 0.05], [glove, 0.052], [pants, 0.085], [jersey, 0.066]].forEach(([mt, r]) => { for (let k = 0; k < 2; k++) { const b = new THREE.Mesh(J, mt); b.scale.setScalar(r); bike.add(b); L.ball.push(b); } }); }");
h.rep("function makeRider() {", rd("motion/motion.js", "utf8") + "function makeRider() {");
h.rep("  rider.pose(vis.crank, (0.022 * Math.cos(2 * vis.crank) - 0.012) * vis.ped);", `  if (snap || !vis.body) vis.body = newBody();
  if (mode === "gate" && gate && gate.dropped && !vis.shot) { vis.shot = true; vis.body.snap = 1; } else if (mode === "gate" && gate && !gate.dropped) vis.shot = false;
  moveBody(vis.body, dt, { y: st.y, gy: T.H(st.s, st.u), air: st.air, man: vis.man, pitch: vis.pitch, roll: vis.roll, yaw: riderPos.yaw, crank: vis.crank, ped: vis.ped, gate: mode === "gate" && !(gate && gate.dropped) });
  rider.pose(vis.crank, (0.022 * Math.cos(2 * vis.crank) - 0.012) * vis.ped, vis.body);`);
h.rep("  m.pose(V.crank, (0.022 * Math.cos(2 * V.crank) - 0.012) * V.ped);", `  if (!V.body || P.tm < (V.bt || 0)) V.body = newBody();
  V.bt = P.tm; V.man = (V.man || 0) + (P.man - (V.man || 0)) * (1 - Math.exp(-dt * 10));
  moveBody(V.body, dt, { y: P.y, gy: P.gy, air: P.y - P.gy > 0.06, man: V.man, pitch: P.pitch, roll: P.roll, yaw: P.yaw, crank: V.crank, ped: V.ped, gate: P.tm <= 0 });
  m.pose(V.crank, (0.022 * Math.cos(2 * V.crank) - 0.012) * V.ped, V.body);`);
h.rep("  m.piv.rotation.x = -P.man;", "  m.piv.rotation.x = -V.man;");

if (core(h.text) !== core(original)) throw new Error("the riding changed: stopping"); // same riding as the website, always
wr(OUT + "/index.html", h.text);

wr(OUT + "/firebase-config.js", editor(rd(SRC + "/firebase-config.js", "utf8"), "firebase-config.js").re(/measurementId: "[^"]*"/, 'measurementId: ""').text);

// the leaderboard code, with the phone's own sign-in in place of Google's web pop-up
const br = editor(rd("../src/bridge.js", "utf8"), "bridge.js");
br.rep("  getAuth, connectAuthEmulator,", "  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, OAuthProvider, reauthenticateWithCredential, deleteUser, connectAuthEmulator,");
br.rep("const auth = getAuth(app);", "const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });");
br.rep("    try { await getRedirectResult(auth); } catch (e) {} // finishes a Google sign-in that used a full-page redirect\n", "");
br.rep("  const userApi = {", `  const credential = c => c.provider === "apple" ? new OAuthProvider("apple.com").credential({ idToken: c.idToken, rawNonce: c.rawNonce }) : GoogleAuthProvider.credential(c.idToken, c.accessToken);\n  const userApi = {`);
br.re(/    signIn: async \(opts\) => \{[\s\S]*?\n    \},\n    signOut: \(\) => signOut\(auth\),/, () => rd("src/account.js", "utf8"));
await build({ stdin: { contents: br.text, resolveDir: here, sourcefile: "bridge.js" }, bundle: true, minify: true, format: "iife", target: "es2020", outfile: OUT + "/vendor/firebase-bridge.js", logLevel: "error" });
await build({ entryPoints: ["src/native.js"], bundle: true, minify: true, format: "iife", target: "es2020", outfile: OUT + "/native.js", logLevel: "error" });
console.log(`app game built from v${version}, riding identical to the website`);

if (process.argv.includes("--update")) { // the file the app downloads to get new tracks; goes live with the website
  const dir = resolve("../public/app"), file = `bmxle-${version}.zip`; mkdirSync(dir, { recursive: true });
  if (existsSync(`${dir}/${file}`)) rmSync(`${dir}/${file}`);
  execFileSync("zip", ["-q", "-r", "-9", "-X", `${dir}/${file}`, "."], { cwd: OUT });
  wr(dir + "/latest.json", JSON.stringify({ version, shell: 1, url: `https://bmxle.com/app/${file}`, checksum: createHash("sha256").update(rd(`${dir}/${file}`)).digest("hex") }) + "\n");
  console.log("update file made for the website: public/app/" + file);
}
