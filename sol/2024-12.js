// Dec 2024
S("Dec 2024", 1, { app: "full", answer: "H",
  read: [["figure: a(t) is 0 until 2 s, falls to −3 m/s² at 5 s, back to 0 at 8 s", "the acceleration is not constant, so the constant-a formulas don't apply; use Δv = area under a(t)"], ["“comes to a complete stop” at 8 s", "v(8 s) = 0"]],
  inApp: ["Graphs → Graph Reader → a(t) acceleration. Corners: 0 0, 2 0, 5 -3, 8 0 (one per line).", "Read the area: Δv = −9 m/s."],
  hand: ["Area under a(t) from 2 to 8 s: a triangle, ½·6 s·(−3 m/s²) = −9 m/s.", "v(8) = v(0) + Δv → 0 = v − 9 → v = 9 m/s (H)."],
  checks: [{ kind: "graph", gk: "at", pts: "0 0\n2 0\n5 -3\n8 0", out: "total", abs: true, unit: "m/s", want: 9 }, { kind: "calc", f: "0 - 0.5*6*(-3)", unit: "m/s", want: 9 }] });
S("Dec 2024", 2, { app: "full", answer: "F",
  read: [["“average velocity of the two objects”", "v̄ = (v₁ + v₂)/2 = (L/2 + L/5)/2 = 0.35·L"], ["“uncertainties of the times can be ignored”", "only L carries uncertainty: δL = 0.10 m"]],
  inApp: ["Uncertainty → Propagation: formula (L/2 + L/5)/2, L = 10.00 ± 0.10.", "Result: v̄ = 3.50 ± 0.035 m/s."],
  hand: ["v̄ is proportional to L, so δv̄ = 0.35·δL = 0.035 m/s (F; the option's unit 's' is a typo)."],
  checks: [{ kind: "unc", f: "(L/2+L/5)/2", inputs: { L: { value: 10, abs: 0.1 } }, out: "delta", unit: "m/s", want: 0.035 }] });
S("Dec 2024", 3, { app: "full", answer: "D,H",
  read: [["“natural scales for time or length” built from v [m/s] and g [m/s²]", "find combinations with unit s or m"]],
  inApp: ["Units → Work out a unit: type each option with v → m/s and g → m/s^2.", "v/g = (m/s)/(m/s^2) gives s, a time (D). v²/g gives m, a length (H). The others don't come out in s or m."],
  hand: ["Why: only these two combinations of v and g have the unit of a time or a length."],
  checks: [{ kind: "unit", expr: "(m/s)/(m/s^2)", want: "s" }, { kind: "unit", expr: "(m/s)^2/(m/s^2)", want: "m" }] });
S("Dec 2024", 4, { app: "full", answer: "G",
  read: [["“dω/dt = −(3g/2l)·sin θ”", "a physical pendulum; ω₀² = 3g/(2l) for a rod about its end"], ["“amplitude of 45.0°”", "too large for sin θ ≈ θ: the small-angle period 2π/ω₀ is ~4 % too short"]],
  inApp: ["Graphs → Step Through Time: $d(theta, t) = omega;  d(omega, t) = -3*g/(2*l)*sin(theta)$", "θ at t = 0: 45 (unit °), ω at t = 0: 0 rad/s, l = 1 m. Δt = 0.001 s until 5 s, RK4.", "Read the period of θ: T = 1.70 s."],
  hand: ["Small-angle: T₀ = 2π·√(2l/3g) = 1.64 s (option E is this trap).", "Large amplitude: integrate the given ODE in Python (solve_ivp) from θ = 45°, ω = 0 and time one full swing, or use T = T₀·(1 + θ₀²/16 + …) ≈ 1.64·1.040.", "T ≈ 1.70 s (G)."],
  checks: [{ kind: "calc", f: "(()=>{const T0=2*Math.PI*Math.sqrt(2*1/(3*9.82)),k=Math.sin(Math.PI/8);let a=1,b=Math.sqrt(1-k*k);for(let i=0;i<20;i++){[a,b]=[(a+b)/2,Math.sqrt(a*b)]}return T0/a})()", unit: "s", want: 1.70 }, { kind: "ode", eq: "d(theta, t) = omega;  d(omega, t) = -3*g/(2*l)*sin(theta)", init: { theta: Math.PI / 4, omega: 0 }, par: { l: 1 }, dt: 0.001, T: 5, q: "theta", out: "period", unit: "s", want: 1.70 }] });
S("Dec 2024", 5, { app: "none", answer: "D",
  read: [["figure: the string runs left from m₁ over the pulley to m₂", "the string always pulls m₁ to the left (negative)"], ["“first moves right, later left”, rough table", "friction flips: first it points left (against motion), then right"]],
  hand: ["Moving right: string and friction both point left → large negative a.", "Moving left: string left, friction right → smaller negative a.", "Negative all the time, jumping from more negative to less negative: graph D."] });
S("Dec 2024", 6, { app: "full", answer: "G",
  read: [["“accelerates upwards with a”, mass M plus people","Newton's 2nd law on everything that moves together: T − (total mass)·g = (total mass)·a"]],
  hand: ["Two people: T₂ = (M + 2m)(g + a). One person: T₁ = (M + m)(g + a).","T₂ − T₁ = m(a + g) (G)."],
  inApp: ["Setups & Motion → Custom → Your own equations: $T2 = (M + 2*m)*(g + a);  T1 = (M + m)*(g + a);  dT = T2 - T1$","Set M, m, a to given with empty boxes and ΔT to ?. The result is the answer formula."],
  checks: [{kind: "own",eq: "T2 = (M + 2*m)*(g + a);  T1 = (M + m)*(g + a);  dT = T2 - T1",g: {M: 70,m: 60,a: 1},t: "dT",unit: "",si: "1",want: 649.2}] });
S("Dec 2024", 7, { app: "none", answer: "E,F",
  read: [["A moves left ΔxA, B moves right ΔxB", "the spring is stretched by ΔxA + ΔxB in total"], ["“A and B are now stationary”", "the spring pulls both ends with the same force kΔx"]],
  hand: ["Spring force = k·(total stretch) = k(ΔxA + ΔxB), felt at both ends (E and F)."] });
S("Dec 2024", 8, { app: "full", answer: "E",
  read: [["“dock with”", "they stick together: perfectly inelastic collision, momentum is conserved"], ["“stationary space station”", "v₂ᵢ = 0"]],
  inApp: ["Formula Finder: situations “Momentum conserved” and “Objects stick together after collision”.", "Givens m₁ = 7500 kg, m₂ = 30000 kg, v₁ᵢ = 10 km/h, v₂ᵢ = 0. Find v_f."],
  hand: ["7500·10 = 37500·v_f → v_f = 2 km/h (E)."],
  checks: [{ kind: "finder", g: { m1: 7500, m2: 30000, v1i: 10 / 3.6, v2i: 0 }, c: ["momentum_cons", "perfectly_inelastic"], t: "vf", unit: "km/h", want: 2 }] });
S("Dec 2024", 9, { app: "none", answer: "D",
  read: [["figure: the velocity arrows are longest on the right side of the ellipse", "the satellite is fastest closest to Earth (Kepler's 2nd law)"], ["Earth sits in a focus", "B and D are the foci; A, C, E are not"]],
  hand: ["Fastest on the right → nearest focus D (D)."] });
S("Dec 2024", 10, { app: "none", answer: "B,C,F,G,J,L",
  read: [["“magnitudes of angular momenta with respect to the origin”", "L = m·|r × v| = m·|x·v_y − y·v_x|"], ["figure: A(−1,1) up, B(1,1) right, C(−1,−1) pointing away from the origin, D(1,−1) up-right at 45°; speeds 1, 2, 2, 2", "plug in each"]],
  hand: ["L_A = |−1·1| = 1, L_B = |−1·2| = 2, L_C = 0 (v along r), L_D = |1·√2 + 1·√2| = 2√2 ≈ 2.8 (units m·v_A).", "So L_C < L_A < L_B < L_D: B, C, F, G, J, L."],
  checks: [{ kind: "calc", f: "1*Math.SQRT2+1*Math.SQRT2", unit: "", want: 2.83 }] });
S("Dec 2024", 11, { app: "none", answer: "C",
  read: [["“heat supplied at a constant rate”, starting solid", "rising parts = heating one phase; flat parts = phase change (T constant)"]],
  hand: ["AB solid heats, BC melting, CD liquid heats, DE boiling, EF gas. Pure liquid: CD (C)."] });
S("Dec 2024", 12, { app: "full", answer: "A",
  read: [["n, p and V given, “what is the temperature”", "ideal gas law pV = nRT"]],
  inApp: ["Formula Finder: givens n = 0.0200 mol, p₁ = 1.35 atm, V₁ = 3.20 L. Find T₁."],
  hand: ["T = pV/(nR) = 1.35·101325·3.20·10⁻³/(0.0200·8.314) ≈ 2633 K (A)."],
  checks: [{ kind: "finder", g: { n: 0.02, p1: 1.35 * 101325, V1: 3.2e-3 }, c: [], t: "T1", unit: "K", want: 2633 }] });
S("Dec 2024", 13, { app: "full", answer: "G",
  read: [["“uses 60 W and cools at 192 W”", "W = 60 W in, Q_C = 192 W out of the cold box (per second): K_R = Q_C/W"], ["“−18 °C … 23 °C”, “compared to a Carnot refrigerator”", "best possible K = T_C/(T_H − T_C) in kelvin; the answer is the ratio"]],
  inApp: ["Setups & Motion → Custom → Your own equations: $ratio = (QC/Wc)/(Tc/(Th - Tc))$", "Give Q_C = 192 J and W = 60 J (the energies per second; only their ratio matters), T_C = −18 °C and T_H = 23 °C (pick °C). Find ratio."],
  hand: ["Actual COP K = Q_C/W; Carnot COP K_C = T_C/(T_H − T_C) in kelvin. \"Compared to a Carnot refrigerator\" is the ratio.", "0.51 = 51 % (G)."],
  checks: [{ kind: "own", eq: "ratio = (QC/Wc)/(Tc/(Th - Tc))", g: { QC: 192, Wc: 60, Tc: 255.15, Th: 296.15 }, t: "ratio", unit: "", si: "1", want: 0.514 }, { kind: "calc", f: "3.2/(255.15/41)", unit: "", want: 0.514 }] });
S("Dec 2024", 14, { app: "full", answer: "A,D,F,G",
  read: [["AB: V grows", "the gas does work, W > 0"], ["BC: V constant, p falls", "T falls (pV = nRT), no work → heat leaves, Q < 0"], ["CD: V shrinks", "work is done on the gas, W < 0"], ["DA: V constant, p rises", "T rises → heat is added, Q > 0"]],
  inApp: ["pV Cycle: closed cycle with 4 states, any gas. The sketch has no numbers, so use any that give its shape: A p = 200 kPa, V = 1 L; B 200 kPa, 3 L; C 100 kPa, 3 L; D 100 kPa, 1 L; n = 1 mol.", "Steps: A→B isobaric, B→C isochoric, C→D isobaric, D→A isochoric.", "Read the signs: W_AB > 0 (A), Q_BC < 0 (D), W_CD < 0 (F), Q_DA > 0 (G)."],
  hand: ["Why: W > 0 when V grows; at constant V, Q has the sign of ΔT, and T = pV/(nR) follows p."],
  checks: [{ kind: "cycle", gas: "mono", n: 1, closed: true, states: [{ p: 200000.0, V: 0.001 }, { p: 200000.0, V: 0.003 }, { p: 100000.0, V: 0.003 }, { p: 100000.0, V: 0.001 }], legs: ["isobaric", "isochoric", "isobaric", "isochoric"], signs: { "A→B.W": "+", "B→C.Q": "-", "C→D.W": "-", "D→A.Q": "+" } }] });
S("Dec 2024", 15, { app: "full", answer: "D",
  read: [["“diatomic”", "C_p = 7/2·R"], ["“cooled at constant pressure from 74 °C until … 0.85 m³”", "isobaric; the end temperature follows from pV = nRT"], ["“how much heat is added”", "Q = nC_pΔT (negative, since it cools)"]],
  inApp: ["Formula Finder: situations “Isobaric” and “Diatomic gas”.", "Givens n = 0.78, p₁ = 1.5·10³ Pa, T₁ = 74 °C, V₂ = 0.85 m³. Find Q."],
  hand: ["T₂ = pV₂/(nR) = 196.6 K; ΔT = −150.6 K.", "Q = 0.78·3.5·8.314·(−150.6) ≈ −3.4 kJ (D)."],
  checks: [{ kind: "finder", g: { n: 0.78, p1: 1500, T1: 347.15, V2: 0.85 }, c: ["isobaric", "diatomic"], t: "Q", unit: "kJ", want: -3.4 }] });
S("Dec 2024", 16, { app: "full", answer: "D",
  read: [["figure: Q_h enters, W₁ and W₂ leave, only Q_c2 leaves to the cold side", "Q_c goes from engine 1 into engine 2 and stays inside; treat both as one engine"]],
  inApp: ["Formula Finder: Q_H = 1000 J, Q_C = 300 J (the heat that finally leaves). Find η."],
  hand: ["e = 1 − 300/1000 = 7/10 (D)."],
  checks: [{ kind: "finder", g: { QH: 1000, QC: 300 }, c: [], t: "eta", unit: "", want: 0.7 }] });
S("Dec 2024", 17, { app: "full", answer: "E",
  read: [["same machine used as heat pump vs fridge", "Q_H = Q_C + W, so K_P = K_R + 1"]],
  inApp: ["Formula Finder: K_P = 4.3. Find K_R."],
  hand: ["K_R = 4.3 − 1 = 3.3 (E)."],
  checks: [{ kind: "finder", g: { KP: 4.3 }, c: [], t: "KR", unit: "", want: 3.3 }] });
S("Dec 2024", 18, { app: "part", answer: "C,E",
  read: [["“slowly compressed”, “temperature does not change”", "reversible isothermal: heat Q < 0 leaves the gas"], ["surroundings = reservoir at the same T", "they receive exactly that heat at the same T"]],
  inApp: ["pV Cycle: open process, 2 states: A 100 kPa, 2 L, n = 1 mol; B V = 1 L; step isothermal.", "Read ΔS_AB < 0 (C) and Q < 0: heat leaves the gas."],
  hand: ["The surroundings get that heat at the same T: ΔS_sur = −Q/T, so ΔS_universe = 0, a reversible process (E)."],
  checks: [{ kind: "cycle", gas: "mono", n: 1, states: [{ p: 100000.0, V: 0.002 }, { V: 0.001 }], legs: ["isothermal"], signs: { "A→B.dS": "-", "A→B.Q": "-" } }] });
S("Dec 2024", 19, { app: "none", answer: "E",
  read: [["“same material”, lengths and diameters", "R = ρL/A with A = πd²/4, so R ∝ L/d²"]],
  hand: ["R_A/R_B = (10/1²)/(50/2²) = 10/12.5 = 4/5 (E)."],
  checks: [{ kind: "calc", f: "(10/1)/(50/4)", unit: "", want: 0.8 }] });
S("Dec 2024", 20, { app: "full", answer: "C",
  read: [["frictionless, constant E","energy: the field does work qE·l (the block moves l along E)"],["“tension when the string is first parallel to E”","circular motion around O: net inward force = mv²/l"]],
  hand: ["½mv² = qEl → mv²/l = 2qE.","At that point the string pulls toward O and qE pulls away: T − qE = 2qE → T = 3qE (C)."],
  inApp: ["Setups & Motion → Custom → Your own equations: $1/2*m*v^2 = q*E*l;  T - q*E = m*v^2/l$","Set m, q, E, l to given with empty boxes and T to ?. The result is the answer formula."],
  checks: [{kind: "own",eq: "1/2*m*v^2 = q*E*l;  T - q*E = m*v^2/l",g: {m: 1,q: 1,E: 2,l: 1},t: "T",unit: "",si: "1",want: 6}] });
S("Dec 2024", 21, { app: "part", answer: "B,F",
  read: [["figure: the electron (−e) circles C anticlockwise", "it needs a force toward C all the time"]],
  inApp: ["Vectors & Fields → Force & Torque Direction → F = qv × B, − charge. On the right of C the electron moves up (↑); B out of the page (⊙) gives F to the left, towards C (F). B into the page would push it outwards."],
  hand: ["A positive charge in C attracts the electron towards C (B). The other E-fields give a constant force, not one that always points at C; B to the left or right is not perpendicular to the whole orbit's plane."],
  checks: [{ kind: "vec", op: "cross", a: "+y", b: "+z", q: -1, want: "-x" }] });
S("Dec 2024", 22, { app: "none", answer: "E",
  read: [["figure: I₁ and I₂ circulate in opposite directions", "the two solenoids' fields on the axis point opposite ways"], ["no values for I₁, I₂", "which one wins depends on their sizes"]],
  hand: ["Opposite fields along x, magnitudes ∝ the currents: the direction depends on I₁/I₂ (E)."] });
S("Dec 2024", 23, { app: "full", answer: "D",
  read: [["“accelerated from rest over 200 V”", "½mv² = eΔV gives the speed"], ["two planes ±σ", "E = σ/ε₀ between them"], ["“move in a straight line”", "electric and magnetic forces cancel: qE = qvB → B = E/v"]],
  inApp: ["Setups & Motion → Custom → Your own equations: $e*U = 1/2*mp*v^2;  v*B = sigc/eps0$", "Give U = 200, mp = 1.67·10⁻²⁷, σ = 1.00·10⁻⁶. Find B."],
  hand: ["Accelerating from rest: eΔV = ½mv². A straight path means the electric and magnetic forces cancel: qE = qvB, with E = σ/ε₀ between two oppositely charged planes.", "B = 0.577 T (D)."],
  checks: [{ kind: "own", eq: "e*U = 1/2*mp*v^2;  v*B = sigc/eps0", g: { U: 200, mp: 1.67e-27, sigc: 0.000001 }, t: "B", unit: "T", want: 0.577 }, { kind: "calc", f: "(1e-6/8.854e-12)/Math.sqrt(2*1.602e-19*200/1.67e-27)", unit: "T", want: 0.577 }] });
S("Dec 2024", 24, { app: "full", answer: "B",
  read: [["string from the ceiling via pulleys, m hanging at the end","the string tension is T = mg everywhere"],["the lower pulley hangs in a loop of string","two string parts hold it: 2T upward"],["only the lower side of the loop is in B","F = IlB on that side; the vertical sides' forces cancel"]],
  hand: ["Equilibrium of the loop: 2mg = IlB (the magnetic force pulls down).","I = 2mg/(Bl) (B)."],
  inApp: ["Setups & Motion → Custom → Your own equations: $2*m*g = I*l*B$","Set m, l, B to given with empty boxes and I to ?. The result is the answer formula."],
  checks: [{kind: "own",eq: "2*m*g = I*l*B",g: {m: 0.1,l: 0.2,B: 0.5},t: "I",unit: "",si: "1",want: 19.64}] });
S("Dec 2024", 25, { app: "part", answer: "D,G",
  read: [["electron sent up, then bends right", "F = −e·v × B must point right when v is up"], ["“spiral” inward", "the radius r = mv/(eB) shrinks"]],
  inApp: ["Vectors & Fields → Force & Torque Direction → F = qv × B, − charge. v up (↑): try the B directions; into the page (⊗) gives F to the right, the way the path bends (D)."],
  hand: ["The spiral winds inwards: r = mv/(eB) shrinks, so B grows with time (G)."],
  checks: [{ kind: "vec", op: "cross", a: "+y", b: "-z", q: -1, want: "+x" }] });
S("Dec 2024", 26, { app: "part", answer: "C,E,G",
  read: [["“current reflects the instant emf”", "I ∝ emf = −dΦ/dt, i.e. the slope of B(t)"], ["B positive out of the screen", "decreasing B → induced field out (anticlockwise); increasing B → induced field into (clockwise)"]],
  inApp: ["Vectors & Fields → Induced Current. Loop in the page, external B out of the page (⊙).", "Time B, B falling: flux decreasing → counter-clockwise (E). Time C, B rising: flux increasing → clockwise (G)."],
  hand: ["Time A is the top of the peak: the slope of B(t) is 0, so no emf and no current (C)."],
  checks: [{ kind: "vec", op: "lenz", n: "+z", B: "+z", inc: false, want: "counter-clockwise" }, { kind: "vec", op: "lenz", n: "+z", B: "+z", inc: true, want: "clockwise" }] });
