// Jun 2026 (test exam, 3 June 2026)
S("Jun 2026", 2, { app: "full", answer: "F",
  read: [["“bicycle … constant velocity 6.00 m/s”", "x_bike = 6t"], ["“motorcycle … constant acceleration 0.500 m/s² … starts from rest”, “same position at t = 0”", "x_moto = ½·0.5·t²; both start at x = 0"], ["“at what time … same position”", "set the two positions equal"]],
  inApp: ["Setups & Motion → Two objects (meet / overtake) → they meet.", "A (bike): x₀ = 0, v₀ = 6, a = 0. B (motorcycle): x₀ = 0, v₀ = 0, a = 0.5.", "Read t = 24 s (t = 0 is the other root)."],
  hand: ["6t = ¼t² → t = 24 s."],
  checks: [{ kind: "setup", id: "two:1", g: { v0A: 6, aB: 0.5 }, z: ["x0A", "x0B", "aA", "v0B"], t: "t", unit: "s", want: 24 }] });
S("Jun 2026", 3, { app: "full", answer: "C,E",
  read: [["“launched with a vertical speed 20.0 m/s”", "free fall from then on: a = −g"], ["“the speed 10.0 m/s” (speed, not velocity)", "two times: v = +10 on the way up and v = −10 on the way down"]],
  inApp: ["Formula Finder. No situation needed (constant acceleration is the default). Given v₀ = 20 m/s, a = −9.82 m/s², and v = 10 m/s, find t ≈ 1.02 s.", "Change v to −10 m/s: t ≈ 3.05 s."],
  hand: ["t = (v₀ − v)/g: (20 − 10)/9.82 = 1.02 s and (20 + 10)/9.82 = 3.05 s."],
  checks: [{ kind: "finder", g: { v0: 20, a: -9.82, v: 10 }, c: ["const_acc"], t: "t", unit: "s", want: 1.02 }, { kind: "finder", g: { v0: 20, a: -9.82, v: -10 }, c: ["const_acc"], t: "t", unit: "s", want: 3.05 }] });
S("Jun 2026", 4, { app: "full", answer: "D",
  read: [["“launched horizontally”", "v₀ is all horizontal; vertically it starts from 0 and falls freely"], ["“distance L from the target … hits at h from the line of sight”", "horizontal distance L, vertical drop h"]],
  inApp: ["Formula Finder. Situations: “Projectile”, “Projectile launched horizontally”. Given the horizontal distance L and the drop h (as Δx and Δy = −h). Find v₀ₓ (the horizontal launch speed, which is all of v₀ here) The positive general formula it shows, Δx·g/√(−2gΔy), is the same as √(gL²/(2h))."],
  hand: ["Time of flight from the drop: h = ½gt² → t = √(2h/g).", "Horizontal: L = v₀t → v₀ = L·√(g/(2h)) = √(gL²/(2h)) (D)."],
  checks: [{ kind: "finder", g: { dx: 10, dy: -0.5 }, c: ["projectile", "horizontal_launch"], t: "v0x", unit: "m/s", want: 31.34, abs: true }, { kind: "calc", f: "sqrt(9.82*10**2/(2*0.5))", unit: "m/s", want: 31.34 }] });
S("Jun 2026", 5, { app: "none", answer: "E",
  read: [["“horizontal, circular road”", "there is a centripetal acceleration towards the centre of the curve"], ["“presses the brake”", "there is also a tangential acceleration opposite the velocity"]],
  hand: ["The centre of the curve is down-left of the car, so a_c points down-left (towards F).", "Braking adds a component opposite v⃗, i.e. down-right (towards D).", "Their sum points between them: about straight down (E)."] });
S("Jun 2026", 6, { app: "none", answer: "I",
  read: [["“T = 2π√(l/g)”", "the model to fit, with g as the only parameter"], ["“regression analysis … value and uncertainty”", "a least-squares fit (scipy curve_fit) gives g and its standard uncertainty"]],
  hand: ["Python: from scipy.optimize import curve_fit; f = lambda l, g: 2*np.pi*np.sqrt(l/g); p, cov = curve_fit(f, l, T, p0=[9.8]).", "g = p[0] = 9.68 m/s², δg = √cov[0,0] = 0.12 m/s² (I).", "(Fitting T² against l with a free intercept gives a different number; fit the model as given.)"],
  checks: [{ kind: "calc", f: "(()=>{const l=[.25,.5,.75,1],T=[1.04,1.43,1.74,2.01];const sl=l.reduce((a,b)=>a+b),c=l.reduce((s,x,i)=>s+sqrt(x)*T[i],0)/sl;return 4*PI**2/c**2})()", unit: "m/s²", want: 9.68 },
    { kind: "calc", f: "(()=>{const l=[.25,.5,.75,1],T=[1.04,1.43,1.74,2.01];const sl=l.reduce((a,b)=>a+b),c=l.reduce((s,x,i)=>s+sqrt(x)*T[i],0)/sl,r=l.reduce((s,x,i)=>s+(T[i]-c*sqrt(x))**2,0),dc=sqrt(r/3/sl),g=4*PI**2/c**2;return 2*g*dc/c})()", unit: "m/s²", want: 0.12 }] });
S("Jun 2026", 7, { app: "none", answer: "D",
  read: [["“rough, horizontal surface … F = k·t”", "at first F is small and static friction holds the box: a = 0"], ["once F passes the maximum static friction", "the box slides: ma = kt − μ_k·mg, a straight line in t"]],
  hand: ["a = 0 until kt reaches μ_s·mg, then a grows linearly with slope k/m: graph D."] });
S("Jun 2026", 8, { app: "none", answer: "B,D",
  read: [["“air resistance is included”", "drag always points against the velocity"]],
  hand: ["Up: gravity and drag both point down, so |a| > g. Down: drag points up, so |a| < g (D).", "The ball covers the same height both ways; with the larger deceleration going up it takes less time, so the fall takes longer (B)."] });
S("Jun 2026", 9, { app: "full", answer: "D",
  read: [["“constant speed … only resistive force is air resistance”", "the pedal force equals the drag: F = ½CρA·v²"], ["“power of 300 W”", "P = F·v = ½CρA·v³ gives the speed"], ["“10 km”", "then t = distance/speed"]],
  inApp: ["Formula Finder. Situations: “Moves at constant speed, air drag is the only resistance”, “Constant velocity”.", "Given P = 300 W and drag constants with ½ρC_DA = 0.15 kg/m (e.g. ρ = 1, C_D = 1, A = 0.3), Δx = 10 km. Find t ≈ 13 min."],
  hand: ["v = (P/0.15)^(1/3) = 2000^(1/3) = 12.6 m/s.", "t = 10 000/12.6 = 794 s ≈ 13 min."],
  checks: [{ kind: "finder", g: { P: 300, rhof: 1, CD: 1, Ad: 0.3, dx: 10000 }, c: ["drag_only", "const_vel"], t: "t", unit: "min", want: 13 }] });
S("Jun 2026", 10, { app: "full", answer: "F",
  read: [["“collide on a horizontal, smooth table”", "no friction: momentum is conserved"], ["all velocities given except u₂", "one equation, one unknown; the collision type does not matter"]],
  inApp: ["Formula Finder. Situation: “Momentum conserved”. Given m₁, m₂, v₁ = 3, v₂ = −1, u₁ = 1. Find v₂ after ≈ 1.7 m/s."],
  hand: ["2·3 + 1.5·(−1) = 2·1 + 1.5·u₂ → u₂ = 2.5/1.5 = 1.7 m/s."],
  checks: [{ kind: "finder", g: { m1: 2, m2: 1.5, v1i: 3, v2i: -1, v1f: 1 }, c: ["momentum_cons"], t: "v2f", unit: "m/s", want: 1.7 }] });
S("Jun 2026", 11, { app: "none", answer: "A,D,F,H",
  read: [["point masses on massless bars", "I = Σ m·r² about the axis"]],
  hand: ["A: 4 masses at r → 4mr². B: 3 masses at r → 3mr². C: 1 mass at 2r → 4mr². D: 2 masses at 3r/2 → 2·(9/4)mr² = 4.5mr².", "So I_A > I_B (A), I_C < I_D (D), I_A = I_C (F), I_B < I_C (H)."] });
S("Jun 2026", 12, { app: "full", answer: "F",
  read: [["“dropped from rest from a height h”", "speed at impact from free fall: v = √(2gh)"], ["“completely inelastic … sticks”, pivot", "kinetic energy is lost, but angular momentum about the pivot is conserved"], ["figure: m = 2.00 kg, h = 1.80 m, M = 12.0 kg, L = 4.00 m, pivot in the middle", "the ball hits at L/2 from the pivot"]],
  inApp: ["Setups & Motion → Custom → Your own equations: $m*sqrt(2*g*h)*L/2 = (Mr*L^2/12 + m*(L/2)^2)*omega$", "Give m = 2, h = 1.8, L = 4, Mr = 12. Find ω."],
  hand: ["The ball falls from rest: v = √(2gh). The collision is quick, so angular momentum about the pivot is conserved: mv·L/2 before, (ML²/12 + m(L/2)²)ω after.", "ω = 0.991 rad/s (F)."],
  checks: [{ kind: "own", eq: "m*sqrt(2*g*h)*L/2 = (Mr*L^2/12 + m*(L/2)^2)*omega", g: { m: 2, h: 1.8, L: 4, Mr: 12 }, t: "omega", unit: "rad/s", want: 0.991 }, { kind: "calc", f: "2*sqrt(2*9.82*1.8)*2/(12*16/12+2*4)", unit: "rad/s", want: 0.991 }] });
S("Jun 2026", 13, { app: "full", answer: "A,B,C",
  read: [["“thin-walled flywheel”", "a ring: the most energy it can hold per kg is E/m = σ/(2ρ)"], ["“σ = 2500 MPa, density 2 g/cm³”", "ρ = 2000 kg/m³"]],
  inApp: ["Formula Finder. Situation: thin hoop. Given σ = 2500 MPa, density 2 g/cm³. Find E/m ≈ 0.625 MJ/kg."],
  hand: ["E/m = 2.5·10⁹/(2·2000) = 0.625 MJ/kg.", "Higher than lead acid (0.079), NiCd (0.158) and Li-ion (0.468), lower than Li-S (0.792) and gasoline: A, B, C."],
  checks: [{ kind: "finder", g: { sig: 2.5e9, dens: 2000 }, c: ["thin_hoop"], t: "em", unit: "MJ/kg", want: 0.625 }] });
