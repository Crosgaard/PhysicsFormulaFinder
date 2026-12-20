// pV process / cycle calculator for an ideal gas. W = work done BY the gas, Q = heat added TO the gas, ΔU = Q − W.
(function (root) {
  const R = 8.314;
  const TYPES = { isobaric: "isobaric (p constant)", isochoric: "isochoric (V constant)", isothermal: "isothermal (T constant)", adiabatic: "adiabatic (Q = 0, reversible)", linear: "straight line in the pV diagram", other: "other / unknown" };
  const near = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b), 1e-300);

  // spec: {cvR: Cv/R (1.5 mono, 2.5 di), n|null, closed, states:[{p,V,T}] (SI or null), legs:[type...] (leg i goes state i -> i+1, last one closes if closed)}
  function solve(spec) {
    const g = spec.cvR, gamma = (g + 1) / g;
    const S = spec.states.map((s, i) => ({ p: num(s.p), V: num(s.V), T: num(s.T), given: { p: num(s.p) !== null, V: num(s.V) !== null, T: num(s.T) !== null } }));
    let n = num(spec.n);
    const nGiven = n !== null;
    const N = S.length, how = [];
    const L = [];
    for (let i = 0; i < N - 1 + (spec.closed ? 1 : 0); i++) L.push({ i, j: (i + 1) % N, type: spec.legs[i] || "other" });
    const lab = (i) => (spec.labels && spec.labels[i]) || String.fromCharCode(65 + i);
    const set = (s, k, v, why) => { if (s[k] === null && Number.isFinite(v) && v > 0) { s[k] = v; how.push(why); return true; } return false; };
    for (let it = 0, ch = true; ch && it < 100; it++) {
      ch = false;
      S.forEach((s, i) => {
        if (n !== null) {
          if (s.p !== null && s.V !== null) ch = set(s, "T", (s.p * s.V) / (n * R), `T${lab(i)} from the ideal gas law pV = nRT`) || ch;
          if (s.p !== null && s.T !== null) ch = set(s, "V", (n * R * s.T) / s.p, `V${lab(i)} from pV = nRT`) || ch;
          if (s.V !== null && s.T !== null) ch = set(s, "p", (n * R * s.T) / s.V, `p${lab(i)} from pV = nRT`) || ch;
        } else if (s.p !== null && s.V !== null && s.T !== null) { n = (s.p * s.V) / (R * s.T); how.push(`n from pV = nRT in state ${lab(i)}`); ch = true; }
      });
      for (const l of L) {
        const a = S[l.i], b = S[l.j], nm = `${lab(l.i)}→${lab(l.j)}`;
        const copy = (k, why) => { ch = set(b, k, a[k], `${k}${lab(l.j)} = ${k}${lab(l.i)} (${why} ${nm})`) || ch; ch = set(a, k, b[k], `${k}${lab(l.i)} = ${k}${lab(l.j)} (${why} ${nm})`) || ch; };
        // x^ex · y^ey is the same in both states
        const inv = (x, ex, y, ey, why) => {
          for (const [P, Q, pl, ql] of [[a, b, lab(l.i), lab(l.j)], [b, a, lab(l.j), lab(l.i)]]) {
            if (P[x] === null || P[y] === null) continue;
            const c = Math.pow(P[x], ex) * Math.pow(P[y], ey);
            if (Q[x] !== null) ch = set(Q, y, Math.pow(c / Math.pow(Q[x], ex), 1 / ey), `${y}${ql} from ${why} (${nm})`) || ch;
            if (Q[y] !== null) ch = set(Q, x, Math.pow(c / Math.pow(Q[y], ey), 1 / ex), `${x}${ql} from ${why} (${nm})`) || ch;
          }
        };
        if (l.type === "isobaric") copy("p", "isobaric");
        if (l.type === "isochoric") copy("V", "isochoric");
        if (l.type === "isothermal") { copy("T", "isothermal"); inv("p", 1, "V", 1, "pV = constant (isothermal)"); }
        if (l.type === "isobaric") inv("V", 1, "T", -1, "V/T = constant (isobaric)");
        if (l.type === "isochoric") inv("p", 1, "T", -1, "p/T = constant (isochoric)");
        if (l.type === "adiabatic") { inv("p", 1, "V", gamma, "pV^γ = constant (adiabatic)"); inv("T", 1, "V", gamma - 1, "TV^(γ−1) = constant (adiabatic)"); inv("T", gamma, "p", 1 - gamma, "T^γ·p^(1−γ) = constant (adiabatic)"); }
      }
    }
    // nR·T = pV for each state
    const PI = S.map((s) => (s.p !== null && s.V !== null ? s.p * s.V : n !== null && s.T !== null ? n * R * s.T : null));
    const nR = n !== null ? n * R : (() => { for (let i = 0; i < N; i++) if (PI[i] !== null && S[i].T !== null) return PI[i] / S[i].T; return null; })();
    const warn = [];
    S.forEach((s, i) => { if (n !== null && s.p !== null && s.V !== null && s.T !== null && !near(s.p * s.V, n * R * s.T, 0.02)) warn.push(`State ${lab(i)} doesn't fit pV = nRT (off by ${(100 * (s.p * s.V / (n * R * s.T) - 1)).toFixed(1)} %). Check the numbers.`); });
    const legs = L.map((l) => {
      const a = S[l.i], b = S[l.j];
      let W = null, dU = null, Q = null, dS = null;
      if (PI[l.i] !== null && PI[l.j] !== null) dU = g * (PI[l.j] - PI[l.i]);
      if (l.type === "isothermal") dU = 0;
      if (l.type === "isochoric") W = 0;
      if (l.type === "isobaric") { const p = a.p ?? b.p; if (p !== null && a.V !== null && b.V !== null) W = p * (b.V - a.V); }
      if (l.type === "isothermal") { const P = PI[l.i] ?? PI[l.j]; if (P !== null) { if (a.V !== null && b.V !== null) W = P * Math.log(b.V / a.V); else if (a.p !== null && b.p !== null) W = P * Math.log(a.p / b.p); } }
      if (l.type === "adiabatic") { Q = 0; if (dU !== null) W = -dU; }
      if (l.type === "linear" && a.p !== null && b.p !== null && a.V !== null && b.V !== null) W = 0.5 * (a.p + b.p) * (b.V - a.V);
      if (Q === null && W !== null && dU !== null) Q = dU + W;
      // ΔS/(nR) = (Cv/R)·ln(T2/T1) + ln(V2/V1), with T2/T1 = (p2V2)/(p1V1): the sign needs no n
      let dSnR = null;
      if (l.type === "adiabatic") dSnR = 0;
      else if (PI[l.i] !== null && PI[l.j] !== null && a.V !== null && b.V !== null) dSnR = g * Math.log(PI[l.j] / PI[l.i]) + Math.log(b.V / a.V);
      else if (l.type === "isothermal" && a.p !== null && b.p !== null) dSnR = Math.log(a.p / b.p);
      else if (l.type === "isochoric" && PI[l.i] !== null && PI[l.j] !== null) dSnR = g * Math.log(PI[l.j] / PI[l.i]);
      if (dSnR !== null) dS = nR !== null ? nR * dSnR : dSnR === 0 ? 0 : null;
      const dSsign = dSnR;
      return { from: l.i, to: l.j, name: lab(l.i) + "→" + lab(l.j), type: l.type, W, Q, dU, dS, dSsign, dT: a.T !== null && b.T !== null ? b.T - a.T : PI[l.i] !== null && PI[l.j] !== null ? PI[l.j] - PI[l.i] : null };
    });
    const tot = { W: sum(legs.map((l) => l.W)), Q: sum(legs.map((l) => l.Q)), dU: sum(legs.map((l) => l.dU)) };
    if (legs.every((l) => l.Q !== null)) { tot.Qin = legs.reduce((s, l) => s + Math.max(l.Q, 0), 0); tot.Qout = legs.reduce((s, l) => s + Math.max(-l.Q, 0), 0); }
    if (spec.closed && tot.W !== null && tot.Qin !== undefined) {
      if (tot.W > 0) { tot.kind = "heat engine (clockwise in the pV diagram, W > 0)"; tot.e = tot.W / tot.Qin; }
      else if (tot.W < 0) { tot.kind = "refrigerator / heat pump (counter-clockwise, W < 0)"; tot.KR = tot.Qin / -tot.W; tot.KP = tot.Qout / -tot.W; }
    }
    const Ts = S.map((s) => s.T);
    if (spec.closed && Ts.every((t) => t !== null)) { tot.Tmax = Math.max(...Ts); tot.Tmin = Math.min(...Ts); tot.eC = 1 - tot.Tmin / tot.Tmax; tot.KRC = tot.Tmin / (tot.Tmax - tot.Tmin); tot.KPC = tot.Tmax / (tot.Tmax - tot.Tmin); }
    return { states: S, n, nGiven, nR, gamma, legs, tot, how, warn };
  }
  function num(x) { if (x === null || x === undefined || x === "") return null; const v = typeof x === "number" ? x : (typeof window !== "undefined" && window.Units ? window.Units.calc(x) : Number(String(x).replace(",", "."))); return Number.isFinite(v) ? v : null; }
  function sum(a) { return a.every((x) => x !== null) ? a.reduce((s, x) => s + x, 0) : null; }

  // ---------- UI ----------
  const PU = { Pa: 1, kPa: 1e3, bar: 1e5, atm: 101325 }, VU = { "m³": 1, L: 1e-3, "cm³": 1e-6 };
  function mount(el) {
    const S = Object.assign({ N: 4, closed: true, gas: "1.5", cv: "", n: "", pu: "Pa", vu: "m³", tu: "K", vals: {} }, JSON.parse(localStorage.getItem("ff-cycle") || "{}"));
    const save = () => localStorage.setItem("ff-cycle", JSON.stringify(S));
    const L = (i) => String.fromCharCode(65 + i);
    const f = (x) => (x === null || x === undefined ? "" : Math.abs(x) < 1e-12 ? "0" : UI.num(x));
    const eU = "J";
    const nVal = () => (String(S.n).trim() === "1/R" ? 1 / R : num(S.n));
    const sg = (x) => (x === null ? "" : Math.abs(x) < 1e-12 ? "0" : x > 0 ? "+" : "−");
    const sel = (key, obj) => `<select data-s="${key}">${Object.keys(obj).map((u) => `<option${S[key] === u ? " selected" : ""}>${u}</option>`).join("")}</select>`;
    el.innerHTML = `<style>#cyT input{width:90px}#cyT input::placeholder{color:var(--mut);opacity:1}#cyT tr.proc td{font-size:13px}#cyT td.e{white-space:nowrap}#cyT b.s{display:inline-block;width:12px}</style>
<div class="row" style="margin-bottom:14px">
 <span class="seg" data-tip="Gas: C<sub>V</sub> = 3/2 R (monatomic) or 5/2 R (diatomic, air)"><button data-gas="1.5">monatomic</button><button data-gas="2.5">diatomic</button><button data-gas="c">other</button></span><span id="cyCvL" class="muted small">C<sub>V</sub>/R</span> <input id="cyCv" size="5" placeholder="2.5" data-tip="C<sub>V</sub> divided by R">
 <span class="muted small" style="margin-left:6px">n</span> <input id="cyN" size="9" placeholder="0.5"> <span class="muted small">mol</span><button id="cyNR" class="sm" data-tip="For questions without numbers: sets n = 1/R (click again to undo). Put p = V = 1 in state A, then energies read in units of p₁V₁ and temperatures in units of p₁V₁/nR.">nR = 1</button>
 <span class="seg"><button data-closed="0">open chain</button><button data-closed="1">closed cycle</button></span>
 <span class="muted small" style="margin-left:8px">Units</span> ${sel("pu", PU)} ${sel("vu", VU)} <select data-s="tu"><option${S.tu === "K" ? " selected" : ""}>K</option><option${S.tu === "°C" ? " selected" : ""}>°C</option></select>
 <span style="flex:1"></span><button class="link" id="cyClear">Clear</button></div>
<div class="cols"><div><div class="cyBox"><table class="t" id="cyT"></table></div><div class="row" style="margin-top:6px"><button class="link" id="cyAdd">+ state</button><button class="link" id="cyDel">− state</button></div><div id="cyWarn" class="bad small"></div></div>
<div style="flex:0 1 400px"><div id="cySum"></div><div id="cySk"></div><details class="small hidden" id="cyHow"></details>
<details class="small" style="margin-top:12px"><summary class="muted">Process formulas</summary><table class="t" style="margin-top:6px"><tr><th></th><th>W (by the gas)</th><th>Q</th><th>ΔU</th></tr>
<tr><td><b>isobaric</b></td><td>pΔV</td><td>nC<sub>p</sub>ΔT</td><td>nC<sub>V</sub>ΔT</td></tr>
<tr><td><b>isochoric</b></td><td>0</td><td>nC<sub>V</sub>ΔT</td><td>= Q</td></tr>
<tr><td><b>isothermal</b></td><td>nRT ln(V<sub>2</sub>/V<sub>1</sub>)</td><td>= W</td><td>0</td></tr>
<tr><td><b>adiabatic</b></td><td>(p<sub>1</sub>V<sub>1</sub> − p<sub>2</sub>V<sub>2</sub>)/(γ − 1)</td><td>0</td><td>= −W</td></tr>
<tr><td colspan="4" class="muted">ΔU = Q − W for every process. C<sub>p</sub> = C<sub>V</sub> + R.</td></tr></table></details></div></div>`;
    const $ = (s) => el.querySelector(s);
    // the table's box changes height smoothly when states are added or removed
    const boxH = () => $(".cyBox").offsetHeight;
    const boxTo = (h0, wait) => { const b = $(".cyBox"), h1 = b.offsetHeight; if (h0 === h1 || matchMedia("(prefers-reduced-motion: reduce)").matches) return; b.animate([{ height: h0 + "px", overflow: "hidden" }, { height: h1 + "px", overflow: "hidden" }], { duration: 420, delay: wait, easing: "cubic-bezier(.34,1.2,.64,1)" }); };
    function table() {
      el.querySelectorAll("[data-gas]").forEach((b) => b.classList.toggle("on", b.dataset.gas === S.gas));
      el.querySelectorAll("[data-closed]").forEach((b) => b.classList.toggle("on", (b.dataset.closed === "1") === S.closed));
      $("#cyCv").classList.toggle("collapsed", S.gas !== "c"); $("#cyCvL").hidden = S.gas !== "c"; $("#cyNR").classList.toggle("on", S.n === "1/R"); $("#cyCv").value = S.cv; $("#cyN").value = S.n;
      const tu = S.tu;
      let h = `<tr><th></th><th>p (${S.pu})</th><th>V (${S.vu})</th><th>T (${tu})</th><th data-tip="Work done BY the gas">W (J)</th><th data-tip="Heat added TO the gas">Q (J)</th><th>ΔU (J)</th><th>ΔS (J/K)</th></tr>`;
      for (let i = 0; i < S.N; i++) {
        h += `<tr><td class="sym">${L(i)}</td>` + ["p", "V", "T"].map((k) => `<td><input data-v="${k}${i}" value="${S.vals[k + i] ?? ""}"></td>`).join("") + `<td colspan="4"></td></tr>`;
        if (i < S.N - 1 || S.closed) h += `<tr class="proc"><td>↓</td><td colspan="3"><select data-v="leg${i}">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}"${(S.vals["leg" + i] || "other") === k ? " selected" : ""}>${v}</option>`).join("")}</select> <span class="muted">${L(i)} → ${L((i + 1) % S.N)}</span></td>` + ["W", "Q", "dU", "dS"].map((k) => `<td class="e" id="cy_${k}${i}"></td>`).join("") + "</tr>";
      }
      h += `<tr><td colspan="4" style="text-align:right" class="muted">total</td>${["W", "Q", "dU"].map((k) => `<td class="e" id="cy_t${k}"></td>`).join("")}<td></td></tr>`;
      $("#cyT").innerHTML = h;
      run();
    }
    function run() {
      const pu = PU[S.pu], vu = VU[S.vu], tc = S.tu === "°C";
      const cvR = S.gas === "c" ? num(S.cv) : +S.gas;
      const conv = (k, x) => { x = num(x); if (x === null) return null; return k === "p" ? x * pu : k === "V" ? x * vu : tc ? x + 273.15 : x; };
      const back = (k, x) => (k === "p" ? x / pu : k === "V" ? x / vu : tc ? x - 273.15 : x);
      if (!cvR) { $("#cySum").innerHTML = '<p class="bad">Give C<sub>V</sub>/R.</p>'; return; }
      const spec = { cvR, n: nVal(), closed: S.closed, states: [], legs: [] };
      for (let i = 0; i < S.N; i++) { spec.states.push({ p: conv("p", S.vals["p" + i]), V: conv("V", S.vals["V" + i]), T: conv("T", S.vals["T" + i]) }); spec.legs.push(S.vals["leg" + i] || "other"); }
      const r = solve(spec);
      r.states.forEach((s, i) => ["p", "V", "T"].forEach((k) => { const inp = el.querySelector(`[data-v="${k}${i}"]`); if (inp) inp.placeholder = !s.given[k] && s[k] !== null ? f(back(k, s[k])) : ""; }));
      const cell = (x) => (x === null ? '<span class="muted">?</span>' : Math.abs(x) < 1e-12 ? '<b class="s"></b> 0' : `<b class="s">${sg(x)}</b> ${f(Math.abs(x))}`);
      r.legs.forEach((l, i) => { const set = (k, x) => { const c = el.querySelector("#cy_" + k + i); if (c) c.innerHTML = k === "dS" ? (l.dSsign === null ? '<span class="muted">?</span>' : Math.abs(l.dSsign) < 1e-12 || (l.dS !== null && Math.abs(l.dS) < 1e-12) ? '<b class="s"></b> 0' : `<b class="s">${sg(l.dSsign)}</b> ${l.dS === null ? "" : f(Math.abs(l.dS))}`) : cell(x); }; set("W", l.W); set("Q", l.Q); set("dU", l.dU); set("dS", l.dS); });
      const t = r.tot;
      [["W", t.W], ["Q", t.Q], ["dU", t.dU]].forEach(([k, x]) => { const c = el.querySelector("#cy_t" + k); if (c) c.innerHTML = x === null ? "" : `<b>${f(x)}</b>`; });
      let s = "";
      if (t.kind) s += `<div class="card answer"><div class="label">${t.W > 0 ? "Heat engine" : "Refrigerator / heat pump"}</div><div class="eq final">` + (t.e !== undefined ? `e = W/Q<sub>in</sub> = <span class="val">${f(t.e)}</span>` : `K<sub>R</sub> = <span class="val">${f(t.KR)}</span> &nbsp; K<sub>P</sub> = <span class="val">${f(t.KP)}</span>`) + `</div><div class="small muted">Q<sub>in</sub> = ${f(t.Qin)} ${eU}, Q<sub>out</sub> = ${f(t.Qout)} ${eU}, W = ${f(t.W)} ${eU}</div>` +
        (t.eC !== undefined ? `<div class="small" data-tip="Carnot limit between the lowest and highest temperature in the cycle">Carnot (${f(t.Tmin)} K – ${f(t.Tmax)} K): e<sub>C</sub> = ${f(t.eC)}, K<sub>R,C</sub> = ${f(t.KRC)}, K<sub>P,C</sub> = ${f(t.KPC)}</div>` : "") + "</div>";
      $("#cySum").innerHTML = s;
      $("#cyWarn").innerHTML = r.warn.join("<br>");
      $("#cyHow").innerHTML = r.how.length ? `<summary class="muted">How the missing values were found (${r.how.length})</summary><ol>${r.how.map((x) => "<li>" + x + "</li>").join("")}</ol>` : "";
      $("#cyHow").classList.toggle("hidden", !r.how.length);
      $("#cySk").innerHTML = sketch(r, spec);
    }
    function sketch(r, spec) {
      const St = r.states; if (St.some((s) => s.p === null || s.V === null)) return "";
      const pts = [];
      for (const l of r.legs) {
        const a = St[l.from], b = St[l.to];
        for (let k = 0; k <= 30; k++) {
          const V = a.V + ((b.V - a.V) * k) / 30; let p = a.p + ((b.p - a.p) * k) / 30;
          if (l.type === "isothermal" && a.V !== b.V) p = (a.p * a.V) / V;
          if (l.type === "adiabatic" && a.V !== b.V) p = a.p * Math.pow(a.V / V, r.gamma);
          pts.push([V, p, k === 0 ? L(l.from) : ""]);
        }
      }
      if (!spec.closed) pts.push([St[St.length - 1].V, St[St.length - 1].p, L(St.length - 1)]);
      const Vs = pts.map((q) => q[0]), Ps = pts.map((q) => q[1]);
      const v0 = Math.min(...Vs), v1 = Math.max(...Vs), p0 = Math.min(...Ps), p1 = Math.max(...Ps);
      const X = (V) => 40 + (320 * (V - v0)) / (v1 - v0 || 1), Y = (p) => 210 - (180 * (p - p0)) / (p1 - p0 || 1);
      return `<svg width="390" height="240" style="margin-top:8px"><line x1="34" y1="220" x2="380" y2="220" stroke="#bbb"/><line x1="34" y1="12" x2="34" y2="220" stroke="#bbb"/><text x="370" y="236" font-size="12" fill="#6f6a66">V</text><text x="18" y="20" font-size="12" fill="#6f6a66">p</text><polyline fill="${spec.closed ? "#fff1e4" : "none"}" stroke="#ee7a12" stroke-width="2.5" points="${pts.map((q) => X(q[0]).toFixed(1) + "," + Y(q[1]).toFixed(1)).join(" ")}"/>${pts.filter((q) => q[2]).map((q) => `<circle cx="${X(q[0])}" cy="${Y(q[1])}" r="4" fill="#2a2522"/><text x="${X(q[0]) + 6}" y="${Y(q[1]) - 6}" font-size="13" font-weight="bold" fill="#23201e">${q[2]}</text>`).join("")}</svg>`;
    }
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.gas) S.gas = b.dataset.gas;
      else if (b.dataset.closed) S.closed = b.dataset.closed === "1";
      else if (b.id === "cyNR") S.n = S.n === "1/R" ? "" : "1/R";
      else if (b.id === "cyAdd") {
        if (S.N >= 8) return; const h0 = boxH(); S.N++; save(); table(); boxTo(h0, 0);
        const rows = [...$("#cyT").querySelectorAll("tr")], last = rows.findIndex((r) => r.querySelector('[data-v="p' + (S.N - 1) + '"]'));
        rows.slice(last - 1, rows.length - 1).forEach((r) => r.classList.add("row-in"));
        return;
      }
      else if (b.id === "cyDel") {
        if (S.N <= 2) return;
        // fold the last state (and its process row) away, then redraw
        const rows = [...$("#cyT").querySelectorAll("tr")], last = rows.findIndex((r) => r.querySelector('[data-v="p' + (S.N - 1) + '"]'));
        rows.slice(last - 1, rows.length - 1).forEach((r) => r.classList.add("row-out"));
        setTimeout(() => { const h0 = boxH(); S.N--; save(); table(); boxTo(h0, 0); }, 330);
        return;
      }
      else if (b.id === "cyClear") S.vals = {};
      else return;
      save(); table();
    });
    el.addEventListener("input", (e) => {
      const t = e.target;
      if (t.dataset.v) S.vals[t.dataset.v] = t.value;
      else if (t.dataset.s) { S[t.dataset.s] = t.value; save(); table(); return; }
      else if (t.id === "cyCv") S.cv = t.value;
      else if (t.id === "cyN") S.n = t.value;
      else return;
      save(); run();
    });
    table();
  }
  const api = { solve, mount, R, TYPES };
  root.Cycle = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
