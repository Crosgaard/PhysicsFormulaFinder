// ui.js — everything shared by the pages that is about look and motion (no physics here).
// Contents, in order:
//   1. Tooltips ([data-tip]) and in-page tabs (UI.tabs), plus small helpers UI.esc / UI.num / UI.tc
//   2. Highlight glide: the orange box that slides between tabs, segments and menu items (place/animate)
//      Themed drop-downs (replace native <select>), folding <details>, page switch skeleton (cover/LAYOUT), burger
//   3. List animation helpers used by the pages:
//        UI.pop(el)      items that stay slide, removed ones pop, new ones rise (FLIP)
//        UI.bloom(el)    the Formula Finder's item column sliding out from behind the topics
//        UI.morph(el)    a box changing height;  UI.grow / UI.shrink  unfold / fold;  UI.fadeOut  wipe
//        UI.rise(els)    replay the page-open rise on some elements
//   4. Page open: content rises in under the skeleton (RISE lists what rises per page)
// The maths lives in data.js / engine.js / algebra.js / units.js; each page's own logic in its page script.
// 1. Tooltips and in-page tabs
(function () {
  const tip = document.createElement("div");
  tip.id = "tip";
  document.addEventListener("DOMContentLoaded", () => document.body.appendChild(tip));
  // appears after a short pause, so it never flickers while the mouse passes over things
  let timer = null, cur = null, mx = 0;
  document.addEventListener("mousemove", (e) => { mx = e.clientX; }, { passive: true });
  document.addEventListener("mouseover", (e) => {
    const el = e.target.closest && e.target.closest("[data-tip]");
    if (el === cur) return;
    cur = el; clearTimeout(timer); tip.style.display = "none";
    if (!el) return;
    timer = setTimeout(() => {
      tip.innerHTML = el.dataset.tip;
      tip.style.display = "block";
      // page zoom (body zoom) differs per screen size: place in screen pixels, then correct by measuring
      tip.classList.remove("tip-in"); // a running grow-in scales the box and would spoil the measurement
      tip.style.left = "0px"; tip.style.top = "0px";
      const r = el.getBoundingClientRect(), t0 = tip.getBoundingClientRect(), k = t0.width / tip.offsetWidth || 1;
      const w = t0.width, h = t0.height;
      let x = Math.min(Math.max(6, r.left), window.innerWidth - w - 6), y = r.top - h - 6;
      if (y < 4) y = r.bottom + 6;
      tip.style.left = (x - t0.left) / k + "px"; tip.style.top = (y - t0.top) / k + "px";
      const t1 = tip.getBoundingClientRect();
      if (Math.abs(t1.left - x) > 1 || Math.abs(t1.top - y) > 1) { tip.style.left = parseFloat(tip.style.left) + (x - t1.left) / k + "px"; tip.style.top = parseFloat(tip.style.top) + (y - t1.top) / k + "px"; }
      tip.style.transformOrigin = Math.max(0, Math.min(w, mx - x)) / k + "px " + (y < r.top ? h / k : 0) + "px";
      tip.classList.remove("tip-in"); void tip.offsetWidth; tip.classList.add("tip-in");
    }, 250);
  });
  document.addEventListener("scroll", () => (tip.style.display = "none"), true);
  document.addEventListener("mousedown", () => { clearTimeout(timer); tip.style.display = "none"; });
  // <div class="tabs" data-for="X"><button data-tab="a">…</button></div> … <section data-pane="a" data-of="X">
  function tabs(root, onChange) {
    root.querySelectorAll(".tabs[data-for]").forEach((bar) => {
      const key = bar.dataset.for;
      const order = () => [...bar.querySelectorAll("button[data-tab]")].map((b) => b.dataset.tab);
      let cur = null;
      const show = (name, user) => {
        const from = order().indexOf(cur), to = order().indexOf(name);
        bar.querySelectorAll("button[data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === name));
        root.querySelectorAll('[data-of="' + key + '"]').forEach((p) => {
          const on = p.dataset.pane === name;
          p.classList.toggle("hidden", !on);
          // the new page slides in from the side of its tab
          if (on && user && cur !== name && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) {
            p.classList.remove("pane-l", "pane-r"); void p.offsetWidth; p.classList.add(to > from ? "pane-r" : "pane-l");
          }
        });
        cur = name;
        if (onChange) onChange(name);
      };
      bar.addEventListener("click", (e) => { const b = e.target.closest("button[data-tab]"); if (b) show(b.dataset.tab, true); });
      show((bar.querySelector("button.on") || bar.querySelector("button[data-tab]")).dataset.tab);
    });
  }
  // One number style everywhere: 4 significant figures, ×10ⁿ outside 0.001 … 100 000.
  const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
  function num(x, sig) {
    sig = sig || 4;
    if (x === null || x === undefined || !Number.isFinite(x)) return "—";
    if (Math.abs(x) < 1e-300) return "0";
    const a = Math.abs(Number(x.toPrecision(sig)));
    if (a >= 1e5 || a < 1e-3) {
      const [m, e] = x.toExponential(sig - 1).split("e");
      return String(Number(m)) + "×10" + String(Number(e)).replace(/./g, (c) => SUP[c]);
    }
    return String(Number(x.toPrecision(sig)));
  }
  // English title case for headings and names: "Heat & gases" -> "Heat & Gases"
  const SMALL = new Set(["a", "an", "and", "as", "at", "by", "for", "in", "of", "on", "or", "the", "to", "vs"]);
  const tc = (s) => String(s).split(" ").map((w, i) => (i > 0 && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(" ");
  window.UI = { tabs, num, tc, esc: (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])) };
})();

// ---------- movement: sliding highlights, themed drop-downs, folds, results that rise in ----------
(function () {
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const memory = new Map(); // last box per highlight, so lists that are redrawn still glide
  // springy ease: runs a little past the target and settles back (c sets how far)
  const back = (c) => (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2));
  const easeLead = back(0.9), easeTrail = back(1.6);
  let probe = null;
  const zoomK = () => (probe ? probe.getBoundingClientRect().width / 100 || 1 : 1);
  const keyOf = (c) => {
    if (c.classList.contains("top")) return "nav";
    const host = c.parentElement && c.parentElement.closest("[id]");
    return (c.id || (host ? host.id : "")) + ":" + (host ? [...host.querySelectorAll(".tabs, .seg, .menu")].indexOf(c) : 0);
  };
  const onsOf = (c) => (c.classList.contains("top") ? c.querySelectorAll("a.on") : c.querySelectorAll(":scope > .on"));
  const own = (c) => [...c.children].filter((x) => !x.classList.contains("glide") && !x.classList.contains("glide-ink"));
  function boxOf(c, el) {
    const k = zoomK(), rc = c.getBoundingClientRect(), ro = el.getBoundingClientRect();
    return { l: (ro.left - rc.left) / k - c.clientLeft + c.scrollLeft, t: (ro.top - rc.top) / k - c.clientTop + c.scrollTop, w: ro.width / k, h: ro.height / k };
  }
  // the text over the box takes the box's text colour: a copy of the row, clipped to the box, sits on top
  function ink(c) {
    let o = c.querySelector(":scope > .glide-ink");
    const sig = own(c).map((x) => x.outerHTML).join("");
    if (o && o._sig === sig) return o;
    if (!o) { o = document.createElement("div"); o.className = "glide-ink"; o.setAttribute("aria-hidden", "true"); c.appendChild(o); }
    const cs = getComputedStyle(c);
    for (const p of ["display", "flexDirection", "flexWrap", "alignItems", "justifyContent", "gap", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft"]) o.style[p] = cs[p];
    o.innerHTML = "";
    own(c).forEach((x) => { const y = x.cloneNode(true); y.removeAttribute("id"); y.querySelectorAll("[id]").forEach((z) => z.removeAttribute("id")); y.classList.remove("on"); y.querySelectorAll(".on").forEach((z) => z.classList.remove("on")); o.appendChild(y); });
    o._sig = sig;
    return o;
  }
  function paint(c, g, o, b, rad) {
    g.style.left = b.l + "px"; g.style.top = b.t + "px"; g.style.width = Math.max(0, b.w) + "px"; g.style.height = Math.max(0, b.h) + "px";
    g.style.borderRadius = rad == null ? "" : rad.map((x) => x + "px").join(" ");
    const cs = getComputedStyle(g), W = c.clientWidth, H = c.clientHeight;
    const r = rad == null ? [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].join(" ") : rad.map((x) => x + "px").join(" ");
    o.style.clipPath = `inset(${b.t}px ${W - b.l - b.w}px ${H - b.t - b.h}px ${b.l}px round ${r})`;
  }
  // jelly pill: the front edge darts ahead, the back follows on a softer curve, so the box stretches into a
  // thin pill while it travels; on arrival it overshoots, squashes across the motion and wobbles back
  function animate(c, g, o, from, to) {
    cancelAnimationFrame(g._raf);
    const dx = to.l - from.l, dy = to.t - from.t, dist = Math.hypot(dx, dy), horiz = Math.abs(dx) >= Math.abs(dy);
    const lead = Math.min(620, 380 + dist * 0.35), lag = Math.min(14, 4 + dist * 0.02), trail = lead * 1.15, total = lag + trail + 260;
    const fwdX = dx >= 0, fwdY = dy >= 0;
    const E0 = { L: from.l, R: from.l + from.w, T: from.t, B: from.t + from.h }, E1 = { L: to.l, R: to.l + to.w, T: to.t, B: to.t + to.h };
    const leads = horiz ? { L: !fwdX, R: fwdX, T: null, B: null } : { L: null, R: null, T: !fwdY, B: fwdY };
    g.style.borderRadius = "";
    const gs = getComputedStyle(g), R0 = [gs.borderTopLeftRadius, gs.borderTopRightRadius, gs.borderBottomRightRadius, gs.borderBottomLeftRadius].map((x) => parseFloat(x) || 0);
    const amt = Math.min(1, dist / 160); // short hops wobble less
    const t0 = performance.now();
    const step = (now) => {
      const ms = now - t0, e = {};
      for (const k of ["L", "R", "T", "B"]) {
        const p = leads[k] === true ? easeLead(ms / lead) : leads[k] === false ? easeTrail((ms - lag) / trail) : easeLead(ms / lead);
        e[k] = E0[k] + (E1[k] - E0[k]) * p;
      }
      let b = { l: Math.min(e.L, e.R), t: Math.min(e.T, e.B), w: Math.abs(e.R - e.L), h: Math.abs(e.B - e.T) };
      // across the motion: thin while stretched, then a damped jiggle after landing
      const pm = Math.min(1, ms / (lag + trail)), stretch = Math.sin(Math.PI * pm);
      const after = Math.max(0, ms - lead * 0.85), jig = after > 0 ? Math.sin(after / 55) * Math.exp(-after / 120) : 0;
      const k = 1 - 0.12 * amt * stretch + 0.06 * amt * jig;
      if (horiz) { const h = b.h * k; b = { ...b, t: b.t + (b.h - h) / 2, h }; } else { const w = b.w * k; b = { ...b, l: b.l + (b.w - w) / 2, w }; }
      // never shrink below ~3/4 of the smaller of the two boxes (the trailing edge's overshoot can't squeeze it to a line)
      const minW = 0.75 * Math.min(from.w, to.w), minH = 0.75 * Math.min(from.h, to.h);
      if (b.w < minW) b = { ...b, l: b.l - (minW - b.w) / 2, w: minW };
      if (b.h < minH) b = { ...b, t: b.t - (minH - b.h) / 2, h: minH };
      const extra = Math.min(4, Math.min(b.w, b.h) / 4) * stretch * amt; // a little rounder while moving, back to normal before it stops
      const rad = R0.map((r) => (r ? r + extra : 0));
      g._cur = b; paint(c, g, o, b, rad);
      if (ms < total) g._raf = requestAnimationFrame(step); else { g._cur = to; paint(c, g, o, to); g._raf = 0; }
    };
    g._raf = requestAnimationFrame(step);
    g._to = to;
    window.UI._glideEnd = performance.now() + lead * 0.53; // the front edge first reaches the target here (before the overshoot)
    window.UI._glideDir = Math.sign(dy) || Math.sign(dx);
    window.UI._glideV = dist / (lead * 0.53); // px per ms when the front edge hits the target
    return lag + trail;
  }
  function place(c, force) {
    const ons = onsOf(c);
    let g = c.querySelector(":scope > .glide");
    if (ons.length !== 1 || c.dataset.noglide !== undefined) {
      // several picked (or none): no single box, and the next single pick appears in place instead of flying in
      if (g) { cancelAnimationFrame(g._raf); g.remove(); }
      const o = c.querySelector(":scope > .glide-ink"); if (o) o.remove();
      if (c.classList.contains("has-glide")) c.classList.remove("has-glide");
      memory.delete(keyOf(c));
      return 0;
    }
    const el = ons[0];
    if (!el.getBoundingClientRect().width) return 0;
    const key = keyOf(c), fresh = !g;
    if (fresh) { g = document.createElement("div"); g.className = "glide"; c.prepend(g); }
    if (!c.classList.contains("has-glide")) c.classList.add("has-glide");
    const o = ink(c), to = boxOf(c, el);
    const same = (a, b) => a && b && Math.abs(a.l - b.l) < 0.5 && Math.abs(a.t - b.t) < 0.5 && Math.abs(a.w - b.w) < 0.5 && Math.abs(a.h - b.h) < 0.5;
    let from = g._raf ? g._cur : g._box;
    if (!from && fresh) from = key === "nav" ? JSON.parse(sessionStorage.getItem("ff-nav") || "null") : memory.get(key);
    const sameItem = g._elKey !== undefined && g._elKey === (el.dataset.tab || el.dataset.topic || el.getAttribute("href") || el.textContent) && !force;
    g._elKey = el.dataset.tab || el.dataset.topic || el.getAttribute("href") || el.textContent;
    let dur = 0;
    if (g._raf && same(g._to, to)) { g._box = to; return 0; } // already on its way there: let it finish
    if (same(g._box, to) && !g._raf) { paint(c, g, o, to); }
    else if (!from || reduce || same(from, to) || (sameItem && !g._raf)) { cancelAnimationFrame(g._raf); g._raf = 0; g._cur = to; paint(c, g, o, to); } // same item just changed size: follow, don't fly
    else dur = animate(c, g, o, from, to);
    g._box = to; memory.set(key, to);
    if (key === "nav") sessionStorage.setItem("ff-nav", JSON.stringify(to));
    return dur;
  }
  // close a list or fold with a short fold-up instead of vanishing
  function fold(el, done) {
    if (reduce) { done(); return; }
    el.classList.add("folding");
    let ended = false;
    const end = () => { if (ended) return; ended = true; el.classList.remove("folding"); done(); };
    el.addEventListener("animationend", end, { once: true }); setTimeout(end, 420);
  }
  const closeList = (l) => { if (!l.classList.contains("hidden") && !l.classList.contains("folding")) fold(l, () => l.classList.add("hidden")); };
  window.UI.closeList = closeList;
  // An open list must sit above everything after it. Its z-index only counts inside the nearest stacking context, so
  // while it is open every ancestor that forms one (positioned, transformed, faded …) is lifted above its neighbours,
  // and put back when the list closes. One rule for every themed list, wherever it is.
  const lifted = new Map(); // list → [[el, position, zIndex], …]
  function lift(list) {
    for (const l of [...lifted.keys()]) if (!l.isConnected || l.classList.contains("hidden")) drop(l); // a list redrawn away while open
    if (lifted.has(list)) return;
    const saved = [];
    for (let el = list.parentElement; el && el !== document.body; el = el.parentElement) {
      const cs = getComputedStyle(el);
      if (cs.position === "static" && cs.transform === "none" && cs.filter === "none" && cs.opacity === "1" && cs.zIndex === "auto" && cs.isolation !== "isolate" && cs.willChange === "auto") continue;
      saved.push([el, el.style.position, el.style.zIndex]);
      if (cs.position === "static") el.style.position = "relative";
      el.style.zIndex = "60";
    }
    lifted.set(list, saved);
  }
  function drop(list) { const s = lifted.get(list); if (!s) return; s.forEach(([el, p, z]) => { el.style.position = p; el.style.zIndex = z; }); lifted.delete(list); }
  new MutationObserver((ms) => { for (const m of ms) { const l = m.target; if (!l.classList || !l.classList.contains("dd-list")) continue; if (l.classList.contains("hidden")) drop(l); else lift(l); } })
    .observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ["class"] });
  document.addEventListener("click", () => { for (const l of [...lifted.keys()]) if (!l.isConnected) drop(l); });
  // native <select> → themed list that unfolds from the field (the hidden select keeps the value and events)
  function enhance(sel) {
    sel.dataset.enh = "1"; sel.classList.add("sel-native");
    const w = document.createElement("span"); w.className = "dd sm";
    w.innerHTML = '<button type="button" class="dd-btn"></button><div class="dd-list hidden"></div>';
    sel.after(w);
    const btn = w.firstChild, list = w.lastChild;
    const label = () => { const o = sel.selectedOptions[0]; btn.textContent = o ? o.textContent : ""; };
    label();
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      document.querySelectorAll(".dd-list").forEach((l) => l !== list && closeList(l));
      if (!list.classList.contains("hidden")) { closeList(list); return; }
      list.innerHTML = [...sel.options].map((o) => '<div class="dd-i' + (o.selected ? " on" : "") + '" data-v="' + esc(o.value) + '">' + esc(o.textContent) + "</div>").join("");
      list.classList.remove("hidden");
    });
    list.addEventListener("click", (e) => {
      const i = e.target.closest(".dd-i"); if (!i) return;
      e.stopPropagation(); closeList(list);
      sel.value = i.dataset.v; label();
      sel.dispatchEvent(new Event("input", { bubbles: true })); sel.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }
  document.addEventListener("click", () => document.querySelectorAll(".dd-list").forEach(closeList));
  // <details>: fold closed as well as open
  document.addEventListener("click", (e) => {
    const sm = e.target.closest && e.target.closest("details > summary");
    if (!sm || reduce) return;
    const d = sm.parentElement;
    if (!d.open) return;
    e.preventDefault();
    const kids = [...d.children].filter((x) => x.tagName !== "SUMMARY");
    kids.forEach((k) => k.classList.add("folding"));
    setTimeout(() => { kids.forEach((k) => k.classList.remove("folding")); d.open = false; }, 170);
  });
  let queued = false;
  function run() {
    queued = false;
    document.querySelectorAll("select:not([data-enh]):not(.hidden)").forEach(enhance);
    document.querySelectorAll(".top, .tabs, .seg, .menu").forEach((c) => place(c));
  }
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
  document.addEventListener("DOMContentLoaded", () => {
    probe = document.createElement("div"); probe.style.cssText = "position:absolute;left:0;top:0;width:100px;height:0;visibility:hidden;pointer-events:none"; document.body.appendChild(probe);
    const HL = ".top, .tabs, .seg, .menu, select";
    const matters = (m) => {
      const t = m.target;
      if (!t.closest || t.closest(".glide-ink, .pop-ghost, .fade-old, .bloom-under")) return false;
      if (m.type === "attributes" && (t.classList.contains("pop-in") || t.classList.contains("glide"))) return false;
      if (t.closest(HL) || (t.querySelector && t.querySelector(HL))) return true;
      return [...m.addedNodes].some((n) => n.nodeType === 1 && (n.matches(HL) || n.querySelector(HL)));
    };
    new MutationObserver((list) => { if (list.some((m) => m.addedNodes.length)) document.querySelectorAll("select:not([data-enh]):not(.hidden)").forEach(enhance); if (list.some(matters)) later(); })
      .observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
    window.addEventListener("resize", () => { document.querySelectorAll(".glide").forEach((g) => { g._box = null; g._elKey = undefined; }); memory.clear(); later(); });
    // the brand is the home button: back to the top of the Formula Finder
    const b = document.querySelector(".brand");
    if (b) { b.title = "Formula Finder"; b.addEventListener("click", () => { sessionStorage.setItem("ff-home", "1"); location.href = "index.html"; }); }
    if (sessionStorage.getItem("ff-home")) { sessionStorage.removeItem("ff-home"); document.querySelectorAll(".content, .page, .side, .items").forEach((x) => (x.scrollTop = 0)); }
    // page switch: let the box glide to the new page first, then load it
    const top = document.querySelector(".top");
    // page switch: the highlight glides to the page's tab, the next page's skeleton slides in, then it loads.
    // Used by the top tabs and by links inside pages ("Also on", "Solve it on"), which may carry a #setup.
    const go = (tab, href) => {
      top.querySelectorAll("a.on").forEach((x) => x.classList.remove("on")); tab.classList.add("on");
      const page = tab.getAttribute("href"), o = navOrder(), dir = Math.sign(o.indexOf(page) - o.indexOf(pageName()));
      const dur = place(top, true);
      cover(true, page, dir);
      sessionStorage.setItem("ff-dir", String(dir));
      sessionStorage.setItem("ff-cover", "1");
      setTimeout(() => (location.href = href), Math.max(380, Math.min(dur, 520)));
    };
    // Guide: a panel under the tab bar on every page. The i wipes it down over the page and back up;
    // The tab highlight stays on the page's own tab, behind the guide.
    let sheetEl = null, guideOpen = false, busy = false;
    const gBtn = top && top.querySelector("[data-guide]");
    const openGuide = () => {
      if (busy || guideOpen || !window.GUIDE_MD) return; busy = true; guideOpen = true;
      if (!sheetEl) { sheetEl = document.createElement("div"); sheetEl.id = "guideSheet"; sheetEl.innerHTML = '<div class="page"><article class="guide">' + UI.md(window.GUIDE_MD) + "</article></div>"; document.body.appendChild(sheetEl); }
      sheetEl.style.top = top.getBoundingClientRect().bottom / zoomK() + "px";
      sheetEl.className = "open";
      setTimeout(() => (busy = false), 820);
    };
    const closeGuide = (fast) => new Promise((res) => {
      if (!guideOpen) return res(); guideOpen = false; busy = true;
      sheetEl.className = fast ? "shut fast" : "shut";
      setTimeout(() => { if (!guideOpen) sheetEl.className = ""; busy = false; res(); }, fast ? 300 : 640);
    });
    if (gBtn) {
      gBtn.addEventListener("click", (e) => { e.preventDefault(); if (busy) return; guideOpen ? closeGuide() : openGuide(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && guideOpen && !busy) closeGuide(); });
    }
    if (top) top.addEventListener("click", (e) => {
      const a = e.target.closest("a[href]");
      if (a && guideOpen && !e.ctrlKey && !e.metaKey && !e.shiftKey) { // a tab while the guide is open: put the guide away first
        e.preventDefault(); if (busy) return;
        closeGuide(true).then(() => { if (!a.classList.contains("on")) go(a, a.getAttribute("href")); });
        return;
      }
      if (!a || a.classList.contains("on") || e.ctrlKey || e.metaKey || e.shiftKey || reduce) return;
      e.preventDefault(); go(a, a.getAttribute("href"));
    });
    if (top) document.addEventListener("click", (e) => {
      const a = e.target.closest("a[href]");
      if (!a || a.closest(".top") || e.ctrlKey || e.metaKey || e.shiftKey || reduce) return;
      const href = a.getAttribute("href"), page = href.split("#")[0];
      if (!page || page === pageName()) return;
      const tab = [...top.querySelectorAll(".navgrp a[href]")].find((t) => t.getAttribute("href") === page);
      if (tab) { e.preventDefault(); go(tab, href); }
    });
    // sidebars: a burger that turns into ✕ closes and opens them (remembered across pages)
    const side = document.querySelector(".ff > .side, .split > .side");
    if (side) {
      const bt = document.createElement("button"); bt.type = "button"; bt.className = "burger"; bt.innerHTML = "<i></i><i></i><i></i>";
      const set = (closed) => { document.body.classList.toggle("side-closed", closed); bt.dataset.tip = closed ? "Show the side panels" : "Hide the side panels"; bt.classList.toggle("x", !closed); };
      set(localStorage.getItem("ff-side") === "closed");
      // while the panels move, highlights sit still in their items (no box chasing a column that changes width)
      const still = (on) => document.querySelectorAll(".side .menu, .side .seg, .side .tabs, .items .menu, .items .seg").forEach((m) => { if (on) m.dataset.noglide = ""; else delete m.dataset.noglide; });
      bt.addEventListener("click", () => {
        const closed = !document.body.classList.contains("side-closed"); localStorage.setItem("ff-side", closed ? "closed" : "open");
        // panel contents keep exactly their open width the whole time, so no line re-wraps while the column moves
        const cols = [...document.querySelectorAll(".ff > .side, .ff > .items, .split > .side")];
        let ws = null; try { ws = JSON.parse(localStorage.getItem("ff-sidew") || "null"); } catch (e) {}
        if (closed) { ws = cols.map((c) => { const cs = getComputedStyle(c); return c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); }); localStorage.setItem("ff-sidew", JSON.stringify(ws)); }
        const lock = (on) => cols.forEach((c, n) => [...c.children].forEach((ch) => {
          if (ch.classList.contains("burger")) return;
          if (ch.dataset.w0 === undefined) ch.dataset.w0 = ch.style.width || "";
          ch.style.width = on && ws && ws[n] ? ws[n] + "px" : ch.dataset.w0;
        }));
        lock(true);
        still(true); later(); set(closed);
        clearTimeout(bt._t); bt._t = setTimeout(() => { still(false); if (!closed) lock(false); later(); }, 720);
      });
      side.prepend(bt);
    }
    // the first tab lines up with the Formula Finder's second column
    // (the same spot on every page, so the tab bar never moves when you switch)
    const firstTab = document.querySelector(".top > .navgrp a"), brand = document.querySelector(".top > .brand");
    if (firstTab && brand) {
      const edge = LAYOUT["index.html"].cols[0][0], now = firstTab.offsetLeft, mr = parseFloat(getComputedStyle(brand).marginRight) || 0;
      const grp = firstTab.closest(".navgrp"), pl = parseFloat(getComputedStyle(grp).paddingLeft) || 0, delta = edge - now;
      if (mr + delta >= 0) brand.style.marginRight = mr + delta + "px";
      else if (pl + mr + delta >= 0) { brand.style.marginRight = "0px"; grp.style.paddingLeft = pl + mr + delta + "px"; }
    }
    if (sessionStorage.getItem("ff-cover")) { sessionStorage.removeItem("ff-cover"); cover(false, null, Number(sessionStorage.getItem("ff-dir") || 0)); }
    document.documentElement.classList.remove("arriving");
    run();
  });
  // page switch: a skeleton of the next page (its columns, with placeholder bars) covers the old page,
  // the new page loads under it and the skeleton fades away. Each page records its own columns when visited.
  const pageName = (h) => (h || location.pathname).split("/").pop().split("?")[0] || "index.html";
  // each page's columns: [width, background] (0 = the rest); "tabs" = the page starts with a tab row
  const SIDE = "var(--panel)", ITEMS = "var(--panel2)";
  const LAYOUT = {
    "index.html": { cols: [[190, SIDE], [300, ITEMS], [0, ""]], head: "find" },
    "motion.html": { cols: [[250, SIDE], [0, ""], [340, SIDE, '<i style="width:30%"></i>']], body: "motion" },
    "exams.html": { cols: [[250, SIDE], [0, ""]] },
    "cycle.html": { cols: [[0, ""]], body: "cycle" },
    "vectors.html": { cols: [[0, ""]], body: "vectors" },
    "uncertainty.html": { cols: [[0, ""]], head: "tabs", n: 3 },
    "units.html": { cols: [[0, ""]], head: "tabs", n: 2 },
    "graphs.html": { cols: [[0, ""]], head: "tabs", n: 4 },
  };
  const navOrder = () => [...document.querySelectorAll(".top > .navgrp a[href]")].map((a) => a.getAttribute("href"));
  function cover(closing, href, dir) {
    if (reduce) return;
    // arriving: the skeleton was already drawn while the page parsed; it shows only what stays put, so it can just go
    if (!closing) { const c0 = document.getElementById("cover"); if (c0) { c0.className = "skel gone"; setTimeout(() => c0.remove(), 200); } return; }
    const top = document.querySelector(".top"), h = top ? top.getBoundingClientRect().bottom : 0, k = zoomK();
    const L = LAYOUT[pageName(href)] || LAYOUT["motion.html"];
    const cols = document.body.classList.contains("side-closed") && L.cols.length > 1 ? [[44, SIDE], ...L.cols.filter((x) => x[0] === 0)] : L.cols;
    let c = document.getElementById("cover");
    if (!c) { c = document.createElement("div"); c.id = "cover"; document.body.appendChild(c); }
    c.style.top = h / k + "px";
    const bars = (n, w0) => Array.from({ length: n }, (_, i) => `<i style="width:${w0 + ((i * 37) % 40)}%"></i>`).join("");
    const heads = { find: '<b class="row"><i style="width:40%"></i><i style="width:12%"></i></b>', row: '<b class="row"><i style="width:18%"></i><i style="width:18%"></i><i style="width:10%"></i></b>', tabs: '<b class="tabs"><i></i><i></i><i></i></b>' };
    const tbl = (n) => '<b class="tbl">' + "<i></i>".repeat(n) + "</b>", row = (...w) => '<b class="row">' + w.map((x) => `<i style="width:${x}%"></i>`).join("") + "</b>";
    const bodies = {
      // the skeleton is the page's starting frame: only what stays put; rising content starts out empty
      motion: row(28, 14) + '<i style="width:55%"></i>',
      cycle: row(22, 14, 12, 16, 8),
      vectors: '<b class="tabs">' + "<i></i>".repeat(4) + "</b>",
    };
    c.innerHTML = cols.map(([w, bg, own]) => {
      const main = !w;
      return `<div class="${main ? "m" : ""}" style="${main ? "flex:1" : "flex:0 0 " + w + "px"};${bg ? "background:" + bg : ""}">${main ? bodies[L.body] || (L.head === "tabs" ? '<b class="tabs">' + "<i></i>".repeat(L.n || 3) + "</b>" : L.head ? heads[L.head] : bars(6, 45)) : own || bars(11, 50)}</div>`;
    }).join("");
    c.style.setProperty("--dx", (dir || 0) * 70 + "px");
    c.className = closing ? "skel in" : "skel out";
    if (closing) { try { sessionStorage.setItem("ff-skelhtml", '<div id="cover" class="skel hold" style="top:' + c.style.top + '">' + c.innerHTML + "</div>"); } catch (e) {} }
    if (!closing) setTimeout(() => c.remove(), 520); // the real page shows through at once; only the placeholder bars fade
  }
  window.addEventListener("pageshow", (e) => { if (e.persisted) { const c = document.getElementById("cover"); if (c) c.remove(); later(); } });
  // let NEW results rise in one after another (items that were already there stay still)
  const sigOf = (x) => x.tagName + ":" + x.textContent.replace(/[−\-+]?[\d.,]+(×10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?/g, "#").replace(/\s+/g, " ").trim().slice(0, 160); // numbers don't count
  // list changes: NEW items rise in, items that stay glide to their new place, removed items fade out where they were
  const SPRING = "cubic-bezier(.34,1.3,.64,1)";
  window.UI.pop = (el, opt) => {
    if (!el) return;
    opt = opt || {};
    const items = [...el.querySelectorAll(":scope > *:not(h2):not(tbody):not(thead):not(.found):not(.fgrid):not(.steps):not(ol):not(.wipe-old):not(.fade-old):not(.pop-ghost):not(.empty):not(.row):not(.chips), :scope > .row > *, :scope > tbody > tr, :scope .found > *, :scope .fgrid > *, :scope ol > li, :scope .steps > li, :scope tr, :scope .g, :scope .chips > *, :scope label.pick")]
      .filter((x) => !x.closest(".wipe-old, .fade-old, .pop-ghost"));
    const old = el._pos, sigs = items.map(sigOf);
    const shown = el.getClientRects().length > 0 && items.length <= 500;
    const er = shown ? el.getBoundingClientRect() : null, k = zoomK();
    // positions by text (repeated texts keep a list), measured in the list's own scroll space
    const pos = new Map();
    // layout offsets (not screen boxes), so items still mid-animation are measured where they really belong
    const off = (x) => { let X = 0, Y = 0, n = x; while (n && n !== el) { X += n.offsetLeft; Y += n.offsetTop; const op = n.offsetParent; if (!op || !el.contains(op) && op !== el) { const r = x.getBoundingClientRect(); return { X: (r.left - er.left) / k, Y: (r.top - er.top) / k + el.scrollTop }; } n = op; } return { X, Y }; };
    if (shown && getComputedStyle(el).position === "static") el.style.position = "relative";
    items.forEach((x, n) => {
      const o = shown ? off(x) : null;
      const q = { x: shown ? o.X : 0, y: shown ? o.Y : 0, w: shown ? x.offsetWidth : 0, h: shown ? x.offsetHeight : 0, x0: x };
      (pos.get(sigs[n]) || pos.set(sigs[n], []).get(sigs[n])).push(q);
    });
    el._pos = pos; el._shown = shown;
    if (reduce || opt.seed || (!old && !opt.all)) return;
    const wiping = !!el.querySelector(":scope > .fade-old"), flip = shown && el._shownPrev !== false && !wiping;
    // on screen = inside the window, whoever does the scrolling
    const top0 = er ? er.top / k - el.scrollTop : 0, H = innerHeight / k;
    const inView = (p) => p && er && top0 + p.y + p.h > -80 && top0 + p.y < H + 80;
    // pair each item with an old copy of the same text, closest pairs first
    const used = new Set(), match = new Map();
    if (old && !opt.all) for (const [sg, news] of pos) {
      const olds = old.get(sg); if (!olds) continue;
      const pairs = []; news.forEach((b) => olds.forEach((a) => pairs.push([Math.abs(a.y - b.y) + Math.abs(a.x - b.x), a, b])));
      pairs.sort((p, q) => p[0] - q[0]);
      // far moves look wild: those fade out where they were and rise in where they land instead
      for (const [, a, b] of pairs) if (Math.abs(a.y - b.y) < 170 && !used.has(a) && !match.has(b.x0)) { used.add(a); match.set(b.x0, [a, b]); }
    }
    // anything removed first swells and pops; only then do the others slide into the gap
    const goneNow = old && flip && !opt.all ? [].concat(...[...old.values()]).filter((q) => !used.has(q) && inView(q)) : [];
    const moveDelay = goneNow.length ? 300 : 0;
    // order: removed pop away → staying ones slide → only then do new ones rise in
    const moves = (m) => { const [a, b] = m; return flip && (inView(a) || inView(b)) && (Math.abs(a.x - b.x) > 1 || Math.abs(a.y - b.y) > 1) && Math.abs(a.y - b.y) < 1500; };
    const anyMove = items.some((x) => match.has(x) && moves(match.get(x)));
    const newDelay = moveDelay + (anyMove ? 440 : 0);
    let i = 0;
    items.forEach((x) => {
      const m = match.get(x);
      // new: rise in one after another; moved far: cross-fade with its old copy right away
      if (!m) { const far = old && old.has(sigOf(x)) || false; x.classList.remove("pop-in"); void x.offsetWidth; x.style.animationDelay = (far ? moveDelay : newDelay + Math.min(i++, 12) * 38) + "ms"; x.classList.add("pop-in"); return; }
      const [a, b] = m;
      if (moves(m))
        x.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px)` }, { transform: "none" }], { duration: 560, easing: SPRING, delay: moveDelay, fill: "backwards" });
    });
    el._shownPrev = shown;
    if (!old || !flip || opt.all) return;
    // ghosts of what was removed, at their old place
    const gone = goneNow.slice(0, 80);
    if (!gone.length) return;
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    gone.forEach((p) => {
      const g = p.x0.cloneNode(true); g.inert = true;
      // a copy must not replay any entrance animation of the original (it would vanish and fade back in first)
      [g, ...g.querySelectorAll("*")].forEach((z) => { z.classList.remove("pop-in", "page-rise", "slide-in", "row-in"); z.style.animation = "none"; }); g.removeAttribute("id"); g.querySelectorAll("[id]").forEach((z) => z.removeAttribute("id"));
      // wrap it in bare copies of its old parents, so it keeps the look those parents gave it (chips, table rows…)
      let box = g;
      for (let a = p.x0.parentElement; a && a !== el; a = a.parentElement) {
        const w = a.cloneNode(false); w.removeAttribute("id"); w.classList.remove("pop-in", "page-rise", "slide-in", "row-in"); w.style.animation = "none";
        Object.assign(w.style, { margin: "0", padding: "0", border: "0", background: "transparent", boxShadow: "none", width: "auto", height: "auto", minHeight: "0", maxHeight: "none", overflow: "visible", position: "static", display: /^(TABLE|TBODY|THEAD|TR)$/.test(w.tagName) ? "" : "block" });
        w.appendChild(box); box = w;
      }
      box.classList.add("pop-ghost"); box.inert = true;
      Object.assign(box.style, { position: "absolute", left: p.x + "px", top: p.y + "px", width: box === g ? p.w + "px" : "auto", height: box === g ? p.h + "px" : "auto", margin: 0, pointerEvents: "none", zIndex: 2 });
      if (box !== g) Object.assign(g.style, { width: p.w + 1 + "px", height: p.h + "px", margin: "0" });
      if (p.h < 40) g.style.whiteSpace = "nowrap"; // one-line things stay on one line
      el.appendChild(box);
      // removed: it shrinks away into its own centre (a quick pop) while the rest slide into the gap
      box.style.transformOrigin = "50% 50%";
      const an = box.animate([{ opacity: 1, transform: "none" }, { opacity: 1, transform: "scale(1.04)", offset: 0.25 }, { opacity: 0, transform: "scale(.4)" }], { duration: 340, easing: "cubic-bezier(.5,0,.7,.4)", fill: "forwards" });
      an.onfinish = () => box.remove(); setTimeout(() => box.remove(), 700);
    });
  };
  // a column grows out of the thing that was clicked (springs a little past full size, then settles)
  // snapshot of a column before it is redrawn, so the new one can open over the old one
  window.UI.snap = (el) => (el ? { html: el.innerHTML, top: el.scrollTop } : null);
  // the new item column slides out from behind the topic column, over the old one, and settles with a slow wobble.
  // It sets off the moment the topic highlight first reaches its place (before that settles).
  window.UI.bloom = (el, from, then, snap) => {
    if (reduce || !el) { if (then) then(); return; }
    clearTimeout(el._bt);
    if (el._bl) { const o = el._bl; el._bl = null; o.cancel(); }
    document.querySelectorAll(".bloom-under").forEach((x) => x.remove());
    let under = null;
    if (snap) {
      under = document.createElement("section"); under.className = el.className + " bloom-under"; under.inert = true;
      under.innerHTML = snap.html; under.querySelectorAll("[id]").forEach((z) => z.removeAttribute("id"));
      Object.assign(under.style, { left: el.offsetLeft + "px", top: el.offsetTop + "px", width: el.offsetWidth + "px", height: el.offsetHeight + "px" });
      el.parentElement.appendChild(under); under.scrollTop = snap.top;
    }
    const W = el.offsetWidth;
    el.style.transform = `translateX(${-W}px)`; // tucked behind the topic column until it goes
    requestAnimationFrame(() => requestAnimationFrame(() => { // after the highlight has set off, so its arrival time is known
      const wait = Math.max(0, (window.UI._glideEnd || 0) - performance.now());
      el._bt = setTimeout(() => {
        const an = el.animate([
          { transform: `translateX(${-W}px)`, offset: 0, easing: "cubic-bezier(.25,.1,.25,1)" },
          // the left edge stops at the topic column; only the right edge wobbles (stretch from the left)
          { transform: "translateX(0) scaleX(1.035)", offset: 0.42, easing: "ease-in-out" },
          { transform: "scaleX(.985)", offset: 0.6, easing: "ease-in-out" },
          { transform: "scaleX(1.008)", offset: 0.76, easing: "ease-in-out" },
          { transform: "scaleX(.997)", offset: 0.9, easing: "ease-in-out" },
          { transform: "none", offset: 1 }
        ], { duration: 1500 });
        el._bl = an; el.style.transform = "";
        an.onfinish = an.oncancel = () => { if (under) under.remove(); if (el._bl === an) el._bl = null; };
        if (then) then();
      }, wait);
    }));
  };
  // results that go away: the old content fades and sinks out over the new
  window.UI.fadeOut = (el, render) => {
    if (reduce || !el || !el.children.length) { render(); return; }
    const old = document.createElement("div"), prev = el.scrollTop;
    old.className = "fade-old"; old.inert = true;
    [...el.children].forEach((x) => { if (!x.classList.contains("fade-old")) old.appendChild(x.cloneNode(true)); });
    old.querySelectorAll("[id]").forEach((z) => z.removeAttribute("id"));
    old.querySelectorAll("*").forEach((z) => { z.classList.remove("pop-in", "page-rise", "slide-in"); z.style.animation = "none"; });
    render();
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    old.style.top = el.scrollTop - prev + "px";
    let bg = "", n = el;
    while (n && n !== document.documentElement) { const c = getComputedStyle(n).backgroundColor; if (c && c !== "transparent" && !/, 0\)$/.test(c)) { bg = c; break; } n = n.parentElement; }
    old.style.background = bg || "#fdf8f1";
    el.appendChild(old);
    old.addEventListener("animationend", () => old.remove(), { once: true }); setTimeout(() => old.remove(), 1000);
  };
  // a box whose content changes height: it grows or shrinks smoothly instead of jumping (removed bits wipe away)
  window.UI.morph = (el, render, fewer) => {
    if (reduce || !el) { render(); return; }
    const was = !el.classList.contains("hidden"), h0 = was ? el.offsetHeight : 0, mb0 = was ? getComputedStyle(el).marginBottom : "0px";
    if (el._mo) el._mo.cancel();
    // emptied: the old content just stays put while the box closes and the rest slides up over it
    let still = null;
    if (fewer && was) { window.UI.fadeOut(el, render); still = el.querySelector(":scope > .fade-old"); if (still) { still.getAnimations().forEach((a) => a.cancel()); still.style.animation = "none"; } } else render();
    const now = !el.classList.contains("hidden");
    if (!now && was) el.classList.remove("hidden");
    const h1 = now ? el.offsetHeight : 0, mb1 = now ? getComputedStyle(el).marginBottom : "0px";
    if (Math.abs(h0 - h1) < 1) { if (!now) el.classList.add("hidden"); return; }
    el._mo = el.animate([{ height: h0 + "px", marginBottom: mb0, overflow: "hidden" }, { height: h1 + "px", marginBottom: mb1, overflow: "hidden" }],
      { duration: h1 > h0 ? 560 : 620, easing: h1 > h0 ? "cubic-bezier(.34,1.3,.64,1)" : "cubic-bezier(.65,0,.35,1)" });
    el._mo.onfinish = el._mo.oncancel = () => { el._mo = null; if (still) still.remove(); if (!now && state0()) el.classList.add("hidden"); };
    const state0 = () => el.querySelectorAll(":scope > :not(.fade-old)").length === 0;
  };
  // something that appears in place: it unfolds to its height and settles
  window.UI.grow = (el) => {
    if (reduce || !el) return;
    const h = el.offsetHeight;
    el.animate([{ height: "0px", opacity: 0, transform: "translateY(-4px)", overflow: "hidden" }, { height: h + "px", opacity: 1, transform: "none", overflow: "hidden" }], { duration: 480, easing: "cubic-bezier(.34,1.25,.64,1)" });
  };
  // the reverse of grow: folds up into its top edge, then calls done
  window.UI.shrink = (els, done) => {
    els = [...els].filter(Boolean);
    if (reduce || !els.length) { done(); return; }
    let left = els.length;
    els.forEach((el) => {
      const a = el.animate([{ height: el.offsetHeight + "px", opacity: 1, overflow: "hidden" }, { height: "0px", opacity: 0, transform: "translateY(-4px)", overflow: "hidden" }], { duration: 320, easing: "cubic-bezier(.4,0,.6,1)", fill: "forwards" });
      a.onfinish = () => { if (--left === 0) done(); };
    });
  };
  // tiny markdown for the guide: headings, lists, bold, italics, code, paragraphs
  window.UI.md = (src) => {
    const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const inl = (t) => esc(t).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\*([^*]+)\*/g, "<i>$1</i>");
    let h = "", list = null, para = [];
    const flushP = () => { if (para.length) h += "<p>" + inl(para.join(" ")) + "</p>"; para = []; };
    const flushL = () => { if (list) h += "</" + list + ">"; list = null; };
    for (const raw of src.split("\n")) {
      const line = raw.trimEnd(); let m;
      if (!line.trim()) { flushP(); flushL(); continue; }
      if ((m = line.match(/^(#{1,3}) (.*)/))) { flushP(); flushL(); const n = m[1].length; h += `<h${n + 1}>` + inl(m[2]) + `</h${n + 1}>`; continue; }
      if ((m = line.match(/^\s*(-|\d+\.) (.*)/))) { flushP(); const t = m[1] === "-" ? "ul" : "ol"; if (list !== t) { flushL(); h += "<" + t + ">"; list = t; } h += "<li>" + inl(m[2]) + "</li>"; continue; }
      flushL(); para.push(line.trim());
    }
    flushP(); flushL();
    return h;
  };
  window.UI.slide = (el) => { if (reduce || !el) return; el.classList.remove("slide-in"); void el.offsetWidth; el.classList.add("slide-in"); };
})();
// opening a page: its blocks rise in one after another (like Past Exams)
document.addEventListener("DOMContentLoaded", () => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || /exams\.html$/i.test(location.pathname)) return;
  (() => {
    // only content inside the columns rises; the columns and side panels stay put, as the skeleton showed them
    // only base content rises; columns, side panels and controls (tabs, segments, menus, find bar) stay, as in the skeleton
    const CTRL = ".tabs, .seg, .menu, .head, .findbar, .reset-btn, .burger, .glide, .glide-ink, script, style, .hidden, h2";
    const out = [];
    const walk = (x, d) => {
      if (x.matches(CTRL) || x.offsetHeight === 0 || x.getBoundingClientRect().top > innerHeight) return;
      if (x.querySelector(".tabs, .seg, .menu, .findbar")) { if (d < 4) [...x.children].forEach((c) => walk(c, d + 1)); return; }
      out.push(x);
    };
    const RISE = { "motion.html": "#moTab tr, #moEq > li, #moRel", "cycle.html": "#cyT tr, #p > .cols > * > :not(#cyT)", "vectors.html": "[data-pane] > * > *", "uncertainty.html": "[data-pane] > *, #uMode, #uMode ~ *", "units.html": "[data-pane] > *", "graphs.html": "[data-pane] > *" };
    const pg = (location.pathname.split("/").pop() || "").toLowerCase();
    if (RISE[pg]) document.querySelectorAll(RISE[pg]).forEach((x) => { if (x.offsetHeight > 0 && x.getBoundingClientRect().top < innerHeight && !x.closest(".tabs")) out.push(x); });
    else document.querySelectorAll("main > :not(.side):not(.items), .page:not(main), main.page").forEach((c) => [...c.children].forEach((x) => walk(x, 0)));
    const blocks = out.slice(0, 24);
    // set before the first paint, so nothing flashes in full first; slow and gentle after that, like Past Exams
    blocks.forEach((x, i) => { x.style.animationDelay = 100 + i * (x.tagName === "TR" ? 55 : 95) + "ms"; x.classList.add("page-rise"); x.addEventListener("animationend", () => { x.classList.remove("page-rise"); x.style.animationDelay = ""; }, { once: true }); });
    // the page-open rise is a one-off: if a tab is switched before it ends, it must not replay when the tab comes back
    const stop = () => blocks.forEach((x) => { x.classList.remove("page-rise"); x.style.animationDelay = ""; });
    document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest(".tabs, .seg")) stop(); }, { once: true, capture: true });
    setTimeout(stop, 4000);
  })();
});
// re-run the page-open rise on a set of elements (e.g. a table after changing its setup)
window.UI = window.UI || {};
window.UI.rise = (els) => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  [...els].filter((x) => x.offsetHeight > 0 && x.getBoundingClientRect().top < innerHeight).slice(0, 30).forEach((x, i) => {
    x.classList.remove("page-rise"); void x.offsetWidth;
    x.style.animationDelay = i * (x.tagName === "TR" ? 45 : 80) + "ms"; x.classList.add("page-rise");
    x.addEventListener("animationend", () => { x.classList.remove("page-rise"); x.style.animationDelay = ""; }, { once: true });
  });
};
// 6. Top tabs: magnetic hover. The label leans toward the pointer and the hover box follows half as far;
//    a quick swipe stretches the label a little in the direction of travel. Springs back on leave.
(function () {
  if (matchMedia("(prefers-reduced-motion: reduce), (hover: none)").matches) return;
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".top .navgrp a").forEach((a) => {
      if (!a.querySelector(".mag")) a.innerHTML = '<span class="mag">' + a.innerHTML + "</span>";
      let tx = 0, ty = 0, x = 0, y = 0, sx = 1, vx = 0, lastX = null, raf = 0, on = false;
      const step = () => {
        x += (tx - x) * 0.18; y += (ty - y) * 0.18; sx += (1 + Math.min(0.12, Math.abs(vx) * 0.004) - sx) * 0.2; vx *= 0.85;
        // the orange highlight draws its own copy of the label: move that copy too, so the two never split
        const twins = [a, ...document.querySelectorAll('.top .glide-ink a[href="' + a.getAttribute("href") + '"]')];
        twins.forEach((t) => { t.style.setProperty("--mx", x.toFixed(2) + "px"); t.style.setProperty("--my", y.toFixed(2) + "px"); t.style.setProperty("--sx", sx.toFixed(3)); });
        raf = on || Math.abs(x) + Math.abs(y) + Math.abs(sx - 1) > 0.05 ? requestAnimationFrame(step) : 0;
        if (!raf) twins.forEach((t) => ["--mx", "--my", "--sx"].forEach((k) => t.style.removeProperty(k)));
      };
      a.addEventListener("mousemove", (e) => {
        const r = a.getBoundingClientRect();
        tx = (e.clientX - (r.left + r.width / 2)) / r.width * 10; ty = (e.clientY - (r.top + r.height / 2)) / r.height * 6;
        if (lastX !== null) vx = e.clientX - lastX; lastX = e.clientX;
        on = true; if (!raf) raf = requestAnimationFrame(step);
      });
      a.addEventListener("mouseleave", () => { on = false; tx = ty = 0; lastX = null; if (!raf) raf = requestAnimationFrame(step); });
    });
  });
})();
// 7. Typing and switching values. Number boxes apply when you press Enter or leave the box (not on every key),
//    and any shown value that changed because of it settles in softly instead of snapping.
(function () {
  const LIVE = 'input[type="search"], #q, [data-live], textarea, select, input[type="checkbox"], input[type="radio"]';
  const SHOWN = "main td, .page td, .val, .si, .ansv, .final, #moEq li, #cySum *, .out *";
  let snap = null;
  // what a shown spot holds: its text, plus how many fields it has (a "given" cell gains an input box)
  const sig = (x) => x.textContent + "\u0001" + x.querySelectorAll("input, select").length;
  // each spot is known by its place (row id / element id / position), so spots elsewhere coming or going don't matter
  const keyOf = (x) => { const k = []; for (let n = x; n && n !== document.body; n = n.parentElement) { if (n.id) { k.push("#" + n.id); break; } k.push(n.dataset && n.dataset.row ? "r" + n.dataset.row : n.tagName + [...n.parentElement.children].indexOf(n)); } return k.join("<"); };
  const take = () => new Map([...document.querySelectorAll(SHOWN)].filter((x) => !x.querySelector(".seg") && !x.closest(".seg")).map((x) => [keyOf(x), { s: sig(x), old: x.cloneNode(true) }]));
  const settle = () => {
    // runs right after the page has redrawn, before the browser paints, so the new value is never seen un-animated
    const before = snap; snap = null; if (!before) return;
    (() => {
      document.querySelectorAll(SHOWN).forEach((x) => {
        const b = before.get(keyOf(x)); if (b === undefined) return; // new spots: the list animations bring those in
        if (sig(x) === b.s || x.closest(".pop-ghost, .fade-old, .seg") || x.querySelector(".seg") || x.getAnimations().length) return;
        if (x.tagName !== "TD" && x.parentElement.closest("td")) return; // inside a table cell: the cell rolls as a whole
        if (b.old.textContent !== x.textContent || x.tagName === "TD") swap(x, b.old); // table cells roll inputs too
        else [...x.children].filter((c) => !c.matches(".seg, .glide, .glide-ink") && !c.querySelector(".seg")).forEach((c) => c.animate([{ opacity: 0, transform: "translateX(-10px)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: "cubic-bezier(.3,.6,.3,1)" }));
      });
    })();
  };
  // the old value drifts out to the right and fades while the new one slides in from the left (from the "=")
  // nodes of `box` after its first `keep` characters (a text node is split where needed)
  const after = (box, keep) => {
    let seen = 0; const out = [];
    const kids = [...box.childNodes];
    kids.forEach((n, i) => {
      const len = n.textContent.length;
      // the cut falls inside the last element (e.g. "= formula" in one span): cut inside it, so the "=" stays
      if (n.nodeType === 1 && seen < keep && seen + len > keep && kids.slice(i + 1).every((m) => !m.textContent.trim() && m.nodeType !== 1)) { out.push(...after(n, keep - seen)); seen += len; return; }
      if (seen + len <= keep && seen < keep) { seen += len; return; } // (empty things like input boxes count as after)
      if (n.nodeType === 3 && seen < keep) { const rest = n.splitText(keep - seen); seen += len; out.push(rest); return; }
      seen += len; out.push(n);
    });
    return out.filter((n) => n.nodeType === 1 || n.textContent.trim());
  };
  // first the old value drops down out of its row, then the new one comes down from above. No fading:
  // the row's own edges hide them (clip), like a rolling counter.
  // Everything up to and including "=" stays put.
  // odometer: old and new number lined up on the decimal point (a spare column keeps room for the sign), each changed
  // character rolls up (value grew) or down (value fell); columns that appear or vanish open or close their width
  function odometer(wrap, leaving) {
    const plain = (ns) => ns.every((n) => n.nodeType === 3 || (n.nodeType === 1 && !n.children.length && /^(SPAN|SUP|SUB|B)$/.test(n.tagName)));
    const nw = wrap.textContent.replace(/ /g, "\u00a0"), od = leaving.map((n) => n.textContent).join("").replace(/ /g, "\u00a0"); // real spaces kept; " " = padding
    if (!/\d/.test(nw) || !/\d/.test(od) || !plain([...wrap.childNodes]) || !plain(leaving) || nw.length > 40 || od.length > 40) return false;
    const anchor = (t) => { const d = t.indexOf("."); if (d >= 0) return d; const m = t.match(/^\D*\d+/); return m ? m[0].length : t.length; };
    const val = (t) => parseFloat(t.replace(/−/g, "-").replace(/[^\d.eE+-]/g, " ").trim().split(/\s+/)[0]);
    const L = Math.max(anchor(od), anchor(nw)) + 1; // +1: a column for a sign that comes or goes
    let a = " ".repeat(L - anchor(od)) + od, b = " ".repeat(L - anchor(nw)) + nw; const n = Math.max(a.length, b.length);
    a = a.padEnd(n); b = b.padEnd(n);
    const up = !(val(nw) < val(od)), keepNodes = [...wrap.childNodes];
    const meas = document.createElement("span"); meas.style.cssText = "position:absolute;visibility:hidden;white-space:pre"; wrap.parentNode.appendChild(meas);
    const P = wrap.parentNode, k = (P.getBoundingClientRect().width / (P.offsetWidth || 1)) || 1; // page zoom
    meas.textContent = "0"; const lh = Math.ceil(meas.getBoundingClientRect().height / k) || 20; // one line of digits
    const wOf = (c) => { if (c === " ") return 0; meas.textContent = c; return meas.getBoundingClientRect().width / k; };
    wrap.textContent = ""; wrap.style.whiteSpace = "pre"; wrap.style.fontVariantNumeric = "tabular-nums";
    const anims = [];
    for (let i = 0; i < n; i++) {
      const ca = a[i], cb = b[i];
      if (ca === " " && cb === " ") continue;
      const col = document.createElement("span"); col.style.cssText = `display:inline-block;overflow:hidden;vertical-align:bottom;height:${lh}px;line-height:${lh}px`;
      if (ca === cb) { col.textContent = ca; wrap.appendChild(col); continue; }
      const strip = document.createElement("span"); strip.style.cssText = "display:block";
      const first = up ? ca : cb, second = up ? cb : ca;
      strip.innerHTML = `<span style="display:block;height:${lh}px">${first === " " ? "&nbsp;" : first}</span><span style="display:block;height:${lh}px">${second === " " ? "&nbsp;" : second}</span>`;
      col.appendChild(strip); wrap.appendChild(col);
      const wa = wOf(ca), wb = wOf(cb), delay = (n - 1 - i) * 22;
      const from = up ? 0 : -lh, to = up ? -lh : 0, o = { duration: 520, delay, easing: "cubic-bezier(.34,1.2,.64,1)", fill: "both" };
      anims.push(strip.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], o));
      anims.push(col.animate([{ width: wa + "px" }, { width: wb + "px" }], o));
    }
    meas.remove();
    Promise.all(anims.map((x) => x.finished.catch(() => {}))).then(() => { if (wrap.isConnected) wrap.replaceWith(...keepNodes); });
    return true;
  }
  function swap(x, oldBox) {
    const E = "cubic-bezier(.3,.6,.3,1)", OUT = 240;
    let inner = x;
    if (x.tagName === "TD") { // move the cell's content, not the cell (its lines must stay)
      inner = document.createElement("span"); inner.style.cssText = "display:inline-block;vertical-align:top"; inner.dataset.tmp = "1";
      while (x.firstChild) inner.appendChild(x.firstChild); x.appendChild(inner);
    }
    if (getComputedStyle(inner).display === "inline") inner.style.display = "inline-block";
    if (getComputedStyle(inner).position === "static") inner.style.position = "relative";
    const newText = inner.textContent, oldText = oldBox.textContent, eq = newText.indexOf("=");
    const keep = eq >= 0 && oldText.slice(0, eq + 1) === newText.slice(0, eq + 1) ? eq + 1 : 0;
    const moving = after(inner, keep), leaving = after(oldBox, keep);
    if (!moving.length && !leaving.length) return;
    const wrap = document.createElement("span"); wrap.style.cssText = "display:inline-block;vertical-align:top"; wrap.dataset.tmp = "1";
    if (moving.length) { moving[0].before(wrap); moving.forEach((n) => wrap.appendChild(n)); } else inner.appendChild(wrap);
    const roll = x.tagName === "TD"; // tables: a rolling counter clipped by the row; elsewhere: an odometer (or a sideways slide)
    if (!roll && odometer(wrap, leaving)) return;
    const wait = leaving.length ? OUT : 0, H = (roll ? x : x.parentElement).offsetHeight || 30;
    if (roll) { // clip the moving content to the cell's inside: the cell itself (and its lines) is never clipped
      const c = x.getBoundingClientRect(), i = inner.getBoundingClientRect(), z = c.height / (x.offsetHeight || c.height) || 1;
      const bw = parseFloat(getComputedStyle(x).borderBottomWidth) || 0;
      inner.style.clipPath = `inset(${-(i.top - c.top) / z}px -9999px ${-(c.bottom - i.bottom) / z + bw}px -9999px)`;
    }
    if (leaving.length) {
      const g = document.createElement("span"); g.className = "swap-old"; g.setAttribute("aria-hidden", "true");
      leaving.forEach((n) => g.appendChild(n));
      g.style.left = wrap.offsetLeft + "px"; g.style.top = wrap.offsetTop + "px";
      inner.appendChild(g);
      g.animate(roll ? [{ transform: "none" }, { transform: `translateY(${H}px)` }] : [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(16px)" }], { duration: OUT, easing: roll ? "cubic-bezier(.5,0,.75,0)" : E, fill: "forwards" }).onfinish = () => g.remove();
    }
    // afterwards the helper wrappers go again, so the cell is exactly as the page drew it (same row height)
    wrap.animate(roll ? [{ transform: `translateY(${-H}px)` }, { transform: "none" }] : [{ opacity: 0, transform: "translateX(-14px)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: wait, easing: roll ? "cubic-bezier(.34,1.25,.64,1)" : E, fill: "backwards" }).onfinish = () => {
      if (wrap.isConnected) wrap.replaceWith(...wrap.childNodes);
      if (inner !== x && inner.isConnected) inner.replaceWith(...inner.childNodes);
      x.normalize();
    };
  }
  // hold back typing in number boxes until Enter / leaving the box
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (!t.matches || t.matches(LIVE) || t.tagName !== "INPUT" || e._commit) return;
    e.stopImmediatePropagation(); t._dirty = true;
  }, true);
  const commit = (t) => {
    if (!t._dirty) return; t._dirty = false;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) snap = take();
    const ev = new Event("input", { bubbles: true }); ev._commit = true; t.dispatchEvent(ev); settle();
  };
  // unit lists, ticks: values they change settle in too
  document.addEventListener("input", (e) => { if (e.target.matches && e.target.matches("select") && !matchMedia("(prefers-reduced-motion: reduce)").matches) snap = take(); }, true);
  window.addEventListener("input", settle); window.addEventListener("click", settle); // window listeners run after the page's own
  document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.tagName === "INPUT") commit(e.target); }, true);
  document.addEventListener("focusout", (e) => { if (e.target.tagName === "INPUT") commit(e.target); }, true);
  // switches (given / 0 / ?, segments, tabs inside results): values they change settle in too
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest(".seg button, [data-k]") && !e.target.closest("[data-mode], [data-n], [data-meet]") && !matchMedia("(prefers-reduced-motion: reduce)").matches) snap = take(); }, true);
})();

// ---------- Saved questions: each slot keeps what every page holds (the ff-* work keys), switch between them ----------
(function () {
  if (typeof document === "undefined") return;
  const KEYS = ["ff-state", "ff-motion", "ff-cycle", "ff-graph", "ff-ode", "ff-units", "ff-vec", "ff-unc"];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]));
  const load = () => { try { const s = JSON.parse(localStorage.getItem("ff-slots")); if (s && s.slots && s.slots.length) return s; } catch (e) { /* new */ } return { cur: 0, slots: [{ name: "Q1", data: {} }] }; };
  const store = (s) => localStorage.setItem("ff-slots", JSON.stringify(s));
  const snap = () => { const d = {}; KEYS.forEach((k) => { const v = localStorage.getItem(k); if (v !== null) d[k] = v; }); return d; };
  const put = (d) => KEYS.forEach((k) => (d && d[k] !== undefined ? localStorage.setItem(k, d[k]) : localStorage.removeItem(k)));
  function go(s, i) { s.slots[s.cur].data = snap(); s.cur = i; put(s.slots[i].data); store(s); location.reload(); }
  const nextName = (s) => { let n = s.slots.length + 1; while (s.slots.some((x) => x.name === "Q" + n)) n++; return "Q" + n; };
  document.addEventListener("DOMContentLoaded", () => {
    const host = document.querySelector(".top .navgrp.help > div"); if (!host) return;
    const w = document.createElement("span"); w.className = "dd sm slots";
    w.innerHTML = '<button type="button" class="dd-btn set" data-tip="Saved questions: each keeps what you typed on every page"></button><div class="dd-list hidden"></div>';
    host.prepend(w);
    const btn = w.firstChild, list = w.lastChild;
    let confirmAll = false, editing = -1;
    const label = () => { const s = load(); btn.textContent = s.slots[s.cur].name; };
    function draw() {
      const s = load();
      list.innerHTML = s.slots.map((x, i) => '<div class="dd-i slot' + (i === s.cur ? " on" : "") + '" data-i="' + i + '">' + (editing === i ? '<input class="slot-name" value="' + esc(x.name) + '">' : '<span class="slot-n">' + esc(x.name) + "</span>") +
        '<span class="slot-act"><button class="link" data-ren="' + i + '" data-tip="Rename">✎</button>' + (s.slots.length > 1 ? '<button class="link" data-del="' + i + '" data-tip="Delete">×</button>' : "") + "</span></div>").join("") +
        '<div class="dd-i none" data-new>+ New question</div>' +
        (confirmAll ? '<div class="dd-i none slot-confirm">Delete every saved question? <button class="link" data-all="yes">Yes</button><button class="link" data-all="no">No</button></div>' : '<div class="dd-i none" data-clear>Clear all</div>');
      const inp = list.querySelector(".slot-name"); if (inp) { inp.focus(); inp.select(); }
    }
    function rename(i, v) { const s = load(); v = v.trim(); if (v) s.slots[i].name = v.slice(0, 24); store(s); editing = -1; label(); draw(); }
    btn.addEventListener("click", (e) => { e.stopPropagation(); document.querySelectorAll(".dd-list").forEach((l) => l !== list && l.classList.add("hidden")); confirmAll = false; editing = -1; if (list.classList.toggle("hidden")) return; draw(); });
    list.addEventListener("click", (e) => {
      e.stopPropagation();
      const t = e.target, s = load();
      if (t.closest(".slot-name")) return;
      if (t.dataset.ren !== undefined) { editing = +t.dataset.ren; draw(); return; }
      if (t.dataset.del !== undefined) {
        const i = +t.dataset.del; s.slots.splice(i, 1);
        if (i === s.cur) { s.cur = Math.min(i, s.slots.length - 1); put(s.slots[s.cur].data); store(s); location.reload(); return; }
        if (i < s.cur) s.cur--; store(s); draw(); return;
      }
      if (t.closest("[data-new]")) { s.slots[s.cur].data = snap(); s.slots.push({ name: nextName(s), data: {} }); store(s); go(load(), s.slots.length - 1); return; }
      if (t.closest("[data-clear]")) { confirmAll = true; draw(); return; }
      if (t.dataset.all === "no") { confirmAll = false; draw(); return; }
      if (t.dataset.all === "yes") { store({ cur: 0, slots: [{ name: "Q1", data: {} }] }); put({}); location.reload(); return; }
      const row = t.closest(".slot"); if (row && +row.dataset.i !== s.cur) go(s, +row.dataset.i); else list.classList.add("hidden");
    });
    list.addEventListener("keydown", (e) => { if (!e.target.classList.contains("slot-name")) return; e.stopPropagation(); if (e.key === "Enter") rename(editing, e.target.value); if (e.key === "Escape") { editing = -1; draw(); } }, true);
    list.addEventListener("focusout", (e) => { if (e.target.classList.contains("slot-name") && editing >= 0) rename(editing, e.target.value); });
    document.addEventListener("click", () => { list.classList.add("hidden"); confirmAll = false; });
    label();
  });
})();
