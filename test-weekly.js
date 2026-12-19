// Fresh checks made from the weekly exercise sets (Spring + Fall), solved from the numbers and units as printed.
// Run with:  node test-weekly.js
const assert = require("assert");
const data = require("./data.js"), E = require("./engine.js"), A = require("./algebra.js"), Un = require("./units.js");
const C = require("./cycle.js");
const model = E.buildModel(data);
let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log("  ok   " + name); }
  catch (e) { failed++; console.log("  FAIL " + name + "\n       " + e.message); }
}
// numbers in, number out, the same way the Formula Finder page does it
function finder(given, conds, target, outUnit) {
  const si = {};
  for (const [id, [x, u]] of Object.entries(given)) {
    const v = model.vars.get(id); assert.ok(v, "unknown quantity " + id);
    si[id] = Un.toSI(x, u, v.unit, data.units, Un.isAbsTemp(v));
  }
  const r = E.solve(model, Object.keys(given), conds);
  const nv = A.numericValues(model, r, si).get(target);
  assert.ok(nv && nv.vals.length, "no number for " + target);
  const tv = model.vars.get(target);
  return nv.vals.map((x) => Un.fromSI(x, outUnit, tv.unit, data.units, Un.isAbsTemp(tv)));
}
// every number the app shows must match (not just one of several roots); 0.5 % unless the solution is printed with 2 digits
const close = (vals, want, tol) => vals.length > 0 && vals.every((v) => Math.abs(Math.abs(v) - Math.abs(want)) <= (tol || 0.005) * Math.abs(want)); // ± roots of a square are both shown

const F = [
  // [week, name, givens, conditions, target, unit, solution]
  ["Kinematics 1D", "P4: braking from 88 km/h at 8 m/s² -> braking distance 37.3 m", { v0: [88, "km/h"], v: [0, "m/s"], a: [-8, "m/s^2"] }, ["const_acc"], "dx", "m", 37.3],
  ["Kinematics 1D", "P5: braking from 50 km/h at 5.00 m/s² -> 19.3 m", { v0: [50, "km/h"], v: [0, "m/s"], a: [-5.00, "m/s^2"] }, ["const_acc"], "dx", "m", 19.3],
  ["Kinematics 1D", "P5: ... and it stops after 2.78 s", { v0: [50, "km/h"], v: [0, "m/s"], a: [-5.00, "m/s^2"] }, ["const_acc"], "t", "s", 2.78],
  ["Kinematics 2D", "P3a: centripetal acceleration at the equator (R = 6370 km, T = 24 h) -> 0.0337 m/s²", { Rc: [6370, "km"], Tp: [24, "h"] }, [], "ac", "m/s^2", 0.0337],
  ["Kinematics 2D", "P3b: day length if a_c = g -> 5060 s", { Rc: [6370, "km"], ac: [9.81, "m/s^2"] }, [], "Tp", "s", 5063],
  ["Thermodynamics 1", "P50: Eiffel tower, 321 m steel warmed 15 °C -> 0.058 m", { L0: [321, "m"], dT: [15, "°C"], alphaL: [1.2e-5, "1/K"] }, [], "dL", "m", 0.058],
  ["Thermodynamics 1", "P96: walrus blubber, 150 W through 2.00 m², 37 °C vs −1 °C -> 10.1 cm", { Pcond: [150, "W"], kc: [0.2, "W/(m·K)"], As: [2.00, "m²"], Th: [37.0, "°C"], Tc: [-1.00, "°C"] }, [], "dth", "cm", 10.1],
  ["Thermodynamics 1", "P74b: 2.47 MJ at 500 W -> 4.94·10³ s", { Q: [2.4718, "MJ"], P: [500, "W"] }, ["heat_from_power"], "t", "s", 4944],
  ["Thermodynamics 2", "P20: pretzel bag, 1.00 atm at 20 °C, 32 °C and 1.38 × volume -> 0.754 atm (printed solution rounds to 0.749)", { p1: [1.00, "atm"], T1: [20, "°C"], T2: [32, "°C"], V1: [1, "L"], V2: [1.38, "L"] }, [], "p2", "atm", 0.7543],
  ["Thermodynamics 2", "P22: 0.500 mol N₂ in 2.00 L at 25.0 °C -> p = 6.20·10⁵ Pa", { n: [0.500, "mol"], V1: [2.00, "L"], T1: [25.0, "°C"] }, [], "p1", "Pa", 619706],
  ["Thermodynamics 2", "P30a: 0.500 L air at 80.0 °C and 1.00 atm -> 0.0172 mol", { p1: [1.00, "atm"], V1: [0.500, "L"], T1: [80.0, "°C"] }, [], "n", "mol", 0.0172],
  ["Thermodynamics 2", "P39: helium at 5.00 K -> v_rms = 177 m/s", { T1: [5.00, "K"], M: [4.003, "g/mol"] }, [], "vrms", "m/s", 177],
  ["Thermodynamics 2", "P58a: 1.5 mol air (diatomic) 25 → 33 °C at constant V -> 249 J", { n: [1.5, "mol"], T1: [25.0, "°C"], T2: [33.0, "°C"] }, ["diatomic", "isochoric"], "Q", "J", 249],
  ["Thermodynamics 2", "P58b: same for xenon (monatomic) -> 150 J", { n: [1.5, "mol"], T1: [25.0, "°C"], T2: [33.0, "°C"] }, ["monatomic", "isochoric"], "Q", "J", 150],
  ["Thermodynamics 3", "P42: isobaric 0.15 → 0.30 m³ at 1.0·10⁴ Pa with 3100 J added -> ΔU = 1600 J", { p1: [1.0e4, "Pa"], V1: [0.15, "m³"], V2: [0.30, "m³"], Q: [3100, "J"] }, ["isobaric"], "dEint", "J", 1600],
  ["Thermodynamics 4", "P22: engine e = 0.40, W = 200 J -> Q_h = 500 J", { eta: [0.40, ""], Wc: [200, "J"] }, [], "QH", "J", 500],
  ["Thermodynamics 4", "P22: ... Q_c = 300 J", { eta: [0.40, ""], Wc: [200, "J"] }, [], "QC", "J", 300],
  ["Thermodynamics 4", "P23: W = 100 J, Q_c = 50 J -> e = 0.667", { Wc: [100.0, "J"], QC: [50.0, "J"] }, [], "eta", "", 0.667],
  ["Thermodynamics 4", "P30a: fridge removes 500 J, gives off 800 J -> K = 1.67", { QC: [500, "J"], QH: [800, "J"] }, [], "KR", "", 1.67],
  ["Thermodynamics 4", "P30b: ... W = 300 J", { QC: [500, "J"], QH: [800, "J"] }, [], "Wc", "J", 300],
  ["Thermodynamics 4", "P39a: Carnot 20 °C / 200 °C, 1000 J in -> W = 381 J", { Tc: [20, "°C"], Th: [200, "°C"], QH: [1000, "J"] }, ["carnot"], "Wc", "J", 380.4],
  ["Thermodynamics 4", "P39b: ... Q_c = 619 J", { Tc: [20, "°C"], Th: [200, "°C"], QH: [1000, "J"] }, ["carnot"], "QC", "J", 619.6],
  ["Thermodynamics 4", "P44: isothermal at 27 °C, gas does 20 J -> ΔS = 0.067 J/K", { T1: [27, "°C"], Wgas: [20, "J"] }, ["isothermal"], "dS", "J/K", 0.0667],
  ["Electromagnetism 1", "Ex3: stop a deuteron from 10⁵ m/s in 10 cm (energy: ΔK = −qΔV, E = ΔV/d) -> |E| ≈ 1042 V/m", { m: [3.34e-27, "kg"], v0: [1e5, "m/s"], v: [0, "m/s"], dE: [10, "cm"], q: [1.602e-19, "C"] }, ["pe_electric", "no_nc", "uniform_E", "no_rotation"], "E", "N/C", 1042],
  ["Electromagnetism 3", "Ex2: 2.0 MeV protons on a 50 cm circle -> B = 0.41 T", { Kf: [2.0e6, "eV"], m: [1.674e-27, "kg"], q: [1, "e"], Rc: [50, "cm"] }, ["v_perp_B", "no_rotation"], "B", "T", 0.41, 0.02],
  ["Electromagnetism 3", "Ex2 again, entering the energy as initial kinetic energy -> B = 0.41 T", { Ki: [2.0e6, "eV"], m: [1.674e-27, "kg"], q: [1, "e"], Rc: [50, "cm"] }, ["v_perp_B", "no_rotation"], "B", "T", 0.41, 0.02],
  ["Electromagnetism 4", "Ex: Hall sensor, 10.0 mA, B = 1.0·10⁻⁴ T, n = 3.5·10²¹ m⁻³, w = 4.2 cm, h = 0.5 cm (A = w·h) -> |V_H| = 3.6·10⁻⁷ V", { Icur: [10.0, "mA"], B: [1.0e-4, "T"], nc: [3.5e21, "1/m^3"], lH: [4.2, "cm"], Ac: [4.2 * 0.5, "cm^2"] }, ["hall"], "VH", "V", 3.57e-7, 0.02],
  ["Electromagnetism 4", "Ex: electron at 3.5·10⁶ m/s, 12 cm from a 2.7 A wire -> F = 2.5·10⁻¹⁸ N", { v: [3.5e6, "m/s"], Icur: [2.7, "A"], rB: [12, "cm"], q: [1, "e"] }, ["src_wire", "v_perp_B"], "FB", "N", 2.52e-18, 0.02],
];
console.log("Weekly exercises, Formula Finder (numbers and units as printed)");
for (const [wk, name, given, conds, target, unit, want, tol] of F) {
  test(wk + " " + name, () => { const v = finder(given, conds, target, unit); assert.ok(close(v, want, tol), "got " + v.map((x) => +x.toPrecision(4)).join(", ") + ", solution " + want); });
}

console.log("Weekly exercises, pV cycle");
test("Thermodynamics 4 P19: 1 mol monatomic at 0 °C, 1.00 atm, isobaric to 3 × V -> Q = 11.4 kJ", () => {
  // tripling V at constant p triples T
  const r = C.solve({ cvR: 1.5, n: 1, closed: false, states: [{ p: 101300, T: 273.15 }, { T: 3 * 273.15 }], legs: ["isobaric"] });
  assert.ok(Math.abs(r.legs[0].Q - 11355) < 0.01 * 11355, String(r.legs[0].Q));
  assert.ok(Math.abs(r.states[1].V - 3 * r.states[0].V) < 1e-9, "V should triple");
});
test("Thermodynamics 3 P42: isobaric 0.15 → 0.30 m³ at 1.0·10⁴ Pa -> W = 1500 J", () => {
  const r = C.solve({ cvR: 2.5, n: null, closed: false, states: [{ p: 1e4, V: 0.15 }, { V: 0.30 }], legs: ["isobaric"] });
  assert.ok(Math.abs(r.legs[0].W - 1500) < 1e-6, String(r.legs[0].W));
});

console.log("Weekly exercises, Vectors & Fields");
const Vv = require("./vectors.js");
test("Electromagnetism 1 Ex1: four charges in a square, field midway on the right side points up (D)", () => {
  const nq = 1e-9, r = Vv.superpose([{ type: "charge", x: 0, y: 1, q: nq }, { type: "charge", x: 1, y: 1, q: -nq }, { type: "charge", x: 0, y: 0, q: -nq }, { type: "charge", x: 1, y: 0, q: nq }], { x: 1, y: 0.5 });
  assert.ok(r.E[1] > 0 && Math.abs(r.E[0]) < 1e-9 * Math.abs(r.E[1]), String(r.E));
});
test("Electromagnetism 1 Ex2: electron, q₁ = 1 nC 1 cm away, q₂ = −9 nC 2 cm further on -> no field at the electron (F)", () => {
  const r = Vv.superpose([{ type: "charge", x: 0.01, y: 0, q: 1e-9 }, { type: "charge", x: 0.03, y: 0, q: -9e-9 }], { x: 0, y: 0 });
  const one = 8.988e9 * 1e-9 / 1e-4;
  assert.ok(Math.abs(r.E[0]) < 1e-9 * one && Math.abs(r.E[1]) < 1e-9 * one, String(r.E));
});
test("Electromagnetism 2 Ex5: +q, +q, −q triangle -> field midway between the + charges points to the − charge (D)", () => {
  const r = Vv.superpose([{ type: "charge", x: -1, y: 0, q: 1e-9 }, { type: "charge", x: 1, y: 0, q: 1e-9 }, { type: "charge", x: 0, y: Math.sqrt(3), q: -1e-9 }], { x: 0, y: 0 });
  assert.ok(r.E[1] > 0 && Math.abs(r.E[0]) < 1e-12, String(r.E));
});
test("Electromagnetism 4: electron moving along with the wire's current, right of the wire -> pushed away, to the right (B)", () => {
  const B = Vv.cross(Vv.DIRS["+y"], Vv.DIRS["+x"]); // current +y, electron on the +x side: B along −z
  const F = Vv.cross(Vv.DIRS["+y"], B).map((x) => -x); // q = −e, v along +y
  assert.deepStrictEqual(F.map((x) => Math.sign(x) + 0), [1, 0, 0]);
});

console.log("\n" + passed + " passed, " + failed + " failed");
process.exit(failed ? 1 : 0);
