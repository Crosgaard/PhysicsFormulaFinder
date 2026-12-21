// Runs every check in sol/*.js: the app route (or the hand calculation) must give the answer option's number,
// and the solution's letter must match the official key.
const fs = require("fs"), path = require("path");
require("./sol/index.js");
for (const f of fs.readdirSync(path.join(__dirname, "sol")).sort()) if (f !== "index.js") require("./sol/" + f);
const GR = require("./graph.js"), OD = require("./ode.js"), UN = require("./uncertainty.js"), D = require("./data.js"), E = require("./engine.js"), A = require("./algebra.js"), U = require("./units.js"), Mo = require("./motion.js"), X = require("./exams.js");
const CY = require("./cycle.js"), VE = require("./vectors.js");
const model = E.buildModel(D), consts = {}; D.constants.forEach((c) => (consts[c.id] = c.value));
const unitOf = (id) => (D.variables.find((v) => v.id === id) || {}).unit;
let pass = 0, fail = 0;
const bad = (k, m) => { fail++; console.log("  FAIL " + k + ": " + m); };
// pV Cycle: { kind: "cycle", gas: "mono"|"di", n, closed, states: [{p, V, T}] (SI), legs, labels, signs: {"A→B.W": "+"|"-"|"0", "total.Q": …}, vals: {"B.T": 2, "total.W": 2.5} }
const sgn = (x) => (x === null || x === undefined ? "?" : Math.abs(x) < 1e-9 ? "0" : x > 0 ? "+" : "-");
function cycle(c) {
  const r = CY.solve({ cvR: c.gas === "di" ? 2.5 : 1.5, n: c.n ?? null, closed: !!c.closed, states: c.states, legs: c.legs, labels: c.labels });
  const lab = (i) => (c.labels && c.labels[i]) || String.fromCharCode(65 + i);
  const get = (key) => { const [w, k] = key.split("."); if (w === "total") return r.tot[k]; const leg = r.legs.find((l) => l.name === w); if (leg) return k === "dS" ? leg.dSsign : leg[k]; const i = r.states.findIndex((s, j) => lab(j) === w); return i < 0 ? undefined : r.states[i][k]; };
  const out = [];
  for (const [key, want] of Object.entries(c.signs || {})) if (sgn(get(key)) !== want) out.push(key + " is " + sgn(get(key)) + ", want " + want);
  for (const [key, want] of Object.entries(c.vals || {})) { const v = get(key); if (!(Math.abs(v - want) <= 0.015 * Math.abs(want))) out.push(key + " = " + v + ", want " + want); }
  return out;
}
// Vectors & Fields: { kind: "vec", op: "cross", a, b, q (±1), want: "+x" } | { op: "wire", I, P, want } | { op: "lenz", n, B, inc, want: "clockwise" }
//   | { op: "sup", src: [["charge"|"wire", x, y, q|I]], P: [x, y], q0, out: "Emag"|"Eangle"|"Fangle"|"Vsign", want }
const ang = (v) => { const a = (Math.atan2(v[1], v[0]) * 180) / Math.PI; return Math.round((a < 0 ? a + 360 : a) * 1000) / 1000 % 360; };
function vec(c) {
  const key = (v) => Object.keys(VE.DIRS).find((k) => VE.DIRS[k].every((x, i) => Math.abs(x - Math.sign(v[i])) < 1e-9 && (x !== 0 || Math.abs(v[i]) < 1e-12)));
  if (c.op === "cross") return key(VE.cross(VE.DIRS[c.a], VE.DIRS[c.b]).map((x) => x * (c.q || 1)));
  if (c.op === "wire") return key(VE.cross(VE.DIRS[c.I], VE.DIRS[c.P]));
  if (c.op === "lenz") return VE.lenz(c.n, c.B, c.inc).sense;
  const r = VE.superpose(c.src.map(([t, x, y, v]) => (t === "wire" ? { type: t, x, y, I: v } : { type: t, x, y, q: v })), { x: c.P[0], y: c.P[1] });
  const m = Math.hypot(...r.E);
  return c.out === "Emag" ? m : c.out === "Eangle" ? ang(r.E) : c.out === "Fangle" ? ang(r.E.map((x) => x * Math.sign(c.q0))) : c.out === "Vsign" ? sgn(r.V) : NaN;
}
function finder(c) {
  const ids = Object.keys(c.g).filter((k) => !(k in consts));
  // the same call the Formula Finder page makes to show numbers (finder.js: A.numericValues)
  const r = E.solve(model, ids, c.c || []);
  const giv = {}; for (const k of ids) giv[k] = c.g[k];
  const n = A.numericValues(model, r, giv).get(c.t);
  return n && n.vals ? n.vals : [];
}
function setup(c) {
  if (c.kind === "own") { // Setups → Your own equations
    const o = Mo.ownData(c.eq), d = Mo.mkData(o.vars, o.eqs, c.z || [], o.consts);
    const r = Mo.run(d, Object.keys(c.g), c.z || [], Object.assign({ g: consts.g }, c.g)), row = r.rows.find((x) => x.id === c.t);
    return row ? row.values : [];
  }
  const [kind, n] = c.id.split(":");
  const raw = kind === "phases" ? Mo.phaseData(+n, c.rel || "") : kind === "two" ? Mo.twoData(n === "1", c.rel || "") : Mo.SETUPS.find((x) => x.id === c.id);
  const d = Mo.mkData(raw.vars, raw.eqs, c.z || []);
  const vals = Object.assign({ g: consts.g }, c.g);
  const r = Mo.run(kind === "phases" || kind === "two" ? d : d, Object.keys(c.g), c.z || [], vals);
  const row = r.rows.find((x) => x.id === c.t);
  return row ? row.values : [];
}
const SIU = { "m/s²": "m/s²" };
for (const [k, s] of Object.entries(globalThis.EXAM_SOL)) {
  const [exam, q] = k.split("|"), x = X.find((y) => y.exam === exam && String(y.q) === q);
  if (!x) { bad(k, "no such question"); continue; }
  if (x.answer && s.answer !== x.answer) { bad(k, "letter " + s.answer + " but key says " + x.answer); continue; }
  if (s.app !== "none" && !(s.inApp || []).length) { bad(k, "app route missing"); continue; }
  if (s.app !== "none" && !(s.checks || []).some((c) => c.kind !== "calc")) { bad(k, "app route has no check"); continue; }
  let ok = true;
  for (const c of s.checks || []) {
    let got;
    try {
      if (c.kind === "cycle") { const m = cycle(c); if (m.length) { bad(k, "cycle: " + m.join("; ")); ok = false; } continue; }
      if (c.kind === "unit") { const b = U.baseForm(U.quantity(c.expr).d); if (b !== c.want) { bad(k, "unit " + c.expr + " is " + b + ", want " + c.want); ok = false; } continue; } // Units → Work out a unit
      if (c.kind === "vec" && typeof c.want === "string") { const g = vec(c); if (g !== c.want) { bad(k, "vec " + c.op + " gave " + g + ", want " + c.want); ok = false; } continue; }
      if (c.kind === "vec") got = [vec(c)];
      else if (c.kind === "unc") { const r = UN.propagate(c.f, c.inputs, c.mode || "independent"); got = [c.out === "rel" ? r.rel * 100 : r[c.out || "delta"]]; }
      else if (c.kind === "graph") { const r = GR.analyse(c.gk, GR.parse(c.pts)); got = [c.out === "slope" ? r.segs[c.i || 0].meaning : r[c.out || "total"]]; } // Graphs → Graph Reader
      else if (c.kind === "ode") { const r = OD.run(OD.parse(c.eq), c.init, c.par || {}, c.dt, c.T, c.method); got = [c.out === "period" ? OD.period(r, c.q) : c.out === "cross" ? OD.crossings(r, c.q, c.value)[0].t : OD.at(r, c.q, c.at)]; } // Graphs → Step Through Time
      else if (c.kind === "stats") got = [UN.stats(UN.parseSeries(c.series))[c.out]];
      else if (c.kind === "calc") got = [Function("const {sqrt,sin,cos,tan,asin,acos,atan,atan2,log,exp,PI,abs,pow,hypot,log10}=Math; return (" + c.f + ")")()];
      else {
        const raw = c.kind === "finder" ? finder(c) : setup(c);
        if (c.unit === "°C") { got = raw.map((v) => v - 273.15); } else {
        const scale = U.toSI(1, c.unit, c.kind === "finder" ? unitOf(c.t) : c.si || unitOf(c.t) || c.unit, D.units, false);
        got = raw.map((v) => v / scale); }
      }
    } catch (e) { bad(k, c.kind + " threw " + e.message); ok = false; continue; }
    const dec = (String(c.want).split(".")[1] || "").length, tol = Math.max(0.015 * Math.abs(c.want), 0.5 * 10 ** -dec) + 1e-12; // printed rounding
    const hit = got.some((v) => Math.abs((c.abs ? Math.abs(v) : v) - c.want) <= tol);
    if (!hit) { bad(k, c.kind + " " + (c.t || c.f) + " gave " + got.map((v) => +v.toPrecision(4)).join(", ") + " " + c.unit + ", want " + c.want); ok = false; }
  }
  if (ok) pass++;
}
const total = X.length, done = Object.keys(globalThis.EXAM_SOL).length;
console.log(pass + " solutions verified, " + fail + " problems; " + done + " of " + total + " questions have a solution");
process.exitCode = fail ? 1 : 0;
