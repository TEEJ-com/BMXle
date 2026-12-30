    // The phone shows its own Apple or Google sign-in, then Firebase checks what it gives back.
    signIn: async () => { const c = await window.BMXLE_APP.signIn(); return (await signInWithCredential(auth, credential(c))).user.uid; },
    signOut: async () => { await window.BMXLE_APP.signOut(); await signOut(auth); },
    // Deletes the account for good. Asks them to sign in once more first, so nobody else holding the phone can do it.
    deleteAccount: async ({ docs, onStep }) => {
      const u = member(); if (!u) return;
      const apple = u.providerData.some(p => p.providerId === "apple.com");
      const c = await window.BMXLE_APP.signIn(apple ? "apple" : "google");
      const soon = (p, ms = 15000) => Promise.race([p, new Promise((r, no) => setTimeout(() => no(new Error("no internet")), ms))]); // never sit there forever
      await soon(reauthenticateWithCredential(u, credential(c)));
      onStep("Deleting your times…");
      await soon(setDoc(doc(db, "deletedAccounts", u.uid), { at: serverTimestamp() })); // so the saved attempts get cleared too
      const names = await soon(getDocs(query(collection(db, "names"), where("uid", "==", u.uid)))); // every name this account holds, whatever the phone thinks it is
      let left = [...new Set(docs.concat(names.docs.map(d => d.ref.path)))];
      for (let go = 0; go < 3 && left.length; go++) { // a time posted seconds ago can't be removed for 30 seconds, so try once more
        if (go) { onStep("Nearly done, about 30 seconds…"); await new Promise(r => setTimeout(r, 31000)); }
        const ok = await soon(Promise.all(left.map(p => deleteDoc(doc(db, p)).then(() => true, () => getDoc(doc(db, p)).then(d => !d.exists(), () => false)))));
        left = left.filter((p, i) => !ok[i]);
      }
      if (left.length) throw new Error("couldn't delete " + left.map(p => p.split("/")[0]).join());
      let applied = !apple; // Apple also wants the link between their account and the app cut
      if (apple && c.code) try {
        const r = await soon(fetch("https://identitytoolkit.googleapis.com/v2/accounts:revokeToken?key=" + app.options.apiKey, { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ providerId: "apple.com", tokenType: "CODE", token: c.code, idToken: await u.getIdToken(), redirectUri: "https://" + app.options.authDomain + "/__/auth/handler" }) }));
        applied = r.ok; if (!r.ok) console.warn("delete account: Apple link not removed", r.status, (await r.text()).slice(0, 200));
      } catch (e) { console.warn("delete account: Apple link not removed", e && e.message); }
      await soon(deleteUser(u)); await window.BMXLE_APP.signOut();
      return { appleLeft: !applied };
    },
