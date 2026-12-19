// Suggests how to attack a past-exam question with this app: which page, which topic and situations to tick,
// which printed numbers to enter as which quantities, and what to pick under Find. It reads the question text only,
// so it is a starting point to check against the question, not an answer.
(function () {
  const G = typeof window !== "undefined" ? window : globalThis;
  const TOPIC_GROUPS = {
    "Kinematics": ["Kinematics"], "Forces": ["Forces"], "Work & energy": ["Work & energy"], "Momentum": ["Momentum & collisions"],
    "Rotation": ["Circular motion & rotation", "Flywheels & materials"], "Gravitation": ["Gravitation"],
    "Thermodynamics": ["Heat", "Gases", "Heat engines & heat pumps"], "Electric field & potential": ["Electric charges & fields"],
    "Circuits & current": ["Current & resistance"], "Magnetism": ["Magnetism"], "Induction": ["Induction"],
  };
  // printed unit → the unit the app stores that quantity in (the app converts the value for you)
  const UNITS = [
    ["m/s²", "m/s²"], ["m/s^2", "m/s²"], ["m/s2", "m/s²"], ["km/h", "m/s"], ["m/s", "m/s"], ["rad/s", "rad/s"], ["rpm", "rad/s"], ["Hz", "rad/s"],
    ["kg/m³", "kg/m³"], ["kg/m3", "kg/m³"], ["m²", "m²"], ["cm²", "m²"], ["mm²", "m²"], ["m³", "m³"], ["cm³", "m³"], ["m3", "m³"], ["liters", "m³"], ["litres", "m³"], ["L", "m³"],
    ["kWh", "J"], ["MeV", "J"], ["keV", "J"], ["eV", "J"], ["MJ", "J"], ["kJ", "J"], ["J", "J"], ["MW", "W"], ["kW", "W"], ["W", "W"],
    ["MPa", "Pa"], ["kPa", "Pa"], ["Pa", "Pa"], ["atm", "Pa"], ["bar", "Pa"], ["kN", "N"], ["mN", "N"], ["N", "N"],
    ["km", "m"], ["cm", "m"], ["mm", "m"], ["nm", "m"], ["µm", "m"], ["m", "m"], ["ms", "s"], ["minutes", "s"], ["min", "s"], ["hours", "s"], ["seconds", "s"], ["second", "s"], ["h", "s"], ["s", "s"], ["meters", "m"], ["metres", "m"],
    ["tons", "kg"], ["tonnes", "kg"], ["ton", "kg"], ["kg", "kg"], ["g", "kg"], ["t", "kg"], ["°C", "K"], ["K", "K"],
    ["µC", "C"], ["nC", "C"], ["mC", "C"], ["C", "C"], ["kV", "V"], ["mV", "V"], ["V", "V"], ["mA", "A"], ["A", "A"],
    ["kΩ", "Ω"], ["MΩ", "Ω"], ["Ω", "Ω"], ["ohm", "Ω"], ["mT", "T"], ["µT", "T"], ["T", "T"], ["°", "rad"], ["degrees", "rad"], ["rad", "rad"], ["mol", "mol"],
  ];
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const NUM = "(-?\\d+(?:[.,]\\d+)?(?:\\s*[·×x*]\\s*10\\^?\\s*[-−]?\\d+|e[-−]?\\d+)?)";
  const UNIT_RE = new RegExp(NUM + "\\s*(" + UNITS.map((u) => esc(u[0])).join("|") + ")(?![A-Za-z²³])", "g");
  const STOP = new Set("with that this from have been than only when which what into over under there their about after before while where each some other more most less very also must does were they them then your will would could should both such same just between through during".split(" "));
  const words = (s) => (s.toLowerCase().match(/[a-zæøå]{4,}/g) || []).filter((w) => !STOP.has(w)).map((w) => w.slice(0, 6));
  const PAGE = (t, topics) => {
    if (topics.includes("Uncertainty & data") || /uncertaint|standard deviation|std\.? score|measurement series/i.test(t)) return "uncertainty";
    if (/\bcycle\b|carnot|isotherm|adiabat|isobar|isochor|p-?v diagram/i.test(t) && topics.includes("Thermodynamics")) return "cycle";
    if (/pulley|incline|slope|ramp|atwood|connected by a (rope|string)|two blocks|catch(es)? up|overtak|meet each other|meets? the/i.test(t)) return "setups";
    if (/which direction|what direction|into the page|out of the page|right-hand|points? (north|south|east|west)|direction of the (force|field|current)/i.test(t)) return "vectors";
    if (topics.includes("Graphs") || /the graph|graph shows|figure shows the/i.test(t)) return "graphs";
    return "finder";
  };
  const NAMES = { finder: "Formula Finder", setups: "Setups & Motion", cycle: "pV Cycle", vectors: "Vectors & Fields", uncertainty: "Uncertainty", graphs: "Graphs" };
  function split(text) {
    const lines = text.split("\n"), stem = [], opts = [];
    for (const l of lines) (/^\s*[A-H]\)\s/.test(l) ? opts : stem).push(l);
    let st = stem.join(" ");
    const k = st.search(/\bA\)\s/); // options printed on the same line as the question
    if (k > 0) { opts.push(st.slice(k)); st = st.slice(0, k); }
    return { stem: st, opts };
  }
  function guide(x, D) {
    D = D || G.PHYS_DATA;
    const { stem, opts } = split(x.text), all = stem + " " + (x.note || "");
    const page = PAGE(all, x.topics);
    // the exam's topic tags, narrowed to the parts of the app whose quantities the question actually talks about
    let groups = [...new Set(x.topics.flatMap((t) => TOPIC_GROUPS[t] || []))];
    if (D && groups.length > 1) {
      const sw = new Set(words(stem));
      const sc = groups.map((g) => [g, D.variables.filter((v) => v.group === g).reduce((n, v) => n + words(v.name).filter((k) => sw.has(k)).length, 0) + D.conditions.filter((c) => c.group === g).reduce((n, c) => n + words(c.label).filter((k) => sw.has(k)).length, 0)]);
      const top = Math.max(...sc.map((q) => q[1]));
      if (top > 0) groups = sc.filter((q) => q[1] >= 1).sort((a, b) => b[1] - a[1]).slice(0, 2).map((q) => q[0]);
    }
    const steps = [];
    steps.push("Open " + NAMES[page] + ".");
    if (!D || !groups.length || page === "uncertainty" || page === "graphs") {
      if (page === "uncertainty") steps.push("Type the formula, then each input's value and ± (absolute or %). Pick Independent unless the question says the errors add up.");
      if (page === "graphs") steps.push("Look up which quantity is the slope and which is the area under the curve for this graph type.");
      return { page, steps };
    }
    const vars = D.variables.filter((v) => groups.includes(v.group));
    const tw = new Set(words(all));
    // situations whose wording shows up in the question
    const conds = D.conditions.filter((c) => groups.includes(c.group)).map((c) => { const w = words(c.label); const hit = w.filter((k) => tw.has(k)).length; return { c, s: w.length ? hit / w.length : 0, hit }; })
      .filter((o) => o.s >= 0.67 && o.hit >= Math.min(2, words(o.c.label).length)).sort((a, b) => b.s - a.s).slice(0, 3).map((o) => o.c);
    // two that can't both hold: keep the better one
    const ids = new Set(conds.map((c) => c.id));
    for (const c of [...conds]) for (const e of c.excl || []) if (ids.has(e)) { conds.splice(conds.findIndex((q) => q.id === e), 1); ids.delete(e); }
    if (ids.has("const_acc") && ids.has("const_vel")) conds.splice(conds.findIndex((q) => q.id === (/constant (velocity|speed)/i.test(all) ? "const_acc" : "const_vel")), 1);
    const labels = conds.map((c) => c.label);
    const add = (id) => { const r = D.conditions.find((c) => c.id === id); if (r && groups.includes(r.group) && !labels.includes(r.label)) labels.unshift(r.label); };
    if (/is (at rest|stationary)|from rest|starts? from 0/i.test(stem)) add("from_rest");
    if (/comes? to (a )?(stop|halt|rest)|stops after|until it stops/i.test(stem)) add("ends_at_rest");
    if (page === "finder") steps.push("Topic: " + groups.map((g) => g.replace(/\b\w/g, (c) => c.toUpperCase())).join(" or ") + ".");
    if (labels.length) steps.push("Tick the situation" + (labels.length > 1 ? "s" : "") + ": " + labels.map((c) => "“" + c + "”").join(", ") + ".");
    // printed numbers with units → which quantity they probably are
    const given = [];
    const seen = new Set();
    for (const m of stem.matchAll(UNIT_RE)) {
      const u = (UNITS.find((p) => p[0] === m[2]) || [])[1]; if (!u) continue;
      // a lone letter right after a number is often a symbol in a formula (2 h/g, 2L): skip those
      const before = stem.slice(Math.max(0, m.index - 2), m.index), after = stem.charAt(m.index + m[0].length);
      if (m[2].length === 1 && (/[(\/*√=^+−-]\s*$/.test(before) || /[/^²(]/.test(after) || !/\s/.test(m[0].slice(m[1].length, m[0].length - m[2].length)))) continue;
      if (seen.has(m[0])) continue; seen.add(m[0]);
      const ctx = new Set(words(stem.slice(Math.max(0, m.index - 70), m.index + 20)));
      const c = vars.filter((v) => v.unit === u).map((v) => ({ v, s: words(v.name).filter((k) => ctx.has(k)).length })).sort((a, b) => b.s - a.s);
      if (!c.length) continue;
      const best = c[0].s > 0 ? [c[0].v] : c.slice(0, 3).map((o) => o.v);
      given.push(m[1] + " " + m[2] + " → " + (best.length === 1 ? best[0].id + " (" + best[0].name + ")" : "one of " + best.map((v) => v.id).join(", ")));
    }
    if (given.length) steps.push("Tick and fill in: " + given.slice(0, 6).join("; ") + ". Units can be typed as printed.");
    // what is asked: the unit in the answer options, and the words of the question sentence
    const ou = {};
    opts.forEach((o) => { for (const m of o.matchAll(UNIT_RE)) { const u = (UNITS.find((p) => p[0] === m[2]) || [])[1]; if (u) ou[u] = (ou[u] || 0) + 1; } });
    const tu = Object.keys(ou).sort((a, b) => ou[b] - ou[a])[0];
    const qs = (stem.match(/[^.?!]*\?/g) || [stem.split(/[.!]/).pop()]).pop();
    const SYN = { long: ["displa", "distan", "length", "elapse", "durati"], far: ["displa", "distan"], high: ["height"], fast: ["speed"], quick: ["speed"], heavy: ["mass"], hot: ["temper"], warm: ["temper"] };
    const qw = new Set(words(qs)); [...qw].forEach((w) => (SYN[w] || []).forEach((k) => qw.add(k)));
    // usual suspects per unit, when the question's wording doesn't single one out
    const PREF = { m: ["dx", "Rc", "x"], s: ["t"], "m/s": ["v"], "m/s²": ["a"], N: ["Fnet"], J: ["W", "Q"], W: ["P"], K: ["T2"], kg: ["m"], "rad/s": ["omega"] };
    let tc = vars.filter((v) => !tu || v.unit === tu).map((v) => ({ v, s: words(v.name).filter((k) => qw.has(k)).length })).filter((o) => o.s > 0).sort((a, b) => b.s - a.s).slice(0, 2);
    if (!tc.length && tu) tc = (PREF[tu] || []).map((id) => vars.find((v) => v.id === id)).filter(Boolean).slice(0, 1).map((v) => ({ v }));
    if (tc.length) steps.push("Find: " + tc.map((o) => o.v.id + " (" + o.v.name + ")").join(" or ") + (tu ? " — the options are in " + tu : "") + ".");
    if (page === "setups") steps.push("Pick the matching setup on the left, mark each quantity as given or 0, and read the result column.");
    if (page === "cycle") steps.push("Add one state per corner of the cycle, choose each process, fill in what's printed; the table gives W, Q, ΔU and ΔS per step.");
    if (page === "vectors") steps.push("Choose the rule (e.g. F = qv × B), set the directions; the arrow shows the answer. Use Formula Finder for the size.");
    return { page, steps };
  }
  G.ExamGuide = { guide };
  if (typeof module !== "undefined") module.exports = { guide };
})();
