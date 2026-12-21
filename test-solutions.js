// Runs every check in sol/*.js: the app route (or the hand calculation) must give the answer option's number,
// and the solution's letter must match the official key.
const fs = require("fs"), path = require("path");
require("./sol/index.js");
for (const f of fs.readdirSync(path.join(__dirname, "sol")).sort()) if (f !== "index.js") require("./sol/" + f);
const GR = require("./graph.js"), OD = require("./ode.js"), UN = require("./uncertainty.js"), D = require("./data.js"), E = require("./engine.js"), A = require("./algebra.js"), U = require("./units.js"), Mo = require("./motion.js"), X = require("./exams.js");
const model = E.buildModel(D), consts = {}; D.constants.forEach((c) => (consts[c.id] = c.value));
const unitOf = (id) => (D.variables.find((v) => v.id === id) || {}).unit;
let pass = 0, fail = 0;
const bad = (k, m) => { fail++; console.log("  FAIL " + k + ": " + m); };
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
      if (c.kind === "unc") { const r = UN.propagate(c.f, c.inputs, c.mode || "independent"); got = [c.out === "rel" ? r.rel * 100 : r[c.out || "delta"]]; }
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
