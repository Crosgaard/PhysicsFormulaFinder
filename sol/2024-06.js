// Jun 2024
const T24 = "(v+sqrt(v^2+2*g*h))/g";
S("Jun 2024", 1, { app: "full", answer: "I",
  read: [["“thrown vertically … from 1.60 m … 4.20 m/s”, “hit the ground”", "$h + v*t - 1/2*g*t^2 = 0$; the positive root is $t = (v + sqrt(v^2 + 2*g*h))/g$"], ["“uncertainties are independent”", "add the contributions in quadrature"]],
  inApp: ["Uncertainty → Propagation, independent: formula (v + sqrt(v^2 + 2*g*h))/g.", "v = 4.20 ± 0.05, g = 9.82 ± 0.01, h = 1.60 ± 0.05.", "Result: t = 1.141 ± 0.011 s."],
  hand: ["Solving the quadratic by hand gives t = (4.20 + 7.005)/9.82 = 1.141 s; the negative root (−0.286 s, option F) is before the throw.", "I is the only option with the right value and a sensible number of decimals."],
  checks: [{ kind: "unc", f: T24, inputs: { v: { value: 4.2, abs: 0.05 }, g: { value: 9.82, abs: 0.01 }, h: { value: 1.6, abs: 0.05 } }, mode: "independent", out: "value", unit: "s", want: 1.141 }, { kind: "unc", f: T24, inputs: { v: { value: 4.2, abs: 0.05 }, g: { value: 9.82, abs: 0.01 }, h: { value: 1.6, abs: 0.05 } }, mode: "independent", out: "delta", unit: "s", want: 0.011 }] });
S("Jun 2024", 2, { app: "full", answer: "B,C,E",
  read: [["“δt(h) is the uncertainty contribution from h”", "the uncertainty t would have if only h were uncertain: |∂t/∂h|·δh"]],
  inApp: ["Same propagation as Q1, run three times with only one input uncertain (set the others' ± to 0).", "Only h: δt = 0.0071 s. Only v: 0.0081 s. Only g: 0.0009 s."],
  hand: ["δt(g) < δt(h) < δt(v): B, C and E."],
  checks: [{ kind: "unc", f: T24, inputs: { v: { value: 4.2, abs: 0 }, g: { value: 9.82, abs: 0 }, h: { value: 1.6, abs: 0.05 } }, mode: "independent", out: "delta", unit: "s", want: 0.00714 }, { kind: "unc", f: T24, inputs: { v: { value: 4.2, abs: 0.05 }, g: { value: 9.82, abs: 0 }, h: { value: 1.6, abs: 0 } }, mode: "independent", out: "delta", unit: "s", want: 0.00814 }, { kind: "unc", f: T24, inputs: { v: { value: 4.2, abs: 0 }, g: { value: 9.82, abs: 0.01 }, h: { value: 1.6, abs: 0 } }, mode: "independent", out: "delta", unit: "s", want: 0.00093 }] });
S("Jun 2024", 3, { app: "full", answer: "I",
  read: [["figure: v = 4 m/s constant for 0–4 s, then rises linearly to 10 m/s at 10 s", "two phases: a = 0, then a = 6/6 = 1 m/s²"], ["“at t = 0 … x = 10.0 m”", "add the start position to the displacement"]],
  inApp: ["Setups & Motion → Several phases, 2 phases.", "v₀ = 4, a₁ = 0, t₁ = 4; a₂ = 1, t₂ = 6. Read the total displacement X = 58 m.", "Or: Graphs → Graph Reader → v(t) velocity. Corners: 0 4, 4 4, 10 10. The area is Δx = 58 m."],
  hand: ["x = 10 + 58 = 68 m (I). (Same as the area under v(t): 16 + 42.)"],
  checks: [{ kind: "setup", id: "phases:2", g: { v0: 4, t1: 4, a2: 1, t2: 6 }, z: ["a1"], t: "X", unit: "m", want: 58 }, { kind: "graph", gk: "vt", pts: "0 4\n4 4\n10 10", out: "total", unit: "m", want: 58 }] });
S("Jun 2024", 4, { app: "none", answer: "C,D,E,F",
  read: [["“does the car turn”", "the direction of v⃗ changes only if a⃗ has a part perpendicular to v⃗"]],
  hand: ["A and B: a⃗ along v⃗ (speeding up / braking), no turn.", "C, D, E, F: a⃗ has a sideways part, so the car turns."] });
S("Jun 2024", 5, { app: "part", answer: "F",
  read: [["figure: the red dot is at x ≈ 10.7 m on the ground (y = 0)", "the reach R, landing at launch height"], ["no air resistance", "$R = v0^2*sin(2*alpha)/g$"]],
  inApp: ["Formula Finder: situations “Projectile” and “Projectile lands at the height it started from”; try v₀ and α₀ pairs and find R.", "11 m/s, 60° gives R = 10.7 m."],
  hand: ["Note 40° and 50° (and 30°/60°) pairs give the same reach, so the height of the arc matters: 60° gives the tall arc ending at 10.7 m.", "Answer F."],
  checks: [{ kind: "finder", g: { v0: 11, alpha0: Math.PI / 3 }, c: ["projectile", "same_height"], t: "Rrange", unit: "m", want: 10.67 }] });
S("Jun 2024", 6, { app: "full", answer: "B,D,F,H",
  read: [["variables m [kg], v [m/s], L [m], g [m/s²], F [N = kg·m/s²]", "a length scale must have unit m, a time scale unit s"]],
  inApp: ["Units → Work out a unit: type each option with the units of its letters, e.g. (m/s)^2/(m/s^2).", "Lengths (m): L (B) and v²/g (D). Times (s): L/v (F) and √(mL/F) = (kg·m/(kg·m/s²))^0.5 (H)."],
  hand: ["Why: a length scale must come out in m, a time scale in s."],
  checks: [{ kind: "unit", expr: "m", want: "m" }, { kind: "unit", expr: "(m/s)^2/(m/s^2)", want: "m" }, { kind: "unit", expr: "m/(m/s)", want: "s" }, { kind: "unit", expr: "(kg m/(kg m/s^2))^0.5", want: "s" }] });
S("Jun 2024", 7, { app: "none", answer: "B,D,G",
  read: [["“smooth” incline", "no friction"], ["“pulled … with a constant force T⃗”", "T⃗ along the slope (B)"]],
  hand: ["Weight straight down (D), normal force perpendicular to the slope (G), pull along the slope (B)."] });
S("Jun 2024", 8, { app: "none", answer: "C",
  read: [["top box accelerates right with the others", "something must push it right: static friction from m₂"]],
  hand: ["Gravity, normal force from m₂, static friction from m₂: 3 forces (C)."] });
S("Jun 2024", 9, { app: "none", answer: "F",
  read: [["middle box touches m₁ above and m₃ below, and is pulled by F⃗", "each contact gives a normal force and a friction force"]],
  hand: ["Gravity, F⃗, normal and friction from m₁ (Newton's 3rd law of Q8), normal and friction from m₃: 6 forces (F)."] });
S("Jun 2024", 10, { app: "none", answer: "E",
  read: [["bottom box touches m₂ and the rough ground", "two contacts, each with normal force and friction"]],
  hand: ["Gravity, normal and friction from m₂, normal and friction from the ground: 5 forces (E)."] });
S("Jun 2024", 11, { app: "none", answer: "B",
  read: [["identical masses, collision", "momentum is conserved: v⃗_A + v⃗_B = v⃗_A' + v⃗_B'"], ["figure: v⃗_A down-right, v⃗_B up-right, v⃗_A' up-right", "sum before = (1, −1) + (1, 1) = (2, 0)"]],
  hand: ["v⃗_B' = (2, 0) − (1, 1) = (1, −1): down-right (B)."] });
S("Jun 2024", 12, { app: "none", answer: "C",
  read: [["box falls from rest, pulley with mass, no slipping", "constant acceleration a, and ω = v/R"]],
  hand: ["With constant a from rest: $v^2 = 2*a*y$, so v ∝ √y, and $omega = v/R$ ∝ √y.", "A square-root curve, steep at first: C."] });
S("Jun 2024", 13, { app: "full", answer: "D",
  read: [["“smooth surface”, disc placed on top, common angular velocity","no outside torque: angular momentum is conserved (like a perfectly inelastic collision)"]],
  hand: ["$I1*omega1 = (I1 + I2)*(3/5)*omega1$, so $I1 + I2 = 5/3*I1$ and $I2 = 2/3*I1$ (D)."],
  checks: [{kind: "own",eq: "I1*omega1 = (I1 + I2)*(3/5)*omega1",g: {I1: 3,omega1: 2},t: "I2",unit: "",si: "1",want: 2},{kind: "calc",f: "5/3-1",unit: "",want: 0.667}],
  inApp: ["Setups & Motion → Custom → Your own equations: $I1*omega1 = (I1 + I2)*(3/5)*omega1$","Set I₁, ω₁ to given with empty boxes and I₂ to ?. The result is the answer formula."] });
S("Jun 2024", 14, { app: "full", answer: "A",
  read: [["ball on a fibre in a horizontal circle at constant speed", "the fibre supplies the centripetal force F = mv²/R"], ["“σ = F/A”, “not to break”", "A ≥ F/σ_max, with A = πd²/4"]],
  inApp: ["Setups & Motion → Custom → Your own equations: $m*v^2/rc = sig*pi*dia^2/4$", "Give m = 50, v = 100, rc = 1.0, σ = 1600 MPa. Find dia."],
  hand: ["The fiber supplies the centripetal force mv²/R, and that force divided by the cross-section πd²/4 may at most be σ_max.", "d = 0.020 m = 2.0 cm (A)."],
  checks: [{ kind: "own", eq: "m*v^2/rc = sig*pi*dia^2/4", g: { m: 50, v: 100, rc: 1, sig: 1600000000 }, t: "dia", unit: "", si: "1", want: 0.02 }, { kind: "calc", f: "Math.sqrt(4*(5e5/1600e6)/Math.PI)", unit: "m", want: 0.02 }] });
