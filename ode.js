// Step through time: equations d(x, t) = … (how each quantity changes) are stepped forward from start values with
// RK4 (or Euler), giving x(t) where there is no closed formula, e.g. a pendulum at large amplitude.
// Other lines "name = …" are helpers, worked out at every step in the order written. Every other name is a
// parameter (a box to fill in); g, π and the booklet constants are known.
(function (root) {
  const E = root.FormulaEngine || require("./engine.js");
  const D = root.PHYS_DATA || require("./data.js");
  const CONSTS = {}; D.constants.forEach((c) => (CONSTS[c.id] = c.value));

  // text → { states: [{id, ast}], helpers: [{id, ast}], params: [ids], bad: [lines] }
  function parse(text, tName) {
    const tv = tName || "t", states = [], helpers = [], bad = [];
    for (const raw of String(text || "").split(/[;\n]/)) {
      const l = raw.trim();
      if (!l) continue;
      try {
        let m = /^d\(\s*([A-Za-z_]\w*)\s*,\s*([A-Za-z_]\w*)\s*\)\s*=(.+)$/.exec(l);
        if (m) { if (m[2] !== tv) throw new Error("time must be " + tv); states.push({ id: m[1], ast: E.parseExpression(m[3]) }); continue; }
        m = /^([A-Za-z_]\w*)\s*=(.+)$/.exec(l);
        if (!m) throw new Error("not an equation");
        helpers.push({ id: m[1], ast: E.parseExpression(m[2]) });
      } catch (e) { bad.push(l); }
    }
    const defined = new Set([tv, ...states.map((s) => s.id), ...helpers.map((h) => h.id)]), params = [];
    for (const x of [...states, ...helpers]) for (const id of E.collectVars(x.ast)) if (!defined.has(id) && !(id in CONSTS) && !params.includes(id)) params.push(id);
    return { states, helpers, params, bad, t: tv };
  }

  // run from t = 0 to T in steps of dt. init: start value per state, par: value per parameter.
  // → { t: [...], cols: { id: [...] } } with a column per state and helper
  function run(sys, init, par, dt, T, method) {
    if (!(dt > 0) || !(T > 0)) throw new Error("Δt and the run time must be positive");
    const n = Math.round(T / dt);
    if (n > 200000) throw new Error("too many steps: use a larger Δt");
    const base = Object.assign({}, CONSTS, par), S = sys.states, H = sys.helpers;
    const env = (t, y) => { const v = Object.assign({}, base); v[sys.t] = t; S.forEach((s, i) => (v[s.id] = y[i])); H.forEach((h) => (v[h.id] = E.evaluate(h.ast, v))); return v; };
    const f = (t, y) => { const v = env(t, y); return S.map((s) => E.evaluate(s.ast, v)); };
    let y = S.map((s) => { const v = init[s.id]; if (!Number.isFinite(v)) throw new Error("no start value for " + s.id); return v; });
    const out = { t: [], cols: {} };
    [...S, ...H].forEach((x) => (out.cols[x.id] = []));
    const rec = (t) => { const v = env(t, y); out.t.push(t); [...S, ...H].forEach((x) => out.cols[x.id].push(v[x.id])); };
    rec(0);
    for (let k = 1; k <= n; k++) {
      const t = (k - 1) * dt;
      if (method === "euler") { const a = f(t, y); y = y.map((yi, i) => yi + dt * a[i]); }
      else {
        const k1 = f(t, y), k2 = f(t + dt / 2, y.map((yi, i) => yi + (dt / 2) * k1[i])),
          k3 = f(t + dt / 2, y.map((yi, i) => yi + (dt / 2) * k2[i])), k4 = f(t + dt, y.map((yi, i) => yi + dt * k3[i]));
        y = y.map((yi, i) => yi + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
      }
      if (!y.every(Number.isFinite)) break;
      rec(k * dt);
    }
    return out;
  }

  // value of id at time t (straight line between the two steps around it)
  function at(res, id, t) {
    const T = res.t, c = res.cols[id];
    if (!c || t < T[0] || t > T[T.length - 1]) return NaN;
    let i = Math.min(T.length - 2, Math.floor((t - T[0]) / (T[1] - T[0])));
    if (i < 0) return c[0];
    const u = (t - T[i]) / (T[i + 1] - T[i]);
    return c[i] + u * (c[i + 1] - c[i]);
  }
  // every time id passes through value (interpolated), with the direction (+1 rising, −1 falling)
  function crossings(res, id, value) {
    const T = res.t, c = res.cols[id], out = [];
    for (let i = 1; i < c.length; i++) {
      const a = c[i - 1] - value, b = c[i] - value;
      if (a === 0 && i === 1) continue; // the start value itself is not a crossing
      if ((a < 0 && b >= 0) || (a > 0 && b <= 0)) out.push({ t: T[i - 1] + (T[i] - T[i - 1]) * (a / (a - b)), dir: b > a ? 1 : -1 });
    }
    return out;
  }
  // the period: time between passes through the middle of the swing in the same direction (needs two)
  function period(res, id) {
    const c = res.cols[id]; if (!c || c.length < 3) return NaN;
    const mid = (Math.min(...c) + Math.max(...c)) / 2, x = crossings(res, id, mid);
    if (x.length < 3) return NaN;
    const up = x.filter((q) => q.dir === x[0].dir);
    if (up.length < 2) return NaN;
    return (up[up.length - 1].t - up[0].t) / (up.length - 1);
  }

  // ---- units: each name's SI unit, "" when it can't be told (then it is read and shown in SI) ----
  // booklet names first; a name inside sin/cos/tan is an angle; a few common names; then d(x, t) = y links
  // x and y (y is x's unit per second), both ways, until nothing new is found.
  const U = root.Units || (typeof require !== "undefined" ? require("./units.js") : null);
  const BOOK = new Map(D.variables.map((v) => [v.id, v.unit]));
  const NAMES = { theta: "rad", phi: "rad", alpha: "rad", beta: "rad", l: "m", L: "m", r: "m", h: "m", d: "m", z: "m", vx: "m/s", vy: "m/s", vz: "m/s", ax: "m/s²", ay: "m/s²" };
  const dimsKey = (d) => d.map((x) => Math.round(x * 1e6) / 1e6).join();
  function unitBy(dims, angle) { // the data.units name with these dimensions (angles keep rad)
    if (angle && dims.every((x) => !x)) return "rad";
    const k = dimsKey(dims); return Object.keys(D.units).find((u) => u !== "1" && dimsKey(D.units[u]) === k) || "";
  }
  function units(sys) {
    const u = {}, ids = [...sys.states.map((x) => x.id), ...sys.helpers.map((h) => h.id), ...sys.params];
    const trig = new Set(); const walk = (n) => { if (!n || typeof n !== "object") return; if (n.k === "call" && /^(sin|cos|tan)$/.test(n.fn) && n.a && n.a.k === "var") trig.add(n.a.id); Object.values(n).forEach((c) => (Array.isArray(c) ? c.forEach(walk) : walk(c))); };
    [...sys.states, ...sys.helpers].forEach((x) => walk(x.ast));
    for (const id of ids) u[id] = BOOK.get(id) || (trig.has(id) ? "rad" : NAMES[id] || "");
    const rate = (U0, k) => { const d = D.units[U0]; if (!d) return ""; const o = d.slice(); o[2] += k; return unitBy(o, U0 === "rad" || U0 === "rad/s"); };
    for (let n = 0; n < 4; n++) for (const x of sys.states) {
      const y = x.ast && x.ast.k === "var" ? x.ast.id : null; if (!y || !(y in u)) continue;
      if (u[x.id] && !u[y]) u[y] = rate(u[x.id], -1); else if (u[y] && !u[x.id]) u[x.id] = rate(u[y], 1);
    }
    return u;
  }
  // a typed value → SI: "45" with ° picked, "45°", "2 km", "3*pi"; a unit typed in the box wins over the picked one
  function read(text, si, pick) {
    const { num, unit } = U.splitValue(text);
    if (num === null || !Number.isFinite(num)) return NaN;
    const un = unit || pick || "";
    if (!si) return un ? num * U.parse(un).factor : num;
    try { return U.toSI(num, un, si, D.units, false); } catch (e) { return NaN; }
  }
  const show = (x, si, pick) => (si && pick ? U.fromSI(x, pick, si, D.units, false) : x);

  // ---- the panel (browser only): start-value and parameter boxes, Δt, run time, RK4/Euler, plots and readings ----
  // Used by Graphs → Step Through Time and by Setups & Motion → Your own equations. getS() gives the object the
  // boxes are kept in ({ v, dt, T, m, q, tq, cv }), save() stores it. update(text) reads new equations.
  // top (optional): where the boxes go when they belong above the equations, as in Your own equations
  function panel(box, getS, save, top) {
    const UI = root.UI, esc = UI.esc, num = (x) => UI.num(x), one = (sel) => box.querySelector(sel) || (top && top.querySelector(sel)), q$ = (c) => one("." + c);
    const sym = (id) => E.nameSym(id), plainSym = (id) => String(sym(id)).replace(/<[^>]*>/g, "");
    let un = {}; // each name's SI unit ("" = unknown, read and shown in SI)
    // the unit each box is read in and each result shown in: picked, else ° for angles, else SI ("")
    const pick = (k, si) => { const u = (getS().u || {})[k]; return u !== undefined ? u : si === "rad" ? "°" : ""; };
    const uSel = (k, si) => {
      if (!si) return '<span class="muted small" data-tip="Not a booklet name, so it is read in SI units">SI</span>';
      const cur = pick(k, si), list = U.choices(si, D.units, cur);
      return list.length < 2 ? '<span class="muted">' + esc(si) + "</span>" : '<select class="usel" data-u="' + esc(k) + '">' + list.map((u) => '<option value="' + (u === si ? "" : esc(u)) + '"' + ((u === si ? !cur : u === cur) ? " selected" : "") + ">" + esc(u) + "</option>").join("") + "</select>";
    };
    const unitTxt = (k, si) => (si ? pick(k, si) || si : "");
    const val = (x, k, si) => read(x, si, pick(k, si));
    const tbl = '<table class="t o-in"></table>', boxes = tbl + '<div class="row" style="margin-top:10px"><label class="sym">Δt</label> <input data-o="dt" style="width:70px" placeholder="0.001"> <span class="o-udt"></span> &nbsp; <label class="sym">until</label> <input data-o="T" style="width:70px" placeholder="5"> <span class="o-uT"></span> &nbsp; ' +
      '<span class="seg o-m"><button data-m="rk4" data-tip="Runge–Kutta 4: accurate with large steps">RK4</button><button data-m="euler" data-tip="Euler: x += (dx/dt)·Δt, simple but drifts">Euler</button></span></div>';
    if (top) { top.innerHTML = tbl; box.innerHTML = boxes.slice(tbl.length) + '<div class="o-plots" style="margin-top:12px"></div><div class="o-out" style="max-width:720px"></div>'; }
    else box.innerHTML = '<div class="cols"><div>' + boxes + '</div><div class="o-plots"></div></div><div class="o-out" style="max-width:720px"></div>';
    let sys = parse(""), res = null, sig = "";
    const fill = () => { const S = getS(); q$("o-udt").innerHTML = uSel("dt", "s"); q$("o-uT").innerHTML = uSel("T", "s"); one('[data-o="dt"]').value = S.dt || ""; one('[data-o="T"]').value = S.T || ""; one(".o-m").querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.m === (S.m || "rk4"))); };
    function inputs() {
      const S = getS(), k = sys.states.map((x) => x.id + ":" + un[x.id]).join() + "|" + sys.params.map((p) => p + ":" + un[p]).join();
      if (k === sig) return; sig = k;
      const row = (id, lab) => '<tr' + (top ? ' style="height:48px"' : "") + '><td class="sym">' + lab + '</td><td><input data-v="' + esc(id) + '" style="width:110px" value="' + esc((S.v || {})[id] || "") + '"> ' + uSel(id, un[id]) + "</td></tr>";
      q$("o-in").innerHTML = sys.states.length ? "<tr><th></th><th>value</th></tr>" + sys.states.map((x) => row(x.id, sym(x.id) + " at t = 0")).join("") + sys.params.map((p) => row(p, sym(p))).join("") : "";
    }
    function plot(id) {
      const tu = unitTxt("T", "s"), tf = (x) => show(x, "s", pick("T", "s")), cf = (y) => show(y, un[id], pick(id, un[id])), ut = unitTxt(id, un[id]);
      const T = res.t.map(tf), c = res.cols[id].map(cf), step = Math.max(1, Math.floor(T.length / 600)), pts = [];
      for (let i = 0; i < T.length; i += step) pts.push([T[i], c[i]]);
      pts.push([T[T.length - 1], c[c.length - 1]]);
      const ys = pts.map((q) => q[1]).filter(Number.isFinite).concat(0), y0 = Math.min(...ys), y1 = Math.max(...ys), t1 = T[T.length - 1];
      const X = (x) => 48 + (x / (t1 || 1)) * 356, Y = (y) => 104 - ((y - y0) / (y1 - y0 || 1)) * 80;
      const tk = (x, y, a, t) => '<text x="' + x + '" y="' + y + '" font-size="11" fill="#8b7e74" text-anchor="' + a + '">' + t + "</text>";
      let g = '<svg viewBox="0 0 420 124" width="420" height="124" style="display:block" role="img" aria-label="' + esc(id) + '(t)"><line x1="48" y1="' + Y(0) + '" x2="408" y2="' + Y(0) + '" stroke="#b9b0a7"/><line x1="48" y1="8" x2="48" y2="108" stroke="#b9b0a7"/>';
      g += '<polyline fill="none" stroke="' + (sys.states.some((x) => x.id === id) ? "#ee7a12" : "#23201e") + '" stroke-width="2" points="' + pts.filter((q) => Number.isFinite(q[1])).map((q) => X(q[0]).toFixed(1) + "," + Y(q[1]).toFixed(1)).join(" ") + '"/>';
      for (const y of [y0, y1]) if (y !== 0) g += tk(42, Y(y) + 4, "end", num(y));
      g += tk(42, Y(0) + 4, "end", "0") + tk(X(0), Math.min(122, Y(0) + 14), "middle", "0") + tk(X(t1), Math.min(122, Y(0) + 14), "middle", num(t1) + " " + esc(tu)) + tk(54, 16, "start", esc(plainSym(id)) + (ut ? " (" + esc(ut) + ")" : ""));
      return g + "</svg>";
    }
    function go() {
      const S = getS(), V = S.v || {}, out = q$("o-out");
      res = null; q$("o-plots").innerHTML = ""; out.innerHTML = "";
      if (!sys.states.length) return;
      const init = {}, par = {};
      sys.states.forEach((x) => (init[x.id] = val(V[x.id], x.id, un[x.id])));
      sys.params.forEach((p) => (par[p] = val(V[p], p, un[p])));
      const dt = val(S.dt, "dt", "s"), T = val(S.T, "T", "s"), miss = sys.states.map((x) => x.id).filter((id) => !Number.isFinite(init[id])).concat(sys.params.filter((p) => !Number.isFinite(par[p]))).map(plainSym);
      if (!(dt > 0)) miss.push("Δt"); if (!(T > 0)) miss.push("run time");
      if (miss.length) { out.innerHTML = '<p class="muted">Still needed: ' + miss.map(esc).join(", ") + "</p>"; return; }
      try { res = run(sys, init, par, dt, T, S.m); } catch (e) { out.innerHTML = '<p class="bad">' + esc(e.message) + "</p>"; return; }
      const ids = Object.keys(res.cols);
      q$("o-plots").innerHTML = ids.map(plot).join("");
      if (!ids.includes(S.q)) S.q = ids[0];
      const q = S.q, P = period(res, q), tq = val(S.tq, "T", "s"), cv = val(S.cv, q, un[q]);
      const tu = unitTxt("T", "s"), tOut = (x) => num(show(x, "s", pick("T", "s"))), vOut = (id, x) => num(show(x, un[id], pick(id, un[id]))) + (unitTxt(id, un[id]) ? (unitTxt(id, un[id]) === "°" ? "" : " ") + esc(unitTxt(id, un[id])) : "");
      let h = "";
      if (Number.isFinite(P)) h += '<div class="card answer"><div class="eq">period of ' + esc(plainSym(q)) + ': T = <span class="val final">' + tOut(P) + " " + esc(tu) + "</span></div></div>";
      h += '<div class="row" style="margin-top:10px"><span class="muted">Quantity</span> <select data-o="q">' + ids.map((id) => '<option value="' + esc(id) + '"' + (id === q ? " selected" : "") + ">" + esc(plainSym(id)) + "</option>").join("") + "</select></div>";
      h += '<div class="row" style="margin-top:8px"><span class="muted">reaches</span> <input data-o="cv" style="width:90px" placeholder="0" value="' + esc(S.cv || "") + '"> <span class="muted">' + esc(unitTxt(q, un[q]) || (un[q] ? "" : "SI")) + "</span>";
      if (Number.isFinite(cv)) { const x = crossings(res, q, cv); h += x.length ? ' <span>first at t = <span class="val final">' + tOut(x[0].t) + " " + esc(tu) + "</span></span>" + (x.length > 1 ? ' <span class="muted">then ' + x.slice(1, 6).map((c) => tOut(c.t)).join(", ") + (x.length > 6 ? " …" : "") + " " + esc(tu) + "</span>" : "") : ' <span class="muted">not within the run time</span>'; }
      h += '</div><div class="row" style="margin-top:8px"><span class="muted">at t =</span> <input data-o="tq" style="width:90px" placeholder="1" value="' + esc(S.tq || "") + '"> <span class="muted">' + esc(tu) + "</span>";
      if (Number.isFinite(tq)) h += " " + ids.map((id) => esc(plainSym(id)) + ' = <span class="val final">' + vOut(id, at(res, id, tq)) + "</span>").join(" &nbsp; ");
      out.innerHTML = h + "</div>";
    }
    const apply = (e) => { // boxes apply on Enter or when leaving them
      const t = e.target, S = getS();
      if (t.dataset.u) { (S.u = S.u || {})[t.dataset.u] = t.value; save(); fill(); go(); return; }
      if (t.dataset.v) (S.v = S.v || {})[t.dataset.v] = t.value; else if (t.dataset.o) S[t.dataset.o] = t.value; else return;
      save(); go();
    };
    for (const b of top ? [box, top] : [box]) {
      b.addEventListener("change", apply);
      b.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.tagName === "INPUT") apply(e); });
      b.addEventListener("click", (e) => { const m = e.target.closest(".o-m button[data-m]"); if (!m) return; getS().m = m.dataset.m; save(); fill(); go(); });
    }
    return { update(text) { sys = parse(text); un = units(sys); fill(); inputs(); go(); return sys; }, reset() { sig = ""; } };
  }

  const api = { parse, run, at, crossings, period, CONSTS, panel, units, read };
  root.Stepper = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
