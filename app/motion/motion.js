// ---------- how the rider's body moves (looks only: it reads the bike, never steers it) ----------
// The body is a weight on springy arms and legs, so it folds as a ramp pushes the bike up, stretches over the top and
// soaks up landings by itself. On top of that: hips back for a manual, tucked in the air and reaching for the ground, forward to sprint.
function newBody() { return { y: 0, hz: 0, hx: 0, lean: 0, head: 0, look: 0, tw: 0, roll: 0, sway: 0, kn: 0, by: null, bv: 0, ly: 0, yaw: null, yr: 0, air: 0, snap: 0, my: 0 }; }
function moveBody(b, dt, q) {
  if (b.by === null || dt <= 0 || Math.abs(q.y - b.ly) > 2) { if (b.by === null || Math.abs(q.y - b.ly) > 2) { b.by = q.y; b.bv = 0; } b.ly = q.y; b.yaw = q.yaw; return b; }
  dt = Math.min(dt, 0.1);
  const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n, vy = (q.y - b.ly) / dt;
  for (let i = 1; i <= n; i++) { // the spring, in small steps
    const y = b.ly + vy * h * i, k = q.air ? 90 : 150, c = q.air ? 9 : 14;
    b.bv += (k * (y - b.by) + c * (vy - b.bv)) * h; b.by += b.bv * h;
    const o = b.by - y; if (o < -0.34) { b.by = y - 0.34; b.bv = Math.max(b.bv, vy); } if (o > 0.2) { b.by = y + 0.2; b.bv = Math.min(b.bv, vy); }
  }
  b.ly = q.y;
  let dy = b.yaw === null ? 0 : q.yaw - b.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); b.yaw = q.yaw;
  const to = (key, v, r) => { b[key] += (v - b[key]) * (1 - Math.exp(-dt * r)); };
  to("yr", Math.max(-3, Math.min(3, dy / dt)), 8);
  const high = Math.max(0, q.y - q.gy), man = q.man > 0.05 ? 1 : 0;
  to("air", q.air ? Math.min(1, high / 0.7) : 0, q.air ? 9 : 14);
  const off = b.by - q.y, sq = off < 0 ? 0.3 * Math.tanh(off / 0.3) : 0.1 * Math.tanh(off / 0.1); // squash is deeper than stretch
  b.y = sq - 0.2 * b.air + b.my;
  to("my", man ? -0.07 : q.gate ? -0.05 : -0.015 * q.ped, 10);
  to("hz", (man ? -0.235 : q.gate ? -0.17 : 0.05 * q.ped) + (man ? 0 : 0.32 * Math.sin(q.pitch)) - 0.11 * b.air + b.snap * 0.3, 11);
  b.snap = Math.max(0, b.snap - dt * 2.6);
  to("lean", (man ? -0.12 : 0.1 * q.ped + (q.gate ? 0.1 : 0)) - sq * 1.1 + 0.12 * b.air, 14);
  to("roll", -q.roll * 0.55, 9); to("hx", q.roll * 0.07, 8);
  to("tw", Math.max(-0.3, Math.min(0.3, b.yr * 0.16)), 7); to("look", Math.max(-0.5, Math.min(0.5, b.yr * 0.3)), 7);
  to("head", Math.max(-0.5, Math.min(0.5, q.pitch * 0.55 + q.man * 0.8)), 9); // eyes stay on the track ahead
  to("kn", 0.05 + Math.min(0.5, Math.abs(q.roll) * 0.5) + 0.25 * b.air, 8);
  b.sway = Math.sin(q.crank) * 0.035 * q.ped;
  return b;
}
