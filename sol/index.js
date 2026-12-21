// Worked solutions for the past-exam questions, shown in the side panel of Past Exams.
// One file per exam calls S(exam, question, entry). An entry:
//   app:    "full" (the app gets the answer) | "part" (the app does a step) | "none" (by hand / reasoning only)
//   read:   [[words from the question, what they tell us], ...]   (why each step is the right one)
//   inApp:  steps in the app (only when app is not "none")
//   hand:   steps outside the app (the rest of the solution, or all of it)
//   answer: the letter(s)
//   checks: machine checks run by test-solutions.js, so every number here is verified:
//     { kind: "finder", g: {givens with SI values}, c: [conditions], t: target, unit, want }
//     { kind: "setup", id, g, z: [zero ids], t, unit, want }      (Setups & Motion; id "phases:2" / "two:1" for the motion tabs)
//     { kind: "unc", f, inputs, mode, out: "rel" (%) | "delta" | "value" }  { kind: "stats", series, out: "mean" | "sd" | "sdom" }
//     { kind: "graph", gk: "vt", pts: "corners", out: "total" | "totalAbs" | "slope" (piece i) }   (Graphs → Graph Reader)
//     { kind: "ode", eq, init, par, dt, T, q, out: "period" | "cross" (value) | "at" (at) }   (Graphs → Step Through Time)
//     { kind: "calc", f: "JS expression in the printed unit", unit, want }   (abs: true compares sizes only)
//   unit / want: the answer option's printed unit and number; the check passes within 1.5 %.
(function () {
  const G = typeof window !== "undefined" ? window : globalThis;
  G.EXAM_SOL = G.EXAM_SOL || {};
  G.S = (exam, q, e) => { G.EXAM_SOL[exam + "|" + q] = e; };
})();
