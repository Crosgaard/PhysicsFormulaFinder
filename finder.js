// Formula Finder page: state, rendering of the topic/item columns, the known-quantities box and the results.
(function () {
  const E = window.FormulaEngine, A = window.FormulaAlgebra, Un = window.Units, esc = UI.esc;
  const model = E.buildModel(window.PHYS_DATA);
  const $ = (id) => document.getElementById(id);
  const state = JSON.parse(localStorage.getItem("ff-state") || '{"givens":[],"conds":[],"target":""}');
  state.vals = state.vals || {}; state.outUnit = state.outUnit || {};
  { // quantities merged on 2026-12-19 (h_i = y0, h_f = y, l = d, V0 = V1, thermal ΔV = ΔV); drop ids that no longer exist
    const MERGED = { hi: "y0", hf: "y", l: "d", V0: "V1", dVx: "dV" }, ok = (id) => model.vars.has(id);
    const fix = (id) => MERGED[id] || id;
    state.givens = [...new Set((state.givens || []).map(fix))].filter(ok);
    state.target = state.target && !state.target.startsWith("group:") ? (ok(fix(state.target)) ? fix(state.target) : "") : state.target;
    for (const k of Object.keys(state.vals)) if (MERGED[k]) { state.vals[MERGED[k]] = state.vals[k]; delete state.vals[k]; }
  }
  const save = () => localStorage.setItem("ff-state", JSON.stringify(state));

  const DOMAIN = { "Kinematics": "mech", "Circular motion & rotation": "mech", "Forces": "mech", "Flywheels & materials": "mech", "Work & energy": "mech", "Momentum & collisions": "mech", "Gravitation": "mech",
    "Heat": "heat", "Gases": "heat", "Heat engines & heat pumps": "heat", "Electric charges & fields": "em", "Current & resistance": "em", "Magnetism": "em", "Induction": "em" };
  const DNAME = { mech: "Mechanics", heat: "Heat & gases", em: "Electricity & magnetism" };
  // plain unit drop-down: SI unit first (value ""), then common alternatives
  function unitSel(attrs, v, cur) {
    const si = v.unit === "1" ? "" : v.unit;
    // every unit (SI one included) from smallest to largest, by what 1 of it is in SI
    const list = Un.choices(v.unit, model.data.units, cur);
    return '<select class="usel" ' + attrs + '>' + list.map((u) => '<option value="' + (u === si ? "" : esc(u)) + '"' + ((u === si ? !cur || cur === si : u === cur) ? " selected" : "") + ">" + esc(u || "–") + "</option>").join("") + "</select>";
  }
  const short = (v) => { const m = v.name.match(/^(.*?)\s*\((.*)\)\s*$/); if (!m) return v.name; const k = m[2].match(/^(initial|final|state \d)/); return k ? m[1] + ", " + k[1] : m[1]; };
  const cShort = (c) => c.label.replace(/\s*\(.*\)\s*$/, "");
  const cTip = (c) => (cShort(c) === c.label ? "" : ' data-tip="' + esc(c.label) + '"');
  // Pairs of situations that can't both hold: used only to hide suggestions.
  const EXCL = [["projectile", "free_fall", "const_vel"], ["horizontal_launch", "free_fall", "const_vel"], ["lands_y0", "free_fall", "const_vel"], ["same_height", "free_fall", "const_vel"],
    ["const_vel", "from_rest", "ends_at_rest", "const_acc"], ["ends_at_rest", "projectile", "horizontal_launch"],
    ["pe_gravity", "pe_spring", "pe_grav_spring", "pe_newton", "pe_electric"], ["no_rotation", "rolling", "pure_rotation"], ["no_nc", "friction_only"],
    ["shape_point", "shape_disk", "shape_solid_sphere", "shape_hollow_sphere", "shape_rod"], ["elastic", "perfectly_inelastic"], ["obj2_rest", "both_rest"],
    ["no_phase", "melting", "boiling", "heat_and_melt", "heat_and_boil"], ["monatomic", "diatomic"], ["isochoric", "isobaric", "isothermal", "adiabatic"],
    ["e_point", "e_line", "e_plane"], ["src_wire", "src_loop_center", "src_loop_axis", "src_solenoid", "src_toroid"], ["square_loop", "circular_loop"]];
  const clashes = (a, b) => EXCL.some((g) => g.includes(a) && g.includes(b));
  const plain = (s) => String(s).replace(/<[^>]+>/g, "");
  const tipVar = (v) => esc(v.name) + " · " + esc(v.unit === "1" ? "no unit" : v.unit);
  const symLink = (id) => { const v = model.vars.get(id); return '<a class="sym" data-target="' + id + '">' + v.sym + "</a>"; };
  const fmtN = (x) => UI.num(x);
  const groups = (items) => { const m = new Map(); items.forEach((x) => { if (!m.has(x.group)) m.set(x.group, []); m.get(x.group).push(x); }); return m; };

  // ---------- left: picker ----------
  const ORDER = { mech: 0, heat: 1, em: 2 };
  const VG = new Map([...groups(window.PHYS_DATA.variables)].sort((a, b) => ORDER[DOMAIN[a[0]] || "mech"] - ORDER[DOMAIN[b[0]] || "mech"]));
  const corder = (id) => { const i = window.APP_MAP.CORDER.indexOf(id); return i < 0 ? 999 : i; };
  const CG = groups([...window.PHYS_DATA.conditions].filter((c) => !window.APP_MAP.IMPLIED.includes(c.id)).sort((a, b) => corder(a.id) - corder(b.id)));
  state.topic = state.topic || "Kinematics";
  const nameHTML = (n) => esc(n.replace(/\s*\(.*\)\s*$/, ""));
  const fullTip = (n, unit) => (/\(.*\)\s*$/.test(n) || unit ? ' data-tip="' + esc(n) + (unit ? " · " + esc(unit) : "") + '"' : "");
  const varRow = (v) => { const by = condSets().get(v.id); return '<label class="pick' + (state.givens.includes(v.id) ? " on" : "") + (by ? " off" : "") + '"' + (by ? ' data-tip="Filled in by “' + esc(cShort(model.conds.get(by))) + '”. Change it under Known."' : /\(.*\)\s*$/.test(v.name) ? fullTip(v.name, "") : "") + '><input type="checkbox" data-var="' + v.id + '"' + (by ? " disabled" : "") + (state.givens.includes(v.id) ? " checked" : "") + '><span class="sym">' + v.sym + "</span><span>" + nameHTML(v.name) + '</span><span class="u">' + esc(v.unit === "1" ? "" : v.unit) + "</span></label>"; };
  const offBy = (id) => window.PHYS_DATA.conditions.find((o) => state.conds.includes(o.id) && o.excl.includes(id));
  const condRow = (c) => { const off = offBy(c.id); return '<label class="pick cond' + (window.APP_MAP.REQUIRES[c.id] ? " sub" : "") + (state.conds.includes(c.id) ? " on" : "") + (off ? " off" : "") + '"' + fullTip(off ? c.label + " — not used together with “" + off.label + "”" : c.label, "") + '><input type="checkbox" data-cond="' + c.id + '"' + (state.conds.includes(c.id) ? " checked" : "") + "><span>" + nameHTML(c.label) + "</span></label>"; };
  function buildPicker() {
    // each category title is itself selectable (= everything in that category)
    let o = '<option value="">Choose a quantity…</option>';
    for (const [g, list] of VG) o += '<option class="cat" value="group:' + esc(g) + '">' + esc(UI.tc(g)) + "</option>" + list.map((v) => '<option value="' + v.id + '">' + plain(v.sym) + " · " + esc(plain(v.name)) + (v.unit === "1" ? "" : " [" + esc(v.unit) + "]") + "</option>").join("");
    $("target").innerHTML = o;
  }
  function renderTopics() {
    let h = "", last = "";
    for (const [g, list] of VG) {
      const d = DOMAIN[g] || "mech";
      if (d !== last) { h += '<li class="domain">' + UI.tc(DNAME[d]) + "</li>"; last = d; }
      const n = list.filter((v) => state.givens.includes(v.id)).length + (CG.get(g) || []).filter((c) => state.conds.includes(c.id)).length;
      h += '<li data-topic="' + esc(g) + '"' + (state.topic === g && !$("q").value.trim() ? ' class="on"' : "") + ">" + esc(UI.tc(g)) + (n ? '<span class="cnt">' + n + "</span>" : "") + "</li>";
    }
    h += '<li class="domain">Reference</li><li data-topic="__const"' + (state.topic === "__const" && !$("q").value.trim() ? ' class="on"' : "") + ">Constants</li>";
    $("topics").innerHTML = h;
  }
  // ---- situations: tick/untick with the rules in mapping.js (one per SWAP group, refinements need their parent).
  //      IMPLIED ones (constant a, no rotation) are never shown: they are added for the engine unless a clashing one is ticked ----
  const COND = (id) => window.PHYS_DATA.conditions.find((c) => c.id === id);
  const clashC = (a, b) => a !== b && (window.APP_MAP.SWAP.some((g) => g.includes(a) && g.includes(b)) || COND(a).excl.includes(b) || COND(b).excl.includes(a));
  function setCond(id, on) {
    const M = window.APP_MAP;
    if (on) {
      const add = [id]; if (M.REQUIRES[id]) add.push(M.REQUIRES[id]);
      state.conds = [...state.conds.filter((x) => !add.some((a) => clashC(a, x))), ...add.filter((a) => !state.conds.includes(a))];
      for (const a of add) for (const v of Object.keys(model.conds.get(a).sets)) { state.givens = state.givens.filter((x) => x !== v); delete state.vals[v]; }
    } else state.conds = state.conds.filter((x) => x !== id && M.REQUIRES[x] !== id);
    normConds();
  }
  function normConds() {
    const M = window.APP_MAP; state.cvals = state.cvals || {};
    state.conds = state.conds.filter((c) => !M.IMPLIED.includes(c) && (!M.REQUIRES[c] || state.conds.includes(M.REQUIRES[c])));
    const cs = condSets(); for (const id of Object.keys(state.cvals)) if (!cs.has(id)) delete state.cvals[id];
  }
  // values filled in by ticked situations (v₀ = 0, a = −g …): shown apart from your givens, editable, and not selectable as givens
  const condSets = () => { const m = new Map(); for (const c of state.conds) for (const id of Object.keys(model.conds.get(c).sets)) if (!m.has(id)) m.set(id, c); return m; };
  const effConds = () => [...state.conds, ...window.APP_MAP.IMPLIED.filter((a) => !state.conds.some((x) => clashC(a, x)))];
  const MAP = window.APP_MAP, STOP = new Set(["which", "where", "there", "their", "these", "about", "after", "before", "being", "other", "while", "until", "under", "above", "below", "between", "following", "assume", "given", "value", "what", "object", "statement", "statements", "correct"]);
  // copy the answer (full precision, in the unit picked under "in") to paste into Python or another page
  const copyBtn = (vals, ou, v) => { let xs = vals; try { if (ou) xs = vals.map((x) => Un.fromSI(x, ou, v.unit, model.data.units, Un.isAbsTemp(v))); } catch (e) { /* SI */ }
    return '<button class="link copy" data-copy="' + esc(xs.map((x) => String(+x.toPrecision(10))).join(", ")) + '" data-tip="Copy the number">Copy</button>'; };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-copy]"); if (!b) return;
    const txt = b.dataset.copy, done = () => { b.textContent = "Copied"; setTimeout(() => (b.textContent = "Copy"), 1200); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(done, () => {});
    else { const t = document.createElement("textarea"); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); done(); } catch (er) { /* none */ } t.remove(); }
  });
  const routeRow = (r) => '<a class="route" href="' + r.id + '"><span>' + esc(r.label) + '</span><span class="small muted">' + esc(r.why) + "</span></a>";
  // "Also used here": quantities that live in another topic but that this topic's formulas use a lot
  // (same field of physics, in at least 3 of its formulas, at most 4). A formula's topic is where most of its quantities live.
  const ALSO = (() => {
    const own = new Map(window.PHYS_DATA.variables.map((v) => [v.id, v.group])), out = new Map();
    const home = (f) => { const c = {}; f.vars.forEach((x) => { const g = own.get(x); if (g) c[g] = (c[g] || 0) + 1; }); const mx = Math.max(0, ...Object.values(c)); return Object.keys(c).filter((k) => c[k] === mx); };
    const homes = model.formulas.map((f) => [f, home(f)]);
    for (const g of VG.keys()) {
      const listed = new Set((MAP.SUB[g] || []).flatMap((x) => x[1])), cnt = new Map();
      homes.forEach(([f, hs]) => { if (hs.includes(g)) f.vars.forEach((x) => { const o = own.get(x); if (o && o !== g && DOMAIN[o] === DOMAIN[g] && !listed.has(x)) cnt.set(x, (cnt.get(x) || 0) + 1); }); });
      out.set(g, [...cnt].filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([x]) => x));
    }
    return out;
  })();
  const alsoRows = (g) => { const ids = ALSO.get(g) || []; return ids.length ? '<h4 class="sub">Also used here</h4>' + ids.map((id) => varRow(model.vars.get(id))).join("") : ""; };
  // a topic's quantities in its sub-groups (mapping.js SUB), most used first; the rest under "Other"
  function subRows(g) {
    const subs = MAP.SUB[g], all = VG.get(g) || [];
    if (!subs) return all.map(varRow).join("") + alsoRows(g);
    const listed = new Set(subs.flatMap((x) => x[1]));
    const rest = all.filter((v) => !listed.has(v.id));
    return subs.map(([name, ids]) => '<h4 class="sub">' + esc(name) + "</h4>" + ids.map((id) => varRow(model.vars.get(id))).join("")).join("") + (rest.length ? '<h4 class="sub">Other</h4>' + rest.map(varRow).join("") : "") + alsoRows(g);
  }
  function renderItems() {
    const s = $("q").value.trim().toLowerCase();
    let h = "";
    if (s) {
      // words from the question: synonyms add quantities, routes point to the page that solves that kind of question
      const words = s.split(/[\s,.;:!?]+/).filter((w) => w.length > 2);
      const syn = new Set(); for (const [k, ids] of Object.entries(MAP.SYN)) if (s.includes(k) || (!k.includes(" ") && words.some((w) => k.startsWith(w)))) ids.forEach((i) => syn.add(i));
      const vs = window.PHYS_DATA.variables.filter((v) => syn.has(v.id) || (v.name + " " + v.id + " " + v.unit + " " + plain(v.sym)).toLowerCase().includes(s));
      const csyn = new Set(); for (const [k, ids] of Object.entries(MAP.CSYN)) if (s.includes(k)) ids.forEach((i) => csyn.add(i));
      const cs = window.PHYS_DATA.conditions.filter((c) => !MAP.IMPLIED.includes(c.id) && (csyn.has(c.id) || c.label.toLowerCase().includes(s) || (words.length <= 3 && words.some((w) => w.length > 4 && !STOP.has(w) && c.label.toLowerCase().includes(w)))));
      const rs = MAP.ROUTES.filter((r) => r.keys.some((k) => s.includes(k) || (s.length > 2 && k.startsWith(s))));
      h = "<h2>Search</h2>" + (rs.length ? "<h3>Solve it on</h3>" + rs.map(routeRow).join("") : "") + (cs.length ? "<h3>Situation</h3>" + cs.map(condRow).join("") : "") + (vs.length ? "<h3>Quantities</h3>" + vs.map(varRow).join("") : "") + (vs.length || cs.length || rs.length ? "" : '<p class="muted">No match</p>');
    } else if (state.topic === "__const") {
      h = '<h2>Constants</h2><table class="t">' + window.PHYS_DATA.constants.filter((c) => c.id !== "pi").map((c) => '<tr><td class="sym">' + c.sym + "</td><td>" + esc(c.name.charAt(0).toUpperCase() + c.name.slice(1)) + '<div class="small muted">' + c.value + " " + esc(c.unit) + "</div></td></tr>").join("") + "</table>";
    } else {
      const g = state.topic;
      const rs = MAP.ROUTES.filter((r) => r.topics.includes(g));
      h = "<h2>" + esc(UI.tc(g)) + "</h2>" + (rs.length ? '<div class="chips"><span class="small muted">Also on:</span>' + rs.map((r) => '<a class="chip" href="' + r.id + '" data-tip="' + esc(r.label + ": " + r.why) + '">' + esc(r.label.replace(/^Setups & Motion → /, "")) + "</a>").join("") + "</div>" : "") + (CG.has(g) ? "<h3>Situation</h3>" + CG.get(g).filter((c) => !MAP.REQUIRES[c.id] || state.conds.includes(MAP.REQUIRES[c.id])).map(condRow).join("") + "<h3>Quantities</h3>" : "") + subRows(g);
    }
    // same topic or search: situations that appear (Projectile's special cases) slide out and the rows below move down;
    // a new topic or search only records positions (the column has its own slide)
    const el = $("items"), ctx = (state.topic || "") + "|" + s, same = ctx === el._ctx; el._ctx = ctx;
    if (same && el._html === h) return;
    el._html = h; el.innerHTML = h; UI.pop(el, { seed: !same });
  }
  function syncPicker() {
    renderTopics(); renderItems();
    $("target").value = state.target || "";
    const o = $("target").selectedOptions[0];
    $("ddBtn").textContent = o ? o.textContent : "Choose a quantity…";
    $("ddBtn").classList.toggle("set", !!state.target);
  }
  // themed drop-down for Find (the native one can't be coloured)
  $("ddBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    const L = $("ddList");
    if (!L.classList.toggle("hidden")) {
      L.innerHTML = '<input type="search" class="dd-search" placeholder="Search" aria-label="Search quantities">' + [...$("target").options].map((o) => '<div class="dd-i' + (o.className === "cat" ? " cat" : o.value === "" ? " none" : "") + (o.value === (state.target || "") ? " on" : "") + '" data-v="' + esc(o.value) + '" data-k="' + esc(findKeys(o)) + '">' + esc(o.textContent) + "</div>").join("");
      const on = L.querySelector(".on"); if (on) on.scrollIntoView({ block: "center" });
      L.querySelector(".dd-search").focus({ preventScroll: true });
    }
  });
  // search in Find: by name, symbol, id and the words a question uses for it ("speed", "heat"…); a topic stays while one of its quantities matches
  const SYNOF = new Map(); for (const [w, ids] of Object.entries(window.APP_MAP.SYN)) ids.forEach((id) => SYNOF.set(id, (SYNOF.get(id) || "") + " " + w));
  function findKeys(o) { if (!o.value || o.className === "cat") return ""; const v = model.vars.get(o.value); return (o.textContent + " " + o.value + " " + (v ? plain(v.sym) : "") + (SYNOF.get(o.value) || "")).toLowerCase(); }
  $("ddList").addEventListener("input", (e) => {
    if (!e.target.classList.contains("dd-search")) return;
    const q = e.target.value.trim().toLowerCase(), items = [...$("ddList").querySelectorAll(".dd-i")];
    let cat = null, any = false;
    const flush = () => { if (cat) cat.hidden = !any; };
    for (const it of items) {
      if (it.classList.contains("cat")) { flush(); cat = it; any = false; continue; }
      const show = !q || (it.dataset.k || "").includes(q) || (!it.dataset.v && !q);
      it.hidden = !show; if (show && it.dataset.v) any = true;
    }
    flush();
  });
  $("ddList").addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.classList.contains("dd-search")) { const f = [...$("ddList").querySelectorAll(".dd-i[data-v]:not(.cat):not([data-v='']):not([hidden])")][0]; if (f) f.click(); } });
  $("ddList").addEventListener("click", (e) => { const i = e.target.closest(".dd-i"); if (!i) return; e.stopPropagation(); $("ddList").classList.add("hidden"); setTarget(i.dataset.v); });
  document.addEventListener("click", (e) => { if (!e.target.closest("#dd")) $("ddList").classList.add("hidden"); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") $("ddList").classList.add("hidden"); });

  // ---------- left: what you know ----------
  function renderGiven() {
    const el = $("given"), had = el.classList.contains("hidden") ? 0 : el.querySelectorAll(".g, .chip").length;
    UI.morph(el, drawGiven, had > 0 && state.givens.length + state.conds.length === 0);
  }
  function drawGiven() {
    const el = $("given");
    el.classList.toggle("hidden", !state.givens.length && !state.conds.length);
    let h = "";
    for (const id of state.givens) {
      const v = model.vars.get(id), e = state.vals[id] || {}, dl = "dl-" + v.unit.replace(/[^a-zA-Z0-9]/g, "_");
      h += '<div class="g"><div class="nm"><span class="sym">' + v.sym + "</span>" + esc(short(v)) + '<button class="link" data-rm="' + id + '" data-tip="Remove">×</button></div>' +
        '<div class="in"><input data-val="' + id + '" data-f="v" value="' + esc(e.v || "") + '">' + unitSel('data-val="' + id + '" data-f="u"', v, e.u) + '</div>' +
        '<div class="si" id="si-' + id + '"></div><button class="link clr" data-clr="' + id + '"' + (e.v || e.u ? "" : " hidden") + '>clear</button></div>';
    }
    for (const [id, c] of condSets()) {
      const v = model.vars.get(id), dv = model.conds.get(c).sets[id], cur = (state.cvals || {})[id];
      h += '<div class="g fromsit"><div class="nm"><span class="sym">' + v.sym + "</span>" + esc(short(v)) + '<span class="from">from ' + esc(cShort(model.conds.get(c))) + '</span></div>' +
        '<div class="in"><input data-cval="' + id + '" value="' + esc(cur !== undefined ? cur : String(+dv.toPrecision(6))) + '"><span class="u">' + esc(v.unit === "1" ? "" : v.unit) + "</span></div></div>";
    }
    if (state.conds.length) h += '<div class="chips">' + state.conds.map((c) => '<span class="chip">' + esc(cShort(model.conds.get(c))) + '<button data-rmcond="' + c + '">×</button></span>').join("") + "</div>";
    el.innerHTML = h;
    $("clear").classList.toggle("hidden", !state.givens.length && !state.conds.length);
    UI.pop(el);
  }
  let siVals = {}, nums = new Map();
  function siValues() {
    siVals = {};
    for (const id of state.givens) {
      const v = model.vars.get(id), e = state.vals[id] || {}, cell = $("si-" + id);
      let msg = "", bad = false;
      if (e.v !== undefined && String(e.v).trim() !== "") {
        const sp = Un.splitValue(e.v), x = sp.num, u = sp.unit || e.u; // "3*24*3600", or a typed unit: "3 day"
        if (!Number.isFinite(x)) { msg = "not a number"; bad = true; }
        else try { siVals[id] = Un.toSI(x, u, v.unit, model.data.units, Un.isAbsTemp(v)); if ((u && u.trim() && u.trim() !== v.unit) || sp.num !== Number(String(e.v).replace(",", "."))) msg = "= " + fmtN(siVals[id]) + " " + v.unit; } catch (err) { msg = err.message; bad = true; }
      }
      if (cell) { cell.textContent = msg; cell.classList.toggle("bad", bad); }
    }
  }
  const numHTML = (id) => {
    const n = nums.get(id), v = model.vars.get(id);
    if (!n || v.isConst) return "";
    if (n.none) return ' <span class="val two" data-tip="No real value: check the signs (e.g. Δy &lt; 0 when falling) and the numbers">no real value</span>';
    return ' <span class="val">= ' + n.vals.map(fmtN).join(" or ") + " " + (v.unit === "1" ? "" : v.unit) + "</span>";
  };

  // ---------- right ----------
  const tags = (f, noCond) => (f.src === "fixed" ? '<span class="tag fixed" data-tip="The booklet has a typo here; this is the corrected form">corrected</span>' : f.src === "added" ? '<span class="tag added" data-tip="Follows directly from the booklet but isn\'t written there">not in booklet</span>' : f.src === "slides" ? '<span class="tag added" data-tip="From the theme-week lecture slides">slides</span>' : "") +
    (noCond ? "" : f.cond.map((c) => '<span class="tag cond">' + esc(model.conds.get(c).label) + "</span>").join(""));
  const fInfo = (f, extra) => '<span class="info" data-tip="' + esc("Booklet: " + f.sec + (f.note ? "<br>" + f.note : "") + (extra || "")).replace(/&lt;br&gt;/g, "<br>") + '">i</span>';
  function isoForms(fid, id) { try { return A.isolatedForms(model, fid, id); } catch (e) { return []; } }

  function generalCard(r, id) {
    let g; try { g = A.generalFormula(model, r, id); } catch (e) { g = { variants: [] }; }
    const v = model.vars.get(id), n = nums.get(id);
    let h = '<div class="card answer"><div class="row"><span class="label">Answer</span><span style="flex:1"></span>';
    if (g.variants.length) h += '<span class="verified" data-tip="Checked with random numbers against all ' + g.variants[0].formulas.length + ' formulas in the chain">✓ verified</span><button class="link" data-sympy="' + id + '" data-tip="Copy as a SymPy cell">SymPy</button>';
    h += "</div>";
    if (g.variants.length) h += g.variants.map((x) => '<div class="eq big">' + v.sym + " = " + E.render(x.ast, model.sym) + "</div>").join("");
    else h += '<div class="muted">No single formula passed the check here. The steps below still hold.</div>';
    if (n && !n.none) {
      let agree = null;
      try {
        const env = Object.assign({}, siVals); for (const c of model.data.constants) env[c.id] = c.value;
        for (const [cid, k] of r.known) if (k.how === "condition") env[cid] = k.value;
        const gv = g.variants.map((x) => { try { return E.evaluate(x.ast, env); } catch (e) { return NaN; } }).filter(Number.isFinite);
        if (gv.length) agree = n.vals.every((x) => gv.some((y) => Math.abs(x - y) <= 1e-6 * Math.max(Math.abs(x), Math.abs(y), 1e-300)));
      } catch (e) { /* none */ }
      const ou = state.outUnit[id] || "";
      let conv = "";
      if (ou) { try { conv = " = " + n.vals.map((x) => fmtN(Un.fromSI(x, ou, v.unit, model.data.units, Un.isAbsTemp(v)))).join(" or ") + " " + esc(ou); } catch (e) { conv = ' <span class="bad small">' + esc(e.message) + "</span>"; } }
      h += '<div class="row" style="margin-top:6px"><span class="eq big val final">' + v.sym + " = " + n.vals.map(fmtN).join(" or ") + " " + (v.unit === "1" ? "" : v.unit) + conv + "</span>" +
        '<label class="conv">in ' + unitSel('data-out="' + id + '"', v, ou) + "</label>" + copyBtn(n.vals, ou, v) + "</div>";
      if (agree === false) h += '<div class="bad small">The general formula gives a different number. Check the steps.</div>';
    } else if (n && n.none) h += '<div class="bad">No real value with these numbers. Check the signs (e.g. Δy &lt; 0 when falling).</div>';
    return h + '<details class="py hidden" id="pyd-' + id + '"><summary class="small muted">SymPy code</summary><pre class="py" id="py-' + id + '"></pre></details></div>';
  }
  function stepsHTML(r, id) {
    const steps = E.derivation(r, id);
    return '<h3>Steps</h3><ol class="steps">' + steps.map((s) => {
      const f = model.fById.get(s.formula), v = model.vars.get(s.id);
      const uses = s.uses.filter((u) => !model.vars.get(u).isConst);
      const iso = isoForms(s.formula, s.id);
      const alt = (f.cond.length ? "<br>Holds when: " + f.cond.map((c) => model.conds.get(c).label).join("; ") : "") + (s.alts.length ? "<br>Also possible: " + s.alts.map((a) => model.fById.get(a).name).join("; ") : "");
      return '<li><div class="head">' + symLink(s.id) + ' <span class="via">' + esc(short(v)) + (uses.length ? " · from " + uses.map((u) => model.vars.get(u).sym).join(", ") : "") + "</span>" + numHTML(s.id) + "</div>" +
        '<div class="small">' + esc(f.name) + tags(f, true) + fInfo(f, alt) + '</div><div class="eq">' + E.formulaHTML(model, f) + "</div>" +
        (iso.length && plain(E.formulaHTML(model, f)).trim().indexOf(plain(v.sym) + " =") !== 0 ? '<div class="solved">→ ' + iso.map((x) => v.sym + " = " + E.render(x.ast, model.sym)).join("  or  ") + "</div>" : "") + "</li>";
    }).join("") + "</ol>";
  }
  function solutionHTML(r) {
    const t = state.target;
    if (!t) return "";
    if (t.startsWith("group:")) {
      const g = t.slice(6), list = [...r.known].filter(([id, k]) => k.how === "formula" && model.vars.get(id).group === g);
      if (!list.length) return '<p class="muted">Nothing in ' + esc(g) + " can be found from what you know yet.</p>";
      return list.map(([id]) => {
        let gf; try { gf = A.generalFormula(model, r, id); } catch (e) { gf = { variants: [] }; }
        return '<div class="card"><div>' + symLink(id) + " " + esc(short(model.vars.get(id))) + numHTML(id) + '<button class="link" data-target="' + id + '" style="float:right">steps →</button></div>' +
          gf.variants.map((x) => '<div class="eq">' + model.vars.get(id).sym + " = " + E.render(x.ast, model.sym) + "</div>").join("") + "</div>";
      }).join("");
    }
    const v = model.vars.get(t), k = r.known.get(t);
    if (k && k.how === "given") return '<p class="muted">' + v.sym + " is one of the things you know.</p>";
    if (k && k.how === "condition") return '<p class="muted">' + v.sym + " = " + k.value + " from the condition you ticked.</p>";
    if (k) return generalCard(r, t) + stepsHTML(r, t);
    const s = E.suggestions(model, r, t);
    let h = '<div class="card"><b>' + v.sym + " can't be reached from what you know yet.</b>";
    if (s.vars.length) h += '<h3>One more of these is enough</h3><div class="row">' + s.vars.map((id) => '<button class="chip" data-addvar="' + id + '">+ ' + plain(model.vars.get(id).sym) + " " + esc(short(model.vars.get(id))) + "</button>").join("") + "</div>";
    if (s.conds.length) h += '<h3>Or a situation</h3><div class="row">' + s.conds.map((c) => '<button class="chip" data-addcond="' + c + '"' + cTip(model.conds.get(c)) + ">+ " + esc(cShort(model.conds.get(c))) + "</button>").join("") + "</div>";
    // the closest route a few changes away, scored by changes minus the givens it uses: shown also next to one-step
    // suggestions when it uses more of what was given (a heating time from c, ΔT and V rather than just W/P)
    const g = E.routeHint(model, r, t, clashes), V = (id) => plain(model.vars.get(id).sym) + " " + esc(short(model.vars.get(id)));
    const one = !!(s.vars.length || s.conds.length), several = g && g.vars.length + g.conds.length + g.swaps.length > 1;
    if (several || (!one && g)) {
      h += "<h3>" + (one ? "Or these together, using more of what you gave" : "These together are enough") + '</h3><div class="row">' +
        g.swaps.map(([a, b]) => '<button class="chip" data-swap="' + a + ":" + b + '" data-tip="You gave ' + esc(V(a)) + '">' + V(b) + " instead</button>").join("") +
        g.vars.map((id) => '<button class="chip" data-addvar="' + id + '">+ ' + V(id) + "</button>").join("") +
        g.conds.map((c) => '<button class="chip" data-addcond="' + c + '"' + cTip(model.conds.get(c)) + ">+ " + esc(cShort(model.conds.get(c))) + "</button>").join("") + "</div>";
    } else if (!one) h += '<p class="muted">At least two more quantities are missing.</p>';
    const direct = model.formulas.filter((f) => f.vars.includes(t));
    h += '</div><h3>Formulas with ' + v.sym + '</h3><div class="fgrid">' + direct.map((f) => '<div class="card"><div class="small">' + esc(f.name) + tags(f) + fInfo(f) + '</div><div class="eq">' + E.formulaHTML(model, f) + "</div></div>").join("") + "</div>";
    return h;
  }
  function allHTML(r) {
    const derived = [...r.known].filter(([, k]) => k.how === "formula");
    if (!derived.length && !state.givens.length) return '<div class="empty">Nothing known yet</div>';
    let h = derived.length ? '<div class="found">' : '<p class="muted">Nothing more follows yet.</p><div>';
    for (let rd = 1; rd <= r.rounds; rd++) {
      const list = derived.filter(([, k]) => k.round === rd);
      if (!list.length) continue;
      h += '<div class="lvl">' + (rd === 1 ? "Straight from what you know" : rd === 2 ? "One step further" : (rd - 1) + " steps further") + "</div>";
      for (const [id, k] of list) {
        const f = model.fById.get(k.formula), v = model.vars.get(id);
        h += "<div>" + symLink(id) + "</div><div>" + esc(short(v)) + "</div><div>" + numHTML(id) + '</div><div data-tip="' + esc(f.name) + '">' + E.formulaHTML(model, f) + "</div>";
      }
    }
    h += "</div>";
    const doms = new Set(state.givens.map((id) => DOMAIN[model.vars.get(id).group]));
    const gains = E.conditionGains(model, r).filter((g) => { if (MAP.IMPLIED.includes(g.cond)) return false; const c = model.conds.get(g.cond); return doms.has(DOMAIN[c.group]) && g.gained.some((x) => !(x in c.sets)) && !state.conds.some((t) => clashes(t, g.cond)); });
    if (gains.length) h += '<h3>More if the situation is…</h3><div class="row">' + gains.slice(0, 12).map((g) => '<button class="chip" data-addcond="' + g.cond + '" data-tip="' + esc(model.conds.get(g.cond).label) + "<br>Gives " + esc(g.gained.map((x) => plain(model.vars.get(x).sym)).join(", ")) + '">+ ' + esc(cShort(model.conds.get(g.cond))) + "</button>").join("") + "</div>";
    return h;
  }
  let formScope = "usable", formCat = "";
  // the + on a formula card adds it to Setups & Motion → Your own equations (stored with that page's state)
  const ownText = () => { try { const s = JSON.parse(localStorage.getItem("ff-motion") || "{}"); return (s.st && s.st.own && s.st.own.__rel) || ""; } catch (e) { return ""; } };
  const ownCount = () => ownText().split(/[;\n]/).filter((x) => x.trim()).length;
  const ICON_PLUS = '<svg viewBox="0 0 10 10" width="10" height="10"><path d="M5 1v8M1 5h8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>', ICON_CHECK = '<svg viewBox="0 0 10 10" width="10" height="10"><path d="M1.5 5.2l2.3 2.3 4.7-5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function addOwn(eq) {
    let s; try { s = JSON.parse(localStorage.getItem("ff-motion") || "{}"); } catch (e) { s = {}; }
    s.st = s.st || {}; s.st.own = s.st.own || {};
    const cur = (s.st.own.__rel || "").trim();
    s.st.own.__rel = cur ? cur + "; " + eq : eq;
    localStorage.setItem("ff-motion", JSON.stringify(s));
  }
  function formsHTML(r) {
    const inCat = (f) => !formCat || f.vars.some((id) => model.vars.get(id).group === formCat);
    const picked = new Set(state.givens), withPicked = model.formulas.filter((f) => f.vars.some((id) => picked.has(id))); // at least one picked quantity
    const list = (formScope === "usable" ? r.usable : formScope === "with" ? withPicked : model.formulas).filter(inCat);
    return '<div class="seg" style="margin-bottom:8px"><button data-scope="usable" class="' + (formScope === "usable" ? "on" : "") + '">Usable now (' + r.usable.length + ')</button><button data-scope="with" class="' + (formScope === "with" ? "on" : "") + '" data-tip="Every formula that contains at least one of your chosen quantities">With my quantities (' + withPicked.length + ')</button><button data-scope="all" class="' + (formScope === "all" ? "on" : "") + '">All (' + model.formulas.length + ")</button></div>" +
      '<div class="fcats"><button data-fcat=""' + (formCat ? "" : ' class="on"') + ">All topics</button>" + [...VG.keys()].map((g) => '<button data-fcat="' + esc(g) + '"' + (formCat === g ? ' class="on"' : "") + ">" + esc(UI.tc(g)) + "</button>").join("") + "</div>" +
      (ownCount() ? '<p class="small muted ownc" style="margin:0 0 8px">' + ownCount() + ' in <a href="motion.html#own">your own equations</a></p>' : "") +
      '<div class="fgrid">' + list.map((f) => '<div class="card"><button class="addeq" data-addeq="' + esc(f.id) + '" data-tip="Add to your own equations (Setups &amp; Motion), to solve it together with others">' + ICON_PLUS + '</button><div class="small">' + esc(f.name) + tags(f) + fInfo(f) + '</div><div class="eq">' + E.formulaHTML(model, f) + "</div></div>").join("") + "</div>";
  }

  let lastResult = null, givenKey = null, popKey = null, lastCount = 0;
  function render() {
    const r = E.solve(model, state.givens, effConds());
    for (const [id, s] of Object.entries(state.cvals || {})) { const k = r.known.get(id), x = Un.parseNumber(s); if (k && k.how === "condition" && Number.isFinite(x)) k.value = x; }
    lastResult = r;
    const key = state.givens.join(",") + "|" + state.conds.join(",");
    if (key !== givenKey) { givenKey = key; renderGiven(); }
    siValues();
    nums = A.numericValues(model, r, siVals);
    const nFound = [...r.known.values()].filter((k) => k.how === "formula").length;
    $("nall").textContent = nFound || "";
    $("nf").textContent = r.usable.length || "";
    $("summary").textContent = state.givens.length ? state.givens.length + " known → " + nFound + " found" : "";
    $("tabSol").classList.toggle("hidden", !state.target);
    const fewer = state.givens.length + state.conds.length < lastCount;
    const set = (id, html) => { const keep = [...$(id).querySelectorAll(":scope > .fade-old")]; $(id).innerHTML = html; keep.forEach((k) => $(id).appendChild(k)); };
    const cleared = !state.givens.length && !state.conds.length; // only a full clear wipes; single removals leave one by one
    // nothing changed in a panel: leave it alone (no wipe, no re-draw)
    const put = (id, html) => { const el = $(id); if (el._html === html) return; el._html = html; if (fewer && cleared && el.children.length) UI.fadeOut(el, () => set(id, html)); else set(id, html); };
    put("sol", solutionHTML(r)); put("all", allHTML(r)); put("forms", formsHTML(r));
    const pk = key + "|" + (state.target || "");
    if (pk !== popKey) { const first = popKey === null; popKey = pk; ["sol", "all", "forms"].forEach((id) => UI.pop($(id), { seed: first })); }
    lastCount = state.givens.length + state.conds.length;
  }
  function showTab(name) { document.querySelector('.tabs[data-for="res"] button[data-tab="' + name + '"]').click(); }
  function setTarget(id) { state.target = id; save(); syncPicker(); render(); showTab(id ? "sol" : "all"); document.querySelector(".content").scrollTop = 0; }

  // ---------- Paste question: the reader's guesses, to check and fill in (nothing changes before "Fill in") ----------
  let pq = null, pqT = 0;
  const vLabel = (id) => { const v = model.vars.get(id); return v ? plain(v.sym) + " · " + short(v) : id; };
  function readPaste() {
    const text = $("pq").value; state.pq = text; save();
    if (!text.trim()) { pq = null; $("pqOut").innerHTML = ""; return; }
    const r = window.Reader.read(text);
    // look-alikes (m / m₁ / m₂ …) start unchosen: the user picks one, nothing is guessed silently
    const ask = r.numbers.map((n) => n.offer.length > 0);
    pq = { r, ask, on: r.numbers.map((n) => !!n.pick), id: r.numbers.map((n, i) => (ask[i] ? "" : n.pick)), conds: new Set(r.conds), target: r.target ? r.target.id : "" };
    drawPaste();
  }
  function drawPaste() {
    if (!pq) return;
    const left = pq.ask.filter((a, i) => a && pq.on[i] && !pq.id[i]).length; // untick a number to skip it
    const r = pq.r, opts = (ids, cur) => '<option value="">–</option>' + ids.map((id) => '<option value="' + esc(id) + '"' + (id === cur ? " selected" : "") + ">" + esc(vLabel(id)) + "</option>").join("");
    let h = "";
    if (r.page !== "index.html") { const rt = r.routes.find((x) => x.id === r.page); h += '<p class="pq-page">Fits <a href="' + esc(r.page) + '">' + esc(rt ? rt.label : r.page) + "</a> better" + (rt ? ' <span class="muted small">(' + esc(rt.why) + ")</span>" : "") + "</p>"; }
    if (r.numbers.length) h += '<table class="t pq-nums">' + r.numbers.map((n, i) => '<tr><td><input type="checkbox" data-pqon="' + i + '"' + (pq.on[i] ? " checked" : "") + '></td><td class="val">' + esc(n.raw.replace(/e(-?\d+)$/, "·10^$1") + (n.unit ? " " + n.unit : "")) + "</td><td>" +
      (pq.ask[i] ? '<span class="pq-ask' + (pq.id[i] || !pq.on[i] ? "" : " open") + '">' + n.offer.map((id) => { const v = model.vars.get(id); return '<button class="chip' + (pq.id[i] === id ? " on" : "") + '" data-pqpick="' + i + '" data-id2="' + esc(id) + '" data-tip="' + esc(v ? v.name : id) + '">' + (v ? v.sym : esc(id)) + ' <span class="small">' + esc(v ? short(v) : "") + "</span></button>"; }).join("") + "</span> " : "") +
      (n.cands.length ? '<select class="usel' + (pq.ask[i] && !pq.id[i] ? " pq-more" : "") + '" data-pqid="' + i + '">' + opts(n.cands, pq.id[i]) + "</select>" : '<span class="muted small">no quantity has this unit</span>') + "</td><td>" + (pq.id[i] && !n.sure && !pq.ask[i] && pq.id[i] === n.pick ? '<span class="muted small" data-tip="A guess: check it">?</span>' : "") + "</td></tr>").join("") + "</table>";
    else h += '<p class="muted small">No numbers found.</p>';
    const cs = [...new Set([...r.conds, ...pq.conds])];
    if (cs.length) h += '<div class="row pq-conds">' + cs.map((c) => { const co = model.conds.get(c); return co ? '<button class="chip' + (pq.conds.has(c) ? " on" : "") + '" data-pqc="' + esc(c) + '"' + cTip(co) + ">" + esc(cShort(co)) + "</button>" : ""; }).join("") + "</div>";
    h += '<div class="row pq-find"><span class="muted">Find</span> <select class="usel" data-pqt><option value="">–</option>' + [...$("target").options].filter((o) => o.value && o.className !== "cat").map((o) => '<option value="' + esc(o.value) + '"' + (o.value === pq.target ? " selected" : "") + ">" + esc(o.textContent) + "</option>").join("") + "</select>" + (pq.target ? "" : ' <span class="muted small">not clear from the text</span>') +
      '<span style="flex:1"></span>' + (left ? '<span class="muted small">Choose ' + left + " first</span>" : '<span class="seg"><button class="on" id="pqFill">Fill in</button></span>') + "</div>";
    $("pqOut").innerHTML = h;
  }
  function fillPaste() {
    if (!pq) return;
    state.givens = []; state.vals = {}; state.conds = []; state.cvals = {};
    pq.r.numbers.forEach((n, i) => { const id = pq.id[i]; if (!pq.on[i] || !id || state.givens.includes(id)) return; state.givens.push(id); state.vals[id] = { v: n.raw + (n.unit ? " " + n.unit : "") }; });
    [...pq.conds].forEach((c) => setCond(c, true));
    save(); syncPicker();
    if (pq.target) setTarget(pq.target); else { render(); showTab("all"); }
    $("paste").open = false;
  }
  $("pq").addEventListener("input", () => { clearTimeout(pqT); pqT = setTimeout(readPaste, 250); });
  $("pqOut").addEventListener("change", (e) => {
    const t = e.target; if (!pq) return;
    if (t.dataset.pqon !== undefined) { pq.on[+t.dataset.pqon] = t.checked; drawPaste(); }
    else if (t.dataset.pqid !== undefined) { pq.id[+t.dataset.pqid] = t.value; pq.on[+t.dataset.pqid] = !!t.value; drawPaste(); }
    else if (t.dataset.pqt !== undefined) pq.target = t.value;
  });
  $("pqOut").addEventListener("click", (e) => {
    if (!pq) return;
    const c = e.target.closest("[data-pqc]"); if (c) { e.stopPropagation(); const id = c.dataset.pqc; if (pq.conds.has(id)) pq.conds.delete(id); else pq.conds.add(id); c.classList.toggle("on", pq.conds.has(id)); return; }
    const b = e.target.closest("[data-pqpick]");
    if (b) { e.stopPropagation(); const i = +b.dataset.pqpick; pq.id[i] = b.dataset.id2; pq.on[i] = true; drawPaste(); return; }
    if (e.target.closest("#pqFill")) { e.stopPropagation(); fillPaste(); }
  });
  $("pq").value = state.pq || ""; if (state.pq) setTimeout(readPaste, 0); // after the Find list is built

  normConds();
  // ---------- events ----------
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.var) { if (!t.checked) delete state.vals[t.dataset.var]; state.givens = t.checked ? [...state.givens, t.dataset.var] : state.givens.filter((x) => x !== t.dataset.var); }
    else if (t.dataset.cond) setCond(t.dataset.cond, t.checked);
    else if (t.dataset.cval) { state.cvals = state.cvals || {}; state.cvals[t.dataset.cval] = t.value; }
    else if (t.id === "target") return setTarget(t.value);
    else return;
    save(); syncPicker(); render();
  });
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.dataset.val) { state.vals[t.dataset.val] = Object.assign(state.vals[t.dataset.val] || {}, { [t.dataset.f]: t.value }); { const o = state.vals[t.dataset.val], c = document.querySelector('[data-clr="' + t.dataset.val + '"]'); if (c && c.hidden !== !(o.v || o.u)) { if (c.hidden) { c.getAnimations().forEach((a) => a.cancel()); c.hidden = false; UI.grow(c); } else UI.shrink([c], () => { c.hidden = true; c.getAnimations().forEach((a) => a.cancel()); }); } } save(); render(); }
    else if (t.dataset.out) { const id = t.dataset.out, pos = t.selectionStart; state.outUnit[id] = t.value; save(); render(); const el = document.querySelector('[data-out="' + id + '"]'); if (el) { el.focus(); } }
  });
  // hover a formula symbol: its full name and unit (clicking adds it)
  // constants and what you are looking for can't be added; something you already know: clicking goes to its box
  const SYM = "main.ff :is(.card, .steps) :is(.eq, .solved) .v[data-id]";
  const symRole = (id) => { const v = model.vars.get(id); return !v ? "" : v.isConst ? "const" : id === state.target ? "target" : state.givens.includes(id) || condSets().has(id) ? "known" : "add"; };
  document.addEventListener("mouseover", (e) => {
    const s = e.target.closest && e.target.closest(SYM), id0 = s && s.dataset.id, r = s && symRole(id0), v = r && model.vars.get(id0);
    if (!v) return;
    s.classList.toggle("nolink", r === "const" || r === "target");
    s.dataset.tip = v.name + (v.unit && v.unit !== "1" ? " (" + v.unit + ")" : "") + { const: ". Constant, always known", target: ". What you are looking for", known: condSets().has(id0) && !state.givens.includes(id0) ? ". Set by the situation: click to go to it" : ". Known: click to go to its value", add: ". Click to add" }[r];
  });
  document.addEventListener("click", (e) => {
    const q = (s) => e.target.closest(s);
    let el;
    // a symbol in a formula card: add exactly that quantity (W vs Wc …) to what you know
    if ((el = q(SYM)) && symRole(el.dataset.id) && !String(getSelection()).trim()) { // a drag to select/copy text adds nothing
      const id = el.dataset.id, r = symRole(id);
      if (r === "add") { state.givens.push(id); save(); syncPicker(); render(); }
      else if (r === "known") { const f = document.querySelector('input[data-val="' + id + '"], input[data-cval="' + id + '"]'); if (f) { f.scrollIntoView({ block: "nearest", behavior: "smooth" }); f.focus({ preventScroll: true }); } }
      return;
    }
    if ((el = q("[data-addeq]"))) {
      const fo = model.formulas.find((x) => x.id === el.dataset.addeq); if (!fo) return;
      addOwn(fo.eq); el.innerHTML = ICON_CHECK; el.classList.add("done");
      const box = $("forms"), n = ownCount(), html = n + ' in <a href="motion.html#own">your own equations</a>';
      let p = box.querySelector("p.ownc"); if (!p) { p = document.createElement("p"); p.className = "small muted ownc"; p.style.margin = "0 0 8px"; box.querySelector(".fgrid").before(p); }
      p.innerHTML = html; box._html = box.innerHTML;
      return;
    }
    if ((el = q("[data-target]"))) return setTarget(el.dataset.target);
    if ((el = q("[data-clr]"))) { const id = el.dataset.clr; delete state.vals[id]; document.querySelectorAll('[data-val="' + id + '"]').forEach((f) => { f.value = ""; f.dispatchEvent(new Event("change", { bubbles: true })); }); UI.shrink([el], () => { el.hidden = true; el.getAnimations().forEach((a) => a.cancel()); }); const lb = el.closest(".g").querySelector(".dd-btn"), s0 = el.closest(".g").querySelector("select"); if (lb && s0) lb.textContent = s0.selectedOptions[0].textContent; save(); render(); return; }
    if ((el = q("[data-rm]"))) { delete state.vals[el.dataset.rm]; state.givens = state.givens.filter((x) => x !== el.dataset.rm); }
    else if ((el = q("[data-rmcond]"))) setCond(el.dataset.rmcond, false);
    else if ((el = q("[data-swap]"))) { // a given mixed up with another quantity of the same symbol: keep the value if the unit is the same
      const [a, b] = el.dataset.swap.split(":");
      state.givens = state.givens.map((x) => (x === a ? b : x)).filter((x, i, l) => l.indexOf(x) === i);
      if (state.vals[a] && model.vars.get(a).unit === model.vars.get(b).unit) state.vals[b] = state.vals[a];
      delete state.vals[a];
    }
    else if ((el = q("[data-addvar]"))) { if (!state.givens.includes(el.dataset.addvar)) state.givens.push(el.dataset.addvar); }
    else if ((el = q("[data-addcond]"))) setCond(el.dataset.addcond, true);
    else if ((el = q("#clear"))) { state.givens = []; state.conds = []; state.cvals = {}; state.vals = {}; setTarget(""); }
    else if ((el = q("[data-scope]"))) { const O = ["usable", "with", "all"], dir = Math.sign(O.indexOf(el.dataset.scope) - O.indexOf(formScope)) || 1; formScope = el.dataset.scope; const f = $("forms"); f.innerHTML = formsHTML(lastResult); f._html = f.innerHTML; UI.pop(f, { seed: true });
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) [...f.children].forEach((c, i) => c.animate([{ opacity: 0, transform: `translateX(${dir * 48}px)` }, { opacity: 1, transform: "none" }], { duration: 520, delay: Math.min(i, 8) * 45, easing: "cubic-bezier(.34,1.2,.64,1)", fill: "backwards" })); return; } // a new list: slide it in at once (no waiting on hundreds of cards)
    else if ((el = q("[data-fcat]"))) { formCat = el.dataset.fcat; $("forms").innerHTML = formsHTML(lastResult); UI.pop($("forms")); return; }
    else if ((el = q("[data-sympy]"))) {
      const code = A.sympyCode(model, lastResult, el.dataset.sympy), pre = $("py-" + el.dataset.sympy);
      pre.textContent = code; $("pyd-" + el.dataset.sympy).classList.remove("hidden");
      const fail = () => ($("pyd-" + el.dataset.sympy).open = true);
      if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => (el.textContent = "Copied"), fail); else fail();
      return;
    } else return;
    save(); syncPicker(); render();
  });
  $("q").addEventListener("input", () => { renderTopics(); renderItems(); UI.pop($("items")); UI.pop($("topics")); });
  document.querySelector(".content").addEventListener("scroll", (e) => $("head").classList.toggle("lifted", e.target.scrollTop > 0));
  $("topics").addEventListener("click", (e) => { const li = e.target.closest("li[data-topic]"); if (!li) return; if (li.dataset.topic === state.topic) return; const snap = UI.snap($("items")); state.topic = li.dataset.topic; $("q").value = ""; save(); renderTopics(); renderItems(); $("items").scrollTop = 0; UI.bloom($("items"), $("topics").querySelector("li.on"), () => UI.pop($("items"), { seed: true }), snap); });

  buildPicker(); UI.tabs(document); syncPicker(); render(); if (state.target) showTab("sol");
})();
