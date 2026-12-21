// Aug 2017 and May 2017 (course 10022)
const A17 = "Aug 2017 (10022)", M17 = "May 2017 (10022)";
S(A17, 1, { app: "none", answer: "B",
  read: [["“starts from rest … constant acceleration a”, then brakes with 2a to a stop", "the braking takes half as long as the speeding up: t₂ = t₁/2"], ["“the whole movement takes time T”", "t₁ + t₁/2 = T → t₁ = 2T/3"]],
  hand: ["Top speed $v = a*t1$, which is $v = 2*a*T/3$.", "v(t) is a triangle, so the distance is $d = 1/2*v*T$, which is $d = a*T^2/3$ (B).", "This entry also contains Question 2 (two x(t) curves); the stored key is only for Question 1."] });
S(A17, 3, { app: "full", answer: "D",
  read: [["“dropped from a plane flying at horizontal velocity v”","the projectile keeps v horizontally and starts with v_y = 0"],["“height h”","fall time from h = ½gt²"]],
  hand: ["t = √(2h/g), so L = v·t = v·√(2h/g) (D)."],
  inApp: ["Setups & Motion → Custom → Your own equations: $L = v*t;  h = 1/2*g*t^2$","Set v, h to given with empty boxes and L to ?. The result is the answer formula."],
  checks: [{kind: "own",eq: "L = v*t;  h = 1/2*g*t^2",g: {v: 3,h: 2},t: "L",unit: "",si: "1",want: 1.915}] });
S(A17, 4, { app: "none", answer: "C",
  read: [["one string over a massless, frictionless pulley", "the tension T is the same on both loads"], ["M > m, released", "M accelerates down (mg_M > T), m accelerates up (T > mg_m)"]],
  hand: ["Pick the pair where both up-arrows are equal, M's weight is longer than T, and m's weight is shorter than T: C."] });
S(A17, 5, { app: "full", answer: "A",
  read: [["“equilibrium” water level", "water out = water in: A_hole·v_out = 3.2·10⁻⁴ m³/s"], ["surface speed ≈ 0, open to air", "Torricelli (Bernoulli): v_out = √(2gh)"]],
  hand: ["At equilibrium the outflow equals the inflow: Q = A·v. Torricelli (energy per kg): gh = ½v².", "h = 0.84 m (A)."],
  checks: [{ kind: "own", eq: "Qv = pi*r^2*v;  g*h = 1/2*v^2", g: { Qv: 0.00032, r: 0.005 }, t: "h", unit: "", si: "1", want: 0.84 }, { kind: "calc", f: "(3.2e-4/(Math.PI*0.005**2))**2/(2*9.82)", unit: "m", want: 0.84 }],
  inApp: ["Setups & Motion → Custom → Your own equations: $Qv = pi*r^2*v;  g*h = 1/2*v^2$", "Give Qv = 3.2·10⁻⁴ (inflow), r = 0.005 (hole). Find h."] });
S(A17, 6, { app: "none", answer: "C,G",
  read: [["smooth horizontal bottom", "n₁ points straight up"], ["side wall leans outward by θ", "the wall's normal n₂ points inward AND upward, at θ from the horizontal"], ["uniform horizontal circle", "net force = mv²/R toward the centre, zero vertically"]],
  hand: ["Vertical: $n1 + n2*sin(th) = m*g$ (C).", "Horizontal: $n2*cos(th) = m*v^2/R$ (G)."] });
S(A17, 7, { app: "none", answer: "A,D,H,K",
  read: [["runner–ground and swimmer–water interact", "Newton's 3rd law: equal, opposite forces for the same time → equal momentum magnitudes"], ["kinetic energy $K = p^2/(2*m)$ for equal p", "the lighter partner gets more kinetic energy"]],
  hand: ["Equal momenta: A and D.", "The Earth is enormous, so the runner gets (almost) all the kinetic energy: H.", "The water pushed back is heavier than the swimmer, so the swimmer gets more: K."] });
S(A17, 8, { app: "full", answer: "A",
  read: [["“springs … collide elastically”", "momentum and kinetic energy are conserved"], ["A: m at +u, B: 4m at −u", "set m = 1, u = 1 to read the answers as multiples of u"]],
  inApp: ["Setups & Motion → Collision → elastic.", "m₁ = 1, m₂ = 4, v₁ = 1, v₂ = −1. Read u₁ = −2.2 and u₂ = −0.2."],
  hand: ["v_A = −11/5·u, v_B = −1/5·u (A)."],
  checks: [{ kind: "setup", id: "elastic", g: { m1: 1, m2: 4, v1: 1, v2: -1 }, t: "u1", unit: "m/s", want: -2.2 }, { kind: "setup", id: "elastic", g: { m1: 1, m2: 4, v1: 1, v2: -1 }, t: "u2", unit: "m/s", want: -0.2 }] });
S(A17, 9, { app: "none", answer: "D",
  read: [["“released”, smooth axis, centre of gravity drops h", "energy: Mgh = ½I₀ω² at the bottom"], ["child = rod from L·2/3 to L", "centre of mass at 5L/6 from O"], ["“force on the bearing at the lowest position”", "$F - M*g = M*omega^2*(5*L/6)$ (centripetal)"]],
  hand: ["$omega^2 = 2*M*g*h/I0$, which gives $omega^2 = 54*g*h/(19*L^2)$.", "$F = M*g + M*omega^2*(5*L/6)$ with the ω² above gives $F = M*g*(1 + 45*h/(19*L))$ (D)."] });
S(A17, 10, { app: "full", answer: "D",
  read: [["stick held still by a horizontal force at the top","torque balance about A"],["gravity acts at L/2","lever arms: gravity (L/2)·sin θ, F L·cos θ"]],
  hand: ["$F*L*cos(th) = m*g*(L/2)*sin(th)$, so $F = 1/2*m*g*tan(th)$ (D)."],
  inApp: ["Setups & Motion → Custom → Your own equations: $F*L*cos(th) = m*g*(L/2)*sin(th)$","Set m, L, θ to given with empty boxes and F to ?. The result is the answer formula."],
  checks: [{kind: "own",eq: "F*L*cos(th) = m*g*(L/2)*sin(th)",g: {m: 2,L: 1,th: 0.5},t: "F",unit: "",si: "1",want: 5.365}] });
S(A17, 11, { app: "none", answer: "A",
  read: [["only gravity makes a torque about A once the finger is gone", "$tau = m*g*(L/2)*sin(th)$, so $alpha = tau/I$ ∝ sin θ"]],
  hand: ["α ∝ sin θ: zero at 0 and π, largest at π/2, negative past π: figure A."] });
S(A17, 12, { app: "none", answer: "A",
  read: [["a→b horizontal in the pV-diagram", "isobaric"], ["“T_b = T_c”", "b→c is isothermal"], ["c→d vertical", "isochoric"], ["“no heat … d → a”", "adiabatic"]],
  hand: ["Isobaric, isothermal, isochoric, adiabatic (A)."] });
S(A17, 13, { app: "full", answer: "A",
  read: [["“T_b = T_c”, T_b = 120 °C", "T_c = 393.15 K"], ["n = 1.50 mol, V_c = 2.50 L", "ideal gas law in state c"]],
  inApp: ["Formula Finder: n = 1.50, T₁ = 120 °C, V₁ = 2.50 L. Find p₁."],
  hand: ["p = nRT/V = 1.50·8.314·393.15/2.50·10⁻³ = 1.96·10⁶ Pa (A)."],
  checks: [{ kind: "finder", g: { n: 1.5, T1: 393.15, V1: 2.5e-3 }, c: [], t: "p1", unit: "Pa", want: 1.96e6 }] });
S(A17, 14, { app: "full", answer: "A,B",
  read: [["a→b isobaric expansion", "T rises and the gas does work: Q > 0"], ["b→c isothermal expansion", "Q = W > 0"], ["c→d isochoric, p drops", "T drops: Q < 0"], ["d→a adiabatic", "Q = 0"]],
  inApp: ["pV Cycle: monatomic, closed cycle a, b, c, d with the processes from the previous question. Numbers that fit the sketch: a 200 kPa, 1 L; b V = 2 L; c V = 4 L; d V = 4 L; n = 1 mol.", "Steps: a→b isobaric, b→c isothermal, c→d isochoric, d→a adiabatic.", "Read Q: a→b > 0 (A), b→c > 0 (B), c→d < 0, d→a = 0."],
  hand: ["Why: isobaric expansion heats the gas; isothermal expansion takes in Q = W."],
  checks: [{ kind: "cycle", gas: "mono", n: 1, closed: true, labels: ["a", "b", "c", "d"], states: [{ p: 200000.0, V: 0.001 }, { V: 0.002 }, { V: 0.004 }, { V: 0.004 }], legs: ["isobaric", "isothermal", "isochoric", "adiabatic"], signs: { "a→b.Q": "+", "b→c.Q": "+", "c→d.Q": "-", "d→a.Q": "0" } }] });
S(A17, 15, { app: "full", answer: "D",
  read: [["“optimal theoretical process between these two temperatures”", "Carnot: e = 1 − T_min/T_max"], ["T_max", "T_b = T_c = 393.15 K (from Q13)"], ["T_min", "T_d: get T_a from the isobar a→b, then T_d from the adiabat d→a (monatomic, V_d = V_c = 2.5 L)"]],
  inApp: ["Formula Finder, three searches:", "1) Isobaric: V₁ = 1.0 L, V₂ = 1.5 L, T₂ = 393.15 K → T₁ = T_a = 262.1 K.", "2) Adiabatic + monatomic: T₁ = 262.1 K, V₁ = 1.0 L, V₂ = 2.5 L → T₂ = T_d = 142.3 K.", "3) Carnot efficiency: T_c = 142.3 K, T_h = 393.15 K → 0.64."],
  hand: ["e = 1 − 142.3/393.15 = 0.64 (D)."],
  checks: [{ kind: "finder", g: { V1: 1e-3, V2: 1.5e-3, T2: 393.15 }, c: ["isobaric"], t: "T1", unit: "K", want: 262.1 }, { kind: "finder", g: { T1: 262.1, V1: 1e-3, V2: 2.5e-3 }, c: ["adiabatic", "monatomic"], t: "T2", unit: "K", want: 142.3 }, { kind: "finder", g: { Tc: 142.3, Th: 393.15 }, c: [], t: "etaC", unit: "", want: 0.64 }] });

S(M17, 1, { app: "none", answer: "B",
  read: [["a(t) is the slope of v(t)", "a = 0 where v has a top or bottom, a > 0 where v rises"]],
  hand: ["v rises at t = 0, peaks around 1 s, bottoms near 2 s: a starts positive and crosses zero at those times.", "The steep fall to −2 m/s around 5 s gives the deepest negative a. Only figure B matches."] });
S(M17, 2, { app: "none", answer: "B",
  read: [["v̄ = (v₁ + v₂)/2", "true when the v(t) graph is symmetric around its midpoint, e.g. a straight line"]],
  hand: ["Always true for constant acceleration, and also for some other motions with a symmetric v(t), but not in general (B)."] });
S(M17, 3, { app: "full", answer: "B",
  read: [["“dropped … 1.80 m … impacts 0.87 s later”", "free fall from rest gives the planet's g"], ["planet mass known, “radius of the planet”", "g = GM/R² → R = √(GM/g)"]],
  inApp: ["Setups & Motion → Custom → Your own equations: $G*Mp/Rp^2 = 2*d/t^2$", "Give Mp = 1.07·10²⁴, d = 1.80, t = 0.87. Find Rp."],
  hand: ["The drop from rest gives the surface gravity: d = ½gt², so g = 2d/t². Newton's gravitation gives g = GM/R². Set them equal.", "R = 3.87·10⁶ m (B)."],
  checks: [{ kind: "own", eq: "G*Mp/Rp^2 = 2*d/t^2", g: { Mp: 1.07e+24, d: 1.8, t: 0.87 }, t: "Rp", unit: "", si: "1", want: 3870000 }, { kind: "calc", f: "Math.sqrt(6.674e-11*1.07e24/(2*1.8/0.87**2))", unit: "m", want: 3870000 }] });
S(M17, 4, { app: "part", answer: "D",
  read: [["pull 105 N at 30° on the first box", "horizontal part F cos 30° = 90.9 N; the vertical part lifts: N₁ = mg − F sin 30°"], ["“maximum number of boxes”", "the pull must at least match the total kinetic friction"]],
  hand: ["The pull's horizontal part must cover the friction on every box. Box 1 is lifted a bit by the pull (N = mg − F sin θ); the others have N = mg.", "nb = 4.9: a 5th box would need more than the pull gives, so round down: 4 boxes (D)."],
  checks: [{ kind: "own", eq: "F*cos(th) = muk*(m*g - F*sin(th)) + (nb - 1)*muk*m*g", g: { F: 105, th: 0.5235987755982988, muk: 0.1, m: 20 }, t: "nb", unit: "", si: "1", want: 4.9 }, { kind: "calc", f: "1+Math.floor((105*Math.cos(Math.PI/6)-0.1*(20*9.82-105*0.5))/(0.1*20*9.82))", unit: "", want: 4 }],
  inApp: ["Setups & Motion → Custom → Your own equations: $F*cos(th) = muk*(m*g - F*sin(th)) + (nb - 1)*muk*m*g$", "Give F = 105, θ = 30°, μk = 0.1, m = 20. Find nb."] });
S(M17, 5, { app: "full", answer: "C",
  read: [["mass on a string, uniform horizontal circle", "a conical pendulum: the string's vertical part carries the weight"], ["“string tension is 2.4 N”, m = 100 g", "T cos A = mg"]],
  hand: ["Vertically nothing accelerates, so the tension's vertical part carries the weight: T cos A = mg.", "A = 66° (C). Check with the speed: sin²A = mv²/(TL) = 0.84 gives 66° too."],
  checks: [{ kind: "own", eq: "Ft*cos(th) = m*g", g: { Ft: 2.4, m: 0.1 }, t: "th", unit: "°", si: "rad", want: 66 }, { kind: "calc", f: "acos(0.1*9.82/2.4)*180/PI", unit: "", want: 66 }],
  inApp: ["Setups & Motion → Custom → Your own equations: $Ft*cos(th) = m*g$", "Give Ft = 2.4 (string tension), m = 0.1. Find θ."] });
S(M17, 6, { app: "none", answer: "A,E",
  read: [["spring pushes both masses equally hard for the same time", "equal and opposite momenta"], ["K = p²/(2m)", "same p → the smaller mass gets more kinetic energy"]],
  hand: ["Same momentum (A); M gets twice the kinetic energy of 2M (E)."] });
S(M17, 7, { app: "full", answer: "B",
  read: [["“fully inelastic”", "they stick: momentum is conserved, not kinetic energy"], ["A: m at +u, B: 4m at −u", "set m = 1, u = 1"]],
  inApp: ["Setups & Motion → Collision → they stick: m₁ = 1, m₂ = 4, v₁ = 1, v₂ = −1 → u = −0.6."],
  hand: ["K_i = ½·1·1 + ½·4·1 = 2.5, K_f = ½·5·0.36 = 0.9.", "K_f/K_i = 0.36 = 9/25 (B)."],
  checks: [{ kind: "setup", id: "inelastic", g: { m1: 1, m2: 4, v1: 1, v2: -1 }, t: "u", unit: "m/s", want: -0.6 }, { kind: "calc", f: "0.9/2.5", unit: "", want: 0.36 }] });
S(M17, 8, { app: "none", answer: "C",
  read: [["vertical rod hanging from its end A", "I = mL²/3"], ["horizontal rod, its centre a distance L below A", "parallel axis: mL²/12 + mL²"]],
  hand: ["I = 1/3 + 1/12 + 1 = 17/12 → I = 17/12·mL² (C)."] });
S(M17, 9, { app: "full", answer: "B",
  read: [["physical pendulum, small angles","T = 2π√(I/(M_tot·g·d)), d = distance from A to the centre of mass"]],
  hand: ["M_tot = 2m; d = (L/2 + L)/2 = 3L/4.","$T = 2*pi*sqrt((17/12)*m*L^2/(2*m*g*3*L/4))$, which simplifies to $T = 2*pi*sqrt(17*L/(18*g))$ (B)."],
  inApp: ["Setups & Motion → Custom → Your own equations: $T = 2*pi*sqrt(I/(M*g*d));  I = 17/12*m*L^2;  M = 2*m;  d = 3/4*L$","Set m, L to given with empty boxes and T to ?. The result is the answer formula."],
  checks: [{kind: "own",eq: "T = 2*pi*sqrt(I/(M*g*d));  I = 17/12*m*L^2;  M = 2*m;  d = 3/4*L",g: {m: 1,L: 1},t: "T",unit: "",si: "1",want: 1.949}] });
S(M17, 10, { app: "full", answer: "B",
  read: [["bullet sticks in the edge, very fast collision", "angular momentum about A is conserved (the bearing's force has no torque)"]],
  hand: ["The collision is quick, so angular momentum about the axle is conserved: bullet m₂vR before, (½m₁R² + m₂R²)ω₀ after.", "v = 300 m/s (B)."],
  checks: [{ kind: "own", eq: "m2*v*rc = (1/2*m1*rc^2 + m2*rc^2)*omega", g: { m1: 1000, m2: 0.01, rc: 0.05, omega: 0.12 }, t: "v", unit: "m/s", want: 300 }, { kind: "calc", f: "(0.5*1000*0.05**2+0.01*0.05**2)*0.12/(0.01*0.05)", unit: "m/s", want: 300 }],
  inApp: ["Setups & Motion → Custom → Your own equations: $m2*v*rc = (1/2*m1*rc^2 + m2*rc^2)*omega$", "Give m1 = 1000, m2 = 0.01, rc = 0.05, ω = 0.12. Find v."] });
S(M17, 11, { app: "full", answer: "C",
  read: [["after the collision only gravity on the bullet does work", "energy: ½Iω₀² = m₂gR(1 − cos θ), θ measured from straight down"]],
  hand: ["After the collision only gravity on the bullet does work: rotational energy ½Iω₀² turns into the bullet's height gain R(1 − cos θ). The cylinder's centre doesn't move.", "θ = 147° (C)."],
  checks: [{ kind: "own", eq: "1/2*(1/2*m1*rc^2 + m2*rc^2)*omega^2 = m2*g*rc*(1 - cos(th))", g: { m1: 1000, m2: 0.01, rc: 0.05, omega: 0.12 }, t: "th", unit: "°", si: "rad", want: 147 }, { kind: "calc", f: "Math.acos(1-0.5*1.250025*0.0144/(0.01*9.82*0.05))*180/Math.PI", unit: "", want: 147 }],
  inApp: ["Setups & Motion → Custom → Your own equations: $1/2*(1/2*m1*rc^2 + m2*rc^2)*omega^2 = m2*g*rc*(1 - cos(th))$", "Give m1 = 1000, m2 = 0.01, rc = 0.05, ω = 0.12. Find θ."] });
S(M17, 12, { app: "full", answer: "A",
  read: [["at the highest point ω = 0 but there is still a torque","τ = −m₂gR sin θ (pulls the bullet back)"]],
  hand: ["$alpha = -m2*g*R*sin(th)/((1/2*m1 + m2)*R^2)$, so $alpha = -m2*g*sin(th)/(R*(1/2*m1 + m2))$ (A)."],
  inApp: ["Setups & Motion → Custom → Your own equations: $-m2*g*R*sin(th) = (1/2*m1 + m2)*R^2*alpha$","Set m₁, m₂, R, θ to given with empty boxes and α to ?. The result is the answer formula."],
  checks: [{kind: "own",eq: "-m2*g*R*sin(th) = (1/2*m1 + m2)*R^2*alpha",g: {m1: 2,m2: 1,R: 0.5,th: 0.3},t: "alpha",unit: "",si: "1",want: -2.902}] });
S(M17, 13, { app: "full", answer: "D",
  read: [["copper and aluminium in a row, same heat current", "conduction in series: thermal resistances L/(kA) add"], ["“how much nitrogen will evaporate during 60 s”", "m = P·t/L_v"]],
  hand: ["The two pieces are in series, so their thermal resistances L/(kA) add, like resistors. The heat that arrives boils off nitrogen: Q = mL_v.", "m = 0.010 kg = 10 g (D)."],
  checks: [{ kind: "own", eq: "P = (Th - Tc)/(L1/(k1*Ar) + L2/(k2*Ar));  P*t = m*Lv", g: { Th: 298.15, Tc: 77, L1: 0.4, L2: 0.5, k1: 386, k2: 220, Ar: 0.0005, t: 60, Lv: 200000 }, t: "m", unit: "kg", want: 0.01 }, { kind: "calc", f: "60*(298.15-77)/(0.4/(386*5e-4)+0.5/(220*5e-4))/200000", unit: "kg", want: 0.01 }],
  inApp: ["Setups & Motion → Custom → Your own equations: $P = (Th - Tc)/(L1/(k1*Ar) + L2/(k2*Ar));  P*t = m*Lv$", "Give Th = 298.15 K, Tc = 77 K, L1 = 0.40, L2 = 0.50, k1 = 386, k2 = 220, Ar = 5·10⁻⁴, t = 60, Lv = 2·10⁵. Find m."] });
S(M17, 14, { app: "full", answer: "A,B,D,G",
  read: [["isobaric V₁ → 2V₁ at p₁, then a straight line to (3V₁, 2p₁)", "work = area under the path"], ["diatomic", "C_p = 7/2·R, C_V = 5/2·R"], ["$p*V = n*R*T$", "T = pV/(nR) in each state"]],
  inApp: ["pV Cycle: diatomic, open process with 3 states, counting in units of p₁ and V₁: A p = 1, V = 1; B V = 2; C p = 2, V = 3. Press n = 1/R, so T = pV.", "Steps: A→B isobaric, B→C straight line.", "Read: total W = 2.5 → W = 5/2·p₁V₁ (A); T_B = 2 → 2p₁V₁/(nR) (B); T_C = 6 (D); Q_AB = 3.5 → 7/2·p₁V₁ (G).", "Or: Graphs → Graph Reader → p(V), corners 1 1, 2 1, 3 2: area 2.5."],
  hand: ["Note: by the first law the linear step gets Q = ΔU + W = 10p₁V₁ + 1.5p₁V₁ > 0, so H also looks true; the official key leaves it out."],
  checks: [{ kind: "cycle", gas: "di", n: 0.12027904738994467, states: [{ p: 1, V: 1 }, { V: 2 }, { p: 2, V: 3 }], legs: ["isobaric", "linear"], vals: { "total.W": 2.5, "B.T": 2, "C.T": 6, "A→B.Q": 3.5 } }, { kind: "graph", gk: "pV", pts: "1 1\n2 1\n3 2", out: "total", unit: "p₁V₁", want: 2.5 }] });
S(M17, 15, { app: "none", answer: "A,B,E,H",
  read: [["axes: S up, T to the right", "adiabatic (reversible) = constant S = a horizontal line here"], ["the other two curves", "the isochoric steps"]],
  hand: ["a→b and c→d are horizontal → adiabatic (A); b→c and d→a isochoric (B).", "a→b: T rises at constant S → adiabatic compression, volume shrinks (E).", "d→a: S falls → heat leaves the gas (H)."] });
