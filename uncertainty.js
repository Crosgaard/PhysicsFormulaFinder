// Uncertainty tools (booklet: "Uncertainty and Error Propagation"; lecture: std score).
(function (root) {
  const E = root.FormulaEngine || require("./engine.js");

  // Numerical partial derivative (central difference + Richardson extrapolation).
  function partial(ast, vals, id) {
    const x = vals[id];
    const f = (xx) => E.evaluate(ast, Object.assign({}, vals, { [id]: xx }));
    const h = 1e-4 * Math.max(Math.abs(x), 1e-8);
    const D = (hh) => (f(x + hh) - f(x - hh)) / (2 * hh);
    return (4 * D(h / 2) - D(h)) / 3;
  }

  // inputs: { name: { value, abs, rel } } (rel as a fraction, e.g. 0.02 for 2 %)
  // mode: "independent" (add in quadrature) or "dependent" (add linearly)
  function propagate(exprStr, inputs, mode, constants) {
    const ast = E.parseExpression(exprStr);
    const names = [...E.collectVars(ast)].filter((n) => !(constants && n in constants));
    const vals = Object.assign({}, constants || {});
    const warnings = [];
    for (const n of names) {
      const inp = inputs[n] || {};
      if (inp.value === undefined || inp.value === null || inp.value === "" || Number.isNaN(inp.value)) {
        vals[n] = 1;
        warnings.push(n);
      } else vals[n] = Number(inp.value);
    }
    const y = E.evaluate(ast, vals);
    const terms = [];
    for (const n of names) {
      const inp = inputs[n] || {};
      let d = 0;
      if (inp.abs !== undefined && inp.abs !== null && inp.abs !== "" && !Number.isNaN(inp.abs)) d = Math.abs(Number(inp.abs));
      else if (inp.rel !== undefined && inp.rel !== null && inp.rel !== "" && !Number.isNaN(inp.rel)) d = Math.abs(Number(inp.rel) * vals[n]);
      const dfdx = partial(ast, vals, n);
      terms.push({ name: n, value: vals[n], delta: d, partial: dfdx, contrib: Math.abs(dfdx * d) });
    }
    const dy = mode === "dependent" ? terms.reduce((s, t) => s + t.contrib, 0) : Math.sqrt(terms.reduce((s, t) => s + t.contrib * t.contrib, 0));
    return { value: y, delta: dy, rel: y !== 0 ? dy / Math.abs(y) : NaN, terms, assumedOne: warnings, names };
  }

  function parseSeries(text) {
    // "9.8, 9.7" (comma as separator) and "9,8 9,7" (decimal comma) both work
    const out = [];
    for (let t of String(text).split(/[\s;]+/)) {
      t = t.replace(/,+$/, "");
      if (!t) continue;
      const parts = t.includes(".") ? t.split(",") : [t.replace(",", ".")];
      for (const q of parts) { const x = Number(q); if (q !== "" && Number.isFinite(x)) out.push(x); }
    }
    return out;
  }

  function stats(xs) {
    const n = xs.length;
    const mean = xs.reduce((a, b) => a + b, 0) / n;
    const sd = n > 1 ? Math.sqrt(xs.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1)) : NaN;
    return { n, mean, sd, sdom: sd / Math.sqrt(n) };
  }

  function verdict(score) {
    const a = Math.abs(score);
    if (a < 2) return "consistent (|score| < 2)";
    if (a <= 3) return "grey zone (2–3)";
    return "reject: significantly different (|score| > 3)";
  }
  const stdScore = (x, mean, sd) => (x - mean) / sd;
  const compareTwo = (x1, d1, x2, d2) => (x1 - x2) / Math.sqrt(d1 * d1 + d2 * d2);

  const api = { propagate, parseSeries, stats, stdScore, compareTwo, verdict, partial };
  root.Uncertainty = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
