  // where the rider's body is: B moves it off the plain standing pose (see newBody). Hands stay on the grips and feet on the pedals.
  const REST = newBody(), _n0 = new THREE.Vector3(0, 1.277, 0.16), _nv = new THREE.Vector3(), ARM = [0.3, 0.29], LEG = 0.46;
  const reach = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  // the elbow or knee between a and b, bent towards the hint
  function joint(a, b, l1, l2, hx, hy, hz) {
    const d = Math.max(1e-3, reach(a, b)), dd = Math.min(d, l1 + l2 - 0.002), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, uz = (b[2] - a[2]) / d;
    const q = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, l1 * l1 - q * q)), k = hx * ux + hy * uy + hz * uz;
    let px = hx - k * ux, py = hy - k * uy, pz = hz - k * uz; const n = Math.hypot(px, py, pz) || 1; px /= n; py /= n; pz /= n;
    return [a[0] + ux * q + px * h, a[1] + uy * q + py * h, a[2] + uz * q + pz * h];
  }
  // theta = crank angle (PI = right foot forward, level); bob = how far the hips rise and drop
  function pose(theta, bob, B) {
    B = B || REST;
    const BBy = 0.27, BBz = -0.04, R = 0.17, feet = [];
    let hipX = B.hx, hipY = 0.94 + bob + B.y, hipZ = -0.2 + B.hz, lean = 0.85 + B.lean;
    for (let k = 0; k < 2; k++) {
      const side = k ? -1 : 1, th = theta + (k ? Math.PI : 0), py = BBy + R * Math.sin(th), pz = BBz - R * Math.cos(th);
      setTube(L.crank[k], [side * 0.08, BBy, BBz], [side * 0.11, py, pz], 0.014);
      L.pedal[k].position.set(side * 0.14, py, pz); L.shoe[k].position.set(side * 0.14, py + 0.05, pz + 0.03);
      feet.push([side * 0.14, py + 0.04, pz]);
      // legs only reach so far: drop the hips rather than leave a pedal
      const dz = feet[k][2] - hipZ, mx = Math.sqrt(Math.max(0.09, 0.9 * 0.9 - dz * dz)); hipY = Math.min(hipY, feet[k][1] + mx);
    }
    hipY = Math.max(hipY, 0.7 + Math.max(0, hipZ + 0.02) * 0.3); // never through the seat
    // arms only reach so far too: fold forward, then bring the hips up to the bars
    const top = 0.46, far = ARM[0] + ARM[1] - 0.015; let sy, sz;
    for (let i = 0; i < 14; i++) {
      sy = hipY + 0.02 + top * Math.cos(lean); sz = hipZ + top * Math.sin(lean);
      const d = Math.hypot(0.1, sy - 0.9, sz - 0.3); if (d <= far) break;
      if (lean < 1.45) lean += 0.06; else { hipZ += (d - far) * 0.6; }
    }
    lean = Math.max(0.25, lean);
    const cx = hipX * 0.6 + B.sway, ct = Math.cos(B.tw), st = Math.sin(B.tw);
    for (let k = 0; k < 2; k++) {
      const side = k ? -1 : 1, hip = [hipX + side * 0.1, hipY, hipZ], knee = joint(hip, feet[k], LEG, LEG, side * (0.14 + B.kn), 0.15, 1);
      setTube(L.thigh[k], hip, knee, 0.068); setTube(L.shin[k], knee, feet[k], 0.052);
      const sh = [cx + side * 0.19 * ct, sy - 0.02 - side * B.roll * 0.12, sz - side * 0.19 * st], hand = [side * 0.3, 0.9, 0.3], el = joint(sh, hand, ARM[0], ARM[1], side, 0.32, -0.35);
      setTube(L.upper[k], sh, el, 0.052); setTube(L.fore[k], el, hand, 0.043);
      L.ball[k].position.set(knee[0], knee[1], knee[2]); L.ball[k + 2].position.set(el[0], el[1], el[2]); L.ball[k + 4].position.set(hand[0], hand[1], hand[2]); L.ball[k + 6].position.set(hip[0], hip[1], hip[2]); L.ball[k + 8].position.set(sh[0], sh[1], sh[2]);
    }
    torso.position.set(hipX, hipY + 0.02, hipZ); torso.rotation.set(lean, B.tw, Math.atan2(hipX - cx, top) + B.roll * 0.2);
    headG.rotation.set(B.head, B.look, B.roll);
    _nv.copy(_n0).applyEuler(headG.rotation); headG.position.set(cx - _nv.x, sy - _nv.y, sz - _nv.z); // the head turns about the neck
  }
