// Formula finder engine: parses equations, checks units, renders HTML, and finds
// every variable (and formula) reachable from a set of known variables.
(function (root) {
  const FUNCS = new Set(["sqrt", "sin", "cos", "tan", "ln", "abs", "asin", "acos", "atan", "exp", "log", "cbrt"]);

  // ---------- Parsing ----------
  function tokenize(s) {
    const out = [];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (/[0-9.]/.test(ch)) {
        let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++;
        out.push({ t: "num", v: parseFloat(s.slice(i, j)) }); i = j; continue;
      }
      if (/[A-Za-z_]/.test(ch)) {
        let j = i; while (j < s.length && /[A-Za-z0-9_]/.test(s[j])) j++;
        out.push({ t: "id", v: s.slice(i, j) }); i = j; continue;
      }
      if ("+-*/^()=".includes(ch)) { out.push({ t: ch }); i++; continue; }
      throw new Error("Unexpected character '" + ch + "' in: " + s);
    }
    return out;
  }

  function parseEquation(src) { return parse(src, true); }
  function parseExpression(src) { return parse(src, false); }
  function parse(src, isEquation) {
    const toks = tokenize(src);
    let pos = 0;
    const peek = () => toks[pos] && toks[pos].t;
    const eat = (t) => { if (peek() !== t) throw new Error("Expected '" + t + "' at token " + pos + " in: " + src); return toks[pos++]; };
    function expr() {
      let l = term();
      while (peek() === "+" || peek() === "-") { const op = toks[pos++].t; l = { k: "bin", op, l, r: term() }; }
      return l;
    }
    function term() {
      let l = unary();
      while (peek() === "*" || peek() === "/") { const op = toks[pos++].t; l = { k: "bin", op, l, r: unary() }; }
      return l;
    }
    function unary() {
      if (peek() === "-") { pos++; return { k: "neg", e: unary() }; }
      return power();
    }
    function power() {
      const base = atom();
      if (peek() === "^") { pos++; return { k: "bin", op: "^", l: base, r: unary() }; }
      return base;
    }
    function atom() {
      const tk = toks[pos];
      if (!tk) throw new Error("Unexpected end in: " + src);
      if (tk.t === "num") { pos++; return { k: "num", v: tk.v }; }
      if (tk.t === "id") {
        pos++;
        if (FUNCS.has(tk.v)) { eat("("); const a = expr(); eat(")"); return { k: "call", fn: tk.v, a }; }
        return { k: "var", id: tk.v };
      }
      if (tk.t === "(") { pos++; const e = expr(); eat(")"); return { k: "par", e }; }
      throw new Error("Unexpected token '" + tk.t + "' in: " + src);
    }
    if (!isEquation) { const e = expr(); if (pos !== toks.length) throw new Error("Trailing tokens in: " + src); return e; }
    const lhs = expr(); eat("="); const rhs = expr();
    if (pos !== toks.length) throw new Error("Trailing tokens in: " + src);
    return { lhs, rhs };
  }

  function collectVars(node, set) {
    set = set || new Set();
    if (!node) return set;
    if (node.k === "var") set.add(node.id);
    else if (node.k === "bin") { collectVars(node.l, set); collectVars(node.r, set); }
    else if (node.k === "neg" || node.k === "par") collectVars(node.e, set);
    else if (node.k === "call") collectVars(node.a, set);
    return set;
  }

  // ---------- Units (dimension analysis) ----------
  // Returns { d: dims array, n: numeric value or null (if not a pure number) }
  function dimOf(node, dimsById) {
    const zero = [0, 0, 0, 0, 0, 0];
    const same = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1e-9);
    const isZero = (a) => same(a, zero);
    switch (node.k) {
      case "num": return { d: zero, n: node.v };
      case "var": {
        const d = dimsById[node.id];
        if (!d) throw new Error("No unit for variable " + node.id);
        return { d, n: null };
      }
      case "par": return dimOf(node.e, dimsById);
      case "neg": { const r = dimOf(node.e, dimsById); return { d: r.d, n: r.n === null ? null : -r.n }; }
      case "call": {
        const a = dimOf(node.a, dimsById);
        if (node.fn === "abs") return a;
        if (node.fn === "sqrt") return { d: a.d.map((x) => x / 2), n: a.n === null ? null : Math.sqrt(a.n) };
        if (node.fn === "cbrt") return { d: a.d.map((x) => x / 3), n: a.n === null ? null : Math.cbrt(a.n) };
        if (!isZero(a.d)) throw new Error(node.fn + "() of a quantity with units");
        return { d: zero, n: null };
      }
      case "bin": {
        const l = dimOf(node.l, dimsById), r = dimOf(node.r, dimsById);
        const num = (f) => (l.n !== null && r.n !== null ? f(l.n, r.n) : null);
        if (node.op === "+" || node.op === "-") {
          if (!same(l.d, r.d)) throw new Error("Adding/subtracting different units: [" + l.d + "] vs [" + r.d + "]");
          return { d: l.d, n: num((a, b) => (node.op === "+" ? a + b : a - b)) };
        }
        if (node.op === "*") return { d: l.d.map((x, i) => x + r.d[i]), n: num((a, b) => a * b) };
        if (node.op === "/") return { d: l.d.map((x, i) => x - r.d[i]), n: num((a, b) => a / b) };
        if (node.op === "^") {
          if (!isZero(r.d)) throw new Error("Exponent with units");
          if (r.n === null) {
            if (!isZero(l.d)) throw new Error("Variable exponent on a quantity with units");
            return { d: zero, n: null };
          }
          return { d: l.d.map((x) => x * r.n), n: num((a, b) => Math.pow(a, b)) };
        }
      }
    }
    throw new Error("Unknown node");
  }

  // ---------- Rendering ----------
  function render(node, sym, ctx) {
    ctx = ctx || {};
    const R = (n, c) => render(n, sym, c || {});
    switch (node.k) {
      case "num": return String(node.v);
      case "var": return '<span class="v" data-id="' + node.id + '">' + sym(node.id) + "</span>";
      case "par": {
        // drop parentheses that the layout already makes clear
        if (ctx.noParen) return R(node.e);
        if (node.e.k === "bin" && node.e.op === "/" && !ctx.base && !ctx.inline) return R(node.e);
        return "(" + R(node.e) + ")";
      }
      case "neg": return "−" + (node.e.k === "bin" && (node.e.op === "+" || node.e.op === "-") ? "(" + R(node.e) + ")" : R(node.e));
      case "call": {
        if (node.fn === "sqrt") return '<span class="rad"><span class="rsign"></span><span class="sqrt">' + R(node.a, { noParen: true }) + "</span></span>";
        if (node.fn === "abs") return "|" + R(node.a, { noParen: true }) + "|";
        if (node.fn === "cbrt") return '<span class="rad"><sup class="ridx">3</sup><span class="rsign"></span><span class="sqrt">' + R(node.a, { noParen: true }) + "</span></span>";
        const nm = { log: "ln", asin: "sin<sup>−1</sup>", acos: "cos<sup>−1</sup>", atan: "tan<sup>−1</sup>" }[node.fn] || node.fn;
        return nm + "(" + R(node.a, { noParen: true }) + ")";
      }
      case "bin": {
        if (node.op === "/") {
          if (ctx.inline) return R(node.l) + "/" + R(node.r);
          return '<span class="frac"><span class="num">' + R(node.l, { noParen: true }) + '</span><span class="den">' + R(node.r, { noParen: true }) + "</span></span>";
        }
        if (node.op === "^") {
          const exp = "<sup>" + R(node.r, { inline: true, noParen: true }) + "</sup>";
          if (node.l.k === "call" && ["sin", "cos", "tan"].includes(node.l.fn)) {
            return node.l.fn + exp + "(" + R(node.l.a, { noParen: true }) + ")";
          }
          return R(node.l, { base: true }) + exp;
        }
        if (node.op === "*") {
          const sep = node.r.k === "num" || (node.l.k === "num" && node.r.k === "num") ? " · " : "&#8202;";
          return R(node.l) + sep + R(node.r);
        }
        return R(node.l) + " " + (node.op === "-" ? "−" : "+") + " " + R(node.r);
      }
    }
    return "";
  }

  // ---------- Model ----------
  function buildModel(data) {
    const vars = new Map();
    data.variables.forEach((v) => vars.set(v.id, Object.assign({ isConst: false }, v)));
    data.constants.forEach((c) => vars.set(c.id, Object.assign({ isConst: true, group: "Constants" }, c)));
    const conds = new Map(data.conditions.map((c) => [c.id, c]));
    const formulas = data.formulas.map((f) => {
      const ast = parseEquation(f.eq);
      const all = collectVars(ast.lhs);
      collectVars(ast.rhs, all);
      const varIds = [...all];
      return Object.assign({}, f, {
        ast,
        vars: varIds,
        unknownVars: varIds.filter((id) => !(vars.get(id) && vars.get(id).isConst)),
      });
    });
    const fById = new Map(formulas.map((f) => [f.id, f]));
    const sym = (id) => (vars.get(id) ? vars.get(id).sym : "??" + id);
    return { data, vars, conds, formulas, fById, sym };
  }

  // names written the way the booklet writes them: th → θ, v0 → v₀, muk → μₖ, dx → Δx
  const GREEK = { th: "θ", theta: "θ", alpha: "α", beta: "β", omega: "ω", mu: "μ", lambda: "λ", rho: "ρ", phi: "φ", tau: "τ", sigma: "σ", sig: "σ", eta: "η", eps: "ε", gamma: "γ", delta: "δ", pi: "π" };
  function nameSym(n) {
    const u = n.match(/^([A-Za-z]+)_(\w+)$/); // I_1 → I₁, omega_A → ω_A
    if (u) return (GREEK[u[1]] || u[1]) + "<sub>" + u[2] + "</sub>";
    let m = n.match(/^(d)(x|y|v|t|T|U|K|E|S|V|p)$/); if (m) return "Δ" + m[2];
    m = n.match(/^([A-Za-z]+?)(\d+|k|s|i|f)?$/); const b = m ? m[1] : n, sub = m && m[2];
    return (GREEK[b] || GREEK[n] || b) + (sub && !GREEK[n] ? "<sub>" + sub + "</sub>" : "");
  }
  // typed maths (equations separated by ";") → rendered HTML; null if a part can't be read
  function mathHTML(text, sym) {
    sym = sym || nameSym;
    const parts = String(text).split(";").map((s) => s.trim()).filter(Boolean);
    try {
      return parts.map((p) => /=/.test(p) ? (() => { const a = parseEquation(p); return render(a.lhs, sym) + " = " + render(a.rhs, sym); })() : render(parseExpression(p), sym)).join('<span class="eqsep"></span>');
    } catch (err) { return null; }
  }

  function formulaHTML(model, f) {
    return render(f.ast.lhs, model.sym) + " = " + render(f.ast.rhs, model.sym);
  }

  function checkUnits(model, f) {
    const dimsById = {};
    for (const [id, v] of model.vars) dimsById[id] = model.data.units[v.unit];
    const l = dimOf(f.ast.lhs, dimsById), r = dimOf(f.ast.rhs, dimsById);
    // a bare 0 (e.g. "Q = 0") fits any unit
    const ok = l.n === 0 || r.n === 0 || l.d.every((x, i) => Math.abs(x - r.d[i]) < 1e-9);
    if (!ok) throw new Error("Sides have different units: [" + l.d + "] vs [" + r.d + "]");
    return true;
  }

  // ---------- Search ----------
  // Forward chaining in rounds: in each round, every usable formula with exactly one
  // unknown variable gives that variable. Round number = depth of the chain.
  // opts.systems: when no formula has a single unknown, also look for k formulas (k = 2..4) that
  // together have exactly k unknowns and solve them together. Off for the booklet model, whose
  // formula list has equivalent forms of the same law (they would look like a system but aren't).
  function solve(model, givenIds, condIds, opts) {
    const condSet = new Set(condIds || []);
    // a situation that excludes others switches them off (e.g. projectile motion switches off the 1D constant-acceleration formulas)
    for (const c of [...condSet]) { const cd = model.conds.get(c); if (cd && cd.excl) for (const x of cd.excl) condSet.delete(x); }
    const known = new Map();
    for (const [id, v] of model.vars) if (v.isConst) known.set(id, { how: "constant", round: 0 });
    for (const c of condSet) {
      const cd = model.conds.get(c);
      if (cd) for (const id of Object.keys(cd.sets)) if (!known.has(id)) known.set(id, { how: "condition", round: 0, cond: c, value: cd.sets[id] });
    }
    for (const id of givenIds) if (!known.has(id)) known.set(id, { how: "given", round: 0 });

    const active = model.formulas.filter((f) => f.cond.every((c) => condSet.has(c)));
    let round = 0;
    for (;;) {
      round++;
      const found = new Map(); // var -> [formula ids]
      for (const f of active) {
        const unknown = f.vars.filter((id) => !known.has(id));
        if (unknown.length === 1) {
          if (!found.has(unknown[0])) found.set(unknown[0], []);
          found.get(unknown[0]).push(f.id);
        }
      }
      if (found.size === 0 && opts && opts.systems) {
        const sys = findSystem(active, known);
        if (sys) {
          const uses = [...new Set(sys.formulas.flatMap((fid) => model.fById.get(fid).vars))].filter((v) => known.has(v));
          for (const u of sys.unknowns) known.set(u, { how: "system", round, formulas: sys.formulas, unknowns: sys.unknowns, uses });
          continue;
        }
      }
      if (found.size === 0) break;
      for (const [id, fids] of found) {
        const f = model.fById.get(fids[0]);
        known.set(id, { how: "formula", round, formula: f.id, alts: fids.slice(1), uses: f.vars.filter((x) => x !== id) });
      }
    }
    const usable = active.filter((f) => f.vars.every((id) => known.has(id)));
    return { known, usable, active, rounds: round - 1, givenIds: [...givenIds], condIds: [...condSet] };
  }

  function findSystem(active, known) {
    const cand = active.map((f) => ({ f, u: f.vars.filter((id) => !known.has(id)) })).filter((c) => c.u.length >= 2 && c.u.length <= 4);
    for (let k = 2; k <= 4; k++) {
      let best = null;
      (function pick(start, chosen, uset) {
        if (best) return;
        if (uset.size > k) return;
        if (chosen.length === k) { if (uset.size === k) best = { formulas: chosen.map((c) => c.f.id), unknowns: [...uset] }; return; }
        for (let i = start; i < cand.length; i++) {
          const nu = new Set(uset); cand[i].u.forEach((x) => nu.add(x));
          pick(i + 1, [...chosen, cand[i]], nu);
        }
      })(0, [], new Set());
      if (best) return best;
    }
    return null;
  }

  // Ordered steps (lowest level first) needed to get `target`.
  function derivation(result, target) {
    const out = [], seen = new Set();
    (function visit(id) {
      if (seen.has(id)) return;
      seen.add(id);
      const k = result.known.get(id);
      if (!k || (k.how !== "formula" && k.how !== "system")) return;
      k.uses.forEach(visit);
      if (k.how === "system") { k.unknowns.forEach((u) => seen.add(u)); out.push({ id, system: true, formulas: k.formulas, unknowns: k.unknowns, uses: k.uses, round: k.round }); return; }
      out.push({ id, formula: k.formula, uses: k.uses, alts: k.alts, round: k.round });
    })(target);
    return out;
  }

  // Which single extra variable or condition would make `target` reachable?
  function suggestions(model, result, target) {
    const vars = [], conds = [];
    for (const [id, v] of model.vars) {
      if (v.isConst || result.known.has(id) || id === target) continue;
      const r = solve(model, result.givenIds.concat([id]), result.condIds);
      if (r.known.has(target)) vars.push(id);
    }
    for (const c of model.conds.keys()) {
      if (result.condIds.includes(c)) continue;
      const r = solve(model, result.givenIds, result.condIds.concat([c]));
      if (r.known.has(target)) conds.push(c);
    }
    return { vars, conds };
  }

  // When no single extra quantity or situation is enough: the closest route to target, a few changes away. A small
  // AND-OR search over the formulas (each unknown is given, set by a situation, or found from a formula whose other
  // quantities are found the same way), scored by changes needed minus givens used, so routes that use what the
  // question gives win over unrelated shortcuts. The result is checked with solve(). A given that is never used and
  // has the same symbol as a quantity the route needs is reported as a likely mix-up (swaps). clash(a, b): situations
  // that can't be ticked together.
  function routeHint(model, result, target, clash) {
    const known = result.known, ticked = new Set(result.condIds), MAXD = 4;
    const byVar = new Map();
    for (const f of model.formulas) for (const v of f.vars) { if (!byVar.has(v)) byVar.set(v, []); byVar.get(v).push(f); }
    const condOk = (c) => {
      if (ticked.has(c)) return true;
      const cd = model.conds.get(c);
      for (const t of ticked) { const td = model.conds.get(t); if ((cd.excl || []).includes(t) || (td && (td.excl || []).includes(c)) || (clash && clash(t, c))) return false; }
      return true;
    };
    const usedMemo = new Map();
    const usedOf = (id) => {
      if (usedMemo.has(id)) return usedMemo.get(id);
      const k = known.get(id), s = new Set();
      usedMemo.set(id, s);
      if (k.how === "given") s.add(id); else if (k.uses) for (const u of k.uses) if (known.has(u)) for (const x of usedOf(u)) s.add(x);
      return s;
    };
    const score = (o) => o.adds.size - o.used.size + o.adds.size * 1e-3, K = 6;
    const memo = new Map();
    // the K best ways to know id (each: the changes it needs and the givens it uses), best first
    function ways(id, depth, top, stack) {
      if (known.has(id)) return [{ adds: new Set(), used: usedOf(id) }];
      const key = id + "|" + depth + "|" + stack; // a route may not come back through a quantity it is finding
      if (!top && memo.has(key)) return memo.get(key);
      const opts = [];
      if (!top) {
        opts.push({ adds: new Set(["v:" + id]), used: new Set() });
        for (const [c, cd] of model.conds) if (id in cd.sets && condOk(c)) opts.push({ adds: new Set(["c:" + c]), used: new Set() });
      }
      if (depth > 0) for (const f of byVar.get(id) || []) {
        if (!f.cond.every(condOk) || f.vars.some((u) => u !== id && (u === target || stack.includes("|" + u + "|")))) continue;
        let combos = [{ adds: new Set(f.cond.filter((c) => !ticked.has(c)).map((c) => "c:" + c)), used: new Set() }];
        for (const u of f.vars) {
          if (u === id) continue;
          const w = ways(u, depth - 1, false, stack + id + "|");
          if (!w.length) { combos = []; break; }
          const next = [];
          for (const a of combos) for (const b of w) next.push({ adds: new Set([...a.adds, ...b.adds]), used: new Set([...a.used, ...b.used]) });
          combos = next.sort((a, b) => score(a) - score(b)).slice(0, K);
        }
        opts.push(...combos);
      }
      const seen = new Set(), list = opts.filter((o) => o.adds.size <= 4).sort((a, b) => score(a) - score(b)).filter((o) => { const k = [...o.adds].sort().join(); return !seen.has(k) && seen.add(k); }).slice(0, K);
      if (!top) memo.set(key, list);
      return list;
    }
    // judge each finished route by what solve() actually does with it: changes needed minus givens it really uses
    let b = null, bs = Infinity;
    for (const o of ways(target, MAXD, true, "|")) {
      if (!o.adds.size) continue;
      const vs = [...o.adds].filter((x) => x[0] === "v").map((x) => x.slice(2)), cs = [...o.adds].filter((x) => x[0] === "c").map((x) => x.slice(2));
      const r = solve(model, result.givenIds.concat(vs), result.condIds.concat(cs));
      if (!r.known.has(target)) continue;
      const used = new Set(), walk = (id, seen) => { if (seen.has(id)) return; seen.add(id); const k = r.known.get(id); if (!k) return; if (k.how === "given" && result.givenIds.includes(id)) used.add(id); (k.uses || []).forEach((u) => walk(u, seen)); };
      walk(target, new Set());
      const sc = o.adds.size - used.size + o.adds.size * 1e-3 + r.known.get(target).round * 1e-4 - vs.reduce((n, v) => n + (byVar.get(v) || []).length, 0) * 1e-7; // ties: the shorter chain, then everyday quantities (m before ΔS)
      if (sc < bs) { bs = sc; b = { vars: vs, conds: cs, used }; }
    }
    if (!b) return null;
    const vars = b.vars, conds = b.conds;
    const plain = (id) => String((model.vars.get(id) || {}).sym).replace(/<[^>]*>/g, "");
    const swaps = [];
    for (const u of vars) { const g = result.givenIds.find((g) => !b.used.has(g) && !swaps.some((s) => s[0] === g) && plain(g) === plain(u)); if (g) swaps.push([g, u]); }
    return { vars: vars.filter((u) => !swaps.some((s) => s[1] === u)), conds, swaps };
  }

  // What new variables would each unticked condition unlock?
  function conditionGains(model, result) {
    const out = [];
    for (const c of model.conds.keys()) {
      if (result.condIds.includes(c)) continue;
      const r = solve(model, result.givenIds, result.condIds.concat([c]));
      const gained = [...r.known.keys()].filter((id) => !result.known.has(id));
      if (gained.length) out.push({ cond: c, gained });
    }
    return out.sort((a, b) => b.gained.length - a.gained.length);
  }

  // ---------- Algebra helpers ----------
  const FN = {
    sqrt: Math.sqrt, cbrt: Math.cbrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, ln: Math.log, log: Math.log,
    abs: Math.abs, asin: Math.asin, acos: Math.acos, atan: Math.atan, exp: Math.exp,
  };
  function evaluate(node, vals) {
    switch (node.k) {
      case "num": return node.v;
      case "var": { const v = vals[node.id]; if (v === undefined) throw new Error("No value for " + node.id); return v; }
      case "par": return evaluate(node.e, vals);
      case "neg": return -evaluate(node.e, vals);
      case "call": return FN[node.fn](evaluate(node.a, vals));
      case "bin": {
        const a = evaluate(node.l, vals), b = evaluate(node.r, vals);
        if (node.op === "+") return a + b;
        if (node.op === "-") return a - b;
        if (node.op === "*") return a * b;
        if (node.op === "/") return a / b;
        if (node.op === "^") {
          // real odd roots of negative numbers, e.g. (-8)^(1/3)
          if (a < 0 && !Number.isInteger(b)) {
            const inv = 1 / b;
            if (Math.abs(inv - Math.round(inv)) < 1e-12 && Math.round(inv) % 2 !== 0) return -Math.pow(-a, b);
          }
          return Math.pow(a, b);
        }
      }
    }
    throw new Error("Cannot evaluate node " + node.k);
  }
  // Fully parenthesised text, with variable names mapped by nameOf.
  function toStr(node, nameOf) {
    const T = (n) => toStr(n, nameOf);
    switch (node.k) {
      case "num": return String(node.v);
      case "var": return nameOf ? nameOf(node.id) : node.id;
      case "par": return "(" + T(node.e) + ")";
      case "neg": return "(-" + T(node.e) + ")";
      case "call": return node.fn + "(" + T(node.a) + ")";
      case "bin": return "(" + T(node.l) + node.op + T(node.r) + ")";
    }
    throw new Error("Cannot print node");
  }
  function substitute(node, map) {
    const S = (n) => substitute(n, map);
    switch (node.k) {
      case "var": return map.has(node.id) ? { k: "par", e: map.get(node.id) } : node;
      case "par": return { k: "par", e: S(node.e) };
      case "neg": return { k: "neg", e: S(node.e) };
      case "call": return { k: "call", fn: node.fn, a: S(node.a) };
      case "bin": return { k: "bin", op: node.op, l: S(node.l), r: S(node.r) };
    }
    return node;
  }
  function countVar(node, id) {
    switch (node.k) {
      case "var": return node.id === id ? 1 : 0;
      case "par": case "neg": return countVar(node.e, id);
      case "call": return countVar(node.a, id);
      case "bin": return countVar(node.l, id) + countVar(node.r, id);
    }
    return 0;
  }
  // Make computer-algebra output readable: x^-1 -> 1/x, x^(1/2) -> sqrt(x), a + -b -> a - b, etc.
  function prettify(node) {
    const P = prettify;
    const strip = (n) => (n.k === "par" ? strip(n.e) : n);
    const numVal = (n) => { n = strip(n); if (n.k === "num") return n.v; if (n.k === "neg") { const v = numVal(n.e); return v === null ? null : -v; } if (n.k === "bin" && n.op === "/") { const a = numVal(n.l), b = numVal(n.r); return a === null || b === null ? null : a / b; } return null; };
    const wrap = (n) => (n.k === "bin" && (n.op === "+" || n.op === "-" || n.op === "*" || n.op === "/") || n.k === "neg" ? { k: "par", e: n } : n);
    switch (node.k) {
      case "par": { const e = P(node.e); return e.k === "var" || e.k === "num" || e.k === "call" || e.k === "par" ? e : { k: "par", e }; }
      case "neg": { const e = P(node.e); return e.k === "neg" ? e.e : { k: "neg", e }; }
      case "call": return { k: "call", fn: node.fn, a: P(node.a) };
      case "var": return node;
      case "num": {
        // 0.4 -> 2/5 (exact small fractions read better)
        const v = node.v;
        if (Number.isInteger(v) || node.euler) return node;
        for (let q = 2; q <= 100; q++) {
          const p = Math.round(Math.abs(v) * q);
          if (Math.abs(Math.abs(v) * q - p) < 1e-9) {
            const fr = { k: "bin", op: "/", l: { k: "num", v: p }, r: { k: "num", v: q } };
            return v < 0 ? { k: "neg", e: fr } : fr;
          }
        }
        return node;
      }
      case "bin": {
        if (node.op === "^") {
          const base = P(node.l), ev = numVal(node.r);
          if (ev === 0.5) return { k: "call", fn: "sqrt", a: strip(base) };
          if (ev === -0.5) return { k: "bin", op: "/", l: { k: "num", v: 1 }, r: { k: "call", fn: "sqrt", a: strip(base) } };
          if (ev !== null && Math.abs(ev - 1 / 3) < 1e-12) return { k: "call", fn: "cbrt", a: strip(base) };
          if (ev === -1) return { k: "bin", op: "/", l: { k: "num", v: 1 }, r: base };
          if (ev !== null && ev < 0) return { k: "bin", op: "/", l: { k: "num", v: 1 }, r: { k: "bin", op: "^", l: wrap(base), r: P(strip(node.r).k === "neg" ? strip(node.r).e : { k: "num", v: -ev }) } };
          return { k: "bin", op: "^", l: wrap(base), r: P(node.r) };
        }
        if (node.op === "*") {
          // collect factors into numerator / denominator
          const num = [], den = [];
          let sign = 1;
          (function flat(n) {
            n = strip(n);
            if (n.k === "bin" && n.op === "*") { flat(n.l); flat(n.r); return; }
            if (n.k === "bin" && n.op === "/") { flat(n.l); den.push(n.r); return; }
            n = P(n);
            n = strip(n);
            if (n.k === "neg") { sign = -sign; n = strip(n.e); }
            if (n.k === "bin" && n.op === "/") { if (!(n.l.k === "num" && n.l.v === 1)) num.push(n.l); den.push(n.r); return; }
            if (n.k === "num" && n.v === 1) return;
            if (n.k === "num" && n.v === -1) { sign = -sign; return; }
            num.push(n);
          })(node);
          const prod = (arr) => arr.length === 0 ? { k: "num", v: 1 } : arr.map((x) => wrap(P(x))).reduce((a, b) => ({ k: "bin", op: "*", l: a, r: b }));
          // √a·√b/√c → √(ab/c) (fine for the positive quantities of physics)
          const isR = (n) => strip(n).k === "call" && strip(n).fn === "sqrt";
          const rn = num.filter(isR), rd = den.filter(isR);
          if (rn.length + rd.length >= 2) {
            const args = (arr) => arr.map((n) => strip(n).a);
            const inner = rd.length ? { k: "bin", op: "/", l: prod(args(rn)), r: prod(args(rd)) } : prod(args(rn));
            num.splice(0, num.length, ...num.filter((n) => !isR(n)), { k: "call", fn: "sqrt", a: inner });
            den.splice(0, den.length, ...den.filter((n) => !isR(n)));
          }
          // numbers first
          num.sort((a, b) => (strip(b).k === "num") - (strip(a).k === "num"));
          let out = den.length ? { k: "bin", op: "/", l: prod(num), r: prod(den.map(strip)) } : prod(num);
          return sign < 0 ? { k: "neg", e: out } : out;
        }
        const l = P(node.l), r = P(node.r);
        if (node.op === "+" && r.k === "neg") return { k: "bin", op: "-", l, r: wrap(r.e).k === "par" && (r.e.k === "bin" && (r.e.op === "+" || r.e.op === "-")) ? { k: "par", e: r.e } : r.e };
        if (node.op === "+" && l.k === "neg" && r.k !== "neg") return { k: "bin", op: "-", l: r, r: l.e.k === "bin" && (l.e.op === "+" || l.e.op === "-") ? { k: "par", e: l.e } : l.e };
        if (node.op === "-" && (r.k === "bin" && (r.op === "+" || r.op === "-"))) return { k: "bin", op: "-", l, r: { k: "par", e: r } };
        if (node.op === "/") return { k: "bin", op: "/", l: strip(l), r: strip(r) };
        return { k: "bin", op: node.op, l, r };
      }
    }
    return node;
  }

  const api = { nameSym, mathHTML, parseExpression, evaluate, toStr, substitute, countVar, prettify, parseEquation, collectVars, dimOf, render, buildModel, formulaHTML, checkUnits, solve, derivation, suggestions, conditionGains, routeHint };
  root.FormulaEngine = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
