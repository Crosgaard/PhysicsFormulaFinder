// Scores the question reader (reader.js) against the worked solutions of every past exam question (sol/*.js):
// the numbers it finds, the quantity it picks for each, the situations, the target and the page.
// Run: node tools/reader-eval.js [-v] [file.json]   (a JSON file of {text, givens, conds, target, route} scores that set instead)
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
global.PHYS_DATA = require(root + "/data.js"); global.Units = require(root + "/units.js"); global.APP_MAP = require(root + "/mapping.js");
const R = require(root + "/reader.js"), D = global.PHYS_DATA, U = global.Units;
const consts = new Set(D.constants.map((c) => c.id)), vars = new Set(D.variables.map((v) => v.id));
const verbose = process.argv.includes("-v"), file = process.argv.find((a) => a.endsWith(".json"));

const TEXT_ONLY = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, "reader-textonly.json"), "utf8")).questions);
function cases() {
  if (file) return JSON.parse(fs.readFileSync(file, "utf8")).map((q) => ({ name: q.id, text: q.text, g: q.givens || {}, c: q.conds || [], t: q.target, route: q.route, ids: true }));
  require(root + "/exams.js"); require(root + "/sol/index.js");
  for (const f of fs.readdirSync(root + "/sol").sort()) if (f !== "index.js") require(root + "/sol/" + f);
  const out = [];
  for (const ex of globalThis.EXAMS) {
    const s = globalThis.EXAM_SOL[ex.exam + "|" + ex.q]; if (!s) continue;
    if (!TEXT_ONLY.has(ex.exam + " Q" + ex.q)) continue; // the reader only sees text: only questions solvable from the text alone (reviewed list)
    const ch = (s.checks || [])[0] || {}, k = ch.kind;
    const route = k === "finder" ? "finder" : k === "setup" ? "setups" : k === "own" ? "own" : k === "graph" || k === "ode" ? "graphs" : k === "unc" || k === "stats" ? "uncertainty" : s.app === "none" ? "none" : "finder";
    out.push({ name: ex.exam + " Q" + ex.q, text: ex.text, g: ch.g || {}, c: ch.c || [], t: k === "finder" ? ch.t : null, route, ids: k === "finder" });
  }
  return out;
}
// what a number with its unit is in SI, two ways for temperatures (reading or difference)
function siOf(n) {
  if (!n.unit) return [n.num, n.num / 100];
  const out = [];
  try { out.push(U.quantity(n.num + " " + n.unit).v); } catch (e) { /* skip */ }
  if (n.unit === "°C") out.push(n.num + 273.15);
  return out;
}
// a value counts as stated when some number in the text gives it with a usual unit factor
const F = [1, 1e-3, 1e3, 1e-2, 1e2, 1e-6, 1e6, 1e-9, 1e9, 1 / 3.6, Math.PI / 180, 101325, 1e5, 3600, 60, 1 / 60, 1e-4, 1e-12];
function inText(text, val) {
  const xs = (R.clean(text).match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g) || []).map(Number);
  return xs.some((x) => F.some((f) => near(x * f, val) || near(-x * f, val)) || near(x + 273.15, val));
}
const near = (a, b) => Math.abs(a - b) <= 0.011 * Math.max(Math.abs(a), Math.abs(b)) + 1e-12;
const routeOf = (r) => { const p = r.page; return p.startsWith("motion") ? "setups" : p.startsWith("graphs") ? "graphs" : p.startsWith("uncertainty") ? "uncertainty" : p.startsWith("cycle") ? "cycle" : p.startsWith("vectors") ? "vectors" : "finder"; };

let askN = 0, askOk = 0, reachOk = 0, sureN = 0, sureOk = 0, nWant = 0, nFound = 0, idWant = 0, idOk = 0, wrongSure = 0, cWant = 0, cOk = 0, cExtra = 0, tWant = 0, tOk = 0, rWant = 0, rOk = 0;
for (const q of cases()) {
  const r = R.read(q.text), notes = [];
  for (const [id, val] of Object.entries(q.g)) {
    if (consts.has(id) || val === 0 || !inText(q.text, val)) continue; // placeholder values of symbolic questions
    nWant++;
    const isVal = (n) => siOf(n).some((x) => near(Math.abs(x), Math.abs(val))) || near(Math.abs(n.num), Math.abs(val));
    const hit = r.numbers.find((n) => isVal(n) && (n.pick === id || n.offer.includes(id))) || r.numbers.find((n) => siOf(n).some((x) => near(Math.abs(x), Math.abs(val))) || near(Math.abs(n.num), Math.abs(val)));
    if (hit) nFound++; else notes.push("no number " + id + "=" + val);
    if (q.ids && vars.has(id) && hit) {
      idWant++;
      if (hit.sure) { sureN++; if (hit.pick === id) sureOk++; }
      if (hit.offer.length) { askN++; if (hit.offer.includes(id)) askOk++; }
      if ((hit.offer.length ? hit.offer : [hit.pick]).includes(id)) reachOk++;
      if (hit.pick === id) idOk++; else { notes.push(id + " read as " + (hit.pick || "—") + (hit.sure ? " (sure)" : "") + (process.argv.includes("-vv") ? " [" + hit.raw + " " + hit.unit + ": " + hit.dbg + " offer " + hit.offer.join("/") + "]" : "")); if (hit.sure) wrongSure++; }
    }
  }
  if (q.ids) {
    for (const c of q.c) { if (globalThis.APP_MAP.IMPLIED.includes(c) || !D.conditions.some((x) => x.id === c)) continue; cWant++; if (r.conds.includes(c)) cOk++; else notes.push("missed " + c); }
    cExtra += r.conds.filter((c) => !q.c.includes(c)).length;
  }
  if (q.t) { tWant++; if (r.target && r.target.id === q.t) tOk++; else notes.push("target " + q.t + " read as " + (r.target ? r.target.id : "—")); }
  if (q.route && q.route !== "none" && q.route !== "own") { rWant++; if (routeOf(r) === q.route) rOk++; else notes.push("page " + q.route + " read as " + routeOf(r)); }
  if (verbose && notes.length) console.log(q.name + ": " + notes.join("; "));
}
const pct = (a, b) => (b ? Math.round((100 * a) / b) + "% (" + a + "/" + b + ")" : "–");
const res = { numbers: pct(nFound, nWant), quantity: pct(idOk, idWant), whenMarkedSure: pct(sureOk, sureN), askedToChoose: pct(askN, idWant), rightOneOffered: pct(askOk, askN), rightPickOrOffered: pct(reachOk, idWant), situations: pct(cOk, cWant), extraSituations: cExtra, target: pct(tOk, tWant), page: pct(rOk, rWant) };
if (require.main === module) console.log(JSON.stringify(res, null, 1));
module.exports = { reachOk, sureN, sureOk, nFound, nWant, idOk, idWant, tOk, tWant, rOk, rWant };
