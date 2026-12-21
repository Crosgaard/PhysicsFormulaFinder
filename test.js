// Run with:  node test.js
const assert = require("assert");
const data = require("./data.js");
const E = require("./engine.js");
const A = require("./algebra.js");
const U = require("./uncertainty.js");

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log("  ok   " + name); }
  catch (e) { failed++; console.log("  FAIL " + name + "\n       " + e.message); }
}

const model = E.buildModel(data);
const solve = (givens, conds) => E.solve(model, givens, conds || []);
const has = (r, id) => r.known.has(id);

console.log("Data integrity");
test("ids are unique", () => {
  const ids = [...data.variables, ...data.constants].map((v) => v.id);
  assert.strictEqual(new Set(ids).size, ids.length, "duplicate variable/constant id");
  const fids = data.formulas.map((f) => f.id);
  assert.strictEqual(new Set(fids).size, fids.length, "duplicate formula id");
  const cids = data.conditions.map((c) => c.id);
  assert.strictEqual(new Set(cids).size, cids.length, "duplicate condition id");
});
test("every unit is in the unit table", () => {
  for (const v of [...data.variables, ...data.constants]) assert.ok(data.units[v.unit], v.id + " has unknown unit " + v.unit);
});
test("every formula parses and only uses defined variables", () => {
  for (const f of model.formulas) for (const id of f.vars) assert.ok(model.vars.has(id), f.id + " uses undefined " + id);
});
test("every formula condition exists", () => {
  for (const f of model.formulas) for (const c of f.cond) assert.ok(model.conds.has(c), f.id + " uses undefined condition " + c);
});
test("every variable is used by at least one formula", () => {
  const used = new Set(model.formulas.flatMap((f) => f.vars));
  const unused = data.variables.filter((v) => !used.has(v.id)).map((v) => v.id);
  assert.deepStrictEqual(unused, []);
});
test("every condition is used by a formula, sets a variable or switches others off", () => {
  const used = new Set(model.formulas.flatMap((f) => f.cond));
  const unused = data.conditions.filter((c) => !used.has(c.id) && Object.keys(c.sets).length === 0 && !c.excl.length).map((c) => c.id);
  assert.deepStrictEqual(unused, []);
});
test("no two formulas are the exact same equation", () => {
  const seen = new Map();
  for (const f of data.formulas) {
    const key = f.eq.replace(/\s/g, "") + "|" + f.cond.slice().sort().join(",");
    assert.ok(!seen.has(key), f.id + " duplicates " + seen.get(key));
    seen.set(key, f.id);
  }
});

console.log("Units: both sides of every formula have the same SI units");
for (const f of model.formulas) {
  test(f.id + "  " + f.eq, () => E.checkUnits(model, f));
}

// every formula against all the others: random consistent worlds (tools/crosscheck.js). A formula with the right units
// but the wrong physics disagrees with the formulas around it. Thermal expansion (dV = beta*V1*dT) shares V1, dV, dT
// with the gas laws but is a different object, so those mixes are expected to clash.
test("formulas agree with each other in random worlds", () => {
  const { checked, bad } = require("./tools/crosscheck.js").crossCheck(20000);
  // known clashes that are not errors: thermal expansion vs gas laws (t3, t9, t11), a situation's filled-in value
  // over-constraining random givens (p3: y = 0), and the γ exponent amplifying the booklet's rounded k_B vs R/N_A (g19)
  const MIX = new Set(["t3", "t9", "t11", "p3", "g19"]);
  assert.deepStrictEqual([...bad.keys()].filter((id) => !MIX.has(id)), []);
  assert.ok(checked.size >= 110, "only " + checked.size + " formulas cross-checked");
});
console.log("Search");
test("Hall voltage straight from I, B, l, n, A", () => {
  const r = solve(["Icur", "B", "lH", "nc", "Ac"]);
  assert.ok(has(r, "VH"));
  assert.strictEqual(r.known.get("VH").formula, "B10");
  assert.strictEqual(r.known.get("VH").round, 1);
});
test("kinematics needs the constant-acceleration condition", () => {
  assert.ok(!has(solve(["v0", "a", "t"]), "v"));
  const r = solve(["v0", "a", "t"], ["const_acc"]);
  for (const id of ["v", "dx", "vavg", "dv"]) assert.ok(has(r, id), id);
  assert.ok(!has(r, "x"), "x needs x0");
});
test("dropped ball: speed from heights without mass (mass cancels)", () => {
  const conds = ["from_rest", "no_nc", "pe_gravity", "no_rotation"];
  const r = solve(["y0", "y"], conds);
  assert.ok(has(r, "v"));
  assert.strictEqual(r.known.get("v").formula, "e23");
  assert.ok(!has(r, "Ki"), "Ki needs m");
});
test("energy route with mass goes through K and U", () => {
  const r = solve(["m", "y0", "y"], ["from_rest", "no_nc", "pe_gravity", "no_rotation"]);
  for (const id of ["Ki", "Ui", "Uf", "Kf", "v", "p"]) assert.ok(has(r, id), id);
});
test("conditions that set values: starting from rest gives v0", () => {
  const r = solve([], ["from_rest"]);
  assert.strictEqual(r.known.get("v0").how, "condition");
});
test("isothermal compression chains through the ideal gas law", () => {
  const r = solve(["p1", "V1", "V2", "n"], ["isothermal"]);
  for (const id of ["p2", "T1", "T2", "Wgas", "Q", "dEint", "dS"]) assert.ok(has(r, id), id);
  assert.strictEqual(r.known.get("Wgas").round, 2, "W needs T1 first");
});
test("recursive chain: ideal heat pump from temperatures and power", () => {
  const r = solve(["Th", "Tc", "P", "t"], ["carnot"]);
  assert.strictEqual(r.known.get("KPC").round, 1);
  assert.strictEqual(r.known.get("Wc").round, 1);
  assert.strictEqual(r.known.get("KP").round, 2);
  assert.ok(has(r, "QH") && has(r, "QC"));
  const steps = E.derivation(r, "QH").map((s) => s.id);
  assert.strictEqual(steps[steps.length - 1], "QH");
  assert.ok(steps.includes("Wc"));
});
test("a real (non-ideal) device keeps its own COP apart from the Carnot COP", () => {
  const r = solve(["Th", "Tc", "Wc", "QC"]);
  assert.ok(has(r, "KR") && has(r, "KRC"));
  assert.strictEqual(r.known.get("KR").formula, "n4");
});
test("heating does not leak into latent heat", () => {
  const r = solve(["m", "c", "dT", "Lf"], ["no_phase"]);
  assert.ok(has(r, "Q"));
  const r2 = solve(["m", "c", "dT"], ["no_phase"]);
  assert.ok(!has(r2, "Lf"), "Lf must not be derived from a sensible-heat Q");
});
test("magnetic field source needs its geometry", () => {
  assert.ok(!has(solve(["Icur", "rB"]), "B"));
  assert.ok(has(solve(["Icur", "rB"], ["src_wire"]), "B"));
});
test("induced current from a changing flux", () => {
  const r = solve(["Nt", "dPhi", "t", "Rres"]);
  assert.ok(has(r, "emf"));
  assert.ok(has(r, "Icur"));
  assert.strictEqual(r.known.get("Icur").round, 2);
});
test("charged particle in B: radius from speed, then period", () => {
  const r = solve(["m", "v", "q", "B"], ["v_perp_B"]);
  for (const id of ["Rc", "omega", "Tp", "FB"].slice(0, 3)) assert.ok(has(r, id), id);
  assert.ok(has(r, "FB"), "perpendicular to B: F_B = |q|vB (sin 90° = 1)");
});
test("suggestions: what extra given unlocks the target", () => {
  const r = solve(["dx", "t"], ["const_acc"]);
  assert.ok(!has(r, "v"));
  const s = E.suggestions(model, r, "v");
  for (const id of ["a", "v0"]) assert.ok(s.vars.includes(id), id);
  assert.ok(s.conds.includes("from_rest"));
});
test("usable formulas include ones with nothing left to solve", () => {
  const r = solve(["v0", "a", "t"], ["const_acc"]);
  const ids = r.usable.map((f) => f.id);
  for (const id of ["k2", "k3b", "k4", "k5", "k1"]) assert.ok(ids.includes(id), id);
});
test("rendering produces HTML for every formula", () => {
  for (const f of model.formulas) assert.ok(E.formulaHTML(model, f).includes("="), f.id);
});


// ---------------- Past exam questions ----------------
// Each case: which quantities the exercise gives, which conditions hold, and what is asked.
// The finder must reach the asked quantity. (Pure concept / graph / free-body questions are left out.)
const EXAM = [
  ["Dec 2025 Q8: work done by the wind on a cyclist rolling uphill", ["m", "v0", "v", "y0", "y"], ["no_rotation", "pe_gravity"], "Wnc"],
  ["Dec 2025 Q10: time for a freezer to freeze 1 L of water from 20 °C", ["P", "KR", "c", "Lf", "dens", "Vs", "T1", "T2"], ["heat_and_melt", "fridge_sample"], "t"],
  ["Dec 2025 Q11: cabin pressure from the expanded snack bag", ["p1", "T1", "V1", "V2", "T2"], [], "p2"],
  ["Dec 2025 Q16: acceleration of a charged ball falling h in time t", ["dx", "t"], ["from_rest", "const_acc"], "a"],
  ["Dec 2025 Q16: speed of that ball after time t", ["dx", "t"], ["from_rest", "const_acc"], "v"],
  ["Dec 2025 Q23: induced current in a square loop with B(t) rising", ["sq", "dB", "t", "Rres", "thn"], ["square_loop", "single_loop", "uniform_B"], "Icur"],
  ["Dec 2024 Q8: spaceship docks with a space station", ["m1", "m2", "v1i"], ["obj2_rest", "momentum_cons", "perfectly_inelastic"], "vf"],
  ["Dec 2024 Q12: temperature of an ideal gas from n, p, V", ["n", "p1", "V1"], [], "T1"],
  ["Dec 2024 Q13: freezer COP (to compare with Carnot)", ["Wc", "QC", "Th", "Tc"], [], "KR"],
  ["Dec 2024 Q13: Carnot COP for the same temperatures", ["Wc", "QC", "Th", "Tc"], [], "KRC"],
  ["Dec 2024 Q15: heat added to a diatomic gas cooled at constant pressure", ["n", "p1", "T1", "V2"], ["diatomic", "isobaric"], "Q"],
  ["Dec 2024 Q17: fridge COP from heat pump COP", ["KP"], [], "KR"],
  ["Dec 2024 Q19: resistance of a round wire", ["rho", "Lw", "dwire"], ["round_wire"], "Rres"],
  ["Dec 2024 Q23: speed of a proton accelerated from rest through ΔV", ["q", "m", "DV"], ["from_rest", "no_nc", "no_rotation", "pe_electric"], "v"],
  ["Dec 2024 Q23: B-field for the proton to go straight between charged plates", ["q", "m", "DV", "sigc"], ["from_rest", "no_nc", "no_rotation", "pe_electric", "two_planes", "velocity_selector"], "B"],
  ["Jun 2025: curling stone sliding to a stop, coefficient of kinetic friction", ["v0", "dx", "m"], ["const_acc", "ends_at_rest", "flat_surface", "surface_only", "friction_only_force"], "muk"],
  ["Jun 2025: two blocks pushed apart by a spring, speed of block A", ["m1", "m2", "v2f"], ["both_rest", "momentum_cons"], "v1f"],
  ["Jun 2025: time to heat 2.3 L of water on a 1.5 kW stove", ["dens", "Vs", "c", "T1", "T2", "P"], ["no_phase", "heat_from_power"], "t"],
  ["Jun 2025: heat conducted through the base of a pot per second", ["Ds", "kc", "dth", "Th", "Tc"], ["circular_surface"], "Pcond"],
  ["Jun 2025: temperature in a ball compressed adiabatically by 10 %", ["T1", "V1", "V2"], ["diatomic", "adiabatic"], "T2"],
  ["Jun 2025: actual efficiency of a device given Q_h and W", ["Th", "Tc", "QH", "Wc"], [], "eta"],
  ["Jun 2025: Carnot efficiency for the same device", ["Th", "Tc", "QH", "Wc"], [], "etaC"],
  ["Jun 2025: electric force on a charge above a charged floor", ["q", "sigc"], ["e_plane"], "FE"],
  ["Jun 2026 Q: velocity of box 2 after a collision", ["m1", "m2", "v1i", "v2i", "v1f"], ["momentum_cons"], "v2f"],
  ["Jun 2026 Q: times when a toy rocket has a given speed", ["v0", "v"], ["free_fall", "const_acc"], "t"],
  ["Jun 2026 Q: how far below the aim a horizontally shot arrow hits", ["dx", "v0"], ["projectile", "horizontal_launch"], "dy"],
  ["Jun 2026 Q: cyclist at 300 W against air drag, time for 10 km", ["P", "rhof", "CD", "Ad", "dx"], ["drag_only", "const_vel"], "t"],
  // Theme weeks
  ["Spring wk 13 Task 1: volumetric energy density of a flywheel from σ_max", ["sig"], ["thin_hoop"], "ev"],
  ["Spring wk 13 Task 2: gravimetric energy density", ["sig", "dens"], ["thin_hoop"], "em"],
  ["Spring wk 13 Task 3: energy in a 1 t steel flywheel", ["sig", "dens", "m"], ["thin_hoop"], "Kf"],
  ["Spring wk 13 Task 3: energy of 1 t lifted 1 km", ["m", "y0", "y"], ["pe_gravity"], "Uf"],
  ["Spring wk 13 Task 4: rim speed when σ = σ_max", ["sig", "dens"], ["thin_hoop"], "v"],
  ["Spring wk 13: max spin rate of a ring flywheel of radius R", ["sig", "dens", "Rc"], ["thin_hoop"], "omega"],
  ["Fall wk 12 Ex 1: peak emf of a generator coil", ["Nt", "B", "Rl", "omega"], ["circular_loop", "rotating_coil"], "emf0"],
  ["Fall wk 12 Ex 1: current through R₀ at time t", ["Nt", "B", "Rl", "omega", "t", "Rres"], ["circular_loop", "rotating_coil"], "Icur"],
  ["Fall wk 12 Ex 1d: braking torque on the coil at time t", ["Nt", "B", "Rl", "omega", "t", "Rres"], ["circular_loop", "rotating_coil"], "tau"],
  ["Fall wk 12 Ex 2a: emf in the bicycle-light coil", ["Nt", "Rl", "dB", "dx", "v", "thn"], ["circular_loop", "uniform_B", "const_vel"], "emf"],
  ["Fall wk 12 Ex 2b: minimum wire diameter for the coil", ["Rres", "rho", "Nt", "Rl"], ["coil_wire", "round_wire"], "dwire"],
  ["Fall wk 12: induced E-field around a changing flux", ["dPhi", "t", "re"], ["single_loop", "induced_E_circle"], "E"],
  ["Fall wk 12: electric motor power from torque and spin", ["Nt", "Icur", "Al", "B", "thn", "omega"], [], "P"],
];

console.log("Past exam questions");
for (const [name, givens, conds, target] of EXAM) {
  test(name, () => {
    const r = solve(givens, conds);
    assert.ok(has(r, target), "cannot reach " + target);
    const steps = E.derivation(r, target);
    for (const s of steps) for (const u of s.uses) assert.ok(r.known.has(u));
  });
}
test("curling stone without the mass: the finder points to m (it cancels)", () => {
  const r = solve(["v0", "dx"], ["const_acc", "ends_at_rest", "flat_surface", "surface_only", "friction_only_force"]);
  assert.ok(!has(r, "muk"));
  assert.ok(E.suggestions(model, r, "muk").vars.includes("m"));
});


console.log("General formulas (every exam case must give at least one numerically verified formula)");
for (const [name, givens, conds, target] of EXAM) {
  test("general: " + name, () => {
    const res = A.generalFormula(model, solve(givens, conds), target);
    assert.ok(res.variants.length >= 1, "no verified general formula");
  });
}
const valueOf = (givens, conds, target, vals) => {
  const res = A.generalFormula(model, solve(givens, conds), target);
  const consts = {}; for (const c of data.constants) consts[c.id] = c.value;
  return res.variants.map((v) => E.evaluate(v.ast, Object.assign(consts, vals)));
};
const near = (a, b, tol) => Math.abs(a - b) <= (tol || 1e-6) * Math.max(Math.abs(a), Math.abs(b));
test("freezer (Dec 2025 Q10): 1 L water from 20 °C, P = 150 W, K_R = 2.5 -> 1114 s", () => {
  const v = valueOf(["P", "KR", "c", "Lf", "dens", "Vs", "T1", "T2"], ["heat_and_melt", "fridge_sample"], "t",
    { P: 150, KR: 2.5, c: 4186, Lf: 334000, dens: 1000, Vs: 0.001, T1: 293.15, T2: 273.15 });
  assert.ok(v.some((x) => near(x, (1 * 4186 * 20 + 334000) / 2.5 / 150)), "got " + v);
});
test("dropped from a plane: L = v·√(2h/g)", () => {
  const v = valueOf(["dy", "v0"], ["projectile", "horizontal_launch"], "dx", { dy: -100, v0: 50 });
  assert.ok(v.some((x) => near(x, 50 * Math.sqrt(2 * 100 / 9.82))), "got " + v);
});
test("cabin pressure: p2 = p1·V1·T2/(T1·V2)", () => {
  const v = valueOf(["p1", "T1", "V1", "V2", "T2"], [], "p2", { p1: 101325, T1: 283.15, V1: 250, V2: 350, T2: 295.15 });
  assert.ok(near(v[0], 101325 * 250 * 295.15 / (283.15 * 350)));
});
test("proton through 200 V: v = √(2eΔV/m)", () => {
  const v = valueOf(["q", "m", "DV"], ["from_rest", "no_nc", "no_rotation", "pe_electric"], "v", { q: 1.602e-19, m: 1.67e-27, DV: -200 });
  assert.ok(v.some((x) => near(x, Math.sqrt(2 * 1.602e-19 * 200 / 1.67e-27))), "got " + v);
});
test("rocket: times with speed 10 m/s from v0 = 20 m/s", () => {
  const up = valueOf(["v0", "v"], ["free_fall", "const_acc"], "t", { v0: 20, v: 10 });
  const down = valueOf(["v0", "v"], ["free_fall", "const_acc"], "t", { v0: 20, v: -10 });
  assert.ok(near(up[0], 10 / 9.82) && near(down[0], 30 / 9.82));
});
test("general formula renders without errors", () => {
  const res = A.generalFormula(model, solve(["dy", "v0"], ["projectile", "horizontal_launch"]), "dx");
  for (const v of res.variants) assert.ok(E.render(v.ast, model.sym).length > 0);
});
test("SymPy code runs and agrees (skipped if python/sympy missing)", () => {
  const cp = require("child_process");
  const chk = cp.spawnSync("python3", ["-c", "import sympy"]);
  if (chk.status !== 0) return;
  const r = solve(["p1", "T1", "V1", "V2", "T2"], []);
  const code = A.sympyCode(model, r, "p2");
  const out = cp.spawnSync("python3", ["-c", code], { encoding: "utf8" });
  assert.strictEqual(out.status, 0, out.stderr);
  const expr = out.stdout.trim().split("\n")[0].replace(/\*\*/g, "^");
  const got = E.evaluate(E.parseExpression(expr), { p1: 2, T1: 3, V1: 5, V2: 7, T2: 11, Rgas: 8.314 });
  assert.ok(near(got, 2 * 5 * 11 / (3 * 7)), "sympy said " + expr);
});

console.log("Uncertainty");
test("Dec 2025 Q4: R = ρl/A with 1 %, 2 %, 2 % independent -> 3 %", () => {
  const r = U.propagate("rho*l/A", { rho: { rel: 0.01 }, l: { rel: 0.02 }, A: { rel: 0.02 } }, "independent");
  assert.ok(near(r.rel, 0.03, 1e-6), "got " + r.rel);
});
test("dependent uncertainties add linearly: 1 % + 2 % + 2 % = 5 %", () => {
  const r = U.propagate("rho*l/A", { rho: { rel: 0.01 }, l: { rel: 0.02 }, A: { rel: 0.02 } }, "dependent");
  assert.ok(near(r.rel, 0.05, 1e-6));
});
test("Dec 2024 Q2: mean speed (L/t1 + L/t2)/2 with L = 10.00 ± 0.10 m -> ± 0.035 m/s", () => {
  const r = U.propagate("(L/t1 + L/t2)/2", { L: { value: 10, abs: 0.1 }, t1: { value: 2 }, t2: { value: 5 } }, "independent");
  assert.ok(near(r.value, 3.5) && near(r.delta, 0.035, 1e-6), r.value + " ± " + r.delta);
});
test("sum rule: δ(x+y) = √(δx² + δy²)", () => {
  const r = U.propagate("x + y", { x: { value: 3, abs: 0.3 }, y: { value: 4, abs: 0.4 } }, "independent");
  assert.ok(near(r.delta, 0.5, 1e-6));
});
test("power: δ(x²)/x² = 2·δx/x", () => {
  const r = U.propagate("x^2", { x: { value: 7, rel: 0.01 } }, "independent");
  assert.ok(near(r.rel, 0.02, 1e-6));
});
test("Jun 2025: new sample 20.6 g vs 20.1, 20.2, 20.5, 19.8 g -> std score 1.56, consistent", () => {
  const st = U.stats(U.parseSeries("20.1 20.2 20.5 19.8"));
  assert.ok(near(st.mean, 20.15) && near(st.sd, Math.sqrt(0.25 / 3)) && near(st.sdom, Math.sqrt(0.25 / 3) / 2));
  const z = U.stdScore(20.6, st.mean, st.sd);
  assert.ok(near(z, 0.45 / Math.sqrt(0.25 / 3), 1e-9) && U.verdict(z).startsWith("consistent"));
});

console.log("Numbers and units, as written in the exams (closest option must be the right answer)");
const Un = require("./units.js");
function examNumber(given, conds, target, outUnit) {
  const si = {};
  for (const [id, [x, u]] of Object.entries(given)) si[id] = Un.toSI(x, u, model.vars.get(id).unit, data.units, Un.isAbsTemp(model.vars.get(id)));
  const r = solve(Object.keys(given), conds);
  const nv = A.numericValues(model, r, si).get(target);
  assert.ok(nv && nv.vals.length, "no number for " + target);
  const tv = model.vars.get(target);
  return nv.vals.map((x) => Un.fromSI(x, outUnit, tv.unit, data.units, Un.isAbsTemp(tv)));
}
function closest(vals, options) {
  // options: {A: 0.51, ...}; returns the letter nearest to any computed value
  let best = null, bd = Infinity;
  for (const v of vals) for (const [k, o] of Object.entries(options)) { const d = Math.abs(v - o) / Math.abs(o); if (d < bd) { bd = d; best = k; } }
  assert.ok(bd < 0.02, "nearest option is " + (bd * 100).toFixed(1) + " % off: " + vals);
  return best;
}
const EXAM_NUM = [
  ["Dec 2025 Q8: wind's work on the cyclist (45 → 30 km/h, 5.00 m up)", { m: [70.0, "kg"], v0: [45.0, "km/h"], v: [30.0, "km/h"], y0: [0, "m"], y: [5.00, "m"] }, ["no_rotation", "pe_gravity"], "Wnc", "J", { A: 399, B: -399, C: 2340, D: -2340, E: 3440, F: -3440, G: 6480, H: -6480 }, "A"],
  ["Dec 2025 Q10: freezer, 1.00 L water from 20.0 °C (minutes)", { P: [150, "W"], KR: [2.50, ""], c: [4.186, "kJ/(kg·K)"], Lf: [334, "kJ/kg"], dens: [1.00, "kg/L"], Vs: [1.00, "L"], T1: [20.0, "°C"], T2: [0, "°C"] }, ["heat_and_melt", "fridge_sample"], "t", "min", { A: 14.8, B: 22.3, C: 18.6, D: 9.5, E: 30.3, F: 15.1, G: 46.4, H: 3.7 }, "C"],
  ["Dec 2025 Q11: cabin pressure (atm, mL, °C)", { p1: [1.0, "atm"], T1: [10, "°C"], V1: [250, "mL"], V2: [350, "mL"], T2: [22, "°C"] }, [], "p2", "atm", { A: 0.51, B: 0.63, C: 0.74, D: 0.81, E: 0.92, F: 1.13, G: 1.33, H: 1.57 }, "C"],
  ["Dec 2025 Q16: ball falls 20 cm in 0.65 s: acceleration", { dx: [20, "cm"], t: [0.65, "s"] }, ["from_rest", "const_acc"], "a", "m/s^2", { A: 0.47, B: 0.95, C: 1.3, D: 1.9 }, "B"],
  ["Dec 2025 Q16: final speed", { dx: [20, "cm"], t: [0.65, "s"] }, ["from_rest", "const_acc"], "v", "m/s", { E: 0.17, F: 0.38, G: 0.51, H: 0.62 }, "H"],
  ["Dec 2024 Q8: docking at 10 km/h (km/h)", { m1: [7500, "kg"], m2: [30000, "kg"], v1i: [10, "km/h"] }, ["obj2_rest", "momentum_cons", "perfectly_inelastic"], "vf", "km/h", { A: 5, B: 10, C: 15, D: 1, E: 2, F: 2.5 }, "E"],
  ["Dec 2024 Q12: T from 0.0200 mol, 1.35 atm, 3.20 L", { n: [0.0200, "mol"], p1: [1.35, "atm"], V1: [3.20, "L"] }, [], "T1", "K", { A: 2633, B: 26.0, C: 168.8, D: 1392, E: 240.4, F: 494.7, G: 4119, H: 3477 }, "A"],
  ["Dec 2024 Q15: heat to a diatomic gas cooled at constant p (kJ)", { n: [0.78, "mol"], p1: [1.5e3, "Pa"], T1: [74, "°C"], V2: [0.85, "m³"] }, ["diatomic", "isobaric"], "Q", "kJ", { A: 1.9, B: 2.8, C: -3.9, D: -3.4, E: -2.1, F: 4.4, G: 2.6, H: -1.5 }, "D"],
  ["Dec 2024 Q23: B for the proton to go straight", { q: [1, "e"], m: [1.67e-27, "kg"], DV: [-200, "V"], sigc: [1.00e-6, "C/m²"] }, ["from_rest", "no_nc", "no_rotation", "pe_electric", "two_planes", "velocity_selector"], "B", "T", { A: 0.153, B: 0.288, C: 0.408, D: 0.577, E: 0.815, F: 0.974 }, "D"],
  ["Jun 2025 Q14: boil 2.3 L from 15 °C on 1.5 kW (minutes)", { dens: [1, "kg/L"], Vs: [2.3, "L"], c: [4190, "J/(kg·K)"], T1: [15, "°C"], T2: [100, "°C"], P: [1.5, "kW"] }, ["no_phase", "heat_from_power"], "t", "min", { A: 7.1, B: 4.3, C: 5.2, D: 11.3, E: 0.13, F: 3.9, G: 9.1, H: 6.4, I: 14.7 }, "G"],
  ["Jun 2025 Q15: heat through a 2.00 cm steel base, 10 cm hob", { Ds: [10, "cm"], kc: [50.2, "W/(m·K)"], dth: [2.00, "cm"], Th: [150, "°C"], Tc: [25, "°C"] }, ["circular_surface"], "Pcond", "W", { A: 3523, B: 2464, C: 9857, D: 314.5, E: 98.57, F: 1121, G: 5499, H: 2286 }, "B"],
  ["Jun 2025 Q18: ball compressed adiabatically by 10 % from 20.0 °C (°C)", { T1: [20.0, "°C"], V1: [1, "L"], V2: [0.9, "L"] }, ["diatomic", "adiabatic"], "T2", "°C", { A: 20.9, B: 35.8, C: 20.0, D: 15.8, E: 32.6, F: 23.2, G: 45.4, H: 12.3 }, "E"],
  ["Jun 2026 Q9: cyclist at 300 W, ½ρC_DA = 0.15 kg/m, 10 km (minutes)", { P: [300, "W"], rhof: [1, "kg/m³"], CD: [1, ""], Ad: [0.3, "m²"], dx: [10, "km"] }, ["drag_only", "const_vel"], "t", "min", { A: 10, B: 11, C: 12, D: 13, E: 14, F: 15, G: 16, H: 17 }, "D"],
];
for (const [name, given, conds, target, unit, options, ans] of EXAM_NUM) {
  test(name + " -> " + ans, () => {
    const vals = examNumber(given, conds, target, unit);
    assert.strictEqual(closest(vals, options), ans, "values " + vals);
  });
}
test("units: wrong unit for a quantity is refused", () => {
  assert.throws(() => Un.toSI(5, "kg", "m", data.units, false));
  assert.throws(() => Un.toSI(50, "Hz", "rad/s", data.units, false));
  assert.ok(near(Un.toSI(20, "°C", "K", data.units, false), 20) && near(Un.toSI(20, "°C", "K", data.units, true), 293.15));
  assert.ok(near(Un.toSI(3000, "rpm", "rad/s", data.units, false), 100 * Math.PI) && near(Un.toSI(1, "kWh", "J", data.units, false), 3.6e6));
});

console.log("Guards from the independent review (each one was a silent wrong answer or a missing number)");
const C0 = require("./cycle.js");
const one = (given, conds, target, unit) => { const v = examNumber(given, conds, target, unit); assert.strictEqual(v.length, 1, "expected one value, got " + v); return v[0]; };
test("projectile: Δx = v₀cos α·t even if 'constant acceleration' and 'free fall' are also ticked (17.32 m, not 15.09 m)", () => {
  const x = one({ v0: [20, "m/s"], alpha0: [30, "°"], t: [1, "s"] }, ["projectile", "const_acc", "free_fall"], "dx", "m");
  assert.ok(near(x, 20 * Math.cos(Math.PI / 6), 1e-9), String(x));
});
test("projectile switches off the 1D formulas: no bogus speed v from v = v₀ + at", () => {
  const r = solve(["v0", "alpha0", "t"], ["projectile", "const_acc", "free_fall"]);
  assert.ok(!r.known.has("v"), "v should not be found from the 1D formula");
});
test("Dec 2025 Q10 freezer stays C (18.6 min) even if 'heat supplied at constant power' is also ticked", () => {
  const vals = examNumber({ P: [150, "W"], KR: [2.50, ""], c: [4.186, "kJ/(kg·K)"], Lf: [334, "kJ/kg"], dens: [1.00, "kg/L"], Vs: [1.00, "L"], T1: [20.0, "°C"], T2: [0, "°C"] }, ["heat_and_melt", "fridge_sample", "heat_from_power"], "t", "min");
  assert.ok(vals.every((v) => near(v, 18.6, 0.01)), String(vals));
});
test("induced E-field inside the changing field: E = (r/2)·ΔB/Δt (r = 1 cm, 0.5 T in 0.1 s -> 0.025 V/m)", () => {
  assert.ok(near(one({ re: [1, "cm"], dB: [0.5, "T"], t: [0.1, "s"] }, ["induced_E_circle", "induced_E_inside"], "E", "N/C"), 0.025, 1e-9));
});
test("induced E-field outside: E·2πr = ΔΦ/Δt, and a coil's N does NOT enter (0.020 V/m, not 4 V/m)", () => {
  assert.ok(near(one({ dPhi: [0.5 * Math.PI * 0.02 ** 2, "Wb"], re: [5, "cm"], t: [0.1, "s"], Nt: [200, ""] }, ["induced_E_circle"], "E", "N/C"), 0.020, 1e-9));
});
test("Dec 2025 Q23 numerically: 10 cm square loop, B up 1.26 T in 1 s, R = 35 mΩ -> I = 360 mA", () => {
  assert.ok(near(one({ sq: [10, "cm"], dB: [1.26, "T"], t: [1, "s"], Rres: [35, "mΩ"], thn: [0, "rad"] }, ["square_loop", "single_loop", "uniform_B"], "Icur", "mA"), 360, 1e-9));
});
test("entropy: isothermal, 560 J of work done ON the gas at 20 °C -> ΔS = −1.91 J/K (Exam training Q14)", () => {
  assert.ok(near(one({ T1: [20, "°C"], Wgas: [-560, "J"] }, ["isothermal"], "dS", "J/K"), -560 / 293.15, 1e-9));
});
test("entropy: 1 kg water heated 20 → 80 °C -> ΔS = mc·ln(T₂/T₁) = 779.5 J/K", () => {
  assert.ok(near(one({ m: [1, "kg"], c: [4186, "J/(kg·K)"], T1: [20, "°C"], T2: [80, "°C"] }, ["no_phase"], "dS", "J/K"), 4186 * Math.log(353.15 / 293.15), 1e-9));
});
test("entropy: 1 kg ice melting at 0 °C -> ΔS = mL_f/T = 1223 J/K", () => {
  assert.ok(near(one({ m: [1, "kg"], Lf: [334, "kJ/kg"], T1: [0, "°C"] }, ["melting"], "dS", "J/K"), 334000 / 273.15, 1e-9));
});
test("entropy: ideal gas, any process (1 mol, 300 K, V doubles at constant T) -> nR ln 2 = 5.763 J/K", () => {
  assert.ok(near(one({ n: [1, "mol"], T1: [300, "K"], T2: [300, "K"], V1: [1, "L"], V2: [2, "L"] }, ["monatomic"], "dS", "J/K"), 8.314 * Math.log(2), 1e-3));
});
test("pV cycle ΔS column: isothermal doubling, n = 1 -> 5.763 J/K", () => {
  const r = C0.solve({ cvR: 1.5, n: 1, closed: false, states: [{ V: 1, T: 300 }, { V: 2 }], legs: ["isothermal"] });
  assert.ok(near(r.legs[0].dS, C0.R * Math.log(2), 1e-9), String(r.legs[0].dS));
});
test("heat + melting label says ONE phase is heated (ice −10 °C → water 20 °C needs two steps)", () => {
  assert.ok(/ONE phase/.test(data.conditions.find((c) => c.id === "heat_and_melt").label));
});
console.log("pV cycle calculator");
const C = require("./cycle.js");
test("May 2017 Q14: diatomic, isobaric to 2V₁ then straight line to (3V₁, 2p₁): W = 5/2 p₁V₁, T = 2 and 6 p₁V₁/nR, Q_isobaric = 7/2 p₁V₁", () => {
  const r = C.solve({ cvR: 2.5, n: 1 / C.R, closed: false, states: [{ p: 1, V: 1 }, { V: 2 }, { p: 2, V: 3 }], legs: ["isobaric", "linear"] });
  assert.ok(near(r.tot.W, 2.5) && near(r.states[1].T, 2) && near(r.states[2].T, 6) && near(r.legs[0].Q, 3.5), JSON.stringify(r.tot));
});
test("Jun 2025 Q18: air compressed adiabatically by 10 % from 20.0 °C -> 32.6 °C", () => {
  const r = C.solve({ cvR: 2.5, n: null, closed: false, states: [{ V: 1, T: 293.15 }, { V: 0.9 }], legs: ["adiabatic"] });
  assert.ok(near(r.states[1].T - 273.15, 32.6, 1e-3), String(r.states[1].T));
});
test("Dec 2025 Q13: expansion gives ΔU > 0 (isobaric), = 0 (isothermal), < 0 (adiabatic)", () => {
  const dU = (t) => C.solve({ cvR: 1.5, n: null, closed: false, states: [{ p: 1, V: 1 }, { V: 2 }], legs: [t] }).legs[0].dU;
  assert.ok(dU("isobaric") > 0 && dU("isothermal") === 0 && dU("adiabatic") < 0);
});
test("Carnot cycle from 600 K to 300 K: e = 0.5, ΔU over the cycle = 0", () => {
  const r = C.solve({ cvR: 1.5, n: 1, closed: true, states: [{ p: 4e5, T: 600 }, { V: 0.02 }, { T: 300 }, {}], legs: ["isothermal", "adiabatic", "isothermal", "adiabatic"] });
  assert.ok(near(r.tot.e, 0.5, 1e-9) && Math.abs(r.tot.dU) < 1e-6 && near(r.tot.eC, 0.5));
});
test("counter-clockwise rectangle is a refrigerator, K_P = K_R + 1", () => {
  const r = C.solve({ cvR: 1.5, n: null, closed: true, states: [{ p: 1, V: 1 }, { V: 2 }, { p: 2 }, {}], legs: ["isobaric", "isochoric", "isobaric", "isochoric"] });
  assert.ok(r.tot.W < 0 && near(r.tot.KP, r.tot.KR + 1, 1e-9), JSON.stringify(r.tot));
});

console.log("Directions and superposition");
const Vv = require("./vectors.js");
test("Dec 2025 Q23: B into the page and increasing -> counter-clockwise current", () => {
  assert.strictEqual(Vv.lenz("+z", "-z", true).sense, "counter-clockwise");
  assert.strictEqual(Vv.lenz("+z", "-z", false).sense, "clockwise");
});
test("Jun 2025 Q23: electron moving against the current is pulled toward the wire", () => {
  const B = Vv.cross(Vv.DIRS["+y"], Vv.DIRS["+x"]); // wire along +y, electron on the +x side
  const F = Vv.cross(Vv.DIRS["-y"], B).map((x) => -x); // q = −e, v along −y
  assert.deepStrictEqual(F.map((x) => Math.sign(x) + 0), [-1, 0, 0]);
});
test("proton moving right in B into the page is pushed up (F = qv×B)", () => {
  assert.deepStrictEqual(Vv.cross(Vv.DIRS["+x"], Vv.DIRS["-z"]).map((x) => x + 0), [0, 1, 0]);
});
test("one wire: |B| = μ₀I/(2πr), circling counter-clockwise for current out of the page", () => {
  const r = Vv.superpose([{ type: "wire", x: 0, y: 0, I: 5 }], { x: 0.1, y: 0 });
  assert.ok(near(r.B[1], 1.257e-6 * 5 / (2 * Math.PI * 0.1)) && Math.abs(r.B[0]) < 1e-15);
});
test("+q and −q a distance d apart: E at the midpoint = 2·k·q/(d/2)², toward −q", () => {
  const r = Vv.superpose([{ type: "charge", x: 0, y: 0, q: 1e-9 }, { type: "charge", x: 0.2, y: 0, q: -1e-9 }], { x: 0.1, y: 0 });
  assert.ok(near(r.E[0], 2 * 8.988e9 * 1e-9 / 0.01) && Math.abs(r.V) < 1e-9);
});

console.log("Phases, two objects and setups");
const Mo = require("./motion.js");
const motionVal = (data, given, zeros, values, id, pick) => {
  const r = Mo.run(Mo.mkData(data.vars, data.eqs, zeros), given, zeros, values);
  const row = r.rows.find((x) => x.id === id);
  assert.ok(row && row.variants.length, "no checked formula for " + id);
  return pick ? row.values.find(pick) : row.values[0];
};
test("braking car: from rest with a, brake with 2a to rest, total time T -> X = aT²/3", () => {
  const x = motionVal(Mo.phaseData(2, "a2 = -2*a1"), ["a1", "T"], ["v0", "v2"], { a1: 1.7, T: 4 }, "X");
  assert.ok(near(x, 1.7 * 16 / 3), String(x));
});
test("Dec 2025 Q2: 1.00 m/s² for 1.00 s, then 0.500 m/s² for 1.00 s, from rest -> 1.75 m", () => {
  assert.ok(near(motionVal(Mo.phaseData(2, ""), ["a1", "t1", "a2", "t2"], ["v0"], { a1: 1, t1: 1, a2: 0.5, t2: 1 }, "X"), 1.75));
});
test("Jun 2026 Q2: bicycle at 6.00 m/s, motorcycle from rest at 0.500 m/s² -> they meet at t = 24 s", () => {
  assert.ok(near(motionVal(Mo.twoData(true, ""), ["v0A", "aB"], ["x0A", "x0B", "aA", "v0B"], { v0A: 6, aB: 0.5 }, "t", (v) => v > 0), 24));
});
test("Jun 2025 Q4: stone thrown up at 50 m/s, ball dropped from 100 m (same acceleration) -> meet at 80.4 m after 2.00 s (I)", () => {
  const d = Mo.twoData(true, ""), z = ["x0A", "v0B"], v = { v0A: 50, x0B: 100, aA: -9.82, aB: -9.82 };
  const r = Mo.run(Mo.mkData(d.vars, d.eqs, z), ["v0A", "x0B", "aA", "aB"], z, v);
  const vals = (id) => r.rows.find((x) => x.id === id).values.filter((x) => x !== null);
  assert.deepStrictEqual(vals("t").map((x) => +x.toFixed(6)), [2]);
  assert.deepStrictEqual(vals("xA").map((x) => +x.toFixed(3)), [80.36]);
});
const g = 9.82, rad = Math.PI / 180;
const SETUP_CHECKS = [
  ["incl_down", { m: 2, th: 30 * rad, muk: 0.2 }, "a", g * (Math.sin(30 * rad) - 0.2 * Math.cos(30 * rad))],
  ["incl_up", { m: 2, th: 30 * rad, muk: 0.2 }, "a", g * (Math.sin(30 * rad) + 0.2 * Math.cos(30 * rad))],
  ["incl_static", { m: 2, th: 25 * rad }, "mus", Math.tan(25 * rad)],
  ["atwood", { m1: 1, m2: 3 }, "a", (2 / 4) * g],
  ["atwood", { m1: 1, m2: 3 }, "Ts", (2 * 1 * 3 / 4) * g],
  ["atwood_I", { m1: 1, m2: 3, Ip: 0.02, Rp: 0.1 }, "a", (2 * g) / (4 + 0.02 / 0.01)],
  ["table", { m1: 2, m2: 1, muk: 0.25 }, "a", ((1 - 0.25 * 2) * g) / 3],
  ["flat_curve", { m: 1000, r: 50, mus: 0.8 }, "v", Math.sqrt(0.8 * g * 50)],
  ["bank0", { m: 1000, th: 20 * rad, r: 80 }, "v", Math.sqrt(g * 80 * Math.tan(20 * rad))],
  ["bank_max", { m: 1000, th: 20 * rad, r: 80, mus: 0.3 }, "v", Math.sqrt(g * 80 * (Math.sin(20 * rad) + 0.3 * Math.cos(20 * rad)) / (Math.cos(20 * rad) - 0.3 * Math.sin(20 * rad)))],
  ["bank_min", { m: 1000, th: 20 * rad, r: 80, mus: 0.1 }, "v", Math.sqrt(g * 80 * (Math.sin(20 * rad) - 0.1 * Math.cos(20 * rad)) / (Math.cos(20 * rad) + 0.1 * Math.sin(20 * rad)))],
  ["loop_top", { m: 0.5, r: 1, v: 5 }, "N", 0.5 * (25 - g)],
  ["loop_bottom", { m: 0.5, r: 1, v: 5 }, "N", 0.5 * (25 + g)],
  ["conical", { m: 0.2, Ls: 1, th: 30 * rad }, "Tp", 2 * Math.PI * Math.sqrt(Math.cos(30 * rad) / g)],
  ["rolling", { m: 2, th: 30 * rad, c: 0.4, R: 0.1 }, "a", (g * 0.5) / 1.4],
  ["rolling_E", { m: 2, h: 1, c: 0.5, R: 0.1 }, "v", Math.sqrt((2 * g * 1) / 1.5)],
  ["elevator", { m: 70, a: 1.5 }, "N", 70 * (g + 1.5)],
  ["elastic", { m1: 1, m2: 3, v1: 4, v2: 0 }, "u1", -2],
  ["elastic", { m1: 1, m2: 3, v1: 4, v2: 0 }, "u2", 2],
  ["inelastic", { m1: 1, m2: 3, v1: 4, v2: 0 }, "dK", -0.5 * 1 * 3 / 4 * 16],
  ["ballistic", { m1: 0.01, m2: 2, h: 0.1 }, "v1", (2.01 / 0.01) * Math.sqrt(2 * g * 0.1)],
];
for (const [id, vals, target, want] of SETUP_CHECKS) {
  test(`setup ${id}: ${target} matches the textbook result`, () => {
    const s = Mo.SETUPS.find((x) => x.id === id);
    const got = motionVal({ vars: s.vars, eqs: s.eqs }, s.given, [], vals, target, (v) => v > 0 || want < 0);
    assert.ok(near(got, want, 1e-9), got + " vs " + want);
  });
}

// sliding inclines with distance / speed / heat, and the drag top speed (givens = the values passed, zeros listed)
const rad30 = Math.PI / 6, aDown = g * (Math.sin(rad30) - 0.2 * Math.cos(rad30)), aUp = g * (Math.sin(rad30) + 0.2 * Math.cos(rad30));
for (const [id, vals, zeros, target, want] of [
  ["incl_down", { m: 2, th: rad30, muk: 0.2, L: 5 }, ["v0"], "v", Math.sqrt(2 * aDown * 5)],
  ["incl_down", { m: 2, th: rad30, muk: 0.2, L: 5 }, ["v0"], "Eth", 0.2 * 2 * g * Math.cos(rad30) * 5],
  ["incl_down", { m: 2, th: rad30, muk: 0.2, L: 5 }, ["v0"], "h", 2.5],
  ["incl_up", { m: 2, th: rad30, muk: 0.2, v0: 6 }, ["v"], "L", 36 / (2 * aUp)],
  ["incl_drag", { m: 80, th: rad30, muk: 0.05, rho: 1.2, CD: 0.8, A: 0.5 }, [], "v", Math.sqrt((80 * g * (Math.sin(rad30) - 0.05 * Math.cos(rad30))) / (0.5 * 1.2 * 0.8 * 0.5))],
]) test(`setup ${id}: ${target} from ${Object.keys(vals).join(", ")}`, () => {
  const s = Mo.SETUPS.find((x) => x.id === id);
  assert.ok(near(motionVal({ vars: s.vars, eqs: s.eqs }, Object.keys(vals), zeros, vals, target, (v) => v > 0), want, 1e-9));
});

console.log("Past exams");
const X = require("./exams.js");
test("past exams: at least 140 questions, answer keys attached", () => {
  assert.ok(X.length >= 140);
  assert.strictEqual(X.find((x) => x.exam === "Dec 2025" && x.q === 10).answer, "C");
  assert.strictEqual(X.find((x) => x.exam === "Dec 2024" && x.q === 3).answer, "D,H");
  assert.strictEqual(X.find((x) => x.exam.startsWith("Aug 2017") && x.q === 3).answer, "D");
});

console.log("Graph reader (reference: numpy.trapezoid / numpy.diff)");
const GR = require("./graph.js");
const gnear = (a, b) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), a + " != " + b);
test("v(t): slopes, displacement, distance", () => {
  const r = GR.analyse("vt", GR.parse("0 0\n2 4\n5 4\n7 0\n8 -2"));
  assert.deepStrictEqual(r.segs.map((g) => g.meaning), [2, 0, -2, -2]);
  gnear(r.total, 19); gnear(r.totalAbs, 21); gnear(r.average, 19 / 8);
});
test("v(t) crossing the axis inside a piece: distance splits at the zero", () => {
  const r = GR.analyse("vt", GR.parse("0 2\n2 -2")); gnear(r.total, 0); gnear(r.totalAbs, 2);
});
test("closed pV path: net work, jumps", () => {
  const r = GR.analyse("pV", GR.parse("0.001 100000\n0.003 100000\n0.003 300000\n0.001 300000\n0.001 100000"));
  gnear(r.total, -400); assert.ok(r.closed); assert.ok(!Number.isFinite(r.average));
});
test("F(t) impulse; U(x) slope sign; decimal comma", () => {
  gnear(GR.analyse("Ft", GR.parse("0 0\n0.01 500\n0.03 0")).total, 7.5);
  assert.strictEqual(GR.analyse("Ux", GR.parse("0 4\n1 1")).segs[0].meaning, 3);
  assert.deepStrictEqual(GR.parse("0,5 2; 1 3"), [[0.5, 2], [1, 3]]);
});

test("chain: a = 2 from v0 = 1, x0 = 0 for 3 s gives v = 7, x = 12", () => {
  const c = GR.chain("at", GR.parse("0 2\n3 2"), [0, 1]), p = c.pieces[0];
  gnear(GR.val(p.poly[1], 3), 7); gnear(GR.val(p.poly[0], 3), 12);
});
test("chain: triangular a(t) with v0 = 9 (reference: fine-grid numpy integral)", () => {
  const c = GR.chain("at", GR.parse("0 0\n2 0\n5 -3\n8 0"), [0, 9]), last = c.pieces[2];
  gnear(GR.val(last.poly[1], 3), 0); gnear(GR.val(last.poly[0], 3), 45); gnear(GR.val(c.pieces[1].poly[0], 3), 40.5);
});
test("chain: v(t) → x matches the area, a is the slope; x(t) → v steps and jumps", () => {
  const c = GR.chain("vt", GR.parse("0 0\n2 4\n5 4\n7 0\n8 -2"), [3]);
  gnear(GR.val(c.pieces[3].poly[0], 1), 3 + 19); assert.deepStrictEqual(c.pieces.map((p) => p.poly[2][0]), [2, 0, -2, -2]);
  const d = GR.chain("xt", GR.parse("0 0\n2 4\n4 4\n6 0"));
  assert.deepStrictEqual(d.pieces.map((p) => p.poly[1][0]), [2, 0, -2]); assert.ok(d.two);
  assert.deepStrictEqual(d.jumps.map((j) => [j.t, j.level, j.size]), [[2, 1, -2], [4, 1, -2]]);
});

console.log("Derivatives in your own equations (reference: SymPy diff at t = 0.7, w = 1.3, k = 0.4)");
const DV = require("./deriv.js");
test("d(expr, t) matches SymPy", () => {
  const ref = [["sin(w*t)*exp(-k*t)", 0.3643391403961001], ["sqrt(1+t^2)/t", -1.6719018786102868], ["t^t", 0.5011861886935786], ["atan(t^2)", 1.128941214418192],
    ["ln(3*t+1)*cos(t)", 0.011300607061771495], ["acos(t/2)", -0.5337605126836238], ["(t^2+1)^(1/3)/(t-5)", -0.14496388184743034]];
  for (const [e, want] of ref) {
    const line = DV.expand(["y = d(" + e + ", t)"])[0], eq = E.parseEquation(line);
    gnear(E.evaluate(eq.rhs, { t: 0.7, w: 1.3, k: 0.4 }), want);
  }
});
test("d(x, t) uses x's own line; chains to a; bare unknown name is refused", () => {
  const out = DV.expand(["x = 2*t^3 - 4*t", "v = d(x, t)", "a = d(v, t)", "y = d(q, t)"]);
  assert.deepStrictEqual(out.slice(0, 3), ["x = 2*t^3 - 4*t", "v = 6*t^2-4", "a = 12*t"]);
  assert.ok(out[3] instanceof Error);
  const o = Mo.ownData("x = 2*t^3 - 4*t; v = d(x, t); a = d(v, t)");
  gnear(motionVal(o, ["t"], [], { t: 2 }, "v"), 20); gnear(motionVal(o, ["t"], [], { t: 2 }, "a"), 24);
});

test("hint several changes away: heating time with the conduction P mixed up for power", () => {
  const r = solve(["c", "T1", "T2", "Pcond", "Vs"]), g = E.routeHint(model, r, "t");
  assert.deepStrictEqual(g, { vars: ["dens"], conds: ["heat_from_power", "no_phase"], swaps: [["Pcond", "P"]] });
  const r2 = solve(["c", "T1", "T2", "P", "Vs", "dens"], ["heat_from_power", "no_phase"]);
  assert.ok(has(r2, "t"));
});

console.log("Step through time (references: closed forms, SciPy solve_ivp)");
const OD = require("./ode.js");
const ROD = OD.parse("d(theta, t) = omega; d(omega, t) = -3*g/(2*l)*sin(theta)");
test("rod: small-angle period is 2π√(2l/3g); 45° matches SciPy", () => {
  assert.deepStrictEqual(ROD.params, ["l"]);
  gnear(+OD.period(OD.run(ROD, { theta: 0.01, omega: 0 }, { l: 1 }, 0.001, 5), "theta").toFixed(4), +(2 * Math.PI * Math.sqrt(2 / (3 * 9.82))).toFixed(4));
  const r = OD.run(ROD, { theta: Math.PI / 4, omega: 0 }, { l: 1 }, 0.001, 5);
  assert.ok(Math.abs(OD.period(r, "theta") - 1.7025532438) < 1e-6); assert.ok(Math.abs(OD.crossings(r, "theta", 0)[0].t - 0.42563831) < 1e-6);
});
test("RK4 vs Euler: dy/dt = y from 1 for 1 s", () => {
  const s = OD.parse("d(y, t) = y");
  gnear(OD.at(OD.run(s, { y: 1 }, {}, 0.1, 1, "euler"), "y", 1), Math.pow(1.1, 10));
  const e1 = Math.abs(OD.at(OD.run(s, { y: 1 }, {}, 0.1, 1), "y", 1) - Math.E), e2 = Math.abs(OD.at(OD.run(s, { y: 1 }, {}, 0.05, 1), "y", 1) - Math.E);
  assert.ok(e1 < 3e-6 && e1 / e2 > 14 && e1 / e2 < 18, e1 + " " + e2); // RK4: halving Δt cuts the error ~16×
});
test("spring with a helper line: x(3) = cos(6)", () => {
  const s = OD.parse("a = -k*x; d(x, t) = v; d(v, t) = a");
  const r = OD.run(s, { x: 1, v: 0 }, { k: 4 }, 0.01, 3);
  assert.ok(Math.abs(OD.at(r, "x", 3) - Math.cos(6)) < 1e-7); assert.ok(Math.abs(OD.at(r, "a", 3) + 4 * Math.cos(6)) < 1e-6);
});

test("Your own equations: d(x, t) = … lines step in time (pendulum T = 1.703 s); d(expr, t) stays algebra", () => {
  const sys = Mo.ownODE("d(theta, t) = omega;  d(omega, t) = -3*g/(2*l)*sin(theta)");
  assert.ok(sys && sys.states.length === 2 && !sys.bad.length);
  assert.strictEqual(+OD.period(OD.run(sys, { theta: Math.PI / 4, omega: 0 }, { l: 1 }, 0.001, 5), "theta").toFixed(3), 1.703);
  assert.strictEqual(Mo.ownODE("x = 2*t^3 - 4*t; v = d(x, t)"), null);
});

test("Step Through Time units: names get booklet units, angles read in °, d(x, t) = y links units", () => {
  const sys = OD.parse("d(theta, t) = omega; d(omega, t) = -3*g/(2*l)*sin(theta)");
  assert.deepStrictEqual(OD.units(sys), { theta: "rad", omega: "rad/s", l: "m" });
  assert.deepStrictEqual(OD.units(OD.parse("d(p, t) = s; d(s, t) = -p")), { p: "kg·m/s", s: "N" });
  const th = OD.read("45", "rad", "°");
  assert.ok(Math.abs(th - Math.PI / 4) < 1e-12 && OD.read("45°", "rad", "") === th && OD.read("0.5 km", "m", "") === 500 && OD.read("2", "", "") === 2);
  assert.ok(Math.abs(OD.read("30", "rad/s", "°/s") - Math.PI / 6) < 1e-12);
  assert.strictEqual(+OD.period(OD.run(sys, { theta: th, omega: 0 }, { l: OD.read("100", "m", "cm") }, OD.read("1", "s", "ms"), 5), "theta").toFixed(3), 1.703);
});

test("Formula Finder: every symbol drawn in a formula is tagged with a quantity of that formula (clicking adds the right one)", () => {
  for (const f of model.formulas) {
    const ids = [...E.formulaHTML(model, f).matchAll(/data-id="([^"]+)"/g)].map((m) => m[1]);
    for (const id of ids) assert.ok(model.vars.has(id) && (f.vars.includes(id) || model.vars.get(id).isConst), f.id + ": " + id);
    for (const id of f.vars) assert.ok(ids.includes(id), f.id + " draws no " + id);
  }
});

test("Units tab: conversions and worked-out units", () => {
  const Un = require("./units.js"), c = (a, b) => Un.convert(a, b).value, nm = (x) => Un.named(Un.quantity(x).d, data.units)[0];
  gnear(c("72 km/h", "m/s"), 20); gnear(c("1 kWh", "J"), 3.6e6); gnear(c("20 °C", "K"), 293.15); gnear(c("98.6 °F", "°C"), 37); gnear(c("60 rpm", "rad/s"), 2 * Math.PI);
  assert.throws(() => Un.convert("5 m", "s"));
  assert.deepStrictEqual(["(m/s)/(m/s^2)", "N*m/s", "kg*m^2/s^2", "V/A", "J/C", "J/(kg*K)*K"].map(nm), ["s", "W", "J", "Ω", "V", "J/kg"]);
  gnear(Un.quantity("3 m/s / (1.5 m/s^2)").v, 2); assert.strictEqual(Un.baseForm(Un.quantity("W").d), "kg·m²/s³");
});

test("Setups: a result shown in the unit picked beside it", () => {
  const Un = require("./units.js");
  gnear(Un.fromSI(20, "km/h", "m/s", data.units, false), 72); gnear(Un.fromSI(Math.PI / 6, "°", "rad", data.units, false), 30);
});

// the question reader (Paste question) on the past questions it can solve from text alone (tools/reader-textonly.json): it must not get worse
test("question reader keeps its score on the past exams", () => {
  const e = require("./tools/reader-eval.js");
  const at = (a, b, min) => { if (a / b < min) throw new Error(a + "/" + b + " < " + min); };
  at(e.nFound, e.nWant, 0.88); at(e.idOk, e.idWant, 0.66); at(e.tOk, e.tWant, 0.57); at(e.rOk, e.rWant, 0.8);
  at(e.reachOk, e.idWant, 0.83); at(e.sureOk, e.sureN, 0.75); // the right quantity is picked or offered; a sure pick is seldom wrong
});
test("question reader: units, number forms and a plain incline question", () => {
  const R = require("./reader.js");
  const r = R.read("A 2,5 kg block slides 3.0 m down a frictionless 30° incline, starting from rest. How fast is it moving at the bottom?");
  const ids = r.numbers.map((n) => n.pick).join(" ");
  if (ids !== "m d thN") throw new Error(ids);
  if (!r.conds.includes("from_rest") || r.target.id !== "v") throw new Error(JSON.stringify(r.conds) + r.target.id);
  const n = R.read("k = 1.4·10⁻⁴ W/(m·K), 72 km/h and −18 °C").numbers;
  if (Math.abs(n[0].si - 1.4e-4) > 1e-9 || Math.abs(n[1].si - 20) > 1e-9 || Math.abs(n[2].si - 255.15) > 1e-6) throw new Error(JSON.stringify(n.map((x) => x.si)));
});

test("question reader: at rest / stationary / stops become the right situation", () => {
  const R = require("./reader.js"), c = (t) => R.read(t).conds;
  const has = (t, want, not) => { const g = c(t); if (!want.every((x) => g.includes(x)) || (not || []).some((x) => g.includes(x))) throw new Error(t + " → " + g.join(", ")); };
  has("A 1200 kg car moving at 15 m/s hits a 900 kg car at rest. They stick together. Find their speed.", ["obj2_rest"], ["from_rest"]);
  has("A spaceship (7500 kg, 10 km/h) docks with a stationary space station of 30000 kg.", ["obj2_rest"], ["from_rest"]);
  has("A car accelerates from a standstill and then brakes until it comes to a standstill after 40 m.", ["from_rest", "ends_at_rest"]);
  has("A curling stone slides 20 m before it stops. Its initial speed is 3 m/s.", ["ends_at_rest"], ["from_rest"]);
  has("A box is released from rest at the top of a 3.0 m slope.", ["from_rest"], ["ends_at_rest"]);
  const n = R.read("A 1200 kg car moving at 15 m/s hits a 900 kg car at rest. They stick together. Find their speed.").numbers;
  if (n[0].offer[0] !== "m1" || n[2].offer[0] !== "m2" || n[1].offer.includes("v2i")) throw new Error(JSON.stringify(n.map((x) => x.offer)));
});

console.log("\n" + passed + " passed, " + failed + " failed");
process.exit(failed ? 1 : 0);
