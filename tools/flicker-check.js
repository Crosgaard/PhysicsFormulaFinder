// Frame-by-frame checker: records every visible text item each animation frame during an action, then flags
// FLICKER (visible -> gone -> visible again) and JUMP (an item that stays visible moves > 30px in one frame).
const { chromium } = require(process.argv[2]);
const BASE = 'file:///mnt/project-files/formula-finder/';
const REC = `(() => { window.__f = []; const SEL = '#items label.pick, #items h3, #topics li, #given .g, #given .chip, #all .found > *, #sol li, #sol .card, #forms li, .empty, #moTab tr, #moEq li, #xout > *, .side .menu li, #cyTab tr, [data-of] > *';
  const eff = (x) => { let o = 1; for (let n = x; n && n.nodeType === 1; n = n.parentElement) { const s = getComputedStyle(n); o *= +s.opacity; if (s.display === 'none' || s.visibility === 'hidden') return 0; } return o; };
  const t0 = performance.now(); const step = () => { const fr = {}; document.querySelectorAll(SEL).forEach((x) => { if (x.closest('.glide-ink')) return; const r = x.getBoundingClientRect(); if (!r.height || r.bottom < 0 || r.top > innerHeight) return; const tx = x.querySelector('.glide-ink') ? (() => { const c = x.cloneNode(true); c.querySelectorAll('.glide-ink').forEach((z) => z.remove()); return c.textContent; })() : x.textContent; const k = x.tagName + ':' + tx.replace(/\\s+/g, ' ').trim().slice(0, 50); const ghost = !!x.closest('.fade-old, .pop-ghost, .bloom-under'); const o = eff(x); const cur = fr[k]; if (!cur || (!ghost && cur.g)) fr[k] = { o: Math.max(o, cur ? cur.o : 0), on: ghost ? 0 : o, y: Math.round(r.top), g: ghost }; else { cur.o = Math.max(cur.o, o); if (!ghost) cur.on = Math.max(cur.on || 0, o); } }); window.__f.push({ t: performance.now() - t0, fr }); if (performance.now() - t0 < window.__dur) requestAnimationFrame(step); }; requestAnimationFrame(step); })()`;
function analyse(frames, name) {
  const keys = new Set(); frames.forEach((f) => Object.keys(f.fr).forEach((k) => keys.add(k)));
  const out = [];
  for (const k of keys) {
    const seq = frames.map((f) => f.fr[k]);
    // flicker: visible, then gone/faded, then visible again
    let st = 0, tA = 0;
    seq.forEach((v, i) => { const o = v ? v.o : 0; if (st === 0 && o > 0.8) st = 1; else if (st === 1 && o < 0.15) { st = 2; tA = frames[i].t; } else if (st === 2 && o > 0.8) { out.push(`FLICKER ${k} gone at ${Math.round(tA)}ms, back at ${Math.round(frames[i].t)}ms`); st = 3; } });
    for (let i = 1; i < seq.length; i++) { const a = seq[i - 1], b = seq[i]; if (a && b && !a.g && !b.g && a.on > 0.8 && b.on > 0.8 && Math.abs(a.y - b.y) > 45) { out.push(`JUMP ${k} ${a.y}->${b.y} at ${Math.round(frames[i].t)}ms`); break; } }
  }
  console.log(`\n== ${name}: ${frames.length} frames, ${out.length} issue(s)`); out.slice(0, 12).forEach((x) => console.log('  ' + x));
}
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const act = async (name, fn, dur = 1600) => { await p.evaluate((d) => (window.__dur = d), dur); await p.evaluate(REC); await fn(); await p.waitForTimeout(dur + 150); analyse(await p.evaluate(() => window.__f), name); };
  await p.goto(BASE + 'index.html'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(700);
  await act('finder: pick topic Kinematics', () => p.locator('#topics li[data-topic]').nth(0).click());
  const cb = () => p.locator('#items label.pick:not(.cond) input');
  await act('finder: tick v0, a, t', async () => { await cb().nth(6).check(); await cb().nth(9).check(); await cb().nth(10).check(); });
  await act('finder: tick a situation', () => p.locator('#items label.pick.cond input').nth(0).check());
  await act('finder: remove one variable', () => p.locator('#given [data-rm]').nth(1).click());
  await act('finder: remove the situation', () => p.locator('#given [data-rmcond]').first().click());
  await act('finder: clear all', () => p.locator('#clear').click());
  await act('finder: search "ene"', async () => { for (const c of 'ene') { await p.locator('#q').type(c); await p.waitForTimeout(250); } });
  await act('finder: clear search', () => p.locator('#q').fill(''));
  await p.goto(BASE + 'motion.html'); await p.waitForTimeout(800);
  await act('setups: change setup', () => p.locator('.menu li[data-mode]').nth(3).click());
  await act('setups: given -> 0', () => p.locator('#moTab .seg.st button').nth(2).click());
  await act('setups: phases 2', () => p.locator('.menu li[data-mode]').first().click());
  await p.goto(BASE + 'cycle.html'); await p.waitForTimeout(600);
  await act('pV: add state', () => p.locator('#cyAdd').click());
  await act('pV: remove state', () => p.locator('#cyDel').click());
  await p.goto(BASE + 'exams.html'); await p.waitForTimeout(600);
  await act('exams: add topic', () => p.locator('#xtop li').nth(2).click());
  await act('exams: remove topic', () => p.locator('#xtop li.on').first().click());
  console.log('\nerrors', JSON.stringify(errs)); await b.close();
})();
