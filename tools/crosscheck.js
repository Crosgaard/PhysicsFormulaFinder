// Cross-check: random consistent "worlds". Pick a few givens with random values, let the engine derive
// everything it can, then every formula whose quantities are ALL known must hold (also the ones not used to
// derive them). A formula that is wrong but has the right units disagrees with the other formulas here.
const data = require("../data.js"), E = require("../engine.js"), A = require("../algebra.js");
function crossCheck(trials = 4000, seed = 1) {
  const model = E.buildModel(data);
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const consts = {}; for (const c of data.constants) consts[c.id] = c.value;
  const vars = [...model.vars.values()].filter((v) => !v.isConst).map((v) => v.id);
  const conds = [[], ...data.conditions.map((c) => [c.id])];
  const checked = new Set(), bad = new Map(), agree = new Set();
  for (let t = 0; t < trials; t++) {
    // independent givens only: a quantity is added only if the ones so far don't already fix it
    // aim at one formula: its situations on, givens drawn from its quantities and their neighbours
    const F = model.formulas[t % model.formulas.length], cs = F.cond.slice(), k = 2 + Math.floor(rnd() * 5), giv = {};
    const pool = [...new Set(model.formulas.filter((g) => g.vars.some((v) => F.vars.includes(v)) && g.cond.every((c) => cs.includes(c))).flatMap((g) => g.vars))].filter((id) => vars.includes(id));
    let r = E.solve(model, [], cs), n;
    for (let tries = 0; tries < 40 && Object.keys(giv).length < k; tries++) {
      const id = pool[Math.floor(rnd() * pool.length)];
      if (r.known.has(id)) continue;
      giv[id] = 0.5 + 2.5 * rnd(); r = E.solve(model, Object.keys(giv), cs);
    }
    // a later given can make an earlier one derivable: drop any given the others already fix
    for (const id of Object.keys(giv)) { const rest = Object.keys(giv).filter((x) => x !== id); if (E.solve(model, rest, cs).known.has(id)) delete giv[id]; }
    r = E.solve(model, Object.keys(giv), cs);
    try { n = A.numericValues(model, r, giv); } catch (e) { continue; }
    const val = { ...consts }; for (const [id, x] of n) if (x && x.vals && x.vals.length === 1 && Number.isFinite(x.vals[0])) val[id] = x.vals[0];
    for (const id in giv) val[id] = giv[id];
    for (const f of model.formulas) {
      if (f.cond.some((c) => !cs.includes(c)) || !f.vars.every((id) => id in val)) continue;
      if (f.vars.some((id) => r.known.get(id) && r.known.get(id).formula === f.id)) continue; // used to derive: trivially true
      let L, R; try { L = E.evaluate(f.ast.lhs, val); R = E.evaluate(f.ast.rhs, val); } catch (e) { continue; }
      if (!Number.isFinite(L) || !Number.isFinite(R)) continue;
      checked.add(f.id);
      if (Math.abs(L - R) <= 2e-3 * Math.max(Math.abs(L), Math.abs(R)) + 1e-9) agree.add(f.id);
      else if (Math.abs(L - R) > 2e-3 * Math.max(Math.abs(L), Math.abs(R)) + 1e-9 /* the booklet's constants are rounded (k_B vs R/N_A) */) { const b = bad.get(f.id) || { n: 0, cs, giv }; b.n++; bad.set(f.id, b); }
    }
  }
  // random givens can over-constrain a set of formulas the engine can't chain, so one disagreement proves nothing;
  // a formula that NEVER agrees with the others in any world is the real alarm
  const never = [...bad.keys()].filter((id) => !agree.has(id));
  return { model, checked, bad, agree, never };
}
if (require.main === module) {
  const { model, checked, bad, agree, never } = crossCheck(+process.argv[2] || 6000);
  console.log("cross-checked", checked.size, "of", model.formulas.length, "formulas;", agree.size, "agree with the others at least once;", never.length, "never agree");
  for (const id of never) { const b = bad.get(id); console.log(" ", id, model.formulas.find((f) => f.id === id).eq, "×" + b.n, "conds", b.cs.join(","), "givens", Object.keys(b.giv).join(",")); }
}
module.exports = { crossCheck };
