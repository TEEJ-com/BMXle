// Rides every track with an autopilot that uses the game's real physics (the CORE section of index.html).
// It checks each track can be finished, and compares riding styles, e.g. manualling vs jumping a rhythm section.
// Usage: node tests/track-sim.mjs            (all tracks)
//        node tests/track-sim.mjs valley     (one track, by key)
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const core = html.slice(html.indexOf("// ===== CORE START ====="), html.indexOf("// ===== CORE END ====="));
const C = new Function(core + "\nreturn { TRACKS: ALL_TRACKS, buildTrack, newRun, stepRun, DT };")();
const { TRACKS, buildTrack, newRun, stepRun, DT } = C;

// style: "jump" pops every lip; "manual" manuals rollers and pumps instead of jumping where it can; "lazy" presses nothing
function ride(T, style, opts = {}) {
  const st = newRun(T); st.phase = "race"; st.V = 0.5 + 2.2; // a perfect snap off the gate
  let pressedFor = null, t = 0, wipeouts = [];
  const lips = T.lips.slice().sort((a, b) => a - b), crests = T.crests.slice().sort((a, b) => a - b);
  const pumpable = new Set(T.pumpLips.map(x => x.toFixed(2)));
  while (!st.finished && t < 120) {
    const nextLip = lips.find(L => L > st.s - 0.2);
    const inp = { steer: 0, jump: false, manual: false, brake: false };
    // hold the racing line (lane 4) and let the berms carry you round
    inp.steer = Math.max(-1, Math.min(1, -(st.u - (opts.lineU ?? 0)) * 0.5 - st.psi * 2.2));
    if (style !== "lazy" && nextLip !== undefined && !st.air) {
      const d = nextLip - st.s, manualIt = T.inPump(nextLip); // manual doubles: the good rider manuals them
      const wantJump = style === "jump" || (style === "mix" ? !manualIt : !pumpable.has(nextLip.toFixed(2)) || T.mustLips.includes(nextLip));
      if (wantJump && d < Math.max(0.35, st.V * 0.09) && pressedFor !== nextLip) { inp.jump = true; pressedFor = nextLip; }
    }
    if ((style === "manual" || style === "mix") && !st.air) {
      const nearCrest = crests.some(c => c - st.s < 4 && c - st.s > -2.5);
      const backside = style === "mix" && st.m < -0.08 && !T.ped(st.s); // pump the down slopes on the back wheel
      inp.manual = (nearCrest || T.inPump(st.s) || backside) && st.manT < 2.2;
    }
    const was = st.stats.crashes;
    stepRun(st, T, inp, DT);
    if (st.stats.crashes > was) { const f = T.feats.find(f => st.s >= f.s0 - 2 && st.s <= f.s1 + 2); wipeouts.push(`${f ? "S" + (f.straight + 1) + " " + f.label : "?"} @${st.s.toFixed(0)}`); }
    t += DT;
  }
  return { time: st.finished ? +st.t.toFixed(2) : null, wipeouts, splits: st.splitTimes.map(x => +x.toFixed(2)), top: +(st.topV * 3.6).toFixed(0) };
}

const only = process.argv[2];
for (const tr of TRACKS) {
  if (only && tr.key !== only) continue;
  const T = buildTrack(tr.def);
  console.log(`\n${tr.name} (${tr.key}) · ${T.total.toFixed(0)} m to the end, finish at ${T.finishS.toFixed(0)} m`);
  for (const style of ["jump", "mix", "manual", "lazy"]) {
    const r = ride(T, style);
    console.log(`  ${style.padEnd(7)} ${r.time ? r.time.toFixed(2) + " s" : "DNF    "}  splits ${JSON.stringify(r.splits)}  top ${r.top} km/h  wipeouts at ${JSON.stringify(r.wipeouts)}`);
  }
}
