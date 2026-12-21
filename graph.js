// Graph reader (from Physics Docs, Tools → Graph overview): the corners of a graph made of straight pieces
// (v(t), F(x), p(V) …) → the slope and the area under every piece, what they mean for that graph, and the totals.
(function (root) {
  // slope: [meaning, unit, sign (−1 = minus the slope)]; area: [meaning, unit]
  const KINDS = {
    vt: { name: "v(t) velocity", x: "t", xu: "s", y: "v", yu: "m/s", slope: ["acceleration a", "m/s²"], area: ["displacement Δx", "m"], note: "Distance travelled = the areas counted positive on both sides of the axis.", ex: "0 0\n2 4\n5 4\n7 0\n8 -2" },
    xt: { name: "x(t) position", x: "t", xu: "s", y: "x", yu: "m", slope: ["velocity v", "m/s"], note: "Steeper = faster; a flat piece means standing still.", ex: "0 0\n2 4\n4 4\n6 0" },
    at: { name: "a(t) acceleration", x: "t", xu: "s", y: "a", yu: "m/s²", area: ["change in velocity Δv", "m/s"], note: "The area gives Δv, not v: you need v₀ too.", ex: "0 2\n3 2\n3 -1\n6 -1" },
    wt: { name: "ω(t) angular velocity", x: "t", xu: "s", y: "ω", yu: "rad/s", slope: ["angular acceleration α", "rad/s²"], area: ["angle turned Δθ", "rad"], note: "Same rules as v(t), with rotation symbols. Divide Δθ by 2π for revolutions.", ex: "0 0\n4 20\n10 20" },
    Fx: { name: "F(x) force vs position", x: "x", xu: "m", y: "F", yu: "N", slope: ["spring constant k (if F = kx)", "N/m"], area: ["work W", "J"], note: "A spring (F = kx) gives a triangle: W = ½kx².", ex: "0 0\n0.2 40" },
    Ft: { name: "F(t) force vs time", x: "t", xu: "s", y: "F", yu: "N", area: ["impulse J = Δp", "N·s"], note: "Average force = J/Δt.", ex: "0 0\n0.01 500\n0.03 0" },
    Pt: { name: "P(t) power", x: "t", xu: "s", y: "P", yu: "W", area: ["energy (work) W", "J"], note: "Average power = W/Δt.", ex: "0 0\n10 2000\n30 2000" },
    pV: { name: "p(V) pressure vs volume", x: "V", xu: "m³", y: "p", yu: "Pa", area: ["work done by the gas W", "J"], note: "W > 0 when V grows, W < 0 when V shrinks. Close the path (last point = first) to get the net work of a cycle.", ex: "0.001 100000\n0.003 100000\n0.003 300000\n0.001 300000\n0.001 100000" },
    It: { name: "I(t) current", x: "t", xu: "s", y: "I", yu: "A", area: ["charge Q", "C"], note: "", ex: "0 0\n2 3\n6 3\n8 0" },
    Ux: { name: "U(x) potential energy", x: "x", xu: "m", y: "U", yu: "J", slope: ["force F = −dU/dx", "N", -1], note: "Minimum = stable equilibrium, maximum = unstable. Motion only where E ≥ U; turning points where E = U.", ex: "0 4\n1 1\n2 0\n3 1\n4 4" },
    Vx: { name: "V(x) electric potential", x: "x", xu: "m", y: "V", yu: "V", slope: ["field Eₓ = −dV/dx", "V/m", -1], note: "E points from high to low potential.", ex: "0 10\n0.1 10\n0.3 0" },
    Phit: { name: "Φ(t) magnetic flux", x: "t", xu: "s", y: "Φ", yu: "Wb", slope: ["emf ε = −dΦ/dt (one turn; × N for N turns)", "V", -1], note: "Constant flux = no emf. The current changes sign where the slope does.", ex: "0 0\n2 0.4\n4 0.4\n5 0" },
  };

  // "x y" per line (or ;), separated by spaces or commas; a decimal comma between digits counts as a point
  function parse(text) {
    const out = [];
    for (const line of String(text).split(/\n|;/)) {
      const t = line.trim().replace(/(\d),(\d)/g, "$1.$2").split(/[\s,]+/).filter(Boolean).map(Number);
      if (t.length >= 2 && t.every(Number.isFinite)) out.push([t[0], t[1]]);
    }
    return out;
  }

  // one straight piece: slope, signed area (trapezoid), and the area counted positive on both sides of the axis
  function piece(a, b) {
    const dx = b[0] - a[0], area = 0.5 * (a[1] + b[1]) * dx;
    let abs = Math.abs(area);
    if (a[1] * b[1] < 0) { const xz = a[0] + (dx * a[1]) / (a[1] - b[1]); abs = Math.abs(0.5 * a[1] * (xz - a[0])) + Math.abs(0.5 * b[1] * (b[0] - xz)); }
    return { a, b, dx, dy: b[1] - a[1], slope: dx ? (b[1] - a[1]) / dx : NaN, area, abs };
  }

  // the whole graph: pieces with the meaning's sign on the slope, totals, average over the span, closed path
  function analyse(kind, P) {
    const K = KINDS[kind], sg = (K.slope && K.slope[2]) || 1;
    if (P.length < 2) return null;
    const segs = P.slice(1).map((b, i) => { const g = piece(P[i], b); g.meaning = g.dx ? sg * g.slope : NaN; g.jump = !g.dx && !!g.dy; return g; });
    const total = segs.reduce((s, g) => s + g.area, 0), totalAbs = segs.reduce((s, g) => s + g.abs, 0);
    const first = P[0], last = P[P.length - 1], span = last[0] - first[0];
    const closed = P.length > 2 && first[0] === last[0] && first[1] === last[1];
    return { segs, total, totalAbs, closed, average: span ? total / span : NaN };
  }

  // The kinematics family: position → velocity → acceleration (each the slope of the one before).
  const FAMILY = {
    xt: { L: 0, lv: [["x", "m"], ["v", "m/s"], ["a", "m/s²"]] }, vt: { L: 1, lv: [["x", "m"], ["v", "m/s"], ["a", "m/s²"]] },
    at: { L: 2, lv: [["x", "m"], ["v", "m/s"], ["a", "m/s²"]] }, wt: { L: 1, lv: [["θ", "rad"], ["ω", "rad/s"], ["α", "rad/s²"]] },
  };
  // From the corners of one member (straight pieces), every member as a polynomial per piece in τ = t − t_start:
  // value = Σ c[k]·τ^k. Integrating is exact (from the start values init[level], blank = 0); one slope down is the
  // per-piece slope; two slopes down from straight pieces is 0 inside each piece, with the jumps of the level above
  // at the corners (returned in jumps, not drawn as a real graph).
  function chain(kind, P, init) {
    const F = FAMILY[kind];
    if (!F || P.length < 2) return null;
    const L = F.L, c = [0, 0, 0];
    for (let k = 0; k < L; k++) c[k] = Number(init && init[k]) || 0; // running start values of the integrated levels
    const pieces = [], jumps = [];
    for (let i = 1; i < P.length; i++) {
      const [t0, y0] = P[i - 1], [t1, y1] = P[i], dt = t1 - t0;
      if (!dt) { if (y1 !== y0) jumps.push({ t: t0, level: L, size: y1 - y0 }); continue; } // a vertical step in the input
      const s = (y1 - y0) / dt, poly = [];
      poly[L] = [y0, s];
      if (L + 1 <= 2) poly[L + 1] = [s];
      if (L + 2 <= 2) poly[L + 2] = [0];
      if (L - 1 >= 0) poly[L - 1] = [c[L - 1], y0, s / 2];
      if (L - 2 >= 0) poly[L - 2] = [c[L - 2], c[L - 1], y0 / 2, s / 6];
      for (let k = 0; k < L; k++) c[k] = val(poly[k], dt);
      pieces.push({ t0, t1, poly });
    }
    // where the per-piece slope changes, the level two down has a jump (only from x(t) corners: v jumps, a is a spike)
    if (L === 0) for (let i = 1; i < pieces.length; i++) { const d = pieces[i].poly[1][0] - pieces[i - 1].poly[1][0]; if (d) jumps.push({ t: pieces[i].t0, level: 1, size: d }); }
    return { L, lv: F.lv, pieces, jumps, two: L === 0 };
  }
  function val(poly, tau) { let y = 0; for (let k = poly.length - 1; k >= 0; k--) y = y * tau + poly[k]; return y; }

  const api = { KINDS, parse, piece, analyse, FAMILY, chain, val };
  root.GraphReader = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
