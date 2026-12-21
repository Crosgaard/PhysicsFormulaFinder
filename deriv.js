// Derivatives in "Your own equations": d(expr, t) is replaced by the derivative of expr with respect to t, worked out
// symbolically, so the line becomes an ordinary equation for the solver. d(x, t) with a bare name uses that name's own
// line (x = …), and names with their own line inside expr are put in too (so d(v, t) after v = d(x, t) works).
// Every other name counts as a constant.
(function (root) {
  const E = root.FormulaEngine || require("./engine.js");
  const N = (v) => ({ k: "num", v }), V = (id) => ({ k: "var", id }), B = (op, l, r) => ({ k: "bin", op, l, r });
  const C = (fn, a) => ({ k: "call", fn, a }), NEG = (e) => ({ k: "neg", e });

  function has(n, id) {
    switch (n.k) {
      case "var": return n.id === id;
      case "par": case "neg": return has(n.e, id);
      case "call": return has(n.a, id);
      case "bin": return has(n.l, id) || has(n.r, id);
    }
    return false;
  }

  // d/d(id) of an expression (product, quotient, power and chain rules)
  function diff(n, id) {
    if (!has(n, id)) return N(0);
    const D = (m) => diff(m, id);
    switch (n.k) {
      case "var": return N(1);
      case "par": return D(n.e);
      case "neg": return NEG(D(n.e));
      case "bin": {
        const u = n.l, v = n.r;
        if (n.op === "+" || n.op === "-") return B(n.op, D(u), D(v));
        if (n.op === "*") return !has(u, id) ? B("*", u, D(v)) : !has(v, id) ? B("*", D(u), v) : B("+", B("*", D(u), v), B("*", u, D(v)));
        if (n.op === "/" && !has(v, id)) return B("/", D(u), v);
        if (n.op === "/") return B("/", B("-", B("*", D(u), v), B("*", u, D(v))), B("^", v, N(2)));
        if (n.op === "^") {
          if (!has(v, id)) return B("*", B("*", v, B("^", u, B("-", v, N(1)))), D(u)); // u^c
          if (!has(u, id)) return B("*", B("*", n, C("ln", u)), D(v)); // c^v
          return B("*", n, B("+", B("*", D(v), C("ln", u)), B("/", B("*", v, D(u)), u))); // u^v
        }
        break;
      }
      case "call": {
        const u = n.a, du = D(u);
        const outer = {
          sqrt: () => B("/", N(1), B("*", N(2), C("sqrt", u))),
          cbrt: () => B("/", N(1), B("*", N(3), B("^", C("cbrt", u), N(2)))),
          sin: () => C("cos", u), cos: () => NEG(C("sin", u)), tan: () => B("/", N(1), B("^", C("cos", u), N(2))),
          ln: () => B("/", N(1), u), log: () => B("/", N(1), u), exp: () => C("exp", u), abs: () => B("/", u, C("abs", u)),
          asin: () => B("/", N(1), C("sqrt", B("-", N(1), B("^", u, N(2))))),
          acos: () => NEG(B("/", N(1), C("sqrt", B("-", N(1), B("^", u, N(2)))))),
          atan: () => B("/", N(1), B("+", N(1), B("^", u, N(2)))),
        }[n.fn];
        if (outer) return B("*", outer(), du);
      }
    }
    throw new Error("Can't differentiate this");
  }

  // light tidying, so the worked-out line stays readable (exact: only folds that lose nothing)
  const R = (x) => Number(x.toPrecision(15));
  const isN = (n, v) => n.k === "num" && (v === undefined || n.v === v);
  function simp(n) {
    switch (n.k) {
      case "par": return simp(n.e);
      case "call": return C(n.fn, simp(n.a));
      case "neg": { const e = simp(n.e); return isN(e) ? N(-e.v) : e.k === "neg" ? e.e : NEG(e); }
      case "bin": {
        let l = simp(n.l), r = simp(n.r);
        const op = n.op;
        if (isN(l) && isN(r)) {
          if (op === "+") return N(R(l.v + r.v));
          if (op === "-") return N(R(l.v - r.v));
          if (op === "*") return N(R(l.v * r.v));
          if (op === "/" && r.v && Number.isInteger(l.v / r.v)) return N(l.v / r.v);
          if (op === "^" && Number.isInteger(r.v) && r.v >= 0 && r.v <= 8) return N(R(Math.pow(l.v, r.v)));
        }
        if (op === "+") { if (isN(l, 0)) return r; if (isN(r, 0)) return l; if (r.k === "neg") return simp(B("-", l, r.e)); if (isN(r) && r.v < 0) return B("-", l, N(-r.v)); }
        if (op === "-") { if (isN(r, 0)) return l; if (isN(l, 0)) return simp(NEG(r)); if (r.k === "neg") return simp(B("+", l, r.e)); if (isN(r) && r.v < 0) return B("+", l, N(-r.v)); }
        if (op === "*") { // one number in front of the other factors: 2*a*2*t → 4*a*t
          const fs = [], k = [1], flat = (m) => { if (m.k === "bin" && m.op === "*") { flat(m.l); flat(m.r); } else if (m.k === "neg") { k[0] = -k[0]; flat(m.e); } else if (isN(m)) k[0] *= m.v; else fs.push(m); };
          flat(l); flat(r);
          const c = R(k[0]);
          if (!c || !fs.length) return N(c);
          const prod = fs.reduce((a, b) => B("*", a, b)), body = Math.abs(c) === 1 ? prod : B("*", N(Math.abs(c)), prod);
          return c < 0 ? NEG(body) : body;
        }
        if (op === "/") {
          if (isN(l, 0)) return N(0); if (isN(r, 1)) return l; if (l.k === "neg") return simp(NEG(B("/", l.e, r)));
          if (isN(r) && r.v) { // a number over a number: keep it only if it isn't a short decimal (½ → 0.5, ⅓ stays 1/3)
            const c = l.k === "bin" && l.op === "*" && isN(l.l) ? l.l.v : isN(l) ? l.v : 1, q = R(c / r.v);
            if (String(q).length <= 7) return simp(isN(l) ? N(q) : B("*", N(q), c === 1 ? l : l.r));
          }
        }
        if (op === "^") { if (isN(r, 1)) return l; if (isN(r, 0)) return N(1); }
        return B(op, l, r);
      }
    }
    return n.k === "num" && n.v < 0 ? NEG(N(-n.v)) : n;
  }

  // text the parser reads back, with only the brackets it needs
  const PREC = { "+": 1, "-": 1, "*": 2, "/": 2, "^": 4 };
  function numStr(v) {
    const s = String(v);
    if (!/e/.test(s)) return s;
    const [m, e] = v.toExponential().split("e");
    return "(" + Number(m) + "*10^(" + Number(e) + "))";
  }
  function str(n) { return out(n).s; }
  function out(n) {
    switch (n.k) {
      case "num": return n.v < 0 ? { s: "(-" + numStr(-n.v) + ")", p: 5 } : { s: numStr(n.v), p: 5 };
      case "var": return { s: n.id, p: 5 };
      case "par": return out(n.e);
      case "call": return { s: n.fn + "(" + str(n.a) + ")", p: 5 };
      case "neg": { const e = out(n.e); return { s: "-" + (e.p >= 2 ? e.s : "(" + e.s + ")"), p: 3 }; } // -6*t reads as (−6)·t: the same number
      case "bin": {
        const p = PREC[n.op], l = out(n.l), r = out(n.r);
        let ls = l.s, rs = r.s;
        if (n.op === "^") { if (l.p < 5) ls = "(" + ls + ")"; if (r.p < 4) rs = "(" + rs + ")"; }
        else {
          if (l.p < p) ls = "(" + ls + ")";
          if (r.p < p || (r.p === p && (n.op === "-" || n.op === "/")) || r.p === 3) rs = "(" + rs + ")";
        }
        return { s: ls + n.op + rs, p };
      }
    }
    throw new Error("Cannot print node");
  }

  // ---- the text step: find d( … , name ) and put the worked-out derivative in its place ----
  function closing(s, i) { // index of the bracket that closes s[i] === "("
    for (let k = i, depth = 0; k < s.length; k++) { if (s[k] === "(") depth++; else if (s[k] === ")" && --depth === 0) return k; }
    return -1;
  }
  function topComma(s) { for (let k = 0, depth = 0; k < s.length; k++) { if (s[k] === "(") depth++; else if (s[k] === ")") depth--; else if (s[k] === "," && !depth) return k; } return -1; }
  const hasD = (s) => /(^|[^A-Za-z0-9_])d\s*\(/.test(s);

  // lines: the user's equations. Returns the same lines with every d(…, t) worked out (the solver gets these).
  function expand(lines) {
    const defs = new Map(); // name → right side text, from lines "name = …"
    for (const l of lines) { const m = /^\s*([A-Za-z_]\w*)\s*=(.*)$/.exec(l); if (m && !defs.has(m[1])) defs.set(m[1], m[2]); }
    const done = new Map(), busy = new Set();
    const resolved = (name) => { // the definition as an expression, its own d(…) worked out
      if (done.has(name)) return done.get(name);
      if (busy.has(name)) throw new Error(name + " is defined through itself");
      busy.add(name);
      const e = E.parseExpression(text(defs.get(name)));
      busy.delete(name); done.set(name, e);
      return e;
    };
    const putIn = (n, id, seen) => { // replace names that have their own line (not the variable itself)
      switch (n.k) {
        case "var": if (n.id !== id && defs.has(n.id) && !seen.has(n.id)) { const s2 = new Set(seen).add(n.id); return putIn(resolved(n.id), id, s2); } return n;
        case "par": case "neg": return { k: n.k, e: putIn(n.e, id, seen) };
        case "call": return C(n.fn, putIn(n.a, id, seen));
        case "bin": return B(n.op, putIn(n.l, id, seen), putIn(n.r, id, seen));
      }
      return n;
    };
    function text(s) {
      let res = "", i = 0;
      const re = /(^|[^A-Za-z0-9_])d\s*\(/g;
      let m;
      while ((m = re.exec(s))) {
        const open = m.index + m[0].length - 1, close = closing(s, open);
        if (close < 0) throw new Error("A bracket of d( … ) is not closed");
        const inner = s.slice(open + 1, close), c = topComma(inner);
        if (c < 0) continue; // d(…) without a comma is not a derivative
        const id = inner.slice(c + 1).trim();
        if (!/^[A-Za-z_]\w*$/.test(id)) throw new Error("d(…, t): the second part must be one name");
        let e = E.parseExpression(text(inner.slice(0, c)));
        while (e.k === "par") e = e.e;
        if (e.k === "var" && e.id !== id && !defs.has(e.id)) throw new Error("d(" + e.id + ", " + id + "): give " + e.id + " its own line, " + e.id + " = … in terms of " + id);
        res += s.slice(i, m.index + m[1].length) + "(" + str(simp(diff(putIn(e, id, new Set()), id))) + ")";
        i = close + 1; re.lastIndex = i;
      }
      return res + s.slice(i);
    }
    const bare = (l) => { // "v = (6*t^2-4)" → "v = 6*t^2-4" when the brackets hold the whole side
      const sides = l.split("="); if (sides.length !== 2) return l;
      const tidy = (x) => { const t = x.trim(); return t[0] === "(" && closing(t, 0) === t.length - 1 ? t.slice(1, -1) : t; };
      return tidy(sides[0]) + " = " + tidy(sides[1]);
    };
    return lines.map((l) => { if (!hasD(l)) return l; try { return bare(text(l)); } catch (e) { return e; } }); // an Error for a line that fails
  }

  const api = { diff, simp, str, expand, hasD };
  root.Deriv = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
