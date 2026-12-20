// Past-exam search page. Data: exams.js (window.EXAMS).
(function () {
  // "$m*g*h = 1/2*m*v^2$" inside a step is drawn as maths (engine.js); everything else is plain text
  let BSYM = null;
  function mathText(t) {
    const E = window.FormulaEngine, esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    if (!BSYM && window.PHYS_DATA) { BSYM = new Map(); window.PHYS_DATA.variables.concat(window.PHYS_DATA.constants).forEach((v) => BSYM.set(v.id, v.sym)); }
    return String(t).split(/\$([^$]+)\$/).map((p, i) => {
      if (i % 2 === 0 || !E) return esc(i % 2 ? "$" + p + "$" : p);
      const h = E.mathHTML(p, (n) => (BSYM && BSYM.get(n)) || E.nameSym(n));
      return h ? '<span class="eqin">' + h + "</span>" : esc(p);
    }).join("");
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // Topic → colour family, so the chips read like the rest of the site.
  const DOMAIN = [
    ["Mechanics", "d-mech", ["Kinematics", "Forces", "Work & energy", "Momentum", "Rotation", "Gravitation"]],
    ["Heat & gases", "d-heat", ["Thermodynamics"]],
    ["Electricity & magnetism", "d-em", ["Electric field & potential", "Circuits & current", "Magnetism", "Induction"]],
    ["Other", "d-oth", ["Graphs", "Uncertainty & data"]],
  ];
  const domOf = (t) => (DOMAIN.find((d) => d[2].includes(t)) || DOMAIN[3])[1];
  // Symbol-font characters the PDF text kept as private-use code points
  const SYM = { a: "α", b: "β", g: "γ", d: "δ", e: "ε", q: "θ", l: "λ", m: "μ", p: "π", r: "ρ", s: "σ", t: "τ", w: "ω", D: "Δ", W: "Ω" };
  const clean = (t) => String(t).replace(/[\uFFFD\u20D7]/g, "").replace(/[\uF000-\uF0FF]/g, (c) => {
    const k = c.charCodeAt(0) - 0xf000, ch = String.fromCharCode(k);
    return k === 0xb0 ? "°" : SYM[ch] || (k >= 0x20 && k < 0x7f && !/[a-zA-Z]/.test(ch) ? ch : "");
  });
  // Split the answer options (A) … H)) off the end of a question
  function split(text) {
    const lines = clean(text).split("\n"), opts = [];
    // leftover Danish lines from the bilingual PDFs, at the very start only
    const DA = /(^|\s)(og|af|er|en|et|der|med|til|på|som|har|hvad|hvor|det|Det|den|Den|ved|fra|i|nedenfor|hvilke|Hvilke|kassen|Figuren|figuren|viser|Antag)(?=\s|[.,?:]|$)/, EN = /(^|\s)(the|The|of|is|and|a|A|an|to|in|In|what|What|which|Which|with|for|how|How|from)(?=\s|[.,?:]|$)/;
    const danish = (l, first) => /[æøåÆØÅ]/.test(l) || (DA.test(l) && !EN.test(l) && (first || l.trim().split(/\s+/).length >= 3));
    while (lines.length > 1 && danish(lines[0], true)) lines.shift();
    for (let i = lines.length - 1; i > 0; i--) if (danish(lines[i], false) && !/^\s*[A-L]\)\s/.test(lines[i])) lines.splice(i, 1);
    while (lines.length && /^\s*((Side\/)?Page\s+\d+\s+af(\/of)?\s+\d+)?\s*$/i.test(lines[lines.length - 1])) lines.pop(); // page footer
    // options run from the last "A) " line to the end; a line without a letter continues the option above it
    let i0 = -1; for (let i = lines.length - 1; i >= 0; i--) if (/^\s*A\)\s/.test(lines[i])) { i0 = i; break; }
    if (i0 >= 0 && lines.slice(i0).filter((l) => /^\s*[B-C]\)\s/.test(l)).length >= 1)
      for (const l of lines.splice(i0)) { if (/^\s*[A-L]\)\s/.test(l)) opts.push(l.trim()); else opts[opts.length - 1] += " " + l.trim(); }
    if (opts.length < 3 || !/^A\)/.test(opts[0])) return { stem: lines.concat(opts).join("\n"), opts: [] };
    return { stem: lines.join("\n"), opts: opts.map((o) => [o.slice(0, 1), o.slice(2).trim()]) };
  }
  // options typed in by hand (exams-opts.js) replace scrambled ones; the stem loses the scrambled lines
  const SUPD = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
  function optsFor(x) {
    const q = split(x.text), hand = (window.EXAM_OPTS || {})[x.exam + "|" + x.q];
    if (!hand) {
      // small repairs of lost superscripts: "m/s 2" → m/s², "⋅ 106" → ·10⁶
      q.opts = q.opts.map(([k, t]) => [k, t.replace(/m\/s ?2\b/g, "m/s²").replace(/[⋅∙]\s?10(\d{1,2})(?=\s|$)/g, (m, e) => "·10" + [...e].map((d) => SUPD[d]).join(""))]);
      return q;
    }
    const L = q.stem.split("\n"); let i = L.findIndex((l) => /^\s*[A-L]\)\s/.test(l)); if (i < 0) i = L.length;
    const stem = L.slice(0, i); while (stem.length && /^\s*[\d\s]*$/.test(stem[stem.length - 1])) stem.pop();
    const st = (window.EXAM_STEM || {})[x.exam + "|" + x.q];
    return { stem: st || stem.join("\n"), opts: hand.map((t, j) => [String.fromCharCode(65 + j), t]) };
  }
  function paras(stem) {
    const out = [];
    for (const raw of stem.split("\n")) {
      const l = raw.trim(); if (!l) continue;
      const prev = out[out.length - 1];
      if (prev && !/[.?!:]$/.test(prev) && !/^(\d+[).]|[ivx]+\)|[•–-])\s/.test(l)) out[out.length - 1] = prev + " " + l;
      else out.push(l);
    }
    return out.map((p) => "<p" + (/\?$/.test(p) ? ' class="ask"' : "") + ">" + esc(p) + "</p>").join("");
  }
  const MON = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
  const when = (e) => { const m = e.match(/(\w+)\s+(\d{4})/); return m ? +m[2] * 100 + (MON[m[1]] || 0) : 0; };

  function mount(el, X) {
    const topics = [...new Set(X.flatMap((x) => x.topics))];
    const exams = [...new Set(X.map((x) => x.exam))].sort((a, b) => when(b) - when(a));
    const count = (f) => X.filter(f).length;
    const groups = DOMAIN.map(([name, cls, list]) => {
      const ts = list.filter((t) => topics.includes(t)).concat(name === "Other" ? topics.filter((t) => !DOMAIN.some((d) => d[2].includes(t))) : []);
      return ts.length ? '<li class="domain">' + window.UI.tc(name) + "</li>" +
        ts.map((t) => '<li data-t="' + esc(t) + '">' + esc(window.UI.tc(t)) + ' <span class="cnt">' + count((x) => x.topics.includes(t)) + "</span></li>").join("") : "";
    }).join("");

    el.innerHTML =
      '<aside class="side">' +
        '<input type="search" id="xq" placeholder="Search" style="width:100%">' +
        "<h3>Exam</h3>" +
        '<ul class="menu" id="xexam"><li data-e="" class="on">All exams <span class="cnt">' + X.length + "</span></li>" +
          exams.map((e) => '<li data-e="' + esc(e) + '">' + esc(e) + ' <span class="cnt">' + count((x) => x.exam === e) + "</span></li>").join("") + "</ul>" +
        '<h3>Topic</h3><ul class="menu" id="xtop">' + groups + "</ul>" +
      "</aside>" +
      '<div class="content"><div class="xwrap">' +
        '<div class="row" style="justify-content:space-between;margin-bottom:6px"><span id="xcount" class="muted"></span>' +
        '<span class="row"><span class="muted small">Answers</span><span class="seg" id="xans"><button data-a="0" class="on">Hidden</button><button data-a="1">Shown</button></span></span></div>' +
        '<div id="xout"></div>' +
      "</div></div>" +
      '<aside class="eqcol eqside solside" id="xsol"><h3>Solution</h3><p class="muted small">Pick “Solution” on a question.</p></aside>';
    el.classList.add("split", "slim", "xsplit", "three");

    const sel = new Set();
    let exam = "", showAll = false;
    const open = new Set(), prevOpen = new Set();

    el.querySelector("#xtop").addEventListener("click", (e) => {
      const b = e.target.closest("li[data-t]"); if (!b) return;
      const t = b.dataset.t;
      sel.has(t) ? sel.delete(t) : sel.add(t);
      b.classList.toggle("on", sel.has(t));
      run();
    });
    el.querySelector("#xexam").addEventListener("click", (e) => {
      const li = e.target.closest("li[data-e]"); if (!li || li.classList.contains("on")) return;
      exam = li.dataset.e;
      el.querySelectorAll("#xexam li").forEach((x) => x.classList.toggle("on", x === li));
      run();
    });
    el.querySelector("#xans").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-a]"); if (!b) return;
      if (b.classList.contains("on")) return;
      showAll = b.dataset.a === "1";
      el.querySelectorAll("#xans button").forEach((x) => x.classList.toggle("on", x === b));
      // hiding folds the answers up (the reverse of showing them), then the buttons come back
      const go = () => { open.clear(); run(true); };
      if (!showAll && window.UI && UI.shrink) UI.shrink(el.querySelectorAll("#xout .ans"), go); else go();
    });
    el.querySelector("#xout").addEventListener("click", (e) => {
      const sb = e.target.closest("button[data-sol]");
      if (sb) { el.querySelectorAll(".qcard.solon").forEach((c) => c.classList.remove("solon")); sb.closest(".qcard").classList.add("solon"); const p = el.querySelector("#xsol"); p.innerHTML = solHTML(sb.dataset.sol); p.scrollTop = 0; if (window.UI && UI.rise) UI.rise(p.children); return; }
      const b = e.target.closest("button[data-k]"); if (!b) return;
      const set = b.dataset.w === "prev" ? prevOpen : open;
      const closing = set.has(b.dataset.k);
      const go = () => { closing ? set.delete(b.dataset.k) : set.add(b.dataset.k); run(true); };
      if (closing && b.dataset.w === "prev" && window.UI && UI.shrink) UI.shrink([b.closest("article").querySelector(".prevq")], go); else go();
    });

    // worked solutions (sol/*.js): every number in them is checked by test-solutions.js
    const SOL = window.EXAM_SOL || {};
    const HOW = { full: "Solved in the app", part: "App does part of it", none: "By hand" };
    const solBtn = (x) => { const k = x.exam + "|" + x.q; return SOL[k] ? '<button class="link solbtn" data-sol="' + esc(k) + '">Solution · ' + HOW[SOL[k].app] + "</button>" : ""; };
    function solHTML(k) {
      const s = SOL[k], [ex, q] = k.split("|"), li = (a) => "<ol>" + a.map((t) => "<li>" + mathText(t) + "</li>").join("") + "</ol>";
      return "<h3>" + esc(ex) + " · Q" + esc(q) + '</h3><p class="muted small" style="margin:0 0 8px">' + HOW[s.app] + "</p>" +
        (s.read && s.read.length ? '<h4>From the question</h4><ul class="solread">' + s.read.map(([w, m]) => "<li><span>" + esc(w) + "</span>" + esc(m) + "</li>").join("") + "</ul>" : "") +
        (s.app !== "none" && s.inApp ? "<h4>In the app</h4>" + li(s.inApp) : "") +
        (s.hand && s.hand.length ? "<h4>" + (s.app === "none" ? "Solution" : s.app === "part" ? "The rest by hand" : "By hand (to check)") + "</h4>" + li(s.hand) : "") +
        '<p class="solans">Answer: <b>' + esc(s.answer) + "</b></p>";
    }
    const card = (x) => {
      const key = x.exam + "|" + x.q;
      // only offered when the question builds on the one before it
      const prev = /previous|preceding|same (situation|setup|system|car|ball|block|gas|cycle|circuit|object)|above|as before|from question|in question|continu/i.test(x.text) ? X.find((y) => y.exam === x.exam && y.q === x.q - 1) : null;
      const shown = showAll || open.has(key);
      const where = "Learn\\" + esc(x.pdf) + ", page " + x.page;
      return '<article class="qcard">' +
        '<header><b>' + esc(x.exam) + '</b><span class="qn">Q' + x.q + "</span>" +
          '<span class="topics">' + x.topics.map((t) => esc(window.UI.tc(t))).join(" · ") + "</span>" +
          '<span class="qmeta">' + (x.kind === "multiple" ? "<span>multiple answers</span>" : "") +
          (x.figure ? "<span>figure in PDF</span>" : "") +
          "<span>PDF p. " + x.page + "</span></span></header>" +
        (prev && prevOpen.has(key) ? '<div class="prevq qbody"><p><b>Q' + prev.q + "</b></p>" + paras(split(prev.text).stem) + "</div>" : "") +
        (() => { const q = optsFor(x); return '<div class="qbody">' + paras(q.stem) + "</div>" + (q.opts.length ? '<div class="opts' + (q.opts.some((o) => o[1].length > 34) ? " long" : "") + '">' + q.opts.map(([k, t]) => "<div><b>" + k + "</b>" + mathText(t) + "</div>").join("") + "</div>" : ""); })() +
        solBtn(x) +
        '<footer>' +
          (shown
            ? '<div class="ans">' + (x.answer ? '<span class="ansv">' + esc(x.answer) + "</span>" : '<span class="muted">No answer key for this exam</span>') +
              (x.note ? '<div class="anote">' + esc(clean(x.note)) + "</div>" : "") + "</div>"
            : '<button data-k="' + esc(key) + '">Show answer</button>') +
          (prev ? '<button class="link" data-w="prev" data-k="' + esc(key) + '">' + (prevOpen.has(key) ? "Hide" : "Show") + " Q" + prev.q + "</button>" : "") +
        "</footer></article>";
    };
    function run(keepScroll) {
      const words = el.querySelector("#xq").value.toLowerCase().split(/\s+/).filter(Boolean);
      const hits = X.filter((x) => (!exam || x.exam === exam) && [...sel].every((t) => x.topics.includes(t)) &&
        words.every((w) => (x.text + " " + x.note + " " + x.topics.join(" ")).toLowerCase().includes(w)));
      el.querySelector("#xcount").textContent = hits.length + (hits.length === 1 ? " question" : " questions");
      const out = el.querySelector("#xout");
      const y = out.parentElement.scrollTop;
      const had = keepScroll ? [...out.children].map((a) => [a.querySelector(".ans"), a.querySelector(".prevq"), a.querySelector("footer > button[data-k]:not(.link)")]) : null;
      out.innerHTML = hits.slice(0, 80).map(card).join("") +
        (hits.length > 80 ? '<p class="muted">First 80 of ' + hits.length + ".</p>" : "") +
        (hits.length ? "" : '<p class="muted">No questions match.</p>');
      out.parentElement.scrollTop = keepScroll ? y : 0;
      if (!keepScroll && window.UI && UI.pop) UI.pop(out, { all: true });
      // answers (and the previous question) unfold where they appear; the button pops back when hidden
      if (had && window.UI && UI.grow) [...out.children].forEach((a, i) => {
        const h = had[i] || [];
        const ans = a.querySelector(".ans"), pq = a.querySelector(".prevq"), btn = a.querySelector("footer > button[data-k]:not(.link)");
        if (ans && !h[0]) UI.grow(ans); if (pq && !h[1]) UI.grow(pq); if (btn && !h[2]) UI.grow(btn);
      });
    }
    el.querySelector("#xq").addEventListener("input", () => run());
    run();
  }
  if (typeof window !== "undefined") window.ExamSearch = { mount };
})();
