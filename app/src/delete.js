// Delete my account: two taps, then one more sign-in to prove it's them.
let delAsked = false, delBusy = false, delT = 0;
$("aDelBtn").addEventListener("click", async () => {
  const b = $("aDelBtn"), msg = $("aMsg"), say = (t, bad) => { msg.textContent = t; msg.className = "post" + (bad ? " bad" : ""); };
  if (delBusy || !online.uid) return;
  if (!delAsked) { delAsked = true; clearTimeout(delT); delT = setTimeout(() => { if (!delBusy) { delAsked = false; b.textContent = "Delete my account"; say(""); } }, 10000); b.textContent = "Tap again to delete everything"; say("This deletes your rider name, times, streak and everything you've won, on the app and the website. It can't be undone.", true); return; }
  clearTimeout(delT); const id = online.uid; delBusy = true; b.textContent = "Deleting…";
  try {
    clearTimeout(profileRetry); profileRetry = setTimeout(() => {}, 2e9); online.uid = null; online.canWrite = false; if (boardUnsub) { boardUnsub(); boardUnsub = null; } online.rows = online.rows.filter(r => r.id !== id); // nothing saves again while it's being deleted
    const now = Date.now(), docs = [], seen = new Set();
    for (const r of RACES) { if (r.ends - 86400000 * 2 > now) continue; for (const c of [r.track, r.track + "-" + raceEdition(r)]) if (!seen.has(c)) { seen.add(c); for (const k of ["best", "top", "runs"]) docs.push(k + "-" + c + "/" + id); } }
    if (online.nameOk && online.nameKey) docs.push("names/" + online.nameKey);
    docs.push("data/users/" + id + "/profile");
    const r = await online.user.deleteAccount({ docs, onStep: t => say(t) });
    try { localStorage.clear(); } catch (e) {}
    say("Your account is deleted." + (r && r.appleLeft ? " BMXle may still be listed under Sign in with Apple in your iPhone's settings. You can remove it there." : "")); setTimeout(() => location.reload(), r && r.appleLeft ? 6000 : 1500);
  } catch (e) {
    console.warn("delete account:", e && (e.code || e.message)); clearTimeout(profileRetry); profileRetry = null; online.uid = id; online.canWrite = true; syncBoardListen();
    delBusy = false; delAsked = false; renderAccount(); b.textContent = "Delete my account";
    say(/popup-closed|cancelled/.test((e && e.code) || "") ? "Nothing was deleted." : /user-mismatch/.test((e && e.code) || "") ? "That's a different account. Sign in with the one you're deleting." : "Couldn't delete it all. Check your internet and try again.", true);
  }
});
