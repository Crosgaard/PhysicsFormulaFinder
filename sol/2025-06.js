// Jun 2025
S("Jun 2025", 2, { app: "full", answer: "A",
  read: [["“similar samples were measured at 20.1, 20.2, 20.5, 19.8 g”", "a series: its mean and standard deviation describe a normal sample"], ["“Can we assume the new sample (20.6 g) has the same mass”", "is 20.6 g within the normal scatter? Compare with the standard deviation"]],
  inApp: ["Uncertainty → Series: paste 20.1 20.2 20.5 19.8 → mean 20.15 g, s = 0.29 g.", "Standard score of 20.6 g: (20.6 − 20.15)/0.29 ≈ 1.6, i.e. within 2 standard deviations → consistent."],
  hand: ["|20.6 − 20.15| = 0.45 g ≈ 1.6 s < 2 s, so yes (A)."],
  checks: [{ kind: "stats", series: "20.1 20.2 20.5 19.8", out: "mean", unit: "g", want: 20.15 }, { kind: "stats", series: "20.1 20.2 20.5 19.8", out: "sd", unit: "g", want: 0.289 }, { kind: "calc", f: "(20.6-20.15)/0.2887", unit: "", want: 1.56 }] });
S("Jun 2025", 3, { app: "none", answer: "E",
  read: [["“T is proportional to k^α”", "a power law: ln T = α·ln k + const, a straight line in a log-log plot"]],
  hand: ["Python: alpha = np.polyfit(np.log(k), np.log(T), 1)[0].", "α = −0.50 (E)."],
  checks: [{ kind: "calc", f: "(()=>{const k=[1.2,1.5,2.2,2.4,3.4].map(Math.log),T=[2.56,2.29,1.89,1.81,1.52].map(Math.log);const mx=k.reduce((a,b)=>a+b)/5,my=T.reduce((a,b)=>a+b)/5;return k.reduce((s,x,i)=>s+(x-mx)*(T[i]-my),0)/k.reduce((s,x)=>s+(x-mx)**2,0)})()", unit: "", want: -0.50 }] });
S("Jun 2025", 4, { app: "full", answer: "I",
  read: [["“thrown vertically from the ground, 50 m/s … at the same time another ball is dropped from 100 m”", "two objects in free fall at once (a = −g for both); B starts at rest at 100 m"], ["“at what height do they meet”", "same position at the same time"]],
  inApp: ["Setups & Motion → Two objects → they meet.", "A: x₀ = 0, v₀ = 50, a = −9.82. B: x₀ = 100, v₀ = 0, a = −9.82.", "Read t = 2 s and the meeting position x ≈ 80.4 m."],
  hand: ["The gravity terms cancel in the difference: 50t = 100 → t = 2 s.", "Height: 50·2 − ½·9.82·2² = 80.4 m."],
  checks: [{ kind: "setup", id: "two:1", g: { v0A: 50, x0B: 100, aA: -9.82, aB: -9.82 }, z: ["x0A", "v0B"], t: "xA", unit: "m", want: 80.4 }] });
S("Jun 2025", 5, { app: "full", answer: "B",
  read: [["“with the water … time T”, “against … time 2T”, same distance","speed downstream v + v₀, upstream v − v₀, and distance = speed × time both ways"]],
  hand: ["(v + v₀)·T = (v − v₀)·2T → v + v₀ = 2v − 2v₀ → v = 3v₀ (B)."],
  inApp: ["Setups & Motion → Custom → Your own equations: $(v + v0)*T = (v - v0)*2*T$","Set v₀, T to given with empty boxes and v to ?. The result is the answer formula."],
  checks: [{kind: "own",eq: "(v + v0)*T = (v - v0)*2*T",g: {v0: 2,T: 1},t: "v",unit: "",si: "1",want: 6}] });
S("Jun 2025", 6, { app: "none", answer: "C",
  read: [["“constant horizontal speed … dives down … constant horizontal speed low”", "vertical velocity: 0, then downward, then 0 again"], ["a_y is the slope of v_y(t)", "speeding up downward = negative a_y; slowing the descent = positive a_y"]],
  hand: ["a_y = 0, then negative (starting the dive), then positive (stopping the dive), then 0: graph C."] });
S("Jun 2025", 7, { app: "full", answer: "C",
  read: [["“10000 rpm”", "angular velocity ω = 10000·2π/60 rad/s"], ["“centripetal acceleration … 8500 times g”", "a_c = 8500·g = ω²r"]],
  inApp: ["Formula Finder. Given ω = 10000 rpm (typed as rpm) and a_c = 8500·9.82 m/s². Find the radius r ≈ 7.6 cm."],
  hand: ["ω = 1047 rad/s; r = a_c/ω² = 83 470/1 096 623 = 0.076 m = 7.6 cm."],
  checks: [{ kind: "finder", g: { omega: 10000 * 2 * Math.PI / 60, ac: 8500 * 9.82 }, c: [], t: "Rc", unit: "cm", want: 7.6 }] });
S("Jun 2025", 8, { app: "full", answer: "D",
  read: [["“acceleration of the two blocks' common center of mass”", "Newton 2 for the whole system: only EXTERNAL forces count"], ["“smooth surface”", "no friction from the floor; friction between the blocks is internal"]],
  inApp: ["Formula Finder. Given F_net = 20 N, m = 2.0 kg (both blocks). Find a = 10 m/s²."],
  hand: ["a_cm = F/(2m) = 20/2.0 = 10 m/s². The friction values only matter for each block separately."],
  checks: [{ kind: "finder", g: { Fnet: 20, m: 2 }, c: [], t: "a", unit: "m/s²", want: 10 }] });
S("Jun 2025", 9, { app: "full", answer: "A",
  read: [["v(t) graph: after the push, v falls in a straight line from 2 m/s at t = 5 s to 0 at t = 24 s", "constant deceleration while it slides: only kinetic friction acts"], ["sliding on level ice", "μ_k·mg = m·a → μ_k = a/g"]],
  inApp: ["Setups & Motion → Custom → Your own equations: $muk*g = v0/t$", "Give v0 = 2, t = 19. Find μk.", "Or: Graphs → Graph Reader → v(t) velocity. Corners: 5 2, 24 0. The slope is a = −0.105 m/s²; μk = |a|/g."],
  hand: ["Friction is the only horizontal force, so it gives the deceleration: μk·mg = m·a, and a = v₀/t when it stops after t.", "μk ≈ 0.011 ≈ 0.01 (A)."],
  checks: [{ kind: "own", eq: "muk*g = v0/t", g: { v0: 2, t: 19 }, t: "muk", unit: "", want: 0.0107 }, { kind: "calc", f: "2/19/9.82", unit: "", want: 0.0107 }, { kind: "graph", gk: "vt", pts: "5 2\n24 0", out: "slope", abs: true, unit: "m/s²", want: 0.105 }] });
S("Jun 2025", 10, { app: "full", answer: "F",
  read: [["figure: R = 1.00 m, m = 1.00 kg, v = 10.0 m/s at the bottom", "energy is conserved on the way up (the string does no work)"], ["“string is horizontal”", "the weight is R higher; gravity is now vertical (tangential), so only the string gives the centripetal force: T = mv²/R"]],
  inApp: ["Setups & Motion → Custom → Your own equations: $1/2*m*v0^2 = 1/2*m*v^2 + m*g*rs;  Ft = m*v^2/rs$", "Give m = 1, v0 = 10, rs = 1. Find Ft."],
  hand: ["Energy: the weight rises R when the string is horizontal. There the string is the only force toward the centre, so it alone gives mv²/R.", "T = 80.4 N (F)."],
  checks: [{ kind: "own", eq: "1/2*m*v0^2 = 1/2*m*v^2 + m*g*rs;  Ft = m*v^2/rs", g: { m: 1, v0: 10, rs: 1 }, t: "Ft", unit: "", si: "1", want: 80.4 }, { kind: "calc", f: "1*(100-2*9.82*1)/1", unit: "N", want: 80.4 }] });
S("Jun 2025", 11, { app: "full", answer: "D",
  read: [["“released from rest … smooth table”", "total momentum is 0 before and stays 0 (no external horizontal force)"]],
  inApp: ["Formula Finder. Situations: “Momentum conserved”, both at rest before. Given m₁ = 2, m₂ = 6, v₂ after = 1 m/s. Find v₁ after = −3 m/s (speed 3 m/s, to the left)."],
  hand: ["0 = 2·v_A + 6·1 → v_A = −3 m/s."],
  checks: [{ kind: "finder", g: { m1: 2, m2: 6, v2f: 1 }, c: ["momentum_cons", "both_rest"], t: "v1f", unit: "m/s", want: -3 }] });
S("Jun 2025", 12, { app: "none", answer: "D",
  read: [["“disregard the velocities … before fusion”", "total momentum 0: the two products fly apart with equal and opposite momentum p"], ["“helium is 4 times the neutron mass”", "K = p²/(2m): same p, so K ∝ 1/m"]],
  hand: ["K_He/K_n = m_n/m_He = 1/4 → He gets 1/5 = 20 %, the neutron 80 % (D)."],
  checks: [{ kind: "calc", f: "100*1/(1+4)", unit: "%", want: 20 }] });
S("Jun 2025", 13, { app: "none", answer: "B,C,F,I",
  read: [["“released … without rotation … begins to slide”", "the contact point slides forward: kinetic friction, pointing backwards (left)"]],
  hand: ["Friction is the only horizontal force and points left: a < 0 (B), kinetic (F).", "Its torque about the centre spins the ball up in the rolling direction: angular acceleration positive in the figure's convention (C).", "It is still sliding, so v ≠ ±rω (I)."] });
S("Jun 2025", 14, { app: "full", answer: "G",
  read: [["“boil 2.3 L of water … from 15 °C”", "heat to 100 °C: Q = mcΔT with m = 2.3 kg (no evaporation asked)"], ["“stove that delivers 1.5 kW”", "t = Q/P"]],
  inApp: ["Formula Finder. Situations: “Heat from constant power”, no phase change. Given P = 1.5 kW, c = 4190, density 1000 kg/m³, V = 2.3 L, T₁ = 15 °C, T₂ = 100 °C. Find t ≈ 9.1 min."],
  hand: ["Q = 2.3·4190·85 = 819 000 J; t = 819 000/1500 = 546 s = 9.1 min."],
  checks: [{ kind: "finder", g: { P: 1500, c: 4190, dens: 1000, Vs: 0.0023, T1: 288.15, T2: 373.15 }, c: ["heat_from_power", "no_phase"], t: "t", unit: "min", want: 9.1 }] });
S("Jun 2025", 15, { app: "full", answer: "B",
  read: [["“steel … 50.2 W/(mK) … base 2.00 cm”, “hob 150 °C, water 25 °C”", "conduction through the base: P = kAΔT/d"], ["“10 cm diameter … same radius”", "A = π(0.05 m)²"]],
  inApp: ["Formula Finder. Situation: circular surface. Given k = 50.2, diameter 10 cm, thickness 2 cm, T_H = 150 °C, T_C = 25 °C. Find P_cond ≈ 2464 W."],
  hand: ["P = 50.2·π·0.05²·125/0.02 = 2464 W."],
  checks: [{ kind: "finder", g: { kc: 50.2, Ds: 0.1, dth: 0.02, Th: 423.15, Tc: 298.15 }, c: ["circular_surface"], t: "Pcond", unit: "W", want: 2464 }] });
S("Jun 2025", 16, { app: "full", answer: "B,C,F,H,I",
  read: [["figure: A (10, 30), B (10, 10), C (20, 10), D (20, 20); A→B→C→D→A", "the loop runs counter-clockwise"]],
  inApp: ["pV Cycle: closed cycle with 4 states, the figure's corners (V in L, p in kPa): A 10 L, 30 kPa; B 10 L, 10 kPa; C 20 L, 10 kPa; D 20 L, 20 kPa; n = 1 mol.", "Steps: A→B isochoric, B→C isobaric, C→D isochoric, D→A straight line.", "Read: total W < 0: a refrigerator (B); W_BC > 0 (C); W_DA < 0 (F); Q_AB < 0 (H); Q_CD > 0 (I)."],
  hand: ["Why: counter-clockwise in pV means net work on the gas; at constant V the heat follows the change in p (and so T)."],
  checks: [{ kind: "cycle", gas: "mono", n: 1, closed: true, states: [{ p: 30000.0, V: 0.01 }, { p: 10000.0, V: 0.01 }, { p: 10000.0, V: 0.02 }, { p: 20000.0, V: 0.02 }], legs: ["isochoric", "isobaric", "isochoric", "linear"], signs: { "total.W": "-", "B→C.W": "+", "D→A.W": "-", "A→B.Q": "-", "C→D.Q": "+" } }] });
S("Jun 2025", 17, { app: "full", answer: "G",
  read: [["“T_B = 45.0 °C”, figure: p_B·V_B = 10·10, p_D·V_D = 20·20", "same gas: pV/T constant, so T ∝ pV"]],
  inApp: ["Formula Finder. Given p₁ = 10, V₁ = 10, T₁ = 45 °C, p₂ = 20, V₂ = 20 (any units, the same for both). Find T₂ ≈ 1273 K = 999 °C."],
  hand: ["T_D = T_B·(400/100) = 4·318.15 K = 1273 K = 999 °C."],
  checks: [{ kind: "finder", g: { p1: 10, V1: 10, T1: 318.15, p2: 20, V2: 20 }, c: [], t: "T2", unit: "°C", want: 999, si: "K" }] });
S("Jun 2025", 18, { app: "full", answer: "E",
  read: [["“adiabatic … γ = 1.40 … volume 10.0 % smaller”", "TV^(γ−1) is constant: T₂ = T₁(V₁/V₂)^(γ−1)"], ["“20.0 °C”", "T₁ = 293.15 K (must be kelvin)"]],
  inApp: ["Formula Finder. Situation: “Adiabatic”. Given T₁ = 20 °C, V₁ = 1, V₂ = 0.9, γ = 1.40. Find T₂ ≈ 32.6 °C."],
  hand: ["T₂ = 293.15·(1/0.9)^0.4 = 305.8 K = 32.6 °C."],
  checks: [{ kind: "finder", g: { T1: 293.15, V1: 1, V2: 0.9, gamma: 1.4 }, c: ["adiabatic"], t: "T2", unit: "°C", want: 32.6, si: "K" }] });
S("Jun 2025", 19, { app: "full", answer: "B,H",
  read: [["the schematic: heat Q_h in from the hot reservoir, work W out", "a heat engine"], ["“T_h = 500 K, T_c = 300 K”", "maximum (Carnot) efficiency 1 − T_c/T_h"], ["“Q_h = 100 kJ, W = 20 kJ”", "energy balance: |Q_c| = Q_h − W"]],
  inApp: ["Formula Finder. Given T_H = 500 K, T_C = 300 K → Carnot efficiency 0.4. Given Q_H = 100 kJ, W = 20 kJ → Q_C = 80 kJ."],
  hand: ["e_max = 1 − 300/500 = 0.4 (B).", "|Q_c| = 100 − 20 = 80 kJ (H)."],
  checks: [{ kind: "finder", g: { Th: 500, Tc: 300 }, c: [], t: "etaC", unit: "", want: 0.4 }, { kind: "calc", f: "100-20", unit: "kJ", want: 80 }] });
S("Jun 2025", 20, { app: "part", answer: "A",
  read: [["“floor … charge density 5.0 µC/m² … as if infinite”", "uniform field E = σ/(2ε₀) pointing up (positive sheet)"], ["“m = 50 g, q = 1.0 µC … halfway up h = 2.5 m … released from rest”", "net force = mg down − qE up, constant; it falls 1.25 m if mg > qE"]],
  inApp: ["Formula Finder. Situation: infinite plane. Given σ = 5.0 µC/m² → E ≈ 2.82·10⁵ N/C."],
  hand: ["qE = 10⁻⁶·2.82·10⁵ = 0.282 N up; mg = 0.05·9.8 = 0.49 N down: it falls.", "K = (0.49 − 0.282)·1.25 = 0.26 J (A)."],
  checks: [{ kind: "finder", g: { sigc: 5e-6 }, c: ["e_plane"], t: "E", unit: "N/C", want: 2.82e5 }, { kind: "calc", f: "(0.05*9.8-1e-6*5e-6/(2*8.854e-12))*1.25", unit: "J", want: 0.26 }] });
S("Jun 2025", 21, { app: "full", answer: "E,F,G",
  read: [["figure: +e below-left of the electron, “?” above-left, both at 45°", "each force acts along the line to that particle"], ["“either a proton, neutron or electron”", "three cases to add up"]],
  inApp: ["Vectors & Fields → Superposition. Put the electron at P = (0, 0) with test charge q₀ = −1.602e-19 C. The proton +e is at (−1, −1); the unknown particle at (−1, 1).", "Neutron (leave it out): the force points at 225°, down-left (F). Proton (+1.602e-19 at (−1, 1)): 180°, left (G). Electron (−1.602e-19): 270°, down (E)."],
  hand: ["Why: the electron is pulled towards a proton and pushed away from an electron; a neutron does nothing."],
  checks: [{ kind: "vec", op: "sup", src: [["charge", -1, -1, 1.602e-19]], P: [0, 0], q0: -1.602e-19, out: "Fangle", unit: "°", want: 225 }, { kind: "vec", op: "sup", src: [["charge", -1, -1, 1.602e-19], ["charge", -1, 1, 1.602e-19]], P: [0, 0], q0: -1.602e-19, out: "Fangle", unit: "°", want: 180 }, { kind: "vec", op: "sup", src: [["charge", -1, -1, 1.602e-19], ["charge", -1, 1, -1.602e-19]], P: [0, 0], q0: -1.602e-19, out: "Fangle", unit: "°", want: 270 }] });
S("Jun 2025", 22, { app: "none", answer: "A,E,G,I",
  read: [["“positively charged particle at rest at P … then moves along the dotted line” (to the right)", "a positive charge accelerates along E⃗: the field points right"], ["density of field lines", "|E| is larger where the lines are closer together"]],
  hand: ["Field to the right (A).", "A and B are in the same, evenly spaced region: E(A) = E(B) (E).", "The lines are closer at D than at C: E(C) < E(D) (G).", "V falls along the field, and C is to the left of D: V(C) > V(D) (I)."] });
S("Jun 2025", 23, { app: "full", answer: "D",
  read: [["“electron … opposite to the direction of the current”", "a negative charge moving backwards is a (conventional) current in the SAME direction as the wire's"]],
  inApp: ["Vectors & Fields → Field Around a Wire: current up (↑), point on the right (→) side: B points into the page (⊗).", "Force & Torque Direction → F = qv × B, − charge: v down (↓, against the current), B ⊗: F points left, towards the wire (D)."],
  hand: ["Why: an electron moving against the current is a current in the same direction, and parallel currents attract."],
  checks: [{ kind: "vec", op: "wire", I: "+y", P: "+x", want: "-z" }, { kind: "vec", op: "cross", a: "-y", b: "-z", q: -1, want: "-x" }] });
S("Jun 2025", 24, { app: "none", answer: "B,E,H",
  read: [["“field is zero to begin with … positive = counter-clockwise”", "Lenz: the induced current opposes the change of flux"], ["graph: a big positive pulse, then a smaller negative dip, then 0", "first the flux changes one way, then the other, then it is constant"]],
  hand: ["Counter-clockwise current makes a field out of the page, so during the pulse the field INTO the page is growing; it ends up into the page and constant (B).", "At the dip the current is clockwise (field into the page), opposing a decrease: the field still points into the page (E) and is getting weaker (H)."] });
S("Jun 2025", 25, { app: "none", answer: "B,D",
  read: [["“counter-clockwise current … B out of the plane, grows with y”", "forces on the top and bottom sides do not cancel"], ["“released from rest … fall downwards”", "it moves into weaker field: the outward flux decreases"]],
  hand: ["F = IL⃗ × B⃗: the top side (current to the left) is pushed up, the bottom side down. The top is in the stronger field, so the net magnetic force is up: a < g (B).", "Falling lowers the outward flux; Lenz makes an induced current that adds outward field, i.e. counter-clockwise, the same way as the current: the current increases (D)."] });
