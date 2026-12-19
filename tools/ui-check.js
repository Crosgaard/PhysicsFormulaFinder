// Browser checks for the pages (run: node tools/ui-check.js). Needs Playwright (npm i -g playwright).
// Checks behaviour only, not looks: every page loads without errors, and the main interactions still work.
const path = require("path");
let pw; try { pw = require("playwright"); } catch (e) { pw = require(require("child_process").execSync("npm root -g").toString().trim() + "/playwright"); }
const url = (f) => "file://" + path.resolve(__dirname, "..", f);
const PAGES = ["index.html", "motion.html", "cycle.html", "vectors.html", "uncertainty.html", "exams.html", "graphs.html"];
let fails = 0;
const ok = (cond, msg) => { console.log((cond ? "  ok   " : "  FAIL ") + msg); if (!cond) fails++; };
(async () => {
  const b = await pw.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const page = async (f, w = 1500) => { const p = await b.newPage({ viewport: { width: w, height: 900 } }); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message)); await p.goto(url(f)); await p.waitForTimeout(900); return p; };
  console.log("pages load");
  for (const f of PAGES) { const p = await page(f); ok(!p.errs.length, f + (p.errs.length ? " " + p.errs.join("; ") : "")); await p.close(); }

  console.log("formula finder");
  let p = await page("index.html");
  await p.locator("#items input[data-var]").first().check(); await p.waitForTimeout(500);
  ok(await p.locator("#given select.usel").count() === 1, "ticking a quantity adds its value box with a unit list");
  await p.locator("#given input[data-f=v]").fill("2");
  await p.locator("#given .dd-btn").click(); await p.waitForTimeout(300);
  const opts = await p.locator("#given .dd-list:not(.hidden) .dd-i").allInnerTexts();
  ok(opts.join(" ") === "nm μm mm cm m km", "unit list is sorted by size (" + opts.join(" ") + ")");
  const last = await p.locator("#given .dd-list:not(.hidden) .dd-i").last().boundingBox();
  ok(await p.evaluate(([x, y]) => !!document.elementFromPoint(x, y).closest(".dd-list"), [last.x + 5, last.y + last.height / 2]), "open unit list is on top");
  await p.locator("#given .dd-i", { hasText: "km" }).click(); await p.waitForTimeout(400);
  ok(/2000 m/.test(await p.locator("#given .si").innerText()), "2 km is converted to 2000 m");
  await p.locator("#given [data-clr]").click(); await p.waitForTimeout(400);
  ok(await p.locator("#given input[data-f=v]").inputValue() === "" && await p.locator("#given select").inputValue() === "", "clear empties the value and resets to SI");
  ok(!(await p.locator("#given [data-clr]").isVisible()), "clear hides when there is nothing to clear");
  ok(!p.errs.length, "no errors"); await p.close();

  console.log("tooltips (all zoom levels)");
  for (const w of [1000, 1500, 1900, 2300]) {
    p = await page("index.html", w);
    await p.evaluate(() => { for (const [id, x, y] of [["t1", 600, 400], ["t2", 900, 500]]) { const s = document.createElement("span"); s.id = id; s.textContent = "i"; s.dataset.tip = "A tooltip text that is long enough to wrap a bit"; s.style.cssText = `position:fixed;left:${x}px;top:${y}px;z-index:30`; document.body.appendChild(s); } });
    await p.locator("#t1").hover(); await p.waitForTimeout(300); await p.locator("#t2").hover(); await p.waitForTimeout(350);
    const r = await p.locator("#t2").boundingBox(), t = await p.locator("#tip").boundingBox();
    ok(Math.abs(t.y + t.height + 6 - r.y) < 4 && Math.abs(t.x - r.x) < 8, "width " + w + ": tooltip sits just above its icon");
    await p.close();
  }

  console.log("setups & motion");
  p = await page("motion.html");
  await p.locator(".menu li[data-mode]").nth(2).click(); await p.waitForTimeout(800);
  const d0 = await p.locator('#moTab .on[data-k="given"]').count(), title = await p.locator("#moTitle").innerText();
  await p.locator('#moTab tr:has(button[data-k=""].on) button[data-k="given"]').first().click(); await p.waitForTimeout(300);
  await p.locator("#moReset").click(); await p.waitForTimeout(500);
  ok(await p.locator('#moTab .on[data-k="given"]').count() === d0 && await p.locator("#moTitle").innerText() === title, "Reset clears the table and keeps the setup");
  ok(!p.errs.length, "no errors"); await p.close();

  console.log("past exams");
  p = await page("exams.html");
  ok(await p.locator("button[data-sol]").count() > 0, "questions have a Solution button");
  await p.locator("button[data-sol]").first().click(); await p.waitForTimeout(600);
  ok(/Answer:/.test(await p.locator("#xsol").textContent()), "Solution opens in the side panel");
  ok(!p.errs.length, "no errors"); await p.close();

  await b.close();
  console.log(fails ? fails + " check(s) failed" : "all checks passed");
  process.exit(fails ? 1 : 0);
})();
