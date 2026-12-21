// Multi-phase motion, two objects at the same time, and standard force/collision setups.
// Each is a small formula model solved by the same engine (with "solve together" steps switched on)
// and the same checked general formulas as the main finder.
(function (root) {
  const E = root.FormulaEngine || (typeof require !== "undefined" ? require("./engine.js") : null);
  const A = root.FormulaAlgebra || (typeof require !== "undefined" ? require("./algebra.js") : null);
  const BASE = root.PHYS_DATA || (typeof require !== "undefined" ? require("./data.js") : null);
  const DV = root.Deriv || (typeof require !== "undefined" ? require("./deriv.js") : null);
  const OD = root.Stepper || (typeof require !== "undefined" ? require("./ode.js") : null);
  // Your own equations with a line "d(x, t) = …" (x itself on the left) describe how x changes in time: they are
  // stepped forward from start values (ode.js) instead of solved as algebra. d(expr, t) inside a line stays a derivative.
  const ODE_LINE = /(^|[;\n])\s*d\(\s*[A-Za-z_]\w*\s*,\s*[A-Za-z_]\w*\s*\)\s*=/;
  const ownODE = (text) => (ODE_LINE.test(text || "") ? OD.parse(text) : null);
  const G = BASE.constants.filter((c) => c.id === "g" || c.id === "pi");

  function mkData(vars, eqs, zeros, consts) {
    return {
      units: BASE.units,
      variables: vars.map(([id, sym, name, unit]) => ({ id, sym, name, unit, group: "" })),
      constants: consts || G,
      conditions: (zeros || []).map((id) => ({ id: "zero_" + id, label: id + " = 0", group: "", sets: { [id]: 0 } })),
      formulas: eqs.map(([eq, name], i) => ({ id: "m" + i, sec: "", name, eq, cond: [], src: "setup", note: "" })),
    };
  }

  // ---- phases of one object (constant acceleration in each) ----
  function phaseData(N, relations) {
    const vars = [], eqs = [];
    for (let i = 0; i <= N; i++) vars.push(["v" + i, `v<sub>${i}</sub>`, i === 0 ? "speed at the start" : `speed at the end of phase ${i}`, "m/s"]);
    for (let i = 1; i <= N; i++) {
      vars.push(["a" + i, `a<sub>${i}</sub>`, `acceleration in phase ${i}`, "m/s²"], ["t" + i, `t<sub>${i}</sub>`, `duration of phase ${i}`, "s"], ["dx" + i, `Δx<sub>${i}</sub>`, `displacement in phase ${i}`, "m"]);
      eqs.push([`v${i} = v${i - 1} + a${i}*t${i}`, `Phase ${i}: v = v₀ + at`], [`dx${i} = (v${i - 1} + v${i})/2*t${i}`, `Phase ${i}: Δx = ½(v₀ + v)t`]);
    }
    if (N > 1) {
      vars.push(["T", "T", "total time", "s"], ["X", "X", "total displacement", "m"]);
      eqs.push([`T = ${range(N).map((i) => "t" + i).join(" + ")}`, "Total time"], [`X = ${range(N).map((i) => "dx" + i).join(" + ")}`, "Total displacement"]);
    }
    vars.push(["vavg", "v̄", "average velocity over the whole motion", "m/s"]);
    eqs.push([N > 1 ? "vavg = X/T" : "vavg = dx1/t1", "Average velocity = displacement / time"]);
    vars.push(["x0", "x<sub>0</sub>", "start position (before phase 1)", "m"], ["xend", "x<sub>end</sub>", "end position", "m"]);
    eqs.push([N > 1 ? "xend = x0 + X" : "xend = x0 + dx1", "End position = start position + displacement"]);
    // keep alike quantities together: positions & distances, then speeds, then accelerations, then times
    const rank = (id) => /^(x0|dx|X$|xend)/.test(id) ? 0 : /^v/.test(id) ? 1 : /^a/.test(id) ? 2 : /^(t|T$)/.test(id) ? 3 : 4;
    const sub = (id) => id === "x0" ? -1 : id === "xend" ? 99 : /^(X|T|vavg)$/.test(id) ? 50 : +(id.match(/\d+/) || [0])[0];
    vars.sort((p, q) => rank(p[0]) - rank(q[0]) || sub(p[0]) - sub(q[0]));
    return addRelations(vars, eqs, relations);
  }
  // ---- two objects A and B, same clock t ----
  function twoData(meet, relations) {
    const vars = [["t", "t", "time (same for both)", "s"]], eqs = [];
    for (const o of ["A", "B"]) {
      vars.push([`x0${o}`, `x<sub>0${o}</sub>`, `start position of ${o}`, "m"], [`v0${o}`, `v<sub>0${o}</sub>`, `start velocity of ${o}`, "m/s"], [`a${o}`, `a<sub>${o}</sub>`, `acceleration of ${o}`, "m/s²"],
        [`v${o}`, `v<sub>${o}</sub>`, `velocity of ${o} at time t`, "m/s"], [`x${o}`, `x<sub>${o}</sub>`, `position of ${o} at time t`, "m"]);
      eqs.push([`v${o} = v0${o} + a${o}*t`, `${o}: v = v₀ + at`], [`x${o} = x0${o} + v0${o}*t + (1/2)*a${o}*t^2`, `${o}: x = x₀ + v₀t + ½at²`]);
    }
    if (meet) eqs.push(["xA = xB", "They are at the same place at time t"]);
    return addRelations(vars, eqs, relations);
  }
  function addRelations(vars, eqs, relations) {
    const bad = [], ids = new Set(vars.map((v) => v[0]).concat(G.map((c) => c.id)));
    (relations || "").split("\n").map((l) => l.trim()).filter(Boolean).forEach((l) => {
      try {
        const ast = E.parseEquation(l), used = E.collectVars(ast.lhs); E.collectVars(ast.rhs, used);
        const unknownNames = [...used].filter((v) => !ids.has(v));
        if (unknownNames.length) bad.push(l + " (unknown name: " + unknownNames.join(", ") + ")"); else eqs.push([l, "Your relation"]);
      } catch (e) { bad.push(l); }
    });
    return { vars, eqs, bad };
  }
  // ---- your own equations: every name you use becomes a row; g and pi are known constants ----
  const ownSym = E.nameSym;
  function ownData(text) {
    const vars = [], eqs = [], bad = [], seen = new Set(BASE.constants.map((c) => c.id)), book = new Map(BASE.variables.map((v) => [v.id, v]));
    const src = (text || "").split(/[;\n]/).map((l) => l.trim()).filter(Boolean), done = DV.expand(src); // d(…, t) worked out
    src.forEach((orig, i) => {
      const l = done[i];
      try {
        if (l instanceof Error) throw l;
        const ast = E.parseEquation(l), used = E.collectVars(ast.lhs); E.collectVars(ast.rhs, used);
        const trig = new Set([...l.matchAll(/(?:sin|cos|tan)\(\s*([A-Za-z_]\w*)\s*\)/g)].map((m) => m[1]));
        // keep the order the names appear in
        for (const [n] of l.matchAll(/[A-Za-z_]\w*/g)) if (used.has(n) && !seen.has(n)) { seen.add(n); vars.push(book.has(n) ? [n, book.get(n).sym, book.get(n).name, book.get(n).unit] : [n, ownSym(n), "", trig.has(n) ? "rad" : "1"]); }
        eqs.push([l, l === orig ? "Your equation" : "Your equation, " + orig]);
      } catch (e) { bad.push(orig); }
    });
    return { vars, eqs, bad, consts: BASE.constants };
  }
  const range = (n) => Array.from({ length: n }, (_, i) => i + 1);

  // ---- standard setups. Each equation is one line of a free-body diagram / conservation law. ----
  const M = ["m", "m", "mass", "kg"], TH = ["th", "θ", "angle of the slope (from horizontal)", "rad"], ACC = (txt) => ["a", "a", txt, "m/s²"], NN = ["N", "N", "normal force", "N"];
  // along-the-slope motion and heat, shared by the sliding inclines
  const SLIDE = [["L", "L", "distance slid along the slope", "m"], ["h", "h", "height change (L·sinθ)", "m"], ["v0", "v<sub>0</sub>", "speed at the start", "m/s"], ["v", "v", "speed at the end", "m/s"], ["t", "t", "time taken", "s"], ["Eth", "E<sub>th</sub>", "thermal energy made by friction (f<sub>k</sub>·L)", "J"]];
  const MOVE = [["L", "L", "distance moved", "m"], ["v0", "v<sub>0</sub>", "speed at the start", "m/s"], ["v", "v", "speed at the end", "m/s"], ["t", "t", "time taken", "s"]];
  const MOVE_EQ = [["v^2 = v0^2 + 2*a*L", "constant a: speed after moving L"], ["L = v0*t + (1/2)*a*t^2", "constant a: distance in time t"]];
  const SETUPS = [
    { id: "incl_down", name: "Block sliding down an incline (kinetic friction)", pic: "Positive: down the slope.",
      vars: [M, TH, ["muk", "μ<sub>k</sub>", "kinetic friction coefficient", "1"], ACC("acceleration down the slope"), NN, ["fk", "f<sub>k</sub>", "kinetic friction", "N"], ...SLIDE],
      eqs: [["N = m*g*cos(th)", "⊥ slope: no acceleration"], ["fk = muk*N", "kinetic friction"], ["m*a = m*g*sin(th) - fk", "Newton's 2nd law along the slope"],
        ["v^2 = v0^2 + 2*a*L", "constant a: speed after sliding L"], ["L = v0*t + (1/2)*a*t^2", "constant a: distance in time t"], ["h = L*sin(th)", "height dropped"], ["Eth = fk*L", "heat = friction × distance"]], given: ["m", "th", "muk"] },
    { id: "incl_up", name: "Block sliding up an incline (slowing down)", pic: "Positive: down the slope, so a is the deceleration.",
      vars: [M, TH, ["muk", "μ<sub>k</sub>", "kinetic friction coefficient", "1"], ACC("deceleration (pointing down the slope)"), NN, ["fk", "f<sub>k</sub>", "kinetic friction", "N"], ...SLIDE],
      eqs: [["N = m*g*cos(th)", "⊥ slope: no acceleration"], ["fk = muk*N", "kinetic friction"], ["m*a = m*g*sin(th) + fk", "Newton's 2nd law along the slope"],
        ["v^2 = v0^2 - 2*a*L", "slowing down: speed after sliding L up"], ["L = v0*t - (1/2)*a*t^2", "slowing down: distance in time t"], ["h = L*sin(th)", "height gained"], ["Eth = fk*L", "heat = friction × distance"]], given: ["m", "th", "muk"] },
    { id: "incl_drag", name: "Sliding down at constant speed with air drag (top speed)", pic: "At top speed a = 0.",
      vars: [M, TH, ["muk", "μ<sub>k</sub>", "kinetic friction coefficient", "1"], NN, ["fk", "f<sub>k</sub>", "kinetic friction", "N"], ["Fd", "F<sub>D</sub>", "air drag", "N"], ["rho", "ρ", "air density", "kg/m³"], ["CD", "C<sub>D</sub>", "drag coefficient", "1"], ["A", "A", "frontal area", "m²"], ["v", "v", "top speed", "m/s"]],
      eqs: [["N = m*g*cos(th)", "⊥ slope"], ["fk = muk*N", "kinetic friction"], ["Fd = (1/2)*rho*CD*A*v^2", "air drag"], ["m*g*sin(th) = fk + Fd", "top speed: forces along the slope balance (a = 0)"]], given: ["m", "th", "muk", "rho", "CD", "A"] },
    { id: "qB_circle", name: "Charge in a uniform magnetic field: circular path", pic: "Curves toward F = qv × B. Enter q with its sign.", dir: true,
      vars: [["m", "m", "mass", "kg"], ["q", "q", "charge (with sign)", "C"], ["U", "ΔV", "accelerating voltage (from rest), if any", "V"], ["v", "v", "speed (⊥ B)", "m/s"], ["B", "B", "magnetic field", "T"],
        ["R", "R", "radius of the circle", "m"], ["T", "T", "period (time for one full circle)", "s"], ["d", "d", "exit distance from the entry point (half circle, entering ⊥ to the edge)", "m"]],
      eqs: [["abs(q)*U = (1/2)*m*v^2", "accelerated from rest through ΔV"], ["R = m*v/(abs(q)*B)", "magnetic force gives the centripetal force: qvB = mv²/R"], ["T = 2*pi*m/(abs(q)*B)", "period (independent of v)"], ["d = 2*R", "half a circle back out"]], given: ["m", "q", "v", "B"] },
    { id: "qB_select", name: "Charge in crossed E and B fields: straight through (velocity selector)", pic: "Straight path: the electric and magnetic forces cancel, qE = qvB.",
      vars: [["m", "m", "mass", "kg"], ["q", "q", "charge (with sign)", "C"], ["U", "ΔV", "accelerating voltage (from rest), if any", "V"], ["v", "v", "speed", "m/s"], ["E", "E", "electric field between the plates", "V/m"], ["B", "B", "magnetic field", "T"]],
      eqs: [["abs(q)*U = (1/2)*m*v^2", "accelerated from rest through ΔV"], ["v*B = E", "forces cancel: qE = qvB"]], given: ["E", "B"] },
    { id: "fall_term", name: "Falling at top (terminal) speed", pic: "At top speed a = 0: drag balances the weight.",
      vars: [M, ["Fd", "F<sub>D</sub>", "air drag force", "N"], ["rho", "ρ", "air density", "kg/m³"], ["CD", "C<sub>D</sub>", "drag coefficient", "1"], ["A", "A", "cross-section area facing the air", "m²"], ["v", "v<sub>t</sub>", "terminal speed", "m/s"]],
      eqs: [["Fd = m*g", "top speed: drag balances the weight (a = 0)"], ["Fd = (1/2)*rho*CD*A*v^2", "air drag"]], given: ["m", "rho", "CD", "A"] },
    { id: "fall_heat", name: "Falling a height with air drag: heat produced", pic: "",
      vars: [M, ["Fd", "F<sub>D</sub>", "air drag force (constant, or the average)", "N"], ["h", "h", "height fallen", "m"], ["Eth", "E<sub>th</sub>", "heat produced by the drag", "J"], ["c", "c", "specific heat of the object", "J/(kg·K)"], ["dT", "ΔT", "temperature rise of the object (if it keeps all the heat)", "K"]],
      eqs: [["Eth = Fd*h", "heat = work done by the drag"], ["Eth = m*c*dT", "heat warms the object"]], given: ["m", "Fd", "h", "c"] },
    { id: "flat_drag", name: "Driving on flat ground at top speed", pic: "At top speed a = 0: the drive force balances drag and rolling friction.",
      vars: [M, ["F", "F", "drive force from the wheels / pedals", "N"], ["Fd", "F<sub>D</sub>", "air drag force", "N"], ["rho", "ρ", "air density", "kg/m³"], ["CD", "C<sub>D</sub>", "drag coefficient", "1"], ["A", "A", "cross-section area facing the air", "m²"], ["v", "v", "top speed", "m/s"], ["mur", "μ<sub>r</sub>", "rolling-resistance coefficient (0 if not given)", "1"], ["fr", "f<sub>r</sub>", "rolling friction", "N"], ["P", "P", "power delivered", "W"]],
      eqs: [["Fd = (1/2)*rho*CD*A*v^2", "air drag"], ["fr = mur*m*g", "rolling friction"], ["F = Fd + fr", "top speed: forces balance (a = 0)"], ["P = F*v", "power = force × speed"]], given: ["m", "rho", "CD", "A", "mur"] },
    { id: "incl_static", name: "Block at rest on an incline (about to slip)", pic: "At the limit f<sub>s</sub> = μ<sub>s</sub>N.",
      vars: [M, TH, ["mus", "μ<sub>s</sub>", "static friction coefficient needed", "1"], NN, ["fs", "f<sub>s</sub>", "static friction", "N"]],
      eqs: [["N = m*g*cos(th)", "⊥ slope"], ["fs = m*g*sin(th)", "along the slope: forces balance"], ["fs = mus*N", "limit of static friction"]], given: ["m", "th"] },
    { id: "atwood", name: "Two masses over an ideal pulley (Atwood)", pic: "Positive: m₂ down, m₁ up.",
      vars: [["m1", "m<sub>1</sub>", "mass going up", "kg"], ["m2", "m<sub>2</sub>", "mass going down", "kg"], ACC("acceleration of the masses"), ["Ts", "T", "rope tension", "N"], ...MOVE],
      eqs: [["Ts - m1*g = m1*a", "Newton on m₁ (up positive)"], ["m2*g - Ts = m2*a", "Newton on m₂ (down positive)"], ...MOVE_EQ], given: ["m1", "m2"] },
    { id: "atwood_I", name: "Two masses over a pulley with moment of inertia", pic: "Positive: m₂ down, m₁ up. The rope doesn't slip, so the tensions differ.",
      vars: [["m1", "m<sub>1</sub>", "mass going up", "kg"], ["m2", "m<sub>2</sub>", "mass going down", "kg"], ["Ip", "I", "moment of inertia of the pulley", "kg·m²"], ["Rp", "R", "radius of the pulley", "m"], ACC("acceleration of the masses"),
        ["T1", "T<sub>1</sub>", "tension on the m₁ side", "N"], ["T2", "T<sub>2</sub>", "tension on the m₂ side", "N"], ["alpha", "α", "angular acceleration of the pulley", "rad/s²"], ...MOVE],
      eqs: [["T1 - m1*g = m1*a", "Newton on m₁"], ["m2*g - T2 = m2*a", "Newton on m₂"], ["(T2 - T1)*Rp = Ip*alpha", "Newton for rotation on the pulley: τ = Iα"], ["a = alpha*Rp", "rope doesn't slip"], ...MOVE_EQ], given: ["m1", "m2", "Ip", "Rp"] },
    { id: "table", name: "Block on a table pulled by a hanging mass", pic: "Positive: m₂ down.",
      vars: [["m1", "m<sub>1</sub>", "mass on the table", "kg"], ["m2", "m<sub>2</sub>", "hanging mass", "kg"], ["muk", "μ<sub>k</sub>", "kinetic friction coefficient", "1"], ACC("acceleration"), ["Ts", "T", "rope tension", "N"], ...MOVE],
      eqs: [["Ts - muk*m1*g = m1*a", "Newton on m₁ (friction μ<sub>k</sub>m₁g)"], ["m2*g - Ts = m2*a", "Newton on m₂"], ...MOVE_EQ], given: ["m1", "m2", "muk"] },
    { id: "flat_curve", name: "Car on a flat curve: maximum speed", pic: "",
      vars: [M, ["r", "r", "radius of the curve", "m"], ["mus", "μ<sub>s</sub>", "static friction coefficient", "1"], ["v", "v", "maximum speed", "m/s"], ["fs", "f<sub>s</sub>", "friction force", "N"]],
      eqs: [["fs = m*v^2/r", "friction = centripetal force"], ["fs = mus*m*g", "limit of static friction (N = mg)"]], given: ["m", "r", "mus"] },
    { id: "bank0", name: "Banked curve without friction", pic: "",
      vars: [M, TH, ["r", "r", "radius of the curve", "m"], ["v", "v", "speed", "m/s"], NN],
      eqs: [["N*cos(th) = m*g", "vertical: forces balance"], ["N*sin(th) = m*v^2/r", "horizontal: centripetal force"]], given: ["m", "th", "r"] },
    { id: "bank_max", name: "Banked curve with friction: maximum speed", pic: "Friction points down the slope.",
      vars: [M, TH, ["r", "r", "radius of the curve", "m"], ["mus", "μ<sub>s</sub>", "static friction coefficient", "1"], ["v", "v", "maximum speed", "m/s"], NN],
      eqs: [["N*cos(th) - mus*N*sin(th) = m*g", "vertical: forces balance"], ["N*sin(th) + mus*N*cos(th) = m*v^2/r", "horizontal: centripetal force"]], given: ["m", "th", "r", "mus"] },
    { id: "bank_min", name: "Banked curve with friction: minimum speed", pic: "Friction points up the slope.",
      vars: [M, TH, ["r", "r", "radius of the curve", "m"], ["mus", "μ<sub>s</sub>", "static friction coefficient", "1"], ["v", "v", "minimum speed", "m/s"], NN],
      eqs: [["N*cos(th) + mus*N*sin(th) = m*g", "vertical: forces balance"], ["N*sin(th) - mus*N*cos(th) = m*v^2/r", "horizontal: centripetal force"]], given: ["m", "th", "r", "mus"] },
    { id: "loop_top", name: "Top of a vertical circle (loop, or ball on a string)", pic: "Just keeps contact: N = 0.",
      vars: [M, ["r", "r", "radius", "m"], ["v", "v", "speed at the top", "m/s"], ["N", "N", "normal force or tension at the top", "N"]],
      eqs: [["N + m*g = m*v^2/r", "Newton toward the centre"]], given: ["m", "r", "v"] },
    { id: "loop_bottom", name: "Bottom of a vertical circle", pic: "",
      vars: [M, ["r", "r", "radius", "m"], ["v", "v", "speed at the bottom", "m/s"], ["N", "N", "normal force or tension at the bottom", "N"]],
      eqs: [["N - m*g = m*v^2/r", "Newton toward the centre"]], given: ["m", "r", "v"] },
    { id: "conical", name: "Conical pendulum", pic: "θ is the string's angle from the vertical.",
      vars: [M, ["Ls", "L", "string length", "m"], ["th", "θ", "angle from the vertical", "rad"], ["Ts", "T", "string tension", "N"], ["r", "r", "radius of the circle", "m"], ["v", "v", "speed", "m/s"], ["Tp", "T<sub>p</sub>", "period (time per round)", "s"]],
      eqs: [["Ts*cos(th) = m*g", "vertical: forces balance"], ["Ts*sin(th) = m*v^2/r", "horizontal: centripetal force"], ["r = Ls*sin(th)", "geometry"], ["v = 2*pi*r/Tp", "speed = circumference / period"]], given: ["m", "Ls", "th"] },
    { id: "rolling", name: "Rolling without slipping down an incline", pic: "I = c·mR²: ball c = 2/5, cylinder 1/2, hoop 1.",
      vars: [M, TH, ["c", "c", "factor in I = c·mR²", "1"], ["R", "R", "radius", "m"], ACC("acceleration down the slope"), ["fs", "f<sub>s</sub>", "static friction", "N"], ["alpha", "α", "angular acceleration", "rad/s²"], ...MOVE],
      eqs: [["m*a = m*g*sin(th) - fs", "Newton along the slope"], ["fs*R = c*m*R^2*alpha", "τ = Iα about the centre"], ["a = alpha*R", "rolling without slipping"], ...MOVE_EQ], given: ["m", "th", "c", "R"] },
    { id: "rolling_E", name: "Rolling down a height h (energy)", pic: "I = c·mR²: ball c = 2/5, cylinder 1/2, hoop 1.",
      vars: [M, ["h", "h", "height dropped", "m"], ["c", "c", "factor in I = c·mR²", "1"], ["R", "R", "radius", "m"], ["v", "v", "speed at the bottom", "m/s"], ["omega", "ω", "angular speed at the bottom", "rad/s"]],
      eqs: [["m*g*h = (1/2)*m*v^2 + (1/2)*c*m*R^2*omega^2", "energy conservation"], ["v = omega*R", "rolling without slipping"]], given: ["m", "h", "c", "R"] },
    { id: "elevator", name: "Person on a scale in an elevator", pic: "Positive: up. The scale shows N.",
      vars: [M, ["a", "a", "acceleration (up positive)", "m/s²"], ["N", "N", "scale reading (normal force)", "N"]],
      eqs: [["N - m*g = m*a", "Newton (up positive)"]], given: ["m", "a"] },
    { id: "elastic", name: "Elastic collision in 1D", pic: "Velocities with signs (right positive).",
      vars: [["m1", "m<sub>1</sub>", "mass 1", "kg"], ["m2", "m<sub>2</sub>", "mass 2", "kg"], ["v1", "v<sub>1</sub>", "velocity of 1 before", "m/s"], ["v2", "v<sub>2</sub>", "velocity of 2 before", "m/s"], ["u1", "u<sub>1</sub>", "velocity of 1 after", "m/s"], ["u2", "u<sub>2</sub>", "velocity of 2 after", "m/s"]],
      eqs: [["m1*v1 + m2*v2 = m1*u1 + m2*u2", "momentum conservation"], ["v1 - v2 = u2 - u1", "elastic: relative velocity reverses"]], given: ["m1", "m2", "v1", "v2"] },
    { id: "inelastic", name: "Perfectly inelastic collision (they stick)", pic: "Velocities with signs (right positive).",
      vars: [["m1", "m<sub>1</sub>", "mass 1", "kg"], ["m2", "m<sub>2</sub>", "mass 2", "kg"], ["v1", "v<sub>1</sub>", "velocity of 1 before", "m/s"], ["v2", "v<sub>2</sub>", "velocity of 2 before", "m/s"], ["u", "u", "common velocity after", "m/s"], ["dK", "ΔK", "change in kinetic energy", "J"]],
      eqs: [["m1*v1 + m2*v2 = (m1 + m2)*u", "momentum conservation"], ["dK = (1/2)*(m1 + m2)*u^2 - (1/2)*m1*v1^2 - (1/2)*m2*v2^2", "ΔK = K after − K before"]], given: ["m1", "m2", "v1", "v2"] },
    { id: "ballistic", name: "Ballistic pendulum", pic: "",
      vars: [["m1", "m<sub>1</sub>", "bullet mass", "kg"], ["m2", "m<sub>2</sub>", "block mass", "kg"], ["h", "h", "height of the swing", "m"], ["v1", "v<sub>1</sub>", "bullet speed", "m/s"], ["u", "u", "speed right after the hit", "m/s"]],
      eqs: [["m1*v1 = (m1 + m2)*u", "momentum conservation in the hit"], ["(1/2)*(m1 + m2)*u^2 = (m1 + m2)*g*h", "energy conservation in the swing"]], given: ["m1", "m2", "h"] },
  ];
  // table order: the body and its forces first, then the motion (acceleration, distance, speeds, time), energy last
  const KIND = { kg: 0, "kg·m²": 1, N: 2, "m/s²": 5, "rad/s²": 5, "m/s": 7, "rad/s": 7, s: 8, J: 9, W: 9 };
  const kind = (v) => (v[3] === "m" ? (/^(R|r|Rp|Ls)$/.test(v[0]) ? 3 : 6) : KIND[v[3]] ?? 3); // radii and string length describe the body; L and h are motion
  SETUPS.forEach((s) => s.vars.sort((p, q) => kind(p) - kind(q)));

  // Solve a mini model: given ids, zero ids, numeric values. Returns rows for every quantity found.
  // The symbolic part only depends on the equations and on which quantities are given / zero, so it is kept;
  // typing numbers then only re-evaluates the stored formulas.
  const CACHE = new Map();
  function symbolic(data, given, zeros) {
    const key = JSON.stringify([data.variables.map((v) => v.id), data.formulas.map((f) => f.eq), [...given].sort(), [...zeros].sort()]);
    let c = CACHE.get(key);
    if (c) return c;
    const model = E.buildModel(data);
    const res = E.solve(model, given, zeros.map((z) => "zero_" + z), { systems: true });
    const list = [];
    for (const [id, k] of res.known) if (k.how === "formula" || k.how === "system") list.push({ id, k, gf: A.generalFormula(model, res, id) });
    c = { model, res, list };
    if (CACHE.size > 300) CACHE.clear();
    CACHE.set(key, c);
    return c;
  }
  function run(data, given, zeros, values) {
    const { model, res, list } = symbolic(data, given, zeros);
    const consts = {}; for (const c of data.constants || G) consts[c.id] = c.value;
    const rows = [];
    for (const { id, k, gf } of list) {
      const vals = gf.variants.map((v) => {
        const env = Object.assign({}, consts, values);
        for (const z of zeros) env[z] = 0;
        const ev = (en) => { try { const x = E.evaluate(v.ast, en); return Number.isFinite(x) ? x : null; } catch (e) { return null; } };
        let x = ev(env);
        // 0/0 at special values (e.g. both objects have the same acceleration): take the limit by nudging one given
        // value up and down by two different amounts; accept only if all four agree, so a root that runs off to
        // infinity (or a real singularity: no solution) stays empty.
        if (x === null) for (const k of Object.keys(values)) {
          const x0 = +values[k]; if (!x0) continue;
          const at = (e) => ev(Object.assign({}, env, { [k]: x0 * (1 + e) }));
          const ys = [1e-6, -1e-6, 1e-7, -1e-7].map(at);
          if (ys.every((y) => y !== null)) {
            const big = Math.max(...ys.map(Math.abs), 1e-300);
            if (Math.max(...ys) - Math.min(...ys) <= 1e-4 * big) { x = ys.reduce((p, q) => p + q, 0) / 4; break; }
          }
        }
        return x;
      });
      rows.push({ id, round: k.round, how: k.how, variants: gf.variants, values: vals });
    }
    rows.sort((a, b) => a.round - b.round);
    return { model, res, rows };
  }
  function sympy(data, given, zeros) {
    const ids = data.variables.map((v) => v.id), known = new Set([...given, ...zeros]);
    const py = (s) => s.replace(/\^/g, "**").replace(/\b(sqrt|sin|cos|tan)\(/g, "sp.$1(").replace(/\bpi\b/g, "sp.pi").replace(/\((\d+)\/(\d+)\)/g, "sp.Rational($1, $2)");
    let s = "import sympy as sp\n" + ids.concat(["g"]).map((i) => `${i} = sp.Symbol('${i}', real=True)`).join("\n") + "\n";
    s += "eqs = [\n" + data.formulas.map((f) => { const [l, r] = f.eq.split("="); return `    sp.Eq(${py(l.trim())}, ${py(r.trim())}),  # ${f.name.replace(/<[^>]+>/g, "")}`; }).join("\n") + "\n]\n";
    if (zeros.length) s += `eqs = [e.subs({${zeros.map((z) => z + ": 0").join(", ")}}) for e in eqs]\n`;
    const unk = ids.filter((i) => !known.has(i));
    s += `sol = sp.solve(eqs, [${unk.join(", ")}], dict=True)\nfor s_ in sol:\n    print({k: sp.simplify(v) for k, v in s_.items()})\n`;
    return s;
  }
  // "45 km/h", "30°", "1.5e3", "20 °C" -> SI value for a quantity whose SI unit is varUnit. Throws on bad input.
  const Un = root.Units || (typeof require !== "undefined" ? require("./units.js") : null);
  function parseVal(x, varUnit, id, pick) {
    if (x === undefined || x === null || String(x).trim() === "") return null;
    const { num, unit } = Un.splitValue(x); // a number or a little calculation, optionally followed by a unit
    if (!Number.isFinite(num)) throw new Error(`can't read "${x}"`);
    return Un.toSI(num, unit || pick || "", varUnit, BASE.units, Un.isAbsTemp({ unit: varUnit, id: id || "" }));
  }

  // ---------- UI ----------
  // unit picker next to a given value (same list as the Formula Finder; "" = SI unit). A unit typed in the box wins.
  const uSel = (id, unit, cur) => { if (cur === undefined && unit === "rad") cur = "°"; /* angles: degrees unless you pick rad */ const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c])), si = unit === "1" ? "" : unit, list = Un.choices(unit, BASE.units, cur);
    return list.length < 2 ? "" : `<select class="usel" data-id="${id}" data-f="u">` + list.map((u) => `<option value="${u === si ? "" : esc(u)}"${(u === si ? !cur : u === cur) ? " selected" : ""}>${esc(u || "–")}</option>`).join("") + "</select>"; };
  // side menu: one entry per kind of situation; close variants are switched with buttons above the table
  // Side menu: one entry per kind of situation. Each variant has a path of choices; each level of the path is one row of buttons.
  const MENU = [
    ["Motion", [["Several phases, one object", [["phases", []]]], ["Two objects (meet / overtake)", [["two", []]]]]],
    ["Forces", [["Incline", [["incl_down", ["sliding down"]], ["incl_up", ["sliding up, slowing"]], ["incl_static", ["at rest, about to slip"]]]],
      ["Air drag", [["incl_drag", ["sliding down a slope", "top speed"]], ["fall_term", ["falling", "top speed"]], ["fall_heat", ["falling", "heat produced"]], ["flat_drag", ["driving on flat ground, top speed"]]]],
      ["Pulley", [["atwood", ["two hanging masses", "light pulley"]], ["atwood_I", ["two hanging masses", "pulley has mass (I)"]], ["table", ["one on a table, one hanging"]]]],
      ["Elevator / scale", [["elevator", []]]]]],
    ["Circular motion", [["Curve", [["flat_curve", ["flat"]], ["bank0", ["banked", "no friction needed"]], ["bank_max", ["banked", "max speed"]], ["bank_min", ["banked", "min speed"]]]],
      ["Vertical circle", [["loop_top", ["at the top"]], ["loop_bottom", ["at the bottom"]]]], ["Conical pendulum", [["conical", []]]]]],
    ["Rotation", [["Rolling", [["rolling", ["Forces"]], ["rolling_E", ["Energy"]]]]]],
    ["Collisions", [["Collision", [["elastic", ["elastic"]], ["inelastic", ["they stick", "then move on together"]], ["ballistic", ["they stick", "then swing up (ballistic pendulum)"]]]]]],
    ["Fields", [["Charge in a magnetic field", [["qB_circle", ["circular path"]], ["qB_select", ["straight through (velocity selector)"]]]]]],
    ["Custom", [["Your own equations", [["own", []]]]]],
  ];
  // hovers on variant buttons that name a method, saying when to pick it
  const BTIP = { rolling: "Use when the question involves the angle, acceleration, friction or time (Newton's 2nd law + torque)",
    rolling_E: "Use when a height drop is linked to speed or spin, on any track shape (energy conservation; gives no time)" };
  const GROUP = {}; MENU.forEach(([, items]) => items.forEach(([name, vs]) => vs.forEach(([id, path]) => (GROUP[id] = { name, vs, path }))));
  // rows of buttons for the current variant: at each level, the choices that fit the choices above it
  function choiceRows(mode) {
    const { vs, path } = GROUP[mode], rows = [];
    for (let k = 0; k < path.length; k++) {
      const pre = path.slice(0, k).join("\u0001"), seen = new Map();
      vs.forEach(([id, p]) => { if (p.length > k && p.slice(0, k).join("\u0001") === pre && !seen.has(p[k])) seen.set(p[k], id); });
      if (seen.size > 1) rows.push([...seen].map(([lab, id]) => [id, lab, lab === path[k]]));
    }
    return rows;
  }
  function mount(el) {
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const fmt = (x) => UI.num(x);
    const saved = JSON.parse(localStorage.getItem("ff-motion") || "{}");
    const st = saved.st || {}; let mode = (location.hash && (GROUP[location.hash.slice(1)] || location.hash === "#two") ? location.hash.slice(1) : saved.mode) || "phases", nPh = saved.n || 2, meet = saved.meet !== false;
    const save = () => localStorage.setItem("ff-motion", JSON.stringify({ st, mode, n: nPh, meet }));
    el.innerHTML = `<main class="split slim three"><aside class="side"><ul class="menu">${MENU.map(([g, items]) => `<li class="domain d-mech">${UI.tc(g)}</li>` + items.map(([name, vs]) => `<li data-mode="${vs[0][0]}">${name}</li>`).join("")).join("")}</ul></aside>
<section class="content"><div class="row"><h2 id="moTitle" style="margin:0"></h2><span style="flex:1"></span><button class="link" id="moReset" data-tip="Clear this table">Reset</button><button class="link" id="moPy" data-tip="Copy as a SymPy cell">SymPy</button></div><div id="moOpts" class="mo-opts"></div>
<div id="moPic" class="muted small" style="margin:4px 0 12px"></div>
<div class="cols"><div style="flex:1 1 560px"><table class="t" id="moTab"></table><div id="moOdeIn" hidden></div>
<div class="row" style="margin-top:10px;align-items:center"><span id="moRelL" class="muted small" style="white-space:nowrap">Extra relation</span><input id="moRel" style="flex:1;min-width:260px" placeholder="m2 = 2*m1" data-tip="Your own equations: d(x, t) is the derivative dx/dt"></div><div id="moPrev" class="eqprev"></div><div id="moBad" class="bad small"></div><div id="moOde" hidden style="margin-top:12px"></div></div>
</div>
<details class="py hidden" id="moCodeD"><summary class="small muted">SymPy code</summary><pre class="py" id="moCode"></pre></details></section>
<aside class="eqcol eqside"><table class="t" style="width:100%"><tr><th>Equations</th></tr></table><ol id="moEq"></ol></aside></main>`;
    const $ = (s) => el.querySelector(s);
    function current() {
      if (mode === "phases") return { data: phaseData(nPh, $("#moRel").value), title: "Several phases, one object", pic: "" };
      if (mode === "two") return { data: twoData(meet, $("#moRel").value), title: "Two objects at the same time", pic: "Same clock t for both." };
      if (mode === "own") return { data: ownData($("#moRel").value), title: "Your own equations", pic: "g, π and the booklet constants are known." };
      const s = SETUPS.find((x) => x.id === mode);
      return { data: addRelations(s.vars.slice(), s.eqs.slice(), $("#moRel").value), setup: s, title: GROUP[mode].name, pic: s.pic };
    }
    function opts() {
      $("#moOpts").innerHTML = mode === "phases" ? `<span class="muted small" style="margin:0 6px 0 0">Phases</span><span class="seg">${[1, 2, 3, 4].map((k) => `<button data-n="${k}" class="${k === nPh ? "on" : ""}">${k}</button>`).join("")}</span>` :
        mode === "two" ? `<span class="seg"><button data-meet="1" class="${meet ? "on" : ""}">they meet</button><button data-meet="0" class="${meet ? "" : "on"}">no meeting</button></span>` :
        choiceRows(mode).map((r) => `<span class="seg">${r.map(([id, lab, on]) => `<button data-mode="${id}" class="${on ? "on" : ""}"${BTIP[id] ? ` data-tip="${BTIP[id]}"` : ""}>${lab}</button>`).join("")}</span>`).join("");
    }
    function stateOf(id) { return (st[mode] = st[mode] || {})[id] || { k: "", v: "" }; }
    function solveNow(data) {
      const s = st[mode] || {};
      const has = (id) => data.vars.some((v) => v[0] === id);
      const given = Object.keys(s).filter((id) => s[id].k === "given" && has(id)), zeros = Object.keys(s).filter((id) => s[id].k === "zero" && has(id));
      const values = {}, bad = data.bad.slice();
      for (const id of given) { const vu = data.vars.find((v) => v[0] === id)[3]; try { const x = parseVal(s[id].v, vu, id, s[id].u ?? (vu === "rad" ? "°" : "")); if (x !== null) values[id] = x; } catch (e) { bad.push(id + ": " + e.message); } }
      return { d: mkData(data.vars, data.eqs, zeros, data.consts), given, zeros, values, bad };
    }
    function table() {
      const cur = current();
      if (cur.setup && !st[mode]) { st[mode] = {}; cur.setup.given.forEach((g) => (st[mode][g] = { k: "given", v: "" })); }
      $("#moTitle").textContent = cur.title; $("#moPic").innerHTML = cur.pic; $("#moPic").hidden = !cur.pic; opts();
      el.querySelectorAll(".menu li[data-mode]").forEach((li) => { const on = GROUP[li.dataset.mode].vs === GROUP[mode].vs; li.classList.toggle("on", on); if (on) li.dataset.mode = mode; });
      $("#moRel").dataset.tip = "Names: " + cur.data.vars.map((v) => v[0]).join(", ");
      $("#moRel").placeholder = mode === "own" ? "m*g*h = 1/2*m*v^2;  v = omega*r" : "m2 = 2*m1"; $("#moRelL").textContent = mode === "own" ? "Equations" : "Extra relation";
      $("#moTab").innerHTML = '<tr><th></th><th>quantity</th><th></th><th data-tip="Every formula here is checked with random numbers">result</th></tr>' + cur.data.vars.map(([id, sym, name, unit]) => {
        const c = stateOf(id);
        return `<tr data-row="${id}"><td class="sym" data-tip="${esc(id)}">${sym}</td><td>${name} <span class="muted small">${esc(unit === "1" ? "" : unit)}</span></td><td><span class="seg st">${[["", "?"], ["given", "given"], ["zero", "0"]].map(([k, t]) => `<button data-id="${id}" data-k="${k}" class="${c.k === k ? "on" : ""}">${t}</button>`).join("")}</span></td>` +
          `<td>${c.k === "given" ? `<input data-id="${id}" data-f="v" value="${esc(c.v)}">${uSel(id, unit, c.u)}` : ""}<span class="out" id="mo_${id}"></span></td></tr>`;
      }).join("");
      const ode = mode === "own" ? ownODE($("#moRel").value) : null;
      $("#moTab").hidden = !!ode; $("#moOde").hidden = $("#moOdeIn").hidden = !ode;
      if (ode) return stepper(ode);
      results();
    }
    // time stepping inside Your own equations: the shared panel of Graphs → Step Through Time, kept in st.own.__ode
    let odePanel = null;
    function stepper() {
      if (!odePanel) odePanel = OD.panel($("#moOde"), () => ((st.own = st.own || {}).__ode = st.own.__ode || { v: {} }), save, $("#moOdeIn")); // boxes above the equations, like the table
      const sys = odePanel.update($("#moRel").value);
      $("#moBad").textContent = sys.bad.length ? "Can't read: " + sys.bad.join("; ") : "";
      const eqs = odeHTML(sys);
      $("#moEq").innerHTML = eqs.map((h) => `<li><span class="eq">${h}</span></li>`).join("");
      $("#moPrev").innerHTML = eqs.join('<span class="eqsep"></span>');
    }
    // d(x, t) = … lines drawn as dx/dt = …, helper lines as name = …
    function odeHTML(sys) {
      const dt = (id) => '<span class="frac"><span class="num">d' + E.nameSym(id) + '</span><span class="den">dt</span></span>';
      return sys.states.map((x) => dt(x.id) + " = " + E.render(x.ast, E.nameSym)).concat(sys.helpers.map((h) => E.nameSym(h.id) + " = " + E.render(h.ast, E.nameSym)));
    }
    // the typed equations drawn as maths, live while typing (the solve itself runs on Enter / leaving the box)
    const BOOKSYM = new Map(BASE.variables.concat(BASE.constants).map((v) => [v.id, v.sym]));
    function preview() {
      const ok = DV.expand($("#moRel").value.split(/[;\n]/).map((l) => l.trim()).filter(Boolean)).filter((l) => typeof l === "string" && E.mathHTML(l));
      $("#moPrev").innerHTML = ok.length ? E.mathHTML(ok.join(";"), (n) => BOOKSYM.get(n) || ownSym(n)) : "";
    }
    el.addEventListener("keyup", (e) => {
      if (e.target.id !== "moRel") return;
      const ode = mode === "own" && ownODE(e.target.value);
      if (!ode) preview(); else $("#moPrev").innerHTML = odeHTML(ode).join('<span class="eqsep"></span>');
    });
    function results() {
      const cur = current(), { d, given, zeros, values, bad } = solveNow(cur.data);
      if (cur.setup && cur.setup.dir) { const q = values.q, p = $("#moPic"); p.textContent = !Number.isFinite(q) || q === 0 ? cur.pic : q > 0 ? "Positive charge: curves toward v × B (right-hand rule). Exits d from the entry point on that side." : "Negative charge: curves opposite to v × B (opposite the right-hand rule). Exits d from the entry point on that side."; }
      $("#moBad").textContent = bad.length ? "Can't read: " + bad.join("; ") : "";
      preview();
      let r;
      try { r = run(d, given, zeros, values); } catch (e) { $("#moBad").textContent = e.message; return; }
      $("#moEq").innerHTML = r.model.formulas.map((f) => `<li><span class="eq">${E.formulaHTML(r.model, f)}</span></li>`).join("");
      el.querySelectorAll(".out").forEach((o) => (o.innerHTML = ""));
      for (const row of r.rows) {
        const o = el.querySelector("#mo_" + row.id), v = r.model.vars.get(row.id);
        if (!o) continue;
        const nums = row.values.filter((x) => x !== null);
        o.innerHTML = row.variants.map((va) => `<span class="eq">= ${E.render(va.ast, r.model.sym)}</span>`).join(" <span class='muted'>or</span> ") +
          (nums.length ? ` <span class="val">= ${outNums(row.id, v, nums)}</span>` : "") +
          (row.variants.length ? "" : ' <span class="tag cond" data-tip="Found, but no formula passed the random-number check. SymPy can solve it.">unchecked</span>');
      }
      evenRows();
    }
    // a result in the unit picked beside it (angles in ° unless rad is picked); made-up names are shown in SI
    function outNums(id, v, nums) {
      const c = stateOf(id), ou = c.ou !== undefined ? c.ou : v.unit === "rad" ? "°" : "", sel = uSel(id, v.unit, ou).replace('data-f="u"', 'data-f="ou"');
      let shown = nums;
      if (ou) { try { shown = nums.map((x) => Un.fromSI(x, ou, v.unit, BASE.units, Un.isAbsTemp({ unit: v.unit, id }))); } catch (e) { shown = nums; } }
      const unitTxt = sel ? "" : v.unit === "1" ? (v.name ? "" : '<span class="muted small" data-tip="A name you made up: shown in SI units">SI</span>') : v.unit;
      return shown.map(fmt).join(" or ") + " " + (sel || unitTxt);
    }
    // rows share one height (the tallest this setup has needed, up to room for one fraction), so toggling given/0
    // rarely moves the table; a row with a taller result (nested fractions) grows on its own instead of stretching all
    const rowH = {}, CAP = 72;
    function evenRows() {
      const rows = [...el.querySelectorAll("#moTab tr[data-row]")];
      rows.forEach((tr) => (tr.style.height = ""));
      const hs = rows.map((tr) => tr.offsetHeight);
      rowH[mode] = Math.min(CAP, Math.max(rowH[mode] || 0, 48, ...hs.filter((h) => h <= CAP)));
      rows.forEach((tr, i) => (tr.style.height = hs[i] > rowH[mode] ? "" : rowH[mode] + "px"));
    }
    el.addEventListener("click", (e) => {
      const t = e.target.closest("button, li[data-mode]"); if (!t) return;
      // re-clicking what is already picked does nothing (no animation replay)
      if ((t.dataset.mode && t.dataset.mode === mode) || (t.dataset.n && +t.dataset.n === nPh) || (t.dataset.meet && (t.dataset.meet === "1") === meet) || (t.dataset.k !== undefined && t.dataset.id && stateOf(t.dataset.id).k === t.dataset.k)) return;
      if (t.dataset.mode) { mode = t.dataset.mode; $("#moRel").value = (st[mode] && st[mode].__rel) || ""; $("#moCodeD").classList.add("hidden"); $("#moPy").textContent = "SymPy"; }
      else if (t.dataset.n) nPh = +t.dataset.n;
      else if (t.dataset.meet) meet = t.dataset.meet === "1";
      else if (t.dataset.k !== undefined && t.dataset.id) { const c = stateOf(t.dataset.id); st[mode][t.dataset.id] = Object.assign(c, { k: t.dataset.k }); }
      else if (t.id === "moReset") { delete st[mode]; $("#moRel").value = ""; if (odePanel) odePanel.reset(); save(); table(); if (window.UI && UI.rise) { UI.rise([...$("#moTab").rows].slice(1)); UI.rise($("#moEq").children); } return; }
      else if (t.id === "moPy") { const { d, given, zeros } = solveNow(current().data); const code = sympy(d, given, zeros); $("#moCode").textContent = code; $("#moCodeD").classList.remove("hidden"); const fail = () => ($("#moCodeD").open = true); if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => (t.textContent = "Copied"), fail); else fail(); return; }
      else return;
      const below = [$("#moRel").parentElement, $("#moBad")], y0 = below.map((x) => x.offsetTop), h0 = $("#moTab").offsetHeight;
      // a variant button left of the current one: the new setup comes in from the left, otherwise from the right
      const sibs = t.tagName === "BUTTON" ? [...t.parentElement.children] : [], fromL = sibs.indexOf(t) < sibs.findIndex((x) => x.classList.contains("on"));
      save(); table();
      // what sits under the table slides along with it: after removed rows have popped when it shrinks, right away when it grows
      if ((t.dataset.n || t.dataset.meet) && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const wait = $("#moTab").offsetHeight < h0 ? 300 : 0;
        below.forEach((x, i) => { const dy = y0[i] - x.offsetTop; if (dy) x.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 560, delay: wait, easing: "cubic-bezier(.34,1.3,.64,1)", fill: "backwards" }); });
      }
      if (t.dataset.mode && window.UI) { const m = el.querySelector(".content"); m.classList.remove("pane-r", "pane-l"); void m.offsetWidth; m.classList.add(fromL ? "pane-l" : "pane-r"); }
      // new phases / a new setup: the rows and formulas that are new rise in
      // (a new setup slides in as a whole, so its rows only get remembered, not animated a second time)
      if ((t.dataset.mode || t.dataset.n || t.dataset.meet) && window.UI && UI.pop) { const o = { seed: !!t.dataset.mode }; UI.pop($("#moTab"), o); UI.pop($("#moEq"), o); }
      else if (t.dataset.k !== undefined && window.UI && UI.pop) UI.pop($("#moEq")); // given/0/?: the formulas that change move, pop or rise
    });
    el.addEventListener("input", (e) => {
      const t = e.target;
      if (t.dataset.id) { const c = stateOf(t.dataset.id); c[t.dataset.f === "u" || t.dataset.f === "ou" ? t.dataset.f : "v"] = t.value; st[mode][t.dataset.id] = c; save(); results(); }
      if (t.id === "moRel") { (st[mode] = st[mode] || {}).__rel = t.value; save(); table(); t.focus(); }
    });
    $("#moRel").value = (st[mode] && st[mode].__rel) || "";
    table(); if (window.UI && UI.pop) { UI.pop($("#moTab"), { seed: true }); UI.pop($("#moEq"), { seed: true }); }
    // work out every setup's formulas in the background, so picking one later is instant
    const todo = SETUPS.slice();
    const warm = () => { const s = todo.shift(); if (!s) return; try { symbolic(mkData(s.vars, s.eqs, []), s.given, []); } catch (e) { /* shown when picked */ } setTimeout(warm, 30); };
    setTimeout(warm, 400);
  }
  const api = { phaseData, twoData, SETUPS, mkData, run, sympy, parseVal, addRelations, mount, ownData, ownODE };
  root.Motion = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
