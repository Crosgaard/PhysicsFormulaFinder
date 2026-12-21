// Reads a pasted exam question: every number with its unit, a guess at which quantity each one is (from the unit's
// dimension and the words around it), the situations the wording implies, what is asked for and which page fits.
// Nothing here changes the page; the Formula Finder shows the guesses and fills them in only when asked.
(function (root) {
  const D = root.PHYS_DATA || require("./data.js"), U = root.Units || require("./units.js"), M = root.APP_MAP || require("./mapping.js");
  const VARS = D.variables, BYID = new Map(VARS.map((v) => [v.id, v]));
  const key = (d) => d.map((x) => Math.round(x * 1e6) / 1e6).join();
  const plain = (s) => String(s).replace(/<sub>(.*?)<\/sub>/g, "$1").replace(/<[^>]*>/g, "").replace(/[₀-₉]/g, (c) => "0123456789"["₀₁₂₃₄₅₆₇₈₉".indexOf(c)]).toLowerCase();

  // ---- cleaning: answer options, the Danish lines of bilingual exams, and the ways numbers get written ----
  const DANISH = /\b(og|er|en|et|til|med|af|på|ved|den|det|som|har|hvad|hvor|hvilken|hvilke|nedenfor|viser|figuren|bliver|kraften|hastighed|massen|farten|lige|efter|mellem|være|kan|skal|eller|ikke|når)\b/gi;
  function clean(text) {
    return String(text || "").split(/\r?\n/)
      .filter((l) => !/^\s*[A-L]\)\s/.test(l)) // answer options
      .filter((l) => (l.match(DANISH) || []).length < 2 || /\b(the|is|of|and|what|which|with)\b/i.test(l))
      .join("\n")
      .replace(/[−–]/g, "-").replace(/⁻/g, "-").replace(/(\d),(\d)/g, "$1.$2").replace(/[∙•⋅]/g, "·")
      .replace(/\s?[∘º°]\s?C\b/g, " °C").replace(/(\d)\.\s+C\b(?![a-z])/g, "$1 °C") // "77.0 ∘ C", "15. C": a ° lost in the PDF text
      .replace(/(-?\d) C\b(?![a-z])/g, (m, d, i, s) => (/temperat|room|freez|cool|heat|warm|boil|water|°/i.test(s.slice(Math.max(0, i - 80), i + 80)) && !/charge|coulomb/i.test(s.slice(Math.max(0, i - 40), i + 40)) ? d + " °C" : m))
      .replace(/\b(kg|m)K\b/g, "$1·K").replace(/\(kgK\)|\(kg K\)/g, "(kg·K)").replace(/\(mK\)|\(m K\)/g, "(m·K)")
      .replace(/\s*[·×x*]\s*10\s*\^?\s*\(?\s*(-?)\s*([\d⁰¹²³⁴⁵⁶⁷⁸⁹]+)\)?/g, (m, s, e) => "e" + s + e.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c)))
      .replace(/\b(m\/s|m|cm|mm|km|s|rad\/s)\s([23])(?=[\s.,;:)?]|$)(?!\s*[\d])/g, "$1^$2") // "m/s 2": a superscript lost in the PDF text
      .replace(/²/g, "^2").replace(/³/g, "^3");
  }

  // ---- numbers and units ----
  const WORDS = { meters: "m", metres: "m", meter: "m", metre: "m", seconds: "s", second: "s", minutes: "min", minute: "min", hours: "h", hour: "h", kilograms: "kg", kilogram: "kg", grams: "g", gram: "g",
    liters: "L", litres: "L", liter: "L", litre: "L", degrees: "°", degree: "°", moles: "mol", mole: "mol", joules: "J", joule: "J", watts: "W", watt: "W", newtons: "N", newton: "N", kelvin: "K",
    volts: "V", volt: "V", amperes: "A", ampere: "A", amps: "A", ohms: "Ω", ohm: "Ω", coulombs: "C", coulomb: "C", tesla: "T", pascal: "Pa", atmospheres: "atm", atmosphere: "atm", "rev/min": "rpm", revolutions: "rev", days: "day", tons: "Mg", ton: "Mg", tonnes: "Mg", tonne: "Mg" };
  const NOT_UNIT = new Set(["a", "an", "and", "as", "at", "in", "is", "it", "of", "on", "or", "to", "times", "the", "by", "if", "per", "from", "into", "with", "s.", "cm.", "h"]);
  const NUM = /(^|[^\w.^])(-?\d+(?:\.\d+)?(?:e-?\d+)?)(?![\w.]*\))/g;
  function unitAfter(rest) {
    // the unit right after a number: the longest start of the next word(s) that units.js can read
    const m = rest.match(/^\s?(°C|°F|°|%|[A-Za-zΩμµ][A-Za-zΩμµ·/^()\-\d]*)/);
    if (!m) return null;
    let tok = m[1].replace(/[.,;:]+$/, "");
    while (tok.endsWith(")") && (tok.match(/\(/g) || []).length < (tok.match(/\)/g) || []).length) tok = tok.slice(0, -1).replace(/[.,;:]+$/, ""); // keep "J/(kg·K)", drop "(… 2 kg)"
    if (WORDS[tok.toLowerCase()]) return { u: WORDS[tok.toLowerCase()], len: m[0].length - (m[1].length - tok.length) };
    for (let t = tok; t; t = t.replace(/(\^-?\d+|[\/·]?[A-Za-zΩμµ°%()\-]+|\d)$/, "")) {
      if (NOT_UNIT.has(t) || (t === "h" && !/^\s?h\b/.test(rest))) break;
      if (t.length === 1 && /[a-z]/.test(t) && !/^[msgLKAVNJWCT]$/i.test(t)) break;
      try { const p = U.parse(t); if (p) return { u: t, len: m[0].length - (tok.length - t.length) - (m[1].length - tok.length), dims: p.dims }; } catch (e) { /* shorter */ }
      if (t.length <= 1) break;
    }
    return null;
  }
  function numbers(text) {
    const out = [];
    let m; NUM.lastIndex = 0;
    while ((m = NUM.exec(text))) {
      const start = m.index + m[1].length, raw = m[2], after = text.slice(start + raw.length);
      const before = text.slice(Math.max(0, start - 3), start);
      if (/[A-Za-z_]$/.test(before) || /^\s*\)/.test(after) && /\(\s*$/.test(before)) continue; // v1, (2)
      if (/^\s*[A-L]\)/.test(text.slice(start - 1))) continue;
      const a2 = /^\.\s/.test(after) ? after.slice(1) : after; // "50. g": a trailing point
      const u = unitAfter(a2);
      out.push({ raw, num: Number(raw), unit: u ? u.u : "", at: start, end: start + raw.length + (after.length - a2.length) + (u ? u.len : 0) });
    }
    return out;
  }

  // ---- which quantity: dimension first, then the words around the number ----
  const STOP = new Set("the a an of in on at to is are was be by for with from and or its it this that as per each than then when which what how".split(" "));
  const words = (s) => (String(s).toLowerCase().match(/[a-zμθωαφτρσλ0-9₀-₉]+/g) || []).filter((w) => !STOP.has(w));
  const NAMEW = new Map(VARS.map((v) => [v.id, words(v.name.replace(/\(.*?\)/g, " ")).filter((w) => w.length > 2)]));
  const FULLW = new Map(VARS.map((v) => [v.id, words(v.name)]));
  const SUBRANK = new Map(); Object.values(M.SUB).forEach((gs) => gs.forEach(([, ids]) => ids.forEach((id, i) => { if (!SUBRANK.has(id)) SUBRANK.set(id, i); })));
  const START = /\b(initial|initially|starts?|begins?|start|launched|thrown|fired|at first|before|leaves|from)\b/, END = /\b(final|finally|ends?|after|reaches|until|later|stops|lands|then|when it)\b/;
  const isStartId = (id) => /^(v0|x0|y0|T1|p1|V1|Ki|Ui|v1i|v2i|omega0|xsi|Ii|L0|A0|R0|rho0)$/.test(id);
  const isEndId = (id) => /^(v|x|y|T2|p2|V2|Kf|Uf|v1f|v2f|vf|omega|xsf|If)$/.test(id);
  function candidates(n) {
    if (!n.unit) return VARS.filter((v) => v.unit === "1");
    let dims; try { dims = U.parse(n.unit).dims; } catch (e) { return []; }
    if (/^(°|deg|rad)$/.test(n.unit)) return VARS.filter((v) => v.unit === "rad");
    if (n.unit === "%") return VARS.filter((v) => v.unit === "1");
    return VARS.filter((v) => D.units[v.unit] && key(D.units[v.unit]) === key(dims) && v.unit !== "rad");
  }
  function symbolBefore(text, n) {
    const m = text.slice(Math.max(0, n.at - 14), n.at).match(/([A-Za-zΔθωαμρσλτφ][A-Za-z0-9_₀-₉,]{0,5})\s*=\s*$/);
    return m ? plain(m[1]).replace(/[_,]/g, "") : "";
  }
  const SYMN = new Map(); VARS.forEach((v) => { const k = plain(v.sym).replace(/\s/g, ""); SYMN.set(k, (SYMN.get(k) || 0) + 1); });
  let ctxScore = new Map();
  // how far ahead a quantity must be to be taken without asking, and how close a look-alike must be to be offered
  const ENV = typeof process !== "undefined" && process.env ? process.env : {}, SURE_GAP = +(ENV.READER_SURE || 2), OFFER_GAP = +(ENV.READER_OFFER || 2.5);
  function score(text, n, v, k) {
    const sent0 = Math.max(text.lastIndexOf(".", n.at - 1), text.lastIndexOf("\n", n.at - 1), text.lastIndexOf("?", n.at - 1)) + 1;
    const pre = words(text.slice(Math.max(sent0, n.at - 60), n.at)), post = words(text.slice(n.end, n.end + 30)).slice(0, 3);
    const w = pre.slice(-7);
    let s = 0;
    const sym = symbolBefore(text, n);
    // named by its symbol: the app's own name wins outright; a printed symbol shared by several quantities (V, h, a) helps less
    if (sym && sym === v.id.toLowerCase()) s += 10;
    else if (sym && sym === plain(v.sym).replace(/\s/g, "")) s += 4 / (SYMN.get(sym) || 1);
    const s0 = s;
    const near = (list, x, k0) => list.forEach((wd, i) => { if (x(wd)) s += k0 * (0.5 + (i + 1) / list.length); });
    for (const [syn, ids] of Object.entries(M.SYN)) if (ids.includes(v.id)) { near(w, (wd) => wd.startsWith(syn) || syn.startsWith(wd) && wd.length > 3, 2); near(post, (wd) => wd.startsWith(syn), 1); }
    const nw = NAMEW.get(v.id);
    near(w, (wd) => wd.length > 2 && nw.some((x) => x.startsWith(wd.slice(0, 5)) || wd.startsWith(x.slice(0, 5))), 1.2);
    near(post, (wd) => wd.length > 2 && nw.some((x) => x.startsWith(wd.slice(0, 5))), 0.6);
    const ctx = text.slice(Math.max(sent0, n.at - 60), n.at).toLowerCase();
    if (START.test(ctx) && isStartId(v.id)) s += 1.5;
    else if (/^(v0|x0|y0)$/.test(v.id)) s -= 0.6; // a speed with no word for "start" is more often the only/final one
    if (END.test(ctx) && isEndId(v.id)) s += 1.5;
    if (k > 0 && isStartId(v.id)) s -= 0.3 * k; // a later number of the same kind: more likely the final value
    ctxScore.set(v.id, s - s0);
    s -= 0.05 * (SUBRANK.has(v.id) ? SUBRANK.get(v.id) : 8); // ties: the more common quantity
    return s;
  }

  // ---- situations, target, page ----
  // "at rest" words: the start, the end, or (in a collision) the object that waits to be hit
  const END_REST = /\b(comes?|came|coming|brought) to (a )?(complete |full )?(rest|stop|halt|standstill)\b|\b(stops|stopped|until it stops|to a (complete |full )?(stop|halt|standstill))\b/g;
  const START_REST = /\b(stationary|at rest|from rest|from a standstill|standing still|parked|resting|motionless)\b/;
  const blankEnds = (low) => low.replace(END_REST, (m) => " ".repeat(m.length));
  function restConds(low, out) {
    const ends = END_REST.test(low); END_REST.lastIndex = 0;
    const startLow = blankEnds(low), starts = START_REST.test(startLow);
    const keep = out.filter((c) => !["from_rest", "ends_at_rest", "obj2_rest"].includes(c));
    if (COLL.test(low) && !keep.includes("both_rest")) { if (starts) keep.push("obj2_rest"); } // the one at rest is object 2 (v₂ᵢ = 0)
    else if (!keep.includes("both_rest")) { if (starts) keep.push("from_rest"); }
    if (ends && !COLL.test(low)) keep.push("ends_at_rest");
    return keep;
  }
  function situations(low) {
    const out = [];
    for (const [ph, ids] of Object.entries(M.CSYN)) if (new RegExp("\\b" + ph.replace(/[()]/g, "\\$&")).test(low)) ids.forEach((c) => { if (!out.includes(c) && D.conditions.some((x) => x.id === c)) out.push(c); });
    // clashing picks: keep the first of each group
    const res = restConds(low, out);
    return res.filter((c, i) => !res.slice(0, i).some((p) => M.SWAP.some((g) => g.includes(p) && g.includes(c))));
  }
  const ASK = [[/\brange\b|how far .{0,40}(land|hit the ground)/, ["Rrange"]], [/how long (must|should|does|is) .{0,30}\bbe\b|how far|what distance|how long a distance|displacement/, ["dx", "d"]],
    [/coefficient of performance|\bcop\b/, ["KR", "KP"]], [/potential difference|voltage/, ["DV"]], [/\bemf\b/, ["emf"]], [/electric field/, ["E"]], [/magnetic field/, ["B"]], [/kinetic energy/, ["Kf", "Ki"]], [/thermal energy|lost to friction/, ["Eth"]],
    [/radius/, ["Rc", "rg", "re", "Rp"]], [/how many moles|amount of gas|number of moles/, ["n"]], [/average force/, ["Favg"]], [/net work/, ["Wnet"]], [/range/, ["Rrange"]], [/how long( does| will| did|\b)(?! a distance)/, ["t"]], [/how high|maximum height|what height/, ["hmax", "dy", "y"]],
    [/how fast|\bspeed\b|velocity/, ["v", "vf"]], [/how much heat|heat (is|was) (added|removed|transferred|needed|required)/, ["Q"]], [/how much work|work done/, ["W", "Wgas", "Wnet", "Wnc"]],
    [/(initial|starting|start) temperature|temperature (before|at the start)/, ["T1"]], [/temperature/, ["T2", "T1"]], [/pressure/, ["p2", "p1"]], [/volume/, ["V2", "V1"]], [/acceleration/, ["a"]], [/force/, ["F", "Fnet", "FN", "FT", "Fe", "Fw", "FB", "Fg", "Favg"]], [/efficiency/, ["eta"]], [/power/, ["P"]],
    [/period/, ["Tp"]], [/frequency/, ["f"]], [/current/, ["Icur"]], [/resistance/, ["Rres"]], [/charge/, ["q"]], [/field/, ["E", "B"]], [/energy/, ["Kf", "Ki", "Uf"]], [/entropy/, ["dS"]], [/mass/, ["m"]], [/angle/, ["alpha0", "thN"]]];
  function target(text, used) {
    const sents = text.replace(/\n/g, " ").split(/(?<=[.?!])\s+/), q = [...sents].reverse().find((s) => /\?|^(what|how|find|calculate|determine|which)/i.test(s.trim())) || "";
    const low = q.toLowerCase();
    if (!low) return null;
    // the asked-for noun nearest the question word wins; among its quantities, the ones of the question's topic first
    const coll = /collid|collision|dock|stick|together|combined/.test(text.toLowerCase()), tp = topics(text.toLowerCase());
    const hits = ASK.map(([re, ids], i) => { const m = low.match(re); return m ? { at: m.index, i, ids } : null; }).filter(Boolean).sort((a, b) => a.at - b.at || a.i - b.i);
    for (const h of hits) {
      const ids = (coll && h.ids[0] === "v" ? ["vf", "v1f", "v2f"] : h.ids).filter((x) => BYID.has(x) && !used.has(x));
      const top = ids.map((x, k) => ({ x, s: (tp[BYID.get(x).group] || 0) - k * 0.1 })).sort((a, b) => b.s - a.s)[0];
      if (top) return { id: (/carnot|best possible/.test(text.toLowerCase()) && BYID.has(top.x + "C") ? top.x + "C" : top.x), sure: true };
    }
    let best = null;
    for (const v of VARS) { const nw = NAMEW.get(v.id); let s = 0; words(low).forEach((wd) => { if (wd.length > 3 && nw.some((x) => x.startsWith(wd.slice(0, 5)))) s++; }); if (s > (best ? best.s : 0) && !used.has(v.id)) best = { id: v.id, s }; }
    return best ? { id: best.id, sure: best.s > 1 } : null;
  }
  const WEAK = new Set(["then", "turn", "road", "process", "mean", "error", "measurement", "scale", "lift", "stick", "hangs", "hanging", "roll", "direction", "component", "swing", "top of", "bottom of", "same time", "impact", "precision", "significant", "independent", "diagram", "corner"]);
  function routes(low) {
    const hit = (k) => (/^[a-z]+$/.test(k) ? new RegExp("\\b" + k).test(low) : low.includes(k));
    return M.ROUTES.map((r, i) => ({ id: r.id, label: r.label, why: r.why, s: r.keys.filter(hit).reduce((a, k) => a + (WEAK.has(k) ? 0.4 : 1), 0), i }))
      .filter((r) => r.s >= 1).sort((a, b) => b.s - a.s || a.i - b.i).map(({ id, label, why, s }) => ({ id, label, why, s }));
  }

  // the topic of the question, from telling words: quantities of that topic win ties against look-alikes elsewhere
  const TOPIC = { "Gases": /\b(gas|ideal|moles?|mol|piston|cylinder|isotherm|adiabat|isobar|isochor|monatomic|diatomic|helium|nitrogen|argon|oxygen)\b/g,
    "Heat": /\b(water|ice|melt|boil|freez|heat(ed|s)?|specific heat|conduct|thermal|stove|hob|pot|saucepan|radiat|expan)\w*/g,
    "Heat engines & heat pumps": /\b(engine|carnot|refrigerator|freezer|fridge|heat pump|cop|efficien|reservoir)\w*/g,
    "Electric charges & fields": /\b(charge[ds]?|electric field|coulomb|potential|capacitor|proton|electron|ion)\b/g, "Current & resistance": /\b(current|resist|ohm|battery|circuit|wire)\w*/g,
    "Magnetism": /\b(magnet|tesla|coil|loop|solenoid)\w*/g, "Induction": /\b(induc|flux|emf)\w*/g, "Gravitation": /\b(planet|orbit|satellite|gravitational|moon|earth|sun|star)\w*/g,
    "Momentum & collisions": /\b(collid|collision|dock|momentum|impulse|bullet|recoil|explod)\w*/g, "Circular motion & rotation": /\b(rotat|spin|wheel|disk|disc|angular|torque|revolution|rpm|circle|circular)\w*/g,
    "Forces": /\b(force|friction|incline|slope|tension|spring|normal)\w*/g, "Work & energy": /\b(energy|work|power|kinetic|potential)\w*/g, "Kinematics": /\b(speed|velocity|accelerat|distance|thrown|falls?|dropped|launched)\w*/g };
  function topics(low) { const t = {}; for (const [g, re] of Object.entries(TOPIC)) t[g] = (low.match(re) || []).length; return t; }
  const COLL = /collid|collision|\bdock|sticks? together|explod|recoil/;
  const COMP = /^(v0x|v0y|vx|vy|ax|ay)$/;
  const PAIRS = [["T1", "T2"], ["p1", "p2"], ["V1", "V2"], ["v0", "v"], ["x0", "x"], ["y0", "y"], ["Ki", "Kf"], ["Ui", "Uf"], ["omega0", "omega"]];
  function read(text) {
    const t = clean(text), low = t.toLowerCase(), ns = numbers(t), used = new Set(), seen = new Map(), tp = topics(low);
    const rm = START_REST.exec(blankEnds(low)), restAt = rm ? rm.index : -1;
    for (const n of ns) {
      const cs = candidates(n), k = seen.get(n.unit) || 0; seen.set(n.unit, k + 1);
      const same = ns.filter((x) => x.unit && x.unit === n.unit).length;
      const kgs = ns.filter((x) => x.unit && /^(k?g|t|Mg)$/.test(x.unit)), nearKg = restAt < 0 ? null : kgs.slice().sort((a, b) => Math.abs(a.at - restAt) - Math.abs(b.at - restAt))[0];
      n.cands = cs.map((v) => {
        ctxScore = new Map(); let s = score(t, n, v, k); const ctx = ctxScore.get(v.id) || 0;
        if (tp[v.group]) s += Math.min(1.2, 0.4 * tp[v.group]); // the question's topic
        if (COMP.test(v.id) && !/horizontal|vertical|component|x-|y-/.test(low)) s -= 1; // components only when the text talks about them
        if (same >= 2 && /^(m1|m2|q1|q2|I1|I2|v1i|v2i)$/.test(v.id)) s += 0.8; // two masses, two charges …
        if (COLL.test(low) && /^(m1|m2|v1i|v2i)$/.test(v.id)) s += 2.5; // a collision is about object 1 and object 2
        if (COLL.test(low) && restAt >= 0 && v.id === "v2i") s -= 5; // object 2 is the one at rest: its speed is the 0 of the situation
        if (COLL.test(low) && restAt >= 0 && /^(m1|m2)$/.test(v.id)) s += (n === nearKg) === (v.id === "m2") ? 1.5 : 0; // the mass told with "at rest" is object 2's
        return { id: v.id, s, ctx, sym: s - ctx >= 9 };
      }).sort((a, b) => b.s - a.s);
    }
    // best first: the most certain numbers pick their quantity first, each quantity once
    const order = ns.filter((n) => n.cands.length).sort((a, b) => (b.cands[0].s - (b.cands[1] ? b.cands[1].s : 0)) - (a.cands[0].s - (a.cands[1] ? a.cands[1].s : 0)));
    for (const n of order) {
      const c = n.cands.find((x) => !used.has(x.id)); if (!c) continue;
      const second = n.cands.find((x) => x !== c && !used.has(x.id));
      // sure: named by its symbol, the only quantity with this unit, or clearly ahead on telling words
      n.pick = c.id; n.sure = c.sym || !second || (c.s - second.s >= SURE_GAP && c.ctx >= 2);
      // a plain symbol (m, v, T…) with two numbers of that unit: which m? the app has m₁, m₂ … so ask
      const L = c.id[0].toLowerCase();
      n.symAmb = c.sym && ns.filter((x) => x.unit && x.unit === n.unit).length >= 2 && n.cands.some((x) => x !== c && !x.sym && x.id[0].toLowerCase() === L);
      if (n.symAmb) n.sure = false;
      if (!n.unit && c.s < 2) { n.pick = ""; n.sure = false; continue; } // a bare number with no telling words: don't guess
      used.add(n.pick);
      const v = BYID.get(n.pick);
      try { n.si = U.toSI(n.num, n.unit, v.unit, D.units, U.isAbsTemp(v)); } catch (e) { n.si = n.num; }
    }
    // a start/end pair read the wrong way round (the end value first in the text): swap, unless a symbol or word said so
    for (const [a, b] of PAIRS) {
      const na = ns.find((n) => n.pick === a), nb = ns.find((n) => n.pick === b);
      if (na && nb && nb.at < na.at && !na.cands[0].sym && !nb.cands[0].sym && !START.test(t.slice(Math.max(0, na.at - 50), na.at).toLowerCase())) { na.pick = b; nb.pick = a; const x = na.si; na.si = nb.si; nb.si = x; }
    }
    // not sure: offer the close look-alikes (best first) for the user to choose from, instead of a silent guess
    const taken = new Set(ns.filter((n) => n.pick && n.sure).map((n) => n.pick));
    for (const n of ns) {
      n.offer = [];
      if (!n.pick || n.sure) continue;
      const top = n.cands.find((x) => x.id === n.pick).s - (n.symAmb ? 10 : 0);
      n.offer = n.cands.filter((x) => x.id === n.pick || (!taken.has(x.id) && x.s >= top - OFFER_GAP && (!n.symAmb || x.id[0].toLowerCase() === n.pick[0].toLowerCase()))).slice(0, 4).map((x) => x.id);
      if (n.offer.length < 2) n.offer = [];
    }
    const rs = routes(low), page = rs[0] && (rs[0].s >= 1.5 || !/^motion/.test(rs[0].id)) ? rs[0].id : "index.html";
    return { page, numbers: ns.map(({ raw, num, unit, pick, sure, offer, si, cands }) => ({ raw, num, unit, pick: pick || "", sure: !!sure, offer: offer || [], si, cands: (cands || []).slice(0, 12).map((c) => c.id), dbg: (cands || []).slice(0, 3).map((c) => c.id + ":" + c.s.toFixed(1) + "/" + c.ctx.toFixed(1)).join(" ") })),
      conds: situations(low), target: target(t, used), routes: rs };
  }

  const api = { read, clean, numbers };
  root.Reader = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
