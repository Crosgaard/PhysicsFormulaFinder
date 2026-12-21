// Dec 2025 (10060 Physics PF, 22 Dec 2025)
S("Dec 2025", 2, { app: "full", answer: "E",
  read: [["“starts from rest … 1.00 m/s² for 1.00 s. Then … 0.500 m/s² for 1.00 s”", "two phases, each with constant acceleration; the end speed of phase 1 is the start speed of phase 2"]],
  inApp: ["Setups & Motion → Several phases, one object → 2 phases.", "v₀ = 0; given a₁ = 1, t₁ = 1, a₂ = 0.5, t₂ = 1.", "Read the total distance X = 1.75 m."],
  hand: ["Phase 1: x₁ = ½·1·1² = 0.5 m, v₁ = 1·1 = 1 m/s.", "Phase 2: x₂ = 1·1 + ½·0.5·1² = 1.25 m.", "X = 0.5 + 1.25 = 1.75 m."],
  checks: [{ kind: "setup", id: "phases:2", g: { a1: 1, t1: 1, a2: 0.5, t2: 1 }, z: ["v0"], t: "X", unit: "m", want: 1.75 }] });
S("Dec 2025", 3, { app: "none", answer: "F",
  read: [["“average acceleration in the time interval”", "a_avg = Δv/Δt, so it points the same way as Δv = v⃗₂ − v⃗₁"], ["figure: v⃗₁ points along +x, v⃗₂ along −y", "Δv = v⃗₂ − v⃗₁ has a −x part (from −v⃗₁) and a −y part (from v⃗₂)"]],
  hand: ["Δv = (0, −v₂) − (v₁, 0) = (−v₁, −v₂): down and to the left.", "With equal-length arrows that is 45° down-left: direction F."] });
S("Dec 2025", 4, { app: "full", answer: "C",
  read: [["“R = ρl/A”", "only multiplication and division"], ["“uncertainties are independent”", "add the relative uncertainties in quadrature"]],
  inApp: ["Uncertainty → Independent. Formula rho*l/A, uncertainties 1 %, 2 %, 2 % (any values).", "Relative uncertainty of the result: 3 %."],
  hand: ["δR/R = √(1² + 2² + 2²) % = √9 % = 3 %."],
  checks: [{ kind: "unc", f: "rho*l/A", inputs: { rho: { value: 1, rel: 0.01 }, l: { value: 1, rel: 0.02 }, A: { value: 1, rel: 0.02 } }, out: "rel", unit: "%", want: 3 }] });
S("Dec 2025", 5, { app: "part", answer: "A,C,E",
  read: [["“A reliable instrument, A”", "A is the reference: its mean is the true value and its spread is small"], ["systematic vs random", "systematic = the mean is off from A's mean; random = the spread (standard deviation) is larger than A's"]],
  inApp: ["Uncertainty → Series: paste each data series and read mean and standard deviation.", "A: mean 1.12, s = 0.084. B: mean 1.23, s = 0.62. C: mean 1.10, s = 0.67."],
  hand: ["Random: B and C both scatter far more than A (s ≈ 0.6 vs 0.08), so E is correct and F is wrong.", "Systematic: B's mean (1.23) is further from 1.12 than C's (1.10) is, so the key counts B as having the systematic error (A, C). Note that with only 5 points and s = 0.62 this offset is not statistically clear; the key still gives A + C + E."],
  checks: [{ kind: "stats", series: "1.1 1.2 1.1 1.2 1.0", out: "mean", unit: "", want: 1.12 }, { kind: "stats", series: "1.1 1.2 1.1 1.2 1.0", out: "sd", unit: "", want: 0.0837 },
    { kind: "stats", series: "1.8 0.73 0.42 1.5 1.7", out: "mean", unit: "", want: 1.23 }, { kind: "stats", series: "1.8 0.73 0.42 1.5 1.7", out: "sd", unit: "", want: 0.617 },
    { kind: "stats", series: "1.05 2.2 0.40 1.25 0.60 0.50 1.7", out: "mean", unit: "", want: 1.10 }, { kind: "stats", series: "1.05 2.2 0.40 1.25 0.60 0.50 1.7", out: "sd", unit: "", want: 0.670 }] });
S("Dec 2025", 6, { app: "none", answer: "B,E,G,H",
  read: [["“rough, sloping surface”", "there is a normal force and a friction force"], ["“accelerates down the incline”", "it slides down, so kinetic friction points UP along the slope"], ["“pulled with a horizontal force F⃗”", "F⃗ itself (arrow G, horizontal to the left as in the figure)"]],
  hand: ["Weight: straight down (E).", "Normal force: perpendicular to the slope, which rises to the right, so up and slightly left (H).", "Friction: along the slope, opposite the motion, so up the slope (B).", "Applied force: horizontal (G). Nothing else touches the box."] });
S("Dec 2025", 7, { app: "full", answer: "B",
  read: [["“stationary … 2 engines, each 200 kN … ignoring all other forces”", "net force 400 kN, constant, so constant acceleration from rest"], ["“speed of 280 km/h to take off”", "the end speed; the runway length is the distance needed to reach it"]],
  inApp: ["Formula Finder. Situation: “Starts from rest”.", "Given m = 242 t, F_net = 400 kN, v = 280 km/h. Find Δx.", "Chain: a = F_net/m, then v² = v₀² + 2aΔx → Δx ≈ 1830 m."],
  hand: ["a = 400 000 / 242 000 = 1.65 m/s².", "Δx = v²/(2a) = 77.8² / 3.31 ≈ 1830 m."],
  checks: [{ kind: "finder", g: { m: 242000, Fnet: 400000, v: 280 / 3.6 }, c: ["from_rest", "const_acc"], t: "dx", unit: "m", want: 1830 }] });
S("Dec 2025", 8, { app: "full", answer: "A",
  read: [["“stops pedaling … rolls up a hill”", "the only forces doing work are gravity and the wind: an energy problem"], ["“45.0 km/h … 30.0 km/h … difference in altitude 5.00 m”", "start and end speed and height: K and U at both ends"], ["“work the wind has done”", "that is the non-conservative work W_nc in K_i + U_i + W_nc = K_f + U_f"]],
  inApp: ["Formula Finder. Situation: “Potential energy: gravity near Earth only (mgh)”.", "Given m = 70 kg, v₀ = 45 km/h, v = 30 km/h, Δy = 5 m. Find W_nc.", "W_nc ≈ +399 J (positive: the tailwind pushes)."],
  hand: ["ΔK = ½·70·(8.33² − 12.5²) = −3038 J. ΔU = 70·9.82·5 = 3437 J.", "W_wind = ΔK + ΔU = 399 J."],
  checks: [{ kind: "finder", g: { m: 70, v0: 12.5, v: 30 / 3.6, dy: 5 }, c: ["pe_gravity", "no_rotation"], t: "Wnc", unit: "J", want: 399 }] });
S("Dec 2025", 9, { app: "none", answer: "B,D,E,H",
  read: [["“largest torque”", "τ = r × F: only the part of a force perpendicular to the radius turns the disk; a force through the centre or along a radius gives 0"]],
  hand: ["Each tangential force at the rim gives RF. Both forces in a pair must turn the same way to add to 2RF.", "B: up on the left and down on the right both turn clockwise: 2RF.", "D: √2F at the top, at 45°, has a horizontal part F (tangential) → RF, plus F down on the right → RF: 2RF.", "E: F right at the top and F left at the bottom both turn clockwise: 2RF.", "H: F right at the top and F down on the right: 2RF.", "A, F, G: one force points through the centre (0), so only RF. C: the two forces cancel."] });
S("Dec 2025", 10, { app: "full", answer: "C",
  read: [["“freeze 1.00 liter of water from 20.0 °C”", "first cool to 0 °C (mcΔT), then freeze (mL_f)"], ["“refrigerator … P = 150 W, K_R = 2.50”", "K_R = Q_C/W, so the heat removed per second is K_R·P"]],
  inApp: ["Formula Finder. Situations: “Heating/cooling and melting/freezing”, the refrigerator one.", "Given P, K_R, c, L_f, density 1000 kg/m³, V = 1 L, T₁ = 20 °C, T₂ = 0 °C. Find t ≈ 1114 s = 18.6 min."],
  hand: ["Q = 1·4186·20 + 1·334 000 = 417 720 J.", "t = Q/(K_R·P) = 417 720/375 = 1114 s = 18.6 min."],
  checks: [{ kind: "finder", g: { P: 150, KR: 2.5, c: 4186, Lf: 334000, dens: 1000, Vs: 0.001, T1: 293.15, T2: 273.15 }, c: ["heat_and_melt", "fridge_sample"], t: "t", unit: "min", want: 18.6 }] });
S("Dec 2025", 11, { app: "full", answer: "C",
  read: [["“sealed bag … ideal gas”", "same amount of gas, so pV/T is constant"], ["the two states", "p₁ = 1.0 atm, V₁ = 250 mL, T₁ = 10 °C; V₂ = 350 mL, T₂ = 22 °C (use kelvin!)"]],
  inApp: ["Formula Finder. Given p₁, V₁, T₁, V₂, T₂ (units can be typed as printed). Find p₂ ≈ 0.74 atm."],
  hand: ["p₂ = p₁·(V₁/V₂)·(T₂/T₁) = 1.0·(250/350)·(295.15/283.15) = 0.74 atm."],
  checks: [{ kind: "finder", g: { p1: 101325, V1: 250e-6, T1: 283.15, V2: 350e-6, T2: 295.15 }, c: [], t: "p2", unit: "atm", want: 0.74 }] });
S("Dec 2025", 12, { app: "none", answer: "A,F,I",
  read: [["“identical containers … same temperature”", "same V and T: compare only n and the molar mass"], ["“5 moles H₂ … 10 moles O₂”", "H₂ is much lighter; B has twice the moles; both are diatomic"]],
  hand: ["v_rms = √(3RT/M): smaller M → faster, so v_rms,A > v_rms,B (A).", "p = nRT/V: n_A < n_B → p_A < p_B (F).", "E_int = (5/2)nRT for both (diatomic): n_A < n_B → E_int,A < E_int,B (I)."] });
S("Dec 2025", 13, { app: "full", answer: "A,E,I",
  read: [["“ideal gas”", "E_int depends only on T"], ["isobaric / isothermal / adiabatic expansion", "what happens to T in each"]],
  inApp: ["pV Cycle: open process with 2 states. Start A at any values, e.g. 100 kPa, 1 L, n = 1 mol; end state V = 2 L.", "Run it three times with the step isobaric, isothermal and adiabatic.", "Read ΔU: > 0 (A), = 0 (E), < 0 (I)."],
  hand: ["Why: E_int depends only on T. Isobaric expansion heats the gas, isothermal keeps T, adiabatic expansion pays the work out of E_int."],
  checks: [{ kind: "cycle", gas: "mono", n: 1, states: [{ p: 100000.0, V: 0.001 }, { V: 0.002 }], legs: ["isobaric"], labels: ["A", "B"], signs: { "A→B.dU": "+" } }, { kind: "cycle", gas: "mono", n: 1, states: [{ p: 100000.0, V: 0.001 }, { V: 0.002 }], legs: ["isothermal"], labels: ["A", "C"], signs: { "A→C.dU": "0" } }, { kind: "cycle", gas: "mono", n: 1, states: [{ p: 100000.0, V: 0.001 }, { V: 0.002 }], legs: ["adiabatic"], labels: ["A", "D"], signs: { "A→D.dU": "-" } }] });
S("Dec 2025", 14, { app: "none", answer: "A,C,E,F,G",
  read: [["“heat pump … supplied with W, receives Q_C, delivers Q_H”, all > 0", "energy conservation: Q_H = Q_C + W"]],
  hand: ["Q_H = Q_C + W with both positive, so Q_H > Q_C (A) and Q_H > W (C) always; B, D, H, I, J are impossible.", "Q_C and W can have any ratio, so Q_C > W, Q_C < W and Q_C = W can all happen (E, F, G)."] });
S("Dec 2025", 15, { app: "full", answer: "A,D,E,G",
  read: [["the pV figure: A bottom-left → B bottom-right → C top-right → D top-left", "a rectangle run counter-clockwise"]],
  inApp: ["pV Cycle: closed cycle with 4 states. Numbers that give the sketched rectangle: A 100 kPa, 1 L; B 100 kPa, 3 L; C 200 kPa, 3 L; D 200 kPa, 1 L; n = 1 mol.", "Steps: isobaric, isochoric, isobaric, isochoric.", "Read: total ΔU = 0 (A); total Q and W are not 0 (B, C false); W_AB > 0 (D); Q_BC > 0 (E); ΔS_DA < 0 (F false); total W < 0, so work is done on the gas: a refrigerator (G), not an engine."],
  hand: ["Why: a closed loop returns to the same state, so ΔU = 0; run counter-clockwise, the net work is done on the gas."],
  checks: [{ kind: "cycle", gas: "mono", n: 1, closed: true, states: [{ p: 100000.0, V: 0.001 }, { p: 100000.0, V: 0.003 }, { p: 200000.0, V: 0.003 }, { p: 200000.0, V: 0.001 }], legs: ["isobaric", "isochoric", "isobaric", "isochoric"], signs: { "total.dU": "0", "total.Q": "-", "total.W": "-", "A→B.W": "+", "B→C.Q": "+", "D→A.dS": "-" } }] });
S("Dec 2025", 16, { app: "full", answer: "B,H",
  read: [["“starts from rest and falls h = 20 cm in t = 0.65 s … constant electric field”", "constant force → constant acceleration from rest; h and t are enough"]],
  inApp: ["Formula Finder. Situation: “Starts from rest”.", "Given Δx = 20 cm, t = 0.65 s. Find a ≈ 0.95 m/s² and v ≈ 0.62 m/s."],
  hand: ["h = ½at² → a = 2·0.20/0.65² = 0.95 m/s².", "v = at = 0.62 m/s."],
  checks: [{ kind: "finder", g: { dx: 0.2, t: 0.65 }, c: ["from_rest", "const_acc"], t: "a", unit: "m/s²", want: 0.95 }, { kind: "finder", g: { dx: 0.2, t: 0.65 }, c: ["from_rest", "const_acc"], t: "v", unit: "m/s", want: 0.62 }] });
S("Dec 2025", 17, { app: "none", answer: "B",
  read: [["a = 0.95 m/s² (previous question), far below g", "something pushes the ball up: the electric force is upward"], ["“q = 0.13 mC”", "positive charge: the force is along E⃗"]],
  hand: ["F_E = qE⃗ points up and q > 0, so E⃗ points up (B)."] });
S("Dec 2025", 18, { app: "full", answer: "C",
  read: [["ball falling with a < g", "Newton 2 downward: mg − qE = ma"]],
  inApp: ["Setups & Motion → Custom → Your own equations: $q*E = m*(g - a);  d = 1/2*a*t^2$", "Give q = 0.13·10⁻³, m = 0.053, d = 0.20, t = 0.65. Find E."],
  hand: ["The fall from rest gives a (d = ½at²). Newton's 2nd law with the upward electric force: mg − qE = ma.", "E ≈ 3.6·10³ V/m = 3.6 kV/m (C)."],
  checks: [{ kind: "own", eq: "q*E = m*(g - a);  d = 1/2*a*t^2", g: { q: 0.00013, m: 0.053, d: 0.2, t: 0.65 }, t: "E", unit: "N/C", want: 3618 }, { kind: "calc", f: "0.053*(9.82-2*0.2/0.65**2)/0.13e-3/1000", unit: "kV/m", want: 3.6 }] });
S("Dec 2025", 19, { app: "full", answer: "C,D,F",
  read: [["figure: +q at the top, −q at the two lower corners, point in the centre", "all three are the same distance r from the centre"]],
  inApp: ["Vectors & Fields → Superposition. Charges (r = 1 m, q = 1 nC, any size): +q at (0, 1), −q at (−0.866, −0.5), −q at (0.866, −0.5). P = (0, 0).", "Read: V < 0 (A false); E is not 0 (B false) and points at 270°, down (C).", "Test charge q₀ = −1 nC: the force points at 90°, up (F). Its potential energy q₀V > 0 means work W > 0 to bring it there (D)."],
  hand: ["Why: the two −q pull E down-left and down-right, +q pushes it down; the sideways parts cancel."],
  checks: [{ kind: "vec", op: "sup", src: [["charge", 0, 1, 1e-09], ["charge", -0.866025, -0.5, -1e-09], ["charge", 0.866025, -0.5, -1e-09]], P: [0, 0], out: "Eangle", unit: "°", want: 270 }, { kind: "vec", op: "sup", src: [["charge", 0, 1, 1e-09], ["charge", -0.866025, -0.5, -1e-09], ["charge", 0.866025, -0.5, -1e-09]], P: [0, 0], out: "Vsign", want: "-" }, { kind: "vec", op: "sup", src: [["charge", 0, 1, 1e-09], ["charge", -0.866025, -0.5, -1e-09], ["charge", 0.866025, -0.5, -1e-09]], P: [0, 0], q0: -1e-09, out: "Fangle", unit: "°", want: 90 }] });
S("Dec 2025", 20, { app: "none", answer: "D",
  read: [["figure: wire 1 (left, 7 A up), wire 2 (right, 13 A up), wire 3 (top, 5 A right), wire 4 (bottom, unknown)", "all at the same distance from x, so B ∝ I and only directions matter"]],
  hand: ["Right-hand rule at x: wire 1 → into the page (7), wire 2 → out (13), wire 3 → into (5). Net: 13 − 7 − 5 = 1 unit out of the page.", "Wire 4 must give 1 unit into the page at a point above it: current to the left. 1 A left (D)."] });
S("Dec 2025", 21, { app: "full", answer: "A,D",
  read: [["“B⃗₁ into the plane”, path bends left in the lower square", "F = qv⃗ × B⃗ points left there"], ["the path turns the other way in the upper square", "B⃗₂ has the opposite direction of B⃗₁"]],
  inApp: ["Vectors & Fields → Force & Torque Direction → F = qv × B, + charge. v up (↑), B into the page (⊗): F points left, the way the path bends, so the charge is positive (A).", "In the upper square the path bends right. With v up and + charge, B out of the page (⊙) gives F to the right (D)."],
  hand: ["Why: the force from B is always sideways to v; the bend shows which way it points."],
  checks: [{ kind: "vec", op: "cross", a: "+y", b: "-z", q: 1, want: "-x" }, { kind: "vec", op: "cross", a: "+y", b: "+z", q: 1, want: "+x" }] });
S("Dec 2025", 22, { app: "none", answer: "C",
  read: [["circular motion in a B-field", "qvB = mv²/r → r = mv/(|q|B): a stronger field bends more tightly"]],
  hand: ["Same particle, same speed (B does no work). The curve in the B₂ square is much tighter (smaller r) than in B₁, so |B⃗₁| < |B⃗₂| (C)."] });
S("Dec 2025", 23, { app: "part", answer: "B,D",
  read: [["“B into the plane … increases with time”", "flux into the page grows; Lenz: the induced current opposes it"], ["emf = dΦ/dt = a²·dB/dt", "emf depends on the area, not on R"]],
  inApp: ["Vectors & Fields → Induced Current. Loop in the page, external B into the page (⊗), flux increasing: counter-clockwise (B)."],
  hand: ["emf = a²·dB/dt: doubling a gives 4× the area, so 4× the emf (D). R changes the current, not the emf (E, F false)."],
  checks: [{ kind: "vec", op: "lenz", n: "+z", B: "-z", inc: true, want: "counter-clockwise" }] });
S("Dec 2025", 24, { app: "full", answer: "C",
  read: [["“B(t) = (0.21 T)·(2 + ωt), ω = 6.0 s⁻¹”", "B grows linearly: dB/dt = 0.21·6.0 = 1.26 T/s, the same at every t"], ["“side 10.0 cm … R = 35.0 mΩ”", "emf = a²·dB/dt, then Ohm: I = emf/R"]],
  inApp: ["Formula Finder. Situations: “Square loop”, “Uniform magnetic field over the loop”, “Single loop (N = 1)”.", "Given side 10 cm, ΔB = 1.26 T, Δt = 1 s, R = 35 mΩ, and angle θ = 0 (B is perpendicular to the loop, along its normal).", "Find the current I ≈ 360 mA.", "Or straight from B(t): Setups & Motion → Your own equations: $B = 0.21*(2 + omega*t);  emf = sq^2*d(B, t);  Icur = emf/Rres$. Give ω = 6, sq = 0.1, Rres = 0.035 and any t. Find I = 0.36 A."],
  hand: ["emf = 0.10²·1.26 = 0.0126 V.", "I = 0.0126/0.035 = 0.36 A = 360 mA."],
  checks: [{ kind: "finder", g: { sq: 0.1, dB: 1.26, t: 1, Rres: 0.035, thn: 0 }, c: ["square_loop", "uniform_B", "single_loop"], t: "Icur", unit: "mA", want: 360 }, { kind: "own", eq: "B = 0.21*(2 + omega*t);  emf = sq^2*d(B, t);  Icur = emf/Rres", g: { omega: 6, sq: 0.1, Rres: 0.035, t: 1 }, t: "Icur", unit: "mA", si: "A", want: 360 }] });
