    // The phone shows its own Apple or Google sign-in, then Firebase checks what it gives back.
    signIn: async () => { const c = await window.BMXLE_APP.signIn(); return (await signInWithCredential(auth, credential(c))).user.uid; },
    signOut: async () => { await window.BMXLE_APP.signOut(); await signOut(auth); },
    // Deletes the account for good. Asks them to sign in once more first, so nobody else holding the phone can do it.
    deleteAccount: async ({ docs, onStep }) => {
      const u = member(); if (!u) return;
      const apple = u.providerData.some(p => p.providerId === "apple.com");
      const c = await window.BMXLE_APP.signIn(apple ? "apple" : "google");
      await reauthenticateWithCredential(u, credential(c));
      onStep("Deleting your times…");
      const mark = await setDoc(doc(db, "deletedAccounts", u.uid), { at: serverTimestamp() }).then(() => true, () => false); // so the saved attempts get cleared too
      if (!mark) throw new Error("couldn't start");
      let left = docs;
      for (let go = 0; go < 3 && left.length; go++) { // a time posted seconds ago can't be removed for 30 seconds, so try once more
        if (go) { onStep("Nearly done, about 30 seconds…"); await new Promise(r => setTimeout(r, 31000)); }
        const ok = await Promise.all(left.map(p => deleteDoc(doc(db, p)).then(() => true, () => getDoc(doc(db, p)).then(d => !d.exists(), () => false))));
        left = left.filter((p, i) => !ok[i]);
      }
      if (left.length) throw new Error("couldn't delete " + left.map(p => p.split("/")[0]).join());
      if (apple && c.code) { try { await revokeAccessToken(auth, c.code); } catch (e) {} }
      await deleteUser(u); await window.BMXLE_APP.signOut();
    },
