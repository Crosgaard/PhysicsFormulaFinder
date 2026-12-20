// General (symbolic) formulas: isolate each unknown in its formula, substitute down the chain,
// simplify with nerdamer, and CHECK every result numerically against the original formulas.
// Only results that pass the check are shown as verified.
(function (root) {
  const E = root.FormulaEngine || require("./engine.js");
  const getNerd = () => root.nerdamer || require("./lib/nerdamer.js");

  const num = (v) => ({ k: "num", v });
  const varN = (id) => ({ k: "var", id });
  const bin = (op, l, r) => ({ k: "bin", op, l, r });
  const call = (fn, a) => ({ k: "call", fn, a });
  const neg = (e) => ({ k: "neg", e });
  const par = (e) => ({ k: "par", e });

  // ---- names that are safe inside nerdamer (avoids e, i, E, pi clashes) ----
  function names(model) {
    if (model._names) return model._names;
    const to = new Map(), from = new Map();
    let i = 0;
    for (const id of model.vars.keys()) {
      const n = id === "pi" ? "pi" : "zz" + i++ + "q";
      to.set(id, n); from.set(n, id);
    }
    model._names = { to, from };
    return model._names;
  }

  function toNerd(model, ast) {
    const nm = names(model);
    return E.toStr(ast, (id) => nm.to.get(id) || id).replace(/\bln\(/g, "log(");
  }

  // nerdamer text -> our AST (null if complex or unreadable)
  function fromNerd(model, str) {
    if (/\bi\b/.test(str) || /Infinity|NaN/.test(str)) return null;
    let ast;
    try { ast = E.parseExpression(str); } catch (e) { return null; }
    const nm = names(model);
    let bad = false;
    (function fix(n, parent, key) {
      if (!n) return;
      if (n.k === "var") {
        if (nm.from.has(n.id)) n.id = nm.from.get(n.id);
        else if (n.id === "e") { n.k = "num"; n.v = Math.E; n.euler = true; }
        else bad = true;
      }
      if (n.k === "call" && n.fn === "log") n.fn = "ln";
      ["l", "r", "e", "a"].forEach((k) => n[k] && fix(n[k], n, k));
      // e^x -> exp(x)
      if (n.k === "bin" && n.op === "^" && n.l.k === "num" && n.l.euler) { n.k = "call"; n.fn = "exp"; n.a = n.r; delete n.l; delete n.r; delete n.op; }
    })(ast);
    return bad ? null : ast;
  }

  function simplify(model, ast) {
    try {
      const out = getNerd()(toNerd(model, ast)).toString();
      const back = fromNerd(model, out);
      return back || ast;
    } catch (e) { return ast; }
  }

  // nerdamer's simplify() collects terms better (slower, so only for the final result); the shorter form wins
  function deepSimplify(model, ast) {
    const plain = simplify(model, ast);
    try {
      const out = fromNerd(model, getNerd()("simplify(" + toNerd(model, ast) + ")").toString());
      if (out && E.toStr(out).length < E.toStr(plain).length) return out;
    } catch (e) { /* keep plain */ }
    return plain;
  }

  // ---- isolate `target` in equation f (returns [{ast, note}]) ----
  function invert(side, acc, t) {
    // side contains t exactly once; returns list of {ast, note}
    const has = (n) => E.countVar(n, t) > 0;
    switch (side.k) {
      case "var": return [{ ast: acc, note: "" }];
      case "par": return invert(side.e, acc, t);
      case "neg": return invert(side.e, neg(par(acc)), t);
      case "call": {
        const f = side.fn, a = side.a;
        if (f === "sqrt") return invert(a, bin("^", par(acc), num(2)), t);
        if (f === "cbrt") return invert(a, bin("^", par(acc), num(3)), t);
        if (f === "ln" || f === "log") return invert(a, call("exp", acc), t);
        if (f === "exp") return invert(a, call("ln", acc), t);
        if (f === "abs") return [...invert(a, acc, t), ...invert(a, neg(par(acc)), t)];
        const note = { sin: "sin⁻¹ gives an angle between −90° and 90°; 180° minus it also fits.", cos: "cos⁻¹ gives an angle between 0° and 180°; minus it also fits.", tan: "tan⁻¹ gives an angle between −90° and 90°; adding 180° also fits." }[f];
        if (note) return invert(a, call({ sin: "asin", cos: "acos", tan: "atan" }[f], acc), t).map((r) => ({ ast: r.ast, note: (r.note ? r.note + " " : "") + note }));
        return null;
      }
      case "bin": {
        const { op, l, r } = side;
        const inL = has(l);
        if (op === "+") return inL ? invert(l, bin("-", par(acc), par(r)), t) : invert(r, bin("-", par(acc), par(l)), t);
        if (op === "-") return inL ? invert(l, bin("+", par(acc), par(r)), t) : invert(r, bin("-", par(l), par(acc)), t);
        if (op === "*") return inL ? invert(l, bin("/", par(acc), par(r)), t) : invert(r, bin("/", par(acc), par(l)), t);
        if (op === "/") return inL ? invert(l, bin("*", par(acc), par(r)), t) : invert(r, bin("/", par(l), par(acc)), t);
        if (op === "^") {
          if (inL) {
            const root = bin("^", par(acc), par(bin("/", num(1), par(r))));
            let p = null;
            try { p = E.evaluate(r, {}); } catch (e) { p = null; }
            if (p !== null && Number.isInteger(p) && p % 2 === 0) {
              return [...invert(l, root, t), ...invert(l, neg(par(root)), t)];
            }
            return invert(l, root, t);
          }
          return invert(r, bin("/", call("ln", acc), call("ln", par(l))), t);
        }
      }
    }
    return null;
  }

  function isolate(model, f, target) {
    const cache = (model._iso = model._iso || new Map());
    const key = f.id + "|" + target;
    if (cache.has(key)) return cache.get(key);
    let out = [];
    const n = E.countVar(f.ast.lhs, target) + E.countVar(f.ast.rhs, target);
    if (n === 1) {
      const inL = E.countVar(f.ast.lhs, target) === 1;
      out = invert(inL ? f.ast.lhs : f.ast.rhs, inL ? f.ast.rhs : f.ast.lhs, target) || [];
    } else if (n > 1) {
      try {
        const nm = names(model);
        const sols = getNerd().solve(toNerd(model, f.ast.lhs) + "=" + toNerd(model, f.ast.rhs), nm.to.get(target));
        const txt = sols.toString().replace(/^\[|\]$/g, "").replace(/^\{|\}$/g, "");
        for (const part of splitTop(txt)) {
          const a = fromNerd(model, part);
          if (a) out.push({ ast: a, note: "" });
        }
      } catch (e) { out = []; }
    }
    out = out.map((r) => ({ ast: r.ast, note: r.note || "" }));
    cache.set(key, out);
    return out;
  }

  function splitTop(s) {
    const parts = []; let depth = 0, cur = "";
    for (const ch of s) {
      if (ch === "(" || ch === "[" || ch === "{") depth++;
      if (ch === ")" || ch === "]" || ch === "}") depth--;
      if (ch === "," && depth === 0) { parts.push(cur); cur = ""; } else cur += ch;
    }
    if (cur.trim()) parts.push(cur);
    return parts.map((x) => x.trim()).filter(Boolean);
  }

  // ---- numeric check ----
  function constValues(model) {
    const vals = {};
    for (const [id, v] of model.vars) if (v.isConst) vals[id] = v.value;
    return vals;
  }
  // deterministic pseudo-random numbers so results are reproducible
  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  const MAXV = 8;

  // Build every route variant for `id`: {ast (in givens), steps: Map(id -> ast), formulas: [fid], notes: []}
  function variantsFor(model, result, id, memo) {
    if (memo.has(id)) return memo.get(id);
    const k = result.known.get(id);
    let out;
    if (!k) out = [];
    else if (k.how === "given" || k.how === "constant") out = [{ ast: varN(id), steps: new Map(), formulas: [], notes: [] }];
    else if (k.how === "condition") out = [{ ast: num(k.value), steps: new Map([[id, num(k.value)]]), formulas: [], notes: [] }];
    else if (k.how === "system") {
      const key = "sys:" + k.formulas.join(",");
      if (!memo.has(key)) {
        const sols = solveSystem(model, k.formulas.map((fid) => model.fById.get(fid).ast), k.unknowns);
        const all = [];
        for (const sol of sols) {
          let combos = [{ map: new Map(), steps: new Map(), formulas: [], notes: [] }];
          for (const u of k.uses) {
            const vs = variantsFor(model, result, u, memo);
            const next = [];
            for (const c of combos) for (const v of vs) {
              if (next.length >= MAXV) break;
              const map = new Map(c.map); map.set(u, v.ast);
              next.push({ map, steps: new Map([...c.steps, ...v.steps]), formulas: [...c.formulas, ...v.formulas], notes: [...c.notes, ...v.notes] });
            }
            combos = next;
          }
          for (const c of combos) {
            if (all.length >= MAXV) break;
            const steps = new Map(c.steps);
            for (const u of k.unknowns) steps.set(u, E.substitute(sol.get(u), c.map));
            all.push({ steps, formulas: [...new Set([...c.formulas, ...k.formulas])], notes: [...c.notes, "Found by solving " + k.formulas.length + " formulas together."] });
          }
        }
        memo.set(key, all);
      }
      out = memo.get(key).map((v) => ({ ast: v.steps.get(id), steps: v.steps, formulas: v.formulas, notes: v.notes }));
    } else {
      const f = model.fById.get(k.formula);
      const sols = isolate(model, f, id);
      out = [];
      for (const sol of sols) {
        let combos = [{ map: new Map(), steps: new Map(), formulas: [], notes: [] }];
        for (const u of f.vars) {
          if (u === id) continue;
          const vs = variantsFor(model, result, u, memo);
          const next = [];
          for (const c of combos) for (const v of vs) {
            if (next.length >= MAXV) break;
            const map = new Map(c.map); map.set(u, v.ast);
            const steps = new Map([...c.steps, ...v.steps]);
            next.push({ map, steps, formulas: [...c.formulas, ...v.formulas], notes: [...c.notes, ...v.notes] });
          }
          combos = next;
        }
        for (const c of combos) {
          if (out.length >= MAXV) break;
          const ast = E.substitute(sol.ast, c.map);
          const steps = new Map(c.steps); steps.set(id, ast);
          out.push({ ast, steps, formulas: [...new Set([...c.formulas, f.id])], notes: sol.note ? [...c.notes, sol.note] : c.notes });
        }
      }
    }
    memo.set(id, out);
    return out;
  }

  // Solve equations [{lhs, rhs}] for the unknowns by elimination: isolate one unknown, substitute it
  // into the other equations, repeat. Returns up to MAXV solution maps (unknown -> ast in the other vars).
  let sysN = 0;
  function solveSystem(model, eqs, unknowns) {
    if (unknowns.length === 0) return [new Map()];
    const cnt = (eq, u) => E.countVar(eq.lhs, u) + E.countVar(eq.rhs, u);
    const order = eqs.map((eq) => ({ eq, us: unknowns.filter((u) => cnt(eq, u) > 0) })).filter((x) => x.us.length).sort((a, b) => a.us.length - b.us.length);
    for (const { eq, us } of order) {
      for (const u of [...us].sort((a, b) => cnt(eq, a) - cnt(eq, b))) {
        const sols = isolate(model, { id: "sys" + sysN++, ast: eq }, u);
        if (!sols.length) continue;
        const res = [];
        for (const sol of sols) {
          const ast = simplify(model, sol.ast);
          const rest = [], m = new Map([[u, ast]]);
          let degenerate = false;
          for (const other of eqs) {
            if (other === eq) continue;
            const o = { lhs: simplify(model, E.substitute(other.lhs, m)), rhs: simplify(model, E.substitute(other.rhs, m)) };
            if (!unknowns.some((v) => v !== u && cnt(o, v) > 0)) { degenerate = true; break; }
            rest.push(o);
          }
          if (degenerate || rest.length !== unknowns.length - 1) continue;
          for (const sub of solveSystem(model, rest, unknowns.filter((v) => v !== u))) {
            if (res.length >= MAXV) break;
            const full = new Map(sub);
            full.set(u, simplify(model, E.substitute(ast, sub)));
            res.push(full);
          }
        }
        if (res.length) return res;
      }
    }
    return [];
  }

  function freeVars(model, ast, set) {
    set = set || new Set();
    E.collectVars(ast, set);
    return [...set].filter((id) => model.vars.get(id) && !model.vars.get(id).isConst);
  }

  function maxTerm(node, vals) {
    let m = 0;
    (function walk(n) {
      try { const v = Math.abs(E.evaluate(n, vals)); if (Number.isFinite(v) && v > m) m = v; } catch (e) { /* ignore */ }
      if (n.k === "bin" && (n.op === "+" || n.op === "-")) { walk(n.l); walk(n.r); }
      else if (n.k === "par" || n.k === "neg") walk(n.e);
    })(node);
    return m;
  }
  // Check one variant: every formula used must hold for random values of the givens.
  function check(model, result, target, variant, pretty) {
    const consts = constValues(model);
    const givens = new Set();
    for (const [, a] of variant.steps) freeVars(model, a).forEach((x) => givens.add(x));
    freeVars(model, variant.ast).forEach((x) => givens.add(x));
    // quantities that cancel out (e.g. m) still need a value to evaluate the original formulas
    for (const fid of variant.formulas) { const f = model.fById.get(fid); freeVars(model, f.ast.lhs).concat(freeVars(model, f.ast.rhs)).forEach((x) => givens.add(x)); }
    givens.delete(target); for (const id of variant.steps.keys()) givens.delete(id);
    const rand = rng(12345);
    let finite = 0, pass = 0;
    // if the usual samples (0.3–3) almost never land in the formula's domain (e.g. acos(m·g/F) needs m·g < F),
    // keep sampling over a wide positive range (10⁻³–10³) until a few finite cases are found
    for (let s = 0; s < 400 && (s < 60 || finite < 3); s++) {
      const vals = Object.assign({}, consts);
      for (const g of givens) {
        const mag = s < 60 ? 0.3 + 2.7 * rand() : 10 ** (-3 + 6 * rand());
        vals[g] = s < 20 || s >= 60 ? mag : rand() < 0.5 ? -mag : mag;
      }
      // condition values
      for (const [id, k] of result.known) if (k.how === "condition") vals[id] = k.value;
      let ok = true, fin = true;
      try {
        for (const [id, a] of variant.steps) {
          const v = E.evaluate(a, vals);
          if (!Number.isFinite(v)) { fin = false; break; }
          vals[id] = v;
        }
        if (!vals.hasOwnProperty(target)) vals[target] = E.evaluate(variant.ast, vals);
        if (!fin || !Number.isFinite(vals[target])) { fin = false; }
      } catch (e) { fin = false; }
      if (!fin) continue;
      finite++;
      for (const fid of variant.formulas) {
        const f = model.fById.get(fid);
        const a = E.evaluate(f.ast.lhs, vals), b = E.evaluate(f.ast.rhs, vals);
        // compare against the size of the terms, so 0 = x − x (rounding) still counts as equal
        const scale = Math.max(Math.abs(a), Math.abs(b), maxTerm(f.ast.lhs, vals), maxTerm(f.ast.rhs, vals), 1e-300);
        if (!(Math.abs(a - b) <= 1e-7 * scale)) { ok = false; break; }
      }
      if (ok && pretty) {
        const pv = E.evaluate(pretty, vals);
        const scale = Math.max(Math.abs(pv), Math.abs(vals[target]), 1e-300);
        if (!(Math.abs(pv - vals[target]) <= 1e-7 * scale)) ok = false;
      }
      if (ok) pass++;
      else return { verified: false, finite, pass };
    }
    return { verified: finite >= 3 && pass === finite, finite, pass };
  }

  // Main entry: general formula(s) for target from the current result.
  function generalFormula(model, result, target) {
    const k = result.known.get(target);
    if (!k || (k.how !== "formula" && k.how !== "system")) return { target, variants: [], reason: k ? "known" : "unreachable" };
    const memo = new Map();
    const vs = variantsFor(model, result, target, memo);
    const out = [], seen = new Set();
    for (const v of vs) {
      const simp = E.prettify(deepSimplify(model, v.ast));
      const key = E.toStr(simp);
      if (seen.has(key)) continue;
      seen.add(key);
      const chk = check(model, result, target, v, simp);
      if (chk.verified) out.push({ ast: simp, notes: [...new Set(v.notes)], formulas: v.formulas });
    }
    return { target, variants: out, tried: vs.length };
  }

  // Numbers: walk the chain level by level. Each step's formula is solved for its unknown, evaluated
  // with the numbers found so far, and the result is put back into the ORIGINAL formula to check it.
  // given: {id: value in SI}. Returns Map id -> {vals: [...], formula?, none?}.
  function numericValues(model, result, given) {
    const consts = constValues(model), out = new Map();
    for (const [id, k] of result.known) {
      if (k.how === "constant") out.set(id, { vals: [consts[id]] });
      else if (k.how === "condition") out.set(id, { vals: [k.value] });
      else if (k.how === "given" && Number.isFinite(given[id])) out.set(id, { vals: [given[id]] });
    }
    const steps = [...result.known].filter(([, k]) => k.how === "formula").sort((a, b) => a[1].round - b[1].round);
    for (const [id, k] of steps) {
      const f = model.fById.get(k.formula);
      const uses = f.vars.filter((v) => v !== id);
      if (uses.some((u) => !out.has(u) || !out.get(u).vals.length)) continue;
      let envs = [{}];
      for (const u of uses) {
        const next = [];
        for (const e of envs) for (const v of out.get(u).vals) if (next.length < 16) next.push(Object.assign({}, e, { [u]: v }));
        envs = next;
      }
      const vals = [];
      for (const env of envs) for (const sol of isolate(model, f, id)) {
        let x;
        try { x = E.evaluate(sol.ast, env); } catch (e) { continue; }
        if (!Number.isFinite(x)) continue;
        const env2 = Object.assign({}, env, { [id]: x });
        let a, b;
        try { a = E.evaluate(f.ast.lhs, env2); b = E.evaluate(f.ast.rhs, env2); } catch (e) { continue; }
        const scale = Math.max(maxTerm(f.ast.lhs, env2), maxTerm(f.ast.rhs, env2), 1e-300);
        if (!(Math.abs(a - b) <= 1e-9 * scale)) continue;
        if (!vals.some((y) => Math.abs(y - x) <= 1e-9 * Math.max(Math.abs(x), Math.abs(y), 1e-300))) vals.push(x);
      }
      out.set(id, { vals: vals.slice(0, 4), formula: f.id, none: vals.length === 0 });
    }
    return out;
  }

  // Each step's own formula solved for its unknown (for display).
  function isolatedForms(model, fid, id) {
    return isolate(model, model.fById.get(fid), id).map((r) => ({ ast: E.prettify(simplify(model, r.ast)), note: r.note }));
  }

  // Python/SymPy cell reproducing the chain, as an independent check.
  function sympyCode(model, result, target) {
    const steps = E.derivation(result, target);
    const pyName = (id) => (id === "pi" ? "sp.pi" : id === "lambda" ? "lam_" : id);
    const toPy = (ast) => E.toStr(ast, pyName).replace(/\^/g, "**").replace(/\bln\(/g, "sp.log(").replace(/\b(sqrt|sin|cos|tan|exp|asin|acos|atan|cbrt)\(/g, "sp.$1(").replace(/\babs\(/g, "sp.Abs(").replace(/\((\d+)\/(\d+)\)/g, "sp.Rational($1, $2)");
    const used = new Set();
    steps.forEach((s) => model.fById.get(s.formula).vars.forEach((v) => used.add(v)));
    const syms = [...used].filter((v) => v !== "pi");
    const cond = [...result.known].filter(([, k]) => k.how === "condition").map(([id, k]) => [id, k.value]);
    let py = "import sympy as sp\n";
    py += "# Symbols (all treated as real numbers)\n";
    py += syms.map((v) => `${pyName(v)} = sp.Symbol('${v}', real=True)`).join("\n") + "\n";
    const consts = syms.filter((v) => model.vars.get(v).isConst);
    if (consts.length) py += "# Constants: " + consts.map((c) => `${c} = ${model.vars.get(c).value}`).join(", ") + " (substitute with .subs() for numbers)\n";
    py += "eqs = [\n";
    for (const s of steps) {
      const f = model.fById.get(s.formula);
      py += `    sp.Eq(${toPy(f.ast.lhs)}, ${toPy(f.ast.rhs)}),  # ${f.name}\n`;
    }
    py += "]\n";
    if (cond.length) py += "eqs = [e.subs({" + cond.map(([id, v]) => `${pyName(id)}: ${v}`).join(", ") + "}) for e in eqs]\n";
    const unknowns = steps.map((s) => pyName(s.id));
    py += `sol = sp.solve(eqs, [${unknowns.join(", ")}], dict=True)\n`;
    py += `for s in sol:\n    print(sp.simplify(s[${pyName(target)}]))\n`;
    return py;
  }

  const api = { generalFormula, isolatedForms, sympyCode, numericValues, isolate, simplify, _variantsFor: variantsFor, _check: check };
  root.FormulaAlgebra = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
