// Connects BMXel's leaderboard code to Firebase.
// The game was written against a small database API (doc / collection / where / orderBy / limit /
// get / set / update / delete / onSnapshot). This file provides that same API on top of Firebase,
// so the game itself barely changes. Build with `npm run build` (writes public/vendor/firebase-bridge.js).
import { initializeApp } from "firebase/app";
import {
  initializeFirestore, connectFirestoreEmulator, doc, collection, query, where, orderBy, limit,
  getDoc, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot, getCountFromServer,
} from "firebase/firestore";
import { getAuth, connectAuthEmulator, signInAnonymously } from "firebase/auth";

const cfg = window.BMXEL_FIREBASE;
const configured = cfg && typeof cfg.apiKey === "string" && cfg.apiKey && !/^PASTE/.test(cfg.apiKey);

if (configured) {
  const app = initializeApp(cfg);
  const db = initializeFirestore(app, {});
  const auth = getAuth(app);
  if (cfg.useEmulator) {
    const host = location.hostname || "localhost";
    connectFirestoreEmulator(db, host, 8080);
    connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
  }

  // Every player gets a private rider account automatically (no sign-up). It stays on their phone.
  const signedIn = (async () => {
    await auth.authStateReady();
    if (!auth.currentUser) await signInAnonymously(auth);
    return auth.currentUser;
  })();

  const fail = e => { throw e; };
  const docSnap = s => ({ id: s.id, exists: s.exists(), data: () => s.data() });
  const querySnap = s => ({ docs: s.docs.map(docSnap), size: s.size, metadata: { fromCache: s.metadata.fromCache } });

  const D = path => {
    const r = doc(db, path);
    return {
      id: r.id,
      get: () => getDoc(r).then(docSnap, fail),
      set: v => setDoc(r, v),
      update: v => updateDoc(r, v),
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
      onSnapshot: (next, err) => onSnapshot(q(), s => next(querySnap(s)), e => err && err(e)),
    };
  };
  const dbApi = { doc: D, collection: p => Q(p) };

  const userApi = {
    id: async () => (await signedIn).uid,
    can: async () => true,
    // You are the owner if your rider id is listed in the "admins" collection (see README).
    isOwner: async () => {
      const u = await signedIn;
      try { return (await getDoc(doc(db, "admins", u.uid))).exists(); } catch (e) { return false; }
    },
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
    db: async () => { await signedIn; return dbApi; },
    user: async () => { await signedIn; return userApi; },
    downloads: async () => downloadsApi,
  };
  window.claude = { use: name => (apis[name] ? apis[name]() : Promise.reject(new Error("unknown " + name))) };
  // Lets you find your own rider id: open the game, then type bmxelRiderId() in the browser console.
  window.bmxelRiderId = async () => (await signedIn).uid;
}
