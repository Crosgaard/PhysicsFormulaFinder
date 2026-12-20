// Answer options typed in by hand where the PDF text layer scrambles them (stacked fractions, roots, vectors).
// Checked against the exam PDFs. "$…$" is drawn as maths (engine.js). Letters run A, B, C, … in order.
(function () {
  const G = typeof window !== "undefined" ? window : globalThis;
  const pct = (s) => [1, 2, 3, 4, 5, 6, 7, 8].map((n) => s + " = " + n + " %");
  const I2 = ["1/2", "1/3", "1/4", "2/3", "3/4", "2/5", "3/5", "4/5", "5/3"].map((f) => "$I2 = " + f + "*I1$");
  G.EXAM_OPTS = {
    "Dec 2025|4": pct("δR/R"),
    "Dec 2025|22": ["|B₁| > |B₂|", "|B₁| = |B₂|", "|B₁| < |B₂|"],
    "Jun 2026|4": ["$h*g*L$", "$h*sqrt(g/L)$", "$g*L/(2*h)$", "$sqrt(g*L^2/(2*h))$", "$h/L^2$", "$L*sqrt(g/h)$", "$sqrt(2*h/(g*L^2))$", "$sqrt(h/(g*L^2))$"],
    "Jun 2026|10": ["−0.43", "−1.0", "1.0", "5.0", "3.4", "1.7", "−3.4", "3.6"].map((v) => "u₂ = " + v + " m/s"),
    "Jun 2025|5": ["$v = 4*v0$", "$v = 3*v0$", "$v = 2*v0$", "$v = v0$", "$v = 1/2*v0$", "$v = 1/3*v0$", "$v = 1/4*v0$"],
    "Jun 2025|16": ["The device is a heat engine", "The device is a refrigerator", "$W_BC$ > 0", "$W_BC$ < 0", "$W_DA$ > 0", "$W_DA$ < 0", "$Q_AB$ > 0", "$Q_AB$ < 0", "$Q_CD$ > 0", "$Q_CD$ < 0"],
    "Jun 2025|22": ["The electric field lines point to the right.", "The electric field lines point to the left.", "E(A) > E(B).", "E(A) < E(B).", "E(A) = E(B).", "E(C) > E(D).", "E(C) < E(D).", "E(C) = E(D).", "V(C) > V(D).", "V(C) < V(D).", "V(C) = V(D)."],
    "Dec 2024|3": ["$1/(v*g)$", "$g/v$", "$g^2/v$", "$v/g$", "$g*v$", "$v*g^2$", "$g*v^2$", "$v^2/g$"],
    "Dec 2024|16": ["1/2", "2/7", "3/7", "7/10", "3/10", "1/4", "2/5", "1/10", "2/3", "9/10"].map((f) => "$e = " + f + "$"),
    "Dec 2024|19": ["1/20", "1/10", "1/5", "2/5", "4/5", "5/4", "5/2", "5", "10", "20"].map((f) => "$R_A/R_B = " + f + "$"),
    "Dec 2024|20": ["$T = q*E$", "$T = 2*q*E$", "$T = 3*q*E$", "$T = 4*q*E$", "$T = q/2*E$", "$T = q/3*E$", "$T = (2*q)/3*E$", "$T = q/4*E$"],
    "Dec 2024|24": ["$I = m*g/(B*l)$", "$I = 2*m*g/(B*l)$", "$I = m*g/(2*B*l)$", "$I = m*g*l/B$", "$I = 2*m*g*l/B$", "$I = m*g*l/(2*B)$"],
    "Jun 2024|6": ["$lambda = v$", "$lambda = L$", "$lambda = v*L$", "$lambda = v^2/g$", "$tau = L/g$", "$tau = L/v$", "$tau = v/L$", "$tau = sqrt(m*L/F)$", "Do not know"],
    "Jun 2024|13": I2.concat(["Do not know"]),
    "Training 2025|12": I2.concat(["Don’t know"]),
    "Training 2025|11": ["0.42", "0.57", "0.63", "0.68", "0.71", "0.77", "0.81", "1.26"].map((v) => v + " m/s").concat(["Don’t know"]),
    "Aug 2017 (10022)|3": ["$L = 1/2*g*t^2$", "$L = v*(2*h/g)^2$", "$L = 2*m*v*sqrt(2*h/g)$", "$L = v*sqrt(2*h/g)$", "Don’t know"],
    "Aug 2017 (10022)|6": ["$n1 = m*g$", "$n2 = m*v^2/R$", "$n1 + n2*sin(th) = m*g$", "$n1 + n2*cos(th) = m*g$", "$n2 + n1*sin(th) = m*v^2/R$", "$n2 + n1*cos(th) = m*v^2/R$", "$n2*cos(th) = m*v^2/R$", "$n2*sin(th) = m*v^2/R$", "Don’t know"],
    "Aug 2017 (10022)|9": ["$M*g*(1 + 12*h/(5*L))$", "$M*g*(1 + 2*g*h/L)$", "$M*g$", "$M*g*(1 + 45*h/(19*L))$", "Don’t know"],
    "Aug 2017 (10022)|10": ["$1/2*m*g$", "$m*g*tan(th)$", "$m*g$", "$1/2*m*g*tan(th)$", "Don’t know"],
    "May 2017 (10022)|7": ["0", "$9/25$", "1", "$1/4$", "$9/10$", "Don’t know"],
    "May 2017 (10022)|8": ["$I = 5/12*m*L^2$", "$I = 1/6*m*L^2$", "$I = 17/12*m*L^2$", "$I = 7/6*m*L^2$", "Don’t know"],
    "May 2017 (10022)|9": ["$T = 2*pi*sqrt(1/18*L/g)$", "$T = 2*pi*sqrt(17/18*L/g)$", "$T = 2*pi*sqrt(17/9*L/g)$", "$T = 2*pi*sqrt(1/9*L/g)$", "Don’t know"],
    "May 2017 (10022)|12": ["$alpha = -m2*g*sin(th)/(R*(1/2*m1 + m2))$", "$alpha = m2*g*sin(th)/(R*(1/2*m1 + m2))$", "$alpha = -m2*g*cos(th)/(R*(1/2*m1 + m2))$", "$alpha = m2*g*cos(th)/(R*(1/2*m1 + m2))$", "$alpha = -2*m2*g*sin(th)/(R*m1)$", "Don’t know"],
    "May 2017 (10022)|14": ["During the two processes the gas performs the work $W = 5/2*p1*V1$.", "The temperature right after the isobaric process is $T = 2*p1*V1/(n*R)$.", "The temperature in the final state is $T = 3*p1*V1/(n*R)$.", "The temperature in the final state is $T = 6*p1*V1/(n*R)$.",
      "The temperature in the final state can not be calculated because the linear process is neither isotermic, isobaric, isochoric nor adiabatic.", "During the isobaric process the gas receives the heat $5/2*p1*V1$.", "During the isobaric process the gas receives the heat $7/2*p1*V1$.", "Heat is added to the gas in the linear process.", "Don’t know."],
  };
  // stems where the PDF text broke a fraction (ω₂ = 3/5·ω₁ came out as "3 … ω2 = 5 ω1")
  G.EXAM_STEM = {
    "Jun 2024|13": "A homogeneous disc with moment of inertia I₁ is located on a horizontal smooth surface. The disk rotates at an angular speed ω₁.\nAnother disc with moment of inertia I₂, that does not rotate, is carefully placed on top of the first disc. After a short period of time, the two disks rotate at the common angular velocity ω₂ = ³⁄₅·ω₁.\nWhat is the moment of inertia, I₂?",
    "Training 2025|12": "A homogeneous disk with a moment of inertia I₁ is placed on a horizontal, smooth surface. The disk rotates with an angular velocity ω₁.\nAnother disk with a moment of inertia I₂, which is not rotating, falls onto the first disk. After a short period of time, the two disks rotate with the common angular velocity ω₂ = ³⁄₅·ω₁.\nWhat is the moment of inertia, I₂?",
  };
})();
