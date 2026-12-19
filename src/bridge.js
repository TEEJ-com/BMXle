// Connects BMXel's leaderboard code to Firebase.
// The game was written against a small database API (doc / collection / where / orderBy / limit /
// get / set / update / delete / onSnapshot). This file provides that same API on top of Firebase,
// so the game itself barely changes. Build with `npm run build` (writes public/vendor/firebase-bridge.js).
import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import { initializeAnalytics, logEvent, isSupported as analyticsSupported } from "firebase/analytics";
import {
  initializeFirestore, memoryLocalCache, memoryLruGarbageCollector, connectFirestoreEmulator, doc, collection, query, where, orderBy, limit,
  getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc, onSnapshot, getCountFromServer, writeBatch, serverTimestamp, increment,
} from "firebase/firestore";
import {
  getAuth, connectAuthEmulator, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signInWithCredential, getRedirectResult, signOut,
} from "firebase/auth";

const cfg = window.BMXEL_FIREBASE;
const configured = cfg && typeof cfg.apiKey === "string" && cfg.apiKey && !/^PASTE/.test(cfg.apiKey);

if (configured) {
  const app = initializeApp(cfg);
  // App Check: proves saves come from the real game on bmxle.com, not a script. Turned on by putting the
  // reCAPTCHA v3 site key in firebase-config.js (appCheckKey). Skipped when testing against the local emulator.
  if (cfg.appCheckKey && !cfg.useEmulator) {
    try { initializeAppCheck(app, { provider: new ReCaptchaV3Provider(cfg.appCheckKey), isTokenAutoRefreshEnabled: true }); } catch (e) {}
  }
  // Keep recent results in memory, so reopening the leaderboard only downloads what changed (fewer billed reads).
  const db = initializeFirestore(app, { localCache: memoryLocalCache({ garbageCollector: memoryLruGarbageCollector() }) });
  const auth = getAuth(app);
  // Anonymous usage stats (Google Analytics): visits, time played, which buttons get tapped. No ad features.
  let ga = null;
  const gaQueue = [];
  window.bmxTrack = (name, params) => { if (ga) { try { logEvent(ga, name, params || {}); } catch (e) {} } else if (gaQueue.length < 50) gaQueue.push([name, params]); };
  if (cfg.measurementId && !cfg.useEmulator) {
    analyticsSupported().then(ok => {
      if (!ok) return;
      ga = initializeAnalytics(app, { config: { allow_google_signals: false, allow_ad_personalization_signals: false } });
      gaQueue.splice(0).forEach(([n, p]) => { try { logEvent(ga, n, p || {}); } catch (e) {} });
    }).catch(() => {});
  }
  if (cfg.useEmulator) {
    const host = location.hostname || "localhost";
    connectFirestoreEmulator(db, host, 8080);
    connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
  }

  // Guests play without an account. Riders sign in with Google to put their times on the leaderboard.
  const ready = (async () => {
    try { await getRedirectResult(auth); } catch (e) {} // finishes a Google sign-in that used a full-page redirect
    await auth.authStateReady();
  })();
  const member = () => (auth.currentUser && !auth.currentUser.isAnonymous ? auth.currentUser : null);

  const fail = e => { throw e; };
  const docSnap = s => ({ id: s.id, exists: s.exists(), data: () => s.data(), at: () => { const t = s.get && s.get("at"); return t && t.toDate ? t.toDate().toISOString() : ""; } });
  const querySnap = s => ({ docs: s.docs.map(docSnap), size: s.size, metadata: { fromCache: s.metadata.fromCache } });

  const BOARD = /^((best|runs|top)-[a-z]+(-[0-9]{8})?\/|data\/users\/[^/]+\/profile$)/; // posts the rules rate-limit
  const D = path => {
    const r = doc(db, path);
    return {
      id: r.id,
      get: () => getDoc(r).then(docSnap, fail),
      // Leaderboard posts carry the server's clock, so the rules can stop spam (one post per 30 s).
      set: v => {
        if (/^names\//.test(path) && member()) { // taking a name also stamps this rider's name ticket
          const b = writeBatch(db);
          b.set(doc(db, "nameTickets", member().uid), { at: serverTimestamp() });
          b.set(r, v);
          return b.commit();
        }
        return setDoc(r, BOARD.test(path) ? { ...v, postedAt: serverTimestamp() } : v);
      },
      update: v => updateDoc(r, BOARD.test(path) ? { ...v, postedAt: serverTimestamp() } : v),
      delete: () => deleteDoc(r),
      // Name claims are protected by the database rules instead of a lock.
      acquire: async () => ({ acquired: true }),
    };
  };
  const Q = (path, parts = []) => {
    const q = () => query(collection(db, path), ...parts);
    return {
      where: (f, op, v) => Q(path, [...parts, where(f, op, v)]),
      orderBy: (f, dir) => Q(path, [...parts, orderBy(f, dir)]),
      limit: n => Q(path, [...parts, limit(n)]),
      get: () => getDocs(q()).then(querySnap, fail),
      count: () => getCountFromServer(q()).then(s => s.data().count, fail),
      onSnapshot: (next, err) => onSnapshot(q(), s => {
        if (!s.metadata.fromCache) window.__bmxelDocsReceived = (window.__bmxelDocsReceived || 0) + s.docChanges().length; // for tests
        next(querySnap(s));
      }, e => err && err(e)),
    };
  };
  // bump: add 1 to a public counter (the daily attempts count). Works for guests too.
  // addTry: save one attempt (every gate drop, guests too) into a list only the owner can read.
  const dbApi = { doc: D, collection: p => Q(p), addTry: (path, v) => addDoc(collection(db, path), { ...v, at: serverTimestamp() }), bump: path => setDoc(doc(db, path), { n: increment(1) }, { merge: true }) };

  const userApi = {
    id: async () => { await ready; const u = member(); return u ? u.uid : null; }, // null = guest
    email: async () => { await ready; const u = member(); return u ? u.email || "" : ""; },
    // when this Google account first signed in to the game (from Firebase sign-in, so it can't drift)
    joined: async () => { await ready; const u = member(); const t = u && u.metadata && u.metadata.creationTime; return t ? new Date(t).toISOString() : ""; },
    can: async () => { await ready; return !!member(); },
    // You are the owner if your rider id is listed in the "admins" collection (see README).
    isOwner: async () => {
      await ready; const u = member(); if (!u) return false;
      try { return (await getDoc(doc(db, "admins", u.uid))).exists(); } catch (e) { return false; }
    },
    // Google sign-in. Tries a popup first; where popups can't open it moves the whole page to Google and back.
    signIn: async (opts) => {
      const provider = new GoogleAuthProvider();
      // Local testing only: the emulator accepts a made-up Google account, so tests don't need Google's servers.
      if (cfg.useEmulator && window.__testGoogleAccount) {
        const t = JSON.stringify({ sub: window.__testGoogleAccount, email: window.__testGoogleAccount + "@example.com", email_verified: true });
        return (await signInWithCredential(auth, GoogleAuthProvider.credential(t))).user.uid;
      }
      provider.setCustomParameters({ prompt: "select_account" });
      // A second tap after a slow popup goes straight to the full-page redirect, which works where popups hang.
      if (opts && opts.redirect) { await signInWithRedirect(auth, provider); return null; }
      try { return (await signInWithPopup(auth, provider)).user.uid; }
      catch (e) {
        if (e && /popup-blocked|operation-not-supported|web-storage-unsupported/.test(e.code || "")) { await signInWithRedirect(auth, provider); return null; }
        throw e;
      }
    },
    signOut: () => signOut(auth),
  };

  const downloadsApi = {
    save: async ({ filename, data }) => {
      const url = URL.createObjectURL(new Blob([data], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url; a.download = filename || "download.json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    },
  };

  const apis = {
    db: async () => { await ready; return dbApi; },
    user: async () => { await ready; return userApi; },
    downloads: async () => downloadsApi,
  };
  window.claude = { use: name => (apis[name] ? apis[name]() : Promise.reject(new Error("unknown " + name))) };
  // Lets you find your own rider id: open the game, then type bmxelRiderId() in the browser console.
  window.bmxelRiderId = () => userApi.id();
}
