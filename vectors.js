// Directions (cross products, wire field, Lenz) and superposition of point charges / long straight wires.
(function (root) {
  const KE = 8.988e9, MU0 = 1.257e-6;
  const DIRS = { "+x": [1, 0, 0], "-x": [-1, 0, 0], "+y": [0, 1, 0], "-y": [0, -1, 0], "+z": [0, 0, 1], "-z": [0, 0, -1] };
  const WORD = { "+x": "+x (→ right)", "-x": "−x (← left)", "+y": "+y (↑ up the page)", "-y": "−y (↓ down the page)", "+z": "+z (⊙ out of the page)", "-z": "−z (⊗ into the page)" };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => Math.hypot(...a);
  const scale = (a, s) => a.map((x) => x * s);
  // Name a direction vector: a single axis if it is one, else components.
  function name(v) {
    const n = norm(v);
    if (n < 1e-12) return "zero (the vectors are parallel)";
    const u = scale(v, 1 / n);
    for (const [k, d] of Object.entries(DIRS)) if (Math.abs(u[0] - d[0]) < 1e-9 && Math.abs(u[1] - d[1]) < 1e-9 && Math.abs(u[2] - d[2]) < 1e-9) return WORD[k];
    return "(" + u.map((x) => fmt(x)).join(", ") + ") — unit vector";
  }
  // Lenz: loop with normal along axis `normal` (e.g. "+z"), external B along `bdir`, |Φ| increasing or not.
  function lenz(normalAxis, bdir, increasing) {
    const nrm = DIRS[normalAxis], b = DIRS[bdir];
    const dot = nrm[0] * b[0] + nrm[1] * b[1] + nrm[2] * b[2];
    if (dot === 0) return { none: true, text: "B lies in the plane of the loop, so no flux goes through it and nothing is induced." };
    const bind = scale(b, increasing ? -1 : 1);
    const toward = Object.keys(DIRS).find((k) => DIRS[k].every((x, i) => x === bind[i]));
    // Right-hand rule: current is counter-clockwise seen from the side B_ind points toward.
    const ax = toward[1], seenFromPlus = toward[0] === "+";
    const sense = seenFromPlus ? "counter-clockwise" : "clockwise";
    return { none: false, bind: toward, sense, text: `The induced B points ${WORD[toward]} (it ${increasing ? "opposes the increase, so it points against" : "tries to keep the flux, so it points along"} the external B). The current runs <b>${sense}</b> as seen from the +${ax} side${ax === "z" ? " (looking at the page from the front)" : ""}.` };
  }
  // Superposition. sources: [{type:'charge'|'wire', x, y, q|I}] (I > 0 out of the page). point {x,y}. Returns E, V, B and per-source parts.
  function superpose(sources, P) {
    let E = [0, 0], V = 0, B = [0, 0];
    const parts = [];
    for (const s of sources) {
      const dx = P.x - s.x, dy = P.y - s.y, d = Math.hypot(dx, dy);
      if (d < 1e-15) { parts.push({ s, d, skip: true }); continue; }
      if (s.type === "charge") {
        const k = (KE * s.q) / (d * d * d);
        const e = [k * dx, k * dy];
        E = [E[0] + e[0], E[1] + e[1]]; V += (KE * s.q) / d;
        parts.push({ s, d, E: e, mag: Math.hypot(...e), V: (KE * s.q) / d });
      } else {
        const k = (MU0 * s.I) / (2 * Math.PI * d * d); // B = μ0 I/(2π d) · (ẑ × r̂)
        const b = [-k * dy, k * dx];
        B = [B[0] + b[0], B[1] + b[1]];
        parts.push({ s, d, B: b, mag: Math.hypot(...b) });
      }
    }
    return { E, V, B, parts };
  }

  // typed numbers may be little calculations (units.js calc)
  const N = (x) => (typeof window !== "undefined" && window.Units ? window.Units.calc(x) : Number(String(x).replace(",", ".")));
  function fmt(x) { return Number.isFinite(x) ? Number(x.toPrecision(4)).toString() : "—"; }
  const ang = (v) => { const a = (Math.atan2(v[1], v[0]) * 180) / Math.PI; return '<span data-tip="from +x, counter-clockwise">' + fmt(a < 0 ? a + 360 : a) + "°</span>"; };
  const ARROW = { "+x": "→", "-x": "←", "+y": "↑", "-y": "↓", "+z": "⊙", "-z": "⊗" };

  function mount(el) {
    const DEF = { F: "qvB", q: "1", a: "+x", b: "-z", am: "", bm: "", qm: "", wI: "+y", wP: "+x", lN: "+z", lB: "-z", lC: "1" };
    const TABKEYS = { rh: ["F", "q", "a", "b", "am", "bm", "qm"], wire: ["wI", "wP"], lenz: ["lN", "lB", "lC"] };
    const S = Object.assign({ F: "qvB", q: "1", a: "+x", b: "-z", am: "", bm: "", qm: "", wI: "+y", wP: "+x", lN: "+z", lB: "-z", lC: "1",
      src: "charge 0 0 2e-9\ncharge 0.04 0 -2e-9", px: "0.02", py: "0.03", q0: "", I0: "" }, JSON.parse(localStorage.getItem("ff-vec") || "{}"));
    const save = () => localStorage.setItem("ff-vec", JSON.stringify(S));
    const fmt = (x) => (window.UI ? window.UI.num(x) : String(Number(x.toPrecision(4))));
    // ⊙ / ⊗ drawn, so both are the same size in every font
    const icon = (k) => k === "+z" ? '<svg width="14" height="14" viewBox="0 0 14 14" style="vertical-align:-2px"><circle cx="7" cy="7" r="6" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="7" cy="7" r="1.8" fill="currentColor"/></svg>'
      : k === "-z" ? '<svg width="14" height="14" viewBox="0 0 14 14" style="vertical-align:-2px"><circle cx="7" cy="7" r="6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3.3 3.3L10.7 10.7M10.7 3.3L3.3 10.7" stroke="currentColor" stroke-width="1.4"/></svg>' : ARROW[k];
    const dirs = (key, only) => `<span class="seg">${Object.keys(DIRS).filter((k) => !only || only.includes(k)).map((k) => `<button data-d="${key}" data-v="${k}" data-tip="${WORD[k]}" class="${S[key] === k ? "on" : ""}" style="min-width:32px;font-size:15px">${icon(k)}</button>`).join("")}</span>`;
    // sources as rows; S.src (one "charge x y q" / "wire x y I" per line) is what the maths reads
    if (!Array.isArray(S.rows)) S.rows = S.src.split("\n").map((l) => l.trim().split(/\s+/)).filter((t) => t[0]).map((t) => {
      const ty = t[0].toLowerCase() === "wire" ? "wire" : "charge", v = t[3] || "";
      return ty === "wire" ? { t: ty, x: t[1] || "", y: t[2] || "", v: v.replace(/^-/, ""), out: !v.startsWith("-") } : { t: ty, x: t[1] || "", y: t[2] || "", v };
    });
    if (S.I0dir === undefined) { S.I0dir = !String(S.I0).startsWith("-"); S.I0mag = String(S.I0).replace(/^-/, ""); }
    const filled = (x) => String(x).trim() !== "";
    const syncSrc = () => {
      S.src = S.rows.filter((r) => filled(r.x) && filled(r.y) && filled(r.v)).map((r) => [r.t, r.x, r.y, r.t === "wire" ? (r.out ? "" : "-") + r.v : r.v].join(" ")).join("\n");
      S.I0 = filled(S.I0mag) ? (S.I0dir ? "" : "-") + S.I0mag : "";
    };
    const ioSeg = (attr, out) => `<span class="seg"><button ${attr}="1" class="${out ? "on" : ""}" data-tip="${WORD["+z"]}">${icon("+z")}</button><button ${attr}="0" class="${out ? "" : "on"}" data-tip="${WORD["-z"]}">${icon("-z")}</button></span>`;
    function rowsUI() {
      $("#sRows").innerHTML = '<tr><th></th><th>x (m)</th><th>y (m)</th><th colspan="2"></th><th></th></tr>' + S.rows.map((r, i) =>
        `<tr><td class="${r.t === "charge" ? "kq" : "kw"}">${r.t === "charge" ? "charge" : "wire"}</td><td><input data-r="${i}" data-f="x" value="${esc(r.x)}"></td><td><input data-r="${i}" data-f="y" value="${esc(r.y)}"></td>` +
        (r.t === "charge" ? `<td class="sym">q</td><td><input data-r="${i}" data-f="v" value="${esc(r.v)}" placeholder="2e-6"> <span class="muted small">C</span></td>` : `<td>${ioSeg('data-rio="' + i + '" data-io', r.out)}</td><td><input data-r="${i}" data-f="v" value="${esc(r.v)}" placeholder="3"> <span class="muted small">A</span></td>`) +
        `<td><button class="link" data-rdel="${i}" data-tip="Remove">×</button></td></tr>`).join("");
    }
    el.innerHTML = `<div class="tabs" data-for="vec"><button data-tab="rh" class="on">Force &amp; Torque Direction</button><button data-tab="wire">Field Around a Wire</button><button data-tab="lenz">Induced Current</button><button data-tab="sup">Superposition</button><button class="link tabs-clear" id="vClear" data-tip="Clear this tab">Clear</button></div>
<section data-pane="rh" data-of="vec"><div id="rhIn"></div><div id="rhOut"></div></section>
<section data-pane="wire" data-of="vec"><div id="wIn"></div><div id="wOut"></div></section>
<section data-pane="lenz" data-of="vec"><div id="lIn"></div><div id="lOut"></div></section>
<section data-pane="sup" data-of="vec"><p class="muted small" style="margin:0 0 10px">Place point charges and long wires (through the page) at (x, y). Get the total E and B field at P, and the force on a test charge or current there.</p><div class="cols"><div><h3 style="margin-top:0">Sources</h3><table class="t" id="sRows"></table>
<div class="row" style="margin-top:6px"><button class="link" data-add="charge">+ charge</button><button class="link" data-add="wire">+ wire</button></div>
<h3>Field point P</h3><div class="row"><span class="sym">x</span> <input id="sPx" size="7" value="${S.px}"> <span class="sym">y</span> <input id="sPy" size="7" value="${S.py}"> <span class="muted">m</span></div>
<h3>Test object at P</h3><table class="t"><tr><td class="sym">q₀</td><td></td><td><input id="sQ0" size="8" value="${S.q0}" placeholder="2e-6"> <span class="muted small">C</span></td></tr><tr><td class="sym">I₀</td><td>${ioSeg("data-i0", S.I0dir)}</td><td><input id="sI0" size="8" value="${S.I0mag}" placeholder="3"> <span class="muted small">A</span></td></tr></table></div>
<div id="sSk"></div><div style="flex:1 1 380px" id="sOut"></div></div></section>`;
    const $ = (s) => el.querySelector(s);
    const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const L = { qvB: ["v", "B", "F"], ILB: ["L", "B", "F"], muB: ["μ", "B", "τ"], ab: ["a", "b", "a × b"] };
    function inputs() {
      const l = L[S.F];
      $("#rhIn").innerHTML = `<div class="row" style="margin-bottom:10px"><span class="seg">${[["qvB", "F = qv × B"], ["ILB", "F = IL × B"], ["muB", "τ = μ × B"], ["ab", "a × b"]].map(([k, t]) => `<button data-fk="${k}" class="${S.F === k ? "on" : ""}">${t}</button>`).join("")}</span>
${S.F === "qvB" ? `<span class="seg"><button data-q="1" class="${S.q === "1" ? "on" : ""}">+ charge</button><button data-q="-1" class="${S.q === "-1" ? "on" : ""}">− charge</button></span>` : ""}</div>
<table class="t"><tr><td class="sym">${l[0]}</td><td>${dirs("a")}</td><td><input id="am" size="7" value="${S.am}" ></td></tr><tr><td class="sym">${l[1]}</td><td>${dirs("b")}</td><td><input id="bm" size="7" value="${S.bm}" ></td></tr>${S.F === "qvB" ? `<tr><td class="sym">q</td><td></td><td><input id="qm" size="7" value="${S.qm}" ></td></tr>` : ""}</table>`;
      $("#wIn").innerHTML = `<table class="t"><tr><td>current I</td><td>${dirs("wI")}</td></tr><tr><td>point is on the</td><td>${dirs("wP")} <span class="muted">side of the wire</span></td></tr></table>`;
      $("#lIn").innerHTML = `<table class="t"><tr><td>loop lies in</td><td><span class="seg">${[["+z", "the page"], ["+x", "yz-plane"], ["+y", "xz-plane"]].map(([k, t]) => `<button data-d="lN" data-v="${k}" class="${S.lN === k ? "on" : ""}">${t}</button>`).join("")}</span></td></tr>
<tr><td>external B</td><td>${dirs("lB")}</td></tr><tr><td>flux through the loop</td><td><span class="seg"><button data-lc="1" class="${S.lC === "1" ? "on" : ""}" data-tip="B gets stronger, the loop moves into the field, or its area grows">increasing</button><button data-lc="0" class="${S.lC === "0" ? "on" : ""}">decreasing</button></span></td></tr></table>`;
    }
    function run() {
      const l = L[S.F], a = DIRS[S.a], b = DIRS[S.b], sgn = S.F === "qvB" ? +S.q : 1;
      const c = scale(cross(a, b), sgn);
      let h = `<div class="card answer" style="max-width:560px"><div class="label">${l[2]} points</div><div class="eq big final">${name(c)}</div>`;
      const am = N(S.am), bm = N(S.bm), qm = S.F === "qvB" ? N(S.qm) : 1;
      if (am && bm && qm) { const sin = norm(cross(a, b)) / (norm(a) * norm(b)); h += `<div>|${l[2]}| = ${S.F === "qvB" ? "|q|" : ""}${l[0]}${l[1]} sin θ = <span class="val">${fmt(qm * am * bm * sin)}</span></div>`; }
      if (S.F === "qvB" && sgn < 0) h += `<div class="small muted">v × B points ${name(cross(a, b))}; the negative charge flips it.</div>`;
      $("#rhOut").innerHTML = h + "</div>";
      const I = DIRS[S.wI], P = DIRS[S.wP], dot = I[0] * P[0] + I[1] * P[1] + I[2] * P[2];
      $("#wOut").innerHTML = dot ? '<p class="bad">The point has to be beside the wire, not along it.</p>' : `<div class="card answer" style="max-width:560px"><div class="label">B points</div><div class="eq big final">${name(cross(I, P))}</div><div class="small muted">B = μ₀I/(2πr), circling the wire (thumb along I). Parallel currents attract, opposite repel.</div></div>`;
      const ln = lenz(S.lN, S.lB, S.lC === "1");
      $("#lOut").innerHTML = ln.none ? `<p class="muted">${ln.text}</p>` : `<div class="card answer" style="max-width:560px"><div class="label">Induced current</div><div class="eq big final">${ln.sense}</div><div class="small">seen from the ${ln.bind[1] === "z" ? "front of the page (+z)" : "+" + ln.bind[1] + " side"}${ln.bind[0] === "-" ? "" : ""}</div><div class="small muted">Induced B points ${WORD[ln.bind]}: it ${S.lC === "1" ? "opposes the increase" : "keeps the flux from dropping"}.</div></div>`;
      sup();
    }
    function sup() {
      const src = [], bad = [];
      S.src.split("\n").forEach((line, i) => {
        const t = line.trim().split(/\s+/); if (!t[0]) return;
        const [ty, x, y, v] = [t[0].toLowerCase(), ...t.slice(1).map((z) => N(z))];
        if (!["charge", "wire"].includes(ty) || [x, y, v].some((z) => !Number.isFinite(z))) { bad.push(i + 1); return; }
        src.push(ty === "charge" ? { type: "charge", x, y, q: v } : { type: "wire", x, y, I: v });
      });
      const Pt = { x: N(S.px), y: N(S.py) }, r = superpose(src, Pt);
      let s = bad.length ? `<p class="bad">Can't read line ${bad.join(", ")}.</p>` : "";
      if (src.some((q) => q.type === "charge")) s += `<div class="card answer"><div class="label">Electric field at P</div><div class="eq final">|E| = <span class="val">${fmt(norm(r.E))} N/C</span> at ${ang(r.E)}</div><div class="small">E = (${fmt(r.E[0])}, ${fmt(r.E[1])}) N/C · V = ${fmt(r.V)} V</div>` + (Number(S.q0) ? `<div class="small">F on q₀ = (${fmt(S.q0 * r.E[0])}, ${fmt(S.q0 * r.E[1])}) N, |F| = ${fmt(Math.abs(S.q0) * norm(r.E))} N</div>` : "") + "</div>";
      if (src.some((q) => q.type === "wire")) { s += `<div class="card answer"><div class="label">Magnetic field at P</div><div class="eq final">|B| = <span class="val">${fmt(norm(r.B))} T</span> at ${ang(r.B)}</div><div class="small">B = (${fmt(r.B[0])}, ${fmt(r.B[1])}) T</div>`; const I0 = Number(S.I0); if (I0) { const f = [-I0 * r.B[1], I0 * r.B[0]]; s += `<div class="small">F/L on I₀ = (${fmt(f[0])}, ${fmt(f[1])}) N/m, |F/L| = ${fmt(norm(f))} N/m</div>`; } s += "</div>"; }
      s += '<table class="t small"><tr><th>source</th><th>r (m)</th><th>contribution</th><th>size</th><th>angle</th></tr>' + r.parts.map((p) => {
        const lab = p.s.type === "charge" ? `q = ${fmt(p.s.q)} C at (${p.s.x}, ${p.s.y})` : `${icon(p.s.I > 0 ? "+z" : "-z")} ${fmt(Math.abs(p.s.I))} A at (${p.s.x}, ${p.s.y})`;
        if (p.skip) return `<tr><td>${lab}</td><td colspan="4" class="bad">at the point itself</td></tr>`;
        const v = p.E || p.B;
        return `<tr><td>${lab}</td><td>${fmt(p.d)}</td><td>${p.E ? "E" : "B"} = (${fmt(v[0])}, ${fmt(v[1])})</td><td>${fmt(p.mag)} ${p.E ? "N/C" : "T"}</td><td>${ang(v)}</td></tr>`;
      }).join("") + "</table>";
      $("#sOut").innerHTML = s;
      $("#sSk").innerHTML = sketch(src, Pt, r);
    }
    function sketch(src, P, r) {
      const pts = src.map((s) => [s.x, s.y]).concat([[P.x, P.y]]);
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const x0 = Math.min(...xs), y0 = Math.min(...ys), span = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0) || 1;
      const X = (x) => 30 + (200 * (x - x0)) / span, Y = (y) => 240 - (200 * (y - y0)) / span;
      let g = `<svg width="270" height="270">`;
      for (const s of src) {
        const col = s.type === "charge" ? (s.q > 0 ? "#d23c1e" : "#2a2522") : "#23201e", cx = X(s.x), cy = Y(s.y);
        g += `<circle cx="${cx}" cy="${cy}" r="10" fill="#fff" stroke="${col}" stroke-width="2"/>` + (s.type === "charge"
          ? `<path d="M${cx - 5} ${cy}H${cx + 5}${s.q > 0 ? `M${cx} ${cy - 5}V${cy + 5}` : ""}" stroke="${col}" stroke-width="2"/>`
          : s.I > 0 ? `<circle cx="${cx}" cy="${cy}" r="2.6" fill="${col}"/>` : `<path d="M${cx - 5} ${cy - 5}L${cx + 5} ${cy + 5}M${cx + 5} ${cy - 5}L${cx - 5} ${cy + 5}" stroke="${col}" stroke-width="2"/>`);
      }
      g += `<circle cx="${X(P.x)}" cy="${Y(P.y)}" r="3.5" fill="#23201e"/><text x="${X(P.x) + 7}" y="${Y(P.y) - 7}" font-size="12">P</text>`;
      for (const [v, col] of [[r.E, "#d23c1e"], [r.B, "#2a2522"]]) {
        const n = norm(v); if (!n) continue;
        const ex = X(P.x) + (42 * v[0]) / n, ey = Y(P.y) - (42 * v[1]) / n;
        g += `<line x1="${X(P.x)}" y1="${Y(P.y)}" x2="${ex}" y2="${ey}" stroke="${col}" stroke-width="3"/><circle cx="${ex}" cy="${ey}" r="3.5" fill="${col}"/>`;
      }
      return g + `</svg><div class="small muted">${src.some((q) => q.type === "charge") ? '<span style="color:#d23c1e">━</span> E &nbsp; ' : ""}${src.some((q) => q.type === "wire") ? '<span style="color:#2a2522">━</span> B' : ""}</div>`;
    }
    el.addEventListener("click", (e) => {
      if (e.target.closest("#vClear")) {
        const tab = (el.querySelector('.tabs[data-for="vec"] button.on') || {}).dataset;
        if (!tab) return;
        if (tab.tab === "sup") { S.rows = []; S.px = ""; S.py = ""; S.q0 = ""; S.I0mag = ""; S.I0dir = true; syncSrc(); rowsUI(); }
        else (TABKEYS[tab.tab] || []).forEach((k) => (S[k] = DEF[k]));
        save(); inputs(); run();
        return;
      }
      const b = e.target.closest("button"); if (!b || b.closest(".tabs")) return;
      if (b.dataset.d) S[b.dataset.d] = b.dataset.v;
      else if (b.dataset.fk) S.F = b.dataset.fk;
      else if (b.dataset.q) S.q = b.dataset.q;
      else if (b.dataset.lc) S.lC = b.dataset.lc;
      else if (b.dataset.add) { S.rows.push(b.dataset.add === "wire" ? { t: "wire", x: "", y: "", v: "", out: true } : { t: "charge", x: "", y: "", v: "" }); syncSrc(); save(); rowsUI(); run(); return; }
      else if (b.dataset.rdel) { S.rows.splice(+b.dataset.rdel, 1); syncSrc(); save(); rowsUI(); run(); return; }
      else if (b.dataset.rio) { S.rows[+b.dataset.rio].out = b.dataset.io === "1"; syncSrc(); save(); rowsUI(); run(); return; }
      else if (b.dataset.i0 !== undefined) { S.I0dir = b.dataset.i0 === "1"; b.parentElement.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); syncSrc(); save(); run(); return; }
      else return;
      save(); inputs(); run();
    });
    const ids = { am: "am", bm: "bm", qm: "qm", sPx: "px", sPy: "py", sQ0: "q0", sI0: "I0mag" };
    el.addEventListener("input", (e) => {
      const t = e.target;
      if (t.dataset.r !== undefined) { S.rows[+t.dataset.r][t.dataset.f] = t.value; syncSrc(); save(); run(); return; }
      const k = ids[t.id]; if (!k) return; S[k] = t.value; syncSrc(); save(); run();
    });
    syncSrc(); rowsUI(); inputs(); run();
    if (window.UI) window.UI.tabs(el);
  }
  const api = { cross, name, lenz, superpose, DIRS, mount };
  root.Vectors = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
