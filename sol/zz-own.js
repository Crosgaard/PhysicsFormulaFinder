// Solutions that Setups & Motion → Your own equations can now solve (2026-12-20).
// Loaded after the per-exam files; each call replaces the app route, hand steps and checks of one entry.
(function () {
  const G = typeof window !== "undefined" ? window : globalThis;
  const OWN = "Setups & Motion → Custom → Your own equations: ";
  const set = (key, app, eq, given, find, hand, check) => {
    const e = G.EXAM_SOL[key]; if (!e) return;
    e.app = app;
    e.inApp = [OWN + "$" + eq + "$", "Give " + given + ". Find " + find + "."];
    e.hand = hand;
    e.checks = [Object.assign({ kind: "own", eq }, check)].concat((e.checks || []).filter((c) => c.kind === "calc"));
  };
  set("Aug 2017 (10022)|5", "full", "Qv = pi*r^2*v;  g*h = 1/2*v^2", "Qv = 3.2·10⁻⁴ (inflow), r = 0.005 (hole)", "h",
    ["At equilibrium the outflow equals the inflow: Q = A·v. Torricelli (energy per kg): gh = ½v².", "h = 0.84 m (A)."],
    { g: { Qv: 3.2e-4, r: 0.005 }, t: "h", unit: "", si: "1", want: 0.84 });
  set("May 2017 (10022)|3", "full", "G*Mp/Rp^2 = 2*d/t^2", "Mp = 1.07·10²⁴, d = 1.80, t = 0.87", "Rp",
    ["The drop from rest gives the surface gravity: d = ½gt², so g = 2d/t². Newton's gravitation gives g = GM/R². Set them equal.", "R = 3.87·10⁶ m (B)."],
    { g: { Mp: 1.07e24, d: 1.8, t: 0.87 }, t: "Rp", unit: "", si: "1", want: 3870000 });
  set("May 2017 (10022)|4", "part", "F*cos(th) = muk*(m*g - F*sin(th)) + (nb - 1)*muk*m*g", "F = 105, θ = 30°, μk = 0.1, m = 20", "nb",
    ["The pull's horizontal part must cover the friction on every box. Box 1 is lifted a bit by the pull (N = mg − F sin θ); the others have N = mg.", "nb = 4.9: a 5th box would need more than the pull gives, so round down: 4 boxes (D)."],
    { g: { F: 105, th: Math.PI / 6, muk: 0.1, m: 20 }, t: "nb", unit: "", si: "1", want: 4.9 });
  set("May 2017 (10022)|5", "full", "Ft*cos(th) = m*g", "Ft = 2.4 (string tension), m = 0.1", "θ",
    ["Vertically nothing accelerates, so the tension's vertical part carries the weight: T cos A = mg.", "A = 66° (C). Check with the speed: sin²A = mv²/(TL) = 0.84 gives 66° too."],
    { g: { Ft: 2.4, m: 0.1 }, t: "th", unit: "°", si: "rad", want: 66 });
  set("May 2017 (10022)|10", "full", "m2*v*rc = (1/2*m1*rc^2 + m2*rc^2)*omega", "m1 = 1000, m2 = 0.01, rc = 0.05, ω = 0.12", "v",
    ["The collision is quick, so angular momentum about the axle is conserved: bullet m₂vR before, (½m₁R² + m₂R²)ω₀ after.", "v = 300 m/s (B)."],
    { g: { m1: 1000, m2: 0.01, rc: 0.05, omega: 0.12 }, t: "v", unit: "m/s", want: 300 });
  set("May 2017 (10022)|11", "full", "1/2*(1/2*m1*rc^2 + m2*rc^2)*omega^2 = m2*g*rc*(1 - cos(th))", "m1 = 1000, m2 = 0.01, rc = 0.05, ω = 0.12", "θ",
    ["After the collision only gravity on the bullet does work: rotational energy ½Iω₀² turns into the bullet's height gain R(1 − cos θ). The cylinder's centre doesn't move.", "θ = 147° (C)."],
    { g: { m1: 1000, m2: 0.01, rc: 0.05, omega: 0.12 }, t: "th", unit: "°", si: "rad", want: 147 });
  set("May 2017 (10022)|13", "full", "P = (Th - Tc)/(L1/(k1*Ar) + L2/(k2*Ar));  P*t = m*Lv", "Th = 298.15 K, Tc = 77 K, L1 = 0.40, L2 = 0.50, k1 = 386, k2 = 220, Ar = 5·10⁻⁴, t = 60, Lv = 2·10⁵", "m",
    ["The two pieces are in series, so their thermal resistances L/(kA) add, like resistors. The heat that arrives boils off nitrogen: Q = mL_v.", "m = 0.010 kg = 10 g (D)."],
    { g: { Th: 298.15, Tc: 77, L1: 0.4, L2: 0.5, k1: 386, k2: 220, Ar: 5e-4, t: 60, Lv: 2e5 }, t: "m", unit: "kg", want: 0.01 });
  set("Jun 2024|14", "full", "m*v^2/rc = sig*pi*dia^2/4", "m = 50, v = 100, rc = 1.0, σ = 1600 MPa", "dia",
    ["The fiber supplies the centripetal force mv²/R, and that force divided by the cross-section πd²/4 may at most be σ_max.", "d = 0.020 m = 2.0 cm (A)."],
    { g: { m: 50, v: 100, rc: 1, sig: 1600e6 }, t: "dia", unit: "", si: "1", want: 0.02 });
  set("Dec 2024|13", "full", "ratio = (QC/Wc)/(Tc/(Th - Tc))", "Q_C = 192, W = 60, T_C = −18 °C, T_H = 23 °C", "ratio",
    ["Actual COP K = Q_C/W; Carnot COP K_C = T_C/(T_H − T_C) in kelvin. \"Compared to a Carnot refrigerator\" is the ratio.", "0.51 = 51 % (G)."],
    { g: { QC: 192, Wc: 60, Tc: 255.15, Th: 296.15 }, t: "ratio", unit: "", si: "1", want: 0.514 });
  set("Dec 2024|23", "full", "e*U = 1/2*mp*v^2;  v*B = sigc/eps0", "U = 200, mp = 1.67·10⁻²⁷, σ = 1.00·10⁻⁶", "B",
    ["Accelerating from rest: eΔV = ½mv². A straight path means the electric and magnetic forces cancel: qE = qvB, with E = σ/ε₀ between two oppositely charged planes.", "B = 0.577 T (D)."],
    { g: { U: 200, mp: 1.67e-27, sigc: 1e-6 }, t: "B", unit: "T", want: 0.577 });
  set("Jun 2025|9", "full", "muk*g = v0/t", "v0 = 2, t = 19", "μk",
    ["Friction is the only horizontal force, so it gives the deceleration: μk·mg = m·a, and a = v₀/t when it stops after t.", "μk ≈ 0.011 ≈ 0.01 (A)."],
    { g: { v0: 2, t: 19 }, t: "muk", unit: "", want: 0.0107 });
  set("Jun 2025|10", "full", "1/2*m*v0^2 = 1/2*m*v^2 + m*g*rs;  Ft = m*v^2/rs", "m = 1, v0 = 10, rs = 1", "Ft",
    ["Energy: the weight rises R when the string is horizontal. There the string is the only force toward the centre, so it alone gives mv²/R.", "T = 80.4 N (F)."],
    { g: { m: 1, v0: 10, rs: 1 }, t: "Ft", unit: "", si: "1", want: 80.4 });
  set("Dec 2025|18", "full", "q*E = m*(g - a);  d = 1/2*a*t^2", "q = 0.13·10⁻³, m = 0.053, d = 0.20, t = 0.65", "E",
    ["The fall from rest gives a (d = ½at²). Newton's 2nd law with the upward electric force: mg − qE = ma.", "E ≈ 3.6·10³ V/m = 3.6 kV/m (C)."],
    { g: { q: 0.13e-3, m: 0.053, d: 0.2, t: 0.65 }, t: "E", unit: "N/C", want: 3618 });
  set("Training 2025|9", "full", "m*g = 2*Ft;  Ft = muk*Mb*g", "m = 2, Mb = 10", "μk",
    ["Constant velocity: no net force anywhere. The hanging mass is held by two rope segments (2T = mg), and each box is pulled by T against friction μMg.", "μ = 0.10 (G)."],
    { g: { m: 2, Mb: 10 }, t: "muk", unit: "", want: 0.1 });
  set("Training 2025|11", "full", "m*g*d - m*g*d*sin(th) = 1/2*m*v^2 + 3/4*m*v^2", "m = 1, d = 0.1, θ = 30°", "v",
    ["Energy: the block falls d while the cylinder rises d·sin 30°. Gained: ½mv² (block) + ¾mv² (rolling solid cylinder: ½mv² + ½·½mr²·(v/r)²).", "v = 0.63 m/s (C). The radius cancels."],
    { g: { m: 1, d: 0.1, th: Math.PI / 6 }, t: "v", unit: "m/s", want: 0.63 });
  set("Training 2025|13", "full", "Fd*H = m*c*dT", "Fd = 1.4·10⁻⁴, H = 1000, m = 8.0·10⁻⁶, c = 4190", "ΔT",
    ["The air friction's work F·h becomes heat in the drop (assuming it all stays there): Q = mcΔT.", "ΔT = 4.2 K (F)."],
    { g: { Fd: 1.4e-4, H: 1000, m: 8e-6, c: 4190 }, t: "dT", unit: "K", want: 4.2 });
  set("Jun 2026|12", "full", "m*sqrt(2*g*h)*L/2 = (Mr*L^2/12 + m*(L/2)^2)*omega", "m = 2, h = 1.8, L = 4, Mr = 12", "ω",
    ["The ball falls from rest: v = √(2gh). The collision is quick, so angular momentum about the pivot is conserved: mv·L/2 before, (ML²/12 + m(L/2)²)ω after.", "ω = 0.991 rad/s (F)."],
    { g: { m: 2, h: 1.8, L: 4, Mr: 12 }, t: "omega", unit: "rad/s", want: 0.991 });
  // Training 2025 Q13 has its own setup now
  { const e = G.EXAM_SOL["Training 2025|13"]; if (e) {
    e.app = "full";
    e.inApp = ["Setups & Motion → Forces → Air drag → falling → heat produced.", "Give m = 8.0 mg, F_D = 1.4·10⁻⁴ N, h = 1.0 km, c = 4190. Find ΔT."];
    e.hand = ["The drag does work F_D·h on the way down, and that becomes heat in the drop (assuming it all stays there): $Fd*h = m*c*dT$.", "ΔT = 4.2 K (F)."];
    e.checks = [{ kind: "setup", id: "fall_heat", g: { m: 8e-6, Fd: 1.4e-4, h: 1000, c: 4190 }, t: "dT", unit: "K", si: "K", want: 4.2 }].concat(e.checks.filter((c) => c.kind === "calc"));
  } }
})();
