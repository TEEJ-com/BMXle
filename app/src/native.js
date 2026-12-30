// The app's side of the game: Apple and Google sign-in, vibration, and picking up new tracks without a new App Store version.
// The game itself is the same as bmxle.com. build.mjs joins the two.
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Haptics } from "@capacitor/haptics";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar } from "@capacitor/status-bar";
import { FirebaseAuthentication } from "@capacitor-firebase/authentication";
import { CapacitorUpdater } from "@capgo/capacitor-updater";

const SHELL = 1; // goes up only when the iPhone/Android side changes. Game updates that need a newer one are skipped.
const FEED = "https://bmxle.com/app/latest.json";
const P = window.__testPlugins || { App, Haptics, SplashScreen, StatusBar, FirebaseAuthentication, CapacitorUpdater };
const ios = (window.__testPlatform || Capacitor.getPlatform()) !== "android";
const quiet = p => Promise.resolve(p).catch(() => {});

// iPhones have no web vibration, so the game's buzzes go through the phone's own
if (window.__testPlugins || Capacitor.isNativePlatform()) try { Object.defineProperty(navigator, "vibrate", { configurable: true, value: ms => { const n = Array.isArray(ms) ? ms[0] : ms; if (n > 0) quiet(P.Haptics.impact({ style: n >= 60 ? "HEAVY" : n >= 20 ? "MEDIUM" : "LIGHT" })); return true; } }); } catch (e) {}

const cancelled = () => Object.assign(new Error("cancelled"), { code: "auth/popup-closed-by-user" }); // the game already knows this one

// ---------- sign-in ----------
const APPLE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M17.05 12.54c-.03-2.6 2.12-3.85 2.22-3.91-1.21-1.77-3.09-2.01-3.76-2.04-1.6-.16-3.12.94-3.94.94-.81 0-2.07-.92-3.4-.89-1.75.03-3.36 1.02-4.26 2.58-1.82 3.15-.46 7.81 1.3 10.37.87 1.25 1.9 2.66 3.25 2.61 1.31-.05 1.8-.84 3.38-.84s2.02.84 3.4.82c1.41-.03 2.3-1.28 3.16-2.54 1-1.45 1.4-2.86 1.43-2.93-.03-.01-2.75-1.06-2.78-4.17zM14.46 4.9c.72-.87 1.2-2.08 1.07-3.29-1.03.04-2.29.69-3.03 1.56-.67.77-1.25 2-1.09 3.18 1.15.09 2.33-.58 3.05-1.45z"/></svg>';
const GOOGLE = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
function choose() {
  return new Promise((done, no) => {
    const o = document.createElement("div"); o.className = "ov"; o.id = "signSheet"; o.style.zIndex = 80;
    o.innerHTML = `<div class="card"><div class="title" style="font-size:clamp(28px,8.5vw,38px);margin-bottom:8px">SIGN IN</div>
<div class="bsub">Put your times on the leaderboard, the same one as bmxle.com.</div>
${ios ? `<button class="btn appbtn" data-p="apple">${APPLE}<span>Sign in with Apple</span></button>` : ""}
<button class="btn appbtn ggl" data-p="google">${GOOGLE}<span>Sign in with Google</span></button>
<div class="bsub">Already race on the website? Use the same Google account to keep your times and streak.</div>
<button class="btn alt" data-p="">NOT NOW</button></div>`;
    o.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; o.remove(); b.dataset.p ? done(b.dataset.p) : no(cancelled()); });
    document.body.appendChild(o);
  });
}
// gives back what Firebase needs to know who this is: { provider, idToken, rawNonce, accessToken, code }
async function signIn(only) {
  const provider = only || await choose();
  try {
    const r = provider === "apple" ? await P.FirebaseAuthentication.signInWithApple({ skipNativeAuth: true, scopes: ["email", "name"] })
      : await P.FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true });
    const c = (r && r.credential) || {};
    if (!c.idToken) throw new Error("no token");
    return { provider, idToken: c.idToken, rawNonce: c.nonce, accessToken: c.accessToken, code: c.authorizationCode };
  } catch (e) { throw /cancel/i.test(((e && e.code) || "") + " " + ((e && e.message) || "")) ? cancelled() : e; }
}

// ---------- new tracks ----------
// The website publishes each game update as one file. The app fetches it in the background and swaps it in from the menu.
// If a new one doesn't start properly, the phone goes back to the last one that worked.
let next = null, busy = false;
async function checkUpdate(newer) {
  if (next) return next.version;
  if (busy) return null;
  busy = true;
  try {
    const f = await (await fetch(FEED, { cache: "no-store" })).json();
    if (!f || !/^\d+\.\d+$/.test(f.version) || !/^[0-9a-f]{64}$/.test(f.checksum) || !/^https:\/\/bmxle\.com\/app\//.test(f.url) || (f.shell || 1) > SHELL || !newer(f.version)) return null;
    const have = ((await P.CapacitorUpdater.list()).bundles || []).find(b => b.version === f.version && /^(success|pending)$/.test(b.status));
    next = have || await P.CapacitorUpdater.download({ url: f.url, version: f.version, checksum: f.checksum });
    return next.version;
  } catch (e) { return null; } finally { busy = false; }
}
const applyUpdate = () => next && quiet(P.CapacitorUpdater.set({ id: next.id }));

window.BMXLE_APP = { ios, signIn, checkUpdate, applyUpdate, signOut: () => quiet(P.FirebaseAuthentication.signOut()) };

// the game calls this once it has really started
window.BMXLE_APP.started = () => { quiet(P.CapacitorUpdater.notifyAppReady()); quiet(P.SplashScreen.hide()); quiet(P.StatusBar.hide()); };
quiet(P.App.addListener("backButton", () => { const b = document.querySelector("#signSheet [data-p='']"); if (b) b.click(); else quiet(P.App.minimizeApp()); }));
