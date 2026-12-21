// How the app is navigated FROM a question. Plain data: edit freely.
//  SUB    : sub-groups of quantities inside each Formula Finder topic, most used first.
//           Quantities not listed here are shown at the end under "Other".
//  SYN    : words you'd read in a question -> quantities the search should show.
//  ROUTES : words you'd read in a question -> the page/setup that solves that kind of question.
//           "topics" also shows the route as a link under those Formula Finder topics.
(function (root) {
  const SUB = {
    "Kinematics": [["Position & distance", ["x0", "x", "dx", "y0", "y", "dy"]], ["Velocity", ["v0", "v", "dv", "vavg"]], ["Acceleration & time", ["a", "t"]],
      ["Projectile", ["v0x", "v0y", "alpha0", "hmax", "Rrange"]]],
    "Circular motion & rotation": [["Circle", ["Rc", "v", "Tp", "ac"]], ["Angle & angular speed", ["omega0", "omega", "dtheta", "alpha", "at", "atot"]],
      ["Torque & inertia", ["tau", "rt", "thtau", "I", "Icm", "dax", "Lrod"]], ["Angular momentum", ["Lam", "thL", "Ii", "If"]]],
    "Forces": [["Mass & weight", ["m", "w", "Fnet"]], ["Contact forces", ["FN", "thN", "FT"]], ["Friction", ["fk", "muk", "fsmax", "mus"]],
      ["Spring", ["Fs", "k", "xs"]], ["Circular", ["Fc"]], ["Drag", ["Fd", "CD", "Ad", "rhof"]], ["Density & volume", ["dens", "Vs"]]],
    "Work & energy": [["Energy", ["Ki", "Kf", "Ui", "Uf", "dU", "Eth"]], ["Work", ["W", "F", "d", "thW", "Wg", "Wnc", "Wfk", "Wnet", "Ws"]],
      ["Spring", ["xsi", "xsf"]], ["Power", ["P"]]],
    "Momentum & collisions": [["Before", ["m1", "m2", "v1i", "v2i"]], ["After", ["v1f", "v2f", "vf"]], ["Momentum & impulse", ["p", "dp", "J", "Favg"]]],
    "Heat": [["Temperature", ["T1", "T2", "dT"]], ["Heat", ["Q", "c", "Lf", "Lv"]], ["Conduction", ["Pcond", "kc", "As", "dth", "Ds", "Th", "Tc"]],
      ["Radiation", ["Prad", "emis", "Tobj", "Tsur"]], ["Expansion", ["dL", "L0", "alphaL", "dA", "A0", "beta"]]],
    "Gases": [["State", ["n", "p1", "p2", "V1", "V2", "dV"]], ["Energy & work", ["Wgas", "Eint", "dEint", "CV", "Cp", "gamma", "fdof"]],
      ["Entropy", ["dS", "dSsur", "dSu"]], ["Molecules", ["Nm", "M", "mmol", "Kavg", "vrms", "vmean", "vp", "lam", "rmol", "tauf"]]],
    "Heat engines & heat pumps": [["Heats & work", ["QH", "QC", "Wc"]], ["Efficiency & COP", ["eta", "KR", "KP"]], ["Best possible (Carnot)", ["etaC", "KRC", "KPC"]]],
    "Electric charges & fields": [["Charges & force", ["q", "q1", "q2", "Fe", "re", "FE"]], ["Field", ["E", "lamc", "sigc", "dE"]],
      ["Potential & energy", ["DV", "Vp", "Vf", "Uel"]], ["Dipole", ["pdip", "ddip", "thdip", "Udip"]]],
    "Current & resistance": [["Circuit", ["Icur", "Rres", "Qch"]], ["Wire", ["rho", "Lw", "Ac", "dwire", "sigmac"]], ["Temperature", ["R0", "rho0", "alphaR"]], ["Carriers", ["vd", "nc", "Jd"]]],
    "Magnetism": [["Field & force on a charge", ["B", "FB", "thB"]], ["Wires", ["Fw", "thIB", "I1", "I2", "dw", "rB"]], ["Loops & coils", ["Nt", "Al", "sq", "thn", "mu", "Um", "Rl", "xax", "nt", "Ls"]],
      ["Hall effect", ["VH", "lH"]]],
    "Gravitation": [["Force", ["Fg", "Mb", "rg", "rgf"]], ["Orbits & escape", ["Tp", "asemi", "vesc", "Rp"]]],
  };
  const SYN = {
    height: ["y0", "y", "dy", "hmax"], ground: ["y"], thrown: ["v0", "y0", "y", "t"], throw: ["v0", "y0", "y", "t"], hits: ["y", "t"], high: ["y0", "y", "dy", "hmax"], drop: ["y0", "y", "dy"], fall: ["y0", "y", "dy", "t"], speed: ["v0", "v"], velocit: ["v0", "v", "vavg"],
    distance: ["dx", "d"], far: ["dx", "d", "Rrange"], position: ["x0", "x", "y0", "y"], time: ["t", "Tp"], long: ["t", "dx"], angle: ["alpha0", "thN", "thW", "dtheta"],
    force: ["Fnet", "F", "FN", "FT"], push: ["F"], pull: ["F", "FT"], tension: ["FT"], normal: ["FN"], friction: ["fk", "muk", "fsmax", "mus", "Eth"], spring: ["k", "Fs", "xs", "xsi", "xsf"],
    energy: ["Ki", "Kf", "Ui", "Uf", "Eth"], kinetic: ["Ki", "Kf"], potential: ["Ui", "Uf", "dU", "DV"], thermal: ["Eth", "Q"], lost: ["Eth", "Wnc"], work: ["W", "Wnet", "Wnc", "Wgas", "Wc"],
    power: ["P", "Pcond"], mass: ["m", "m1", "m2"], weigh: ["m", "w"], radius: ["Rc", "rg", "Rp"], period: ["Tp"], rpm: ["omega"], rotat: ["omega", "alpha", "I", "tau"],
    torque: ["tau"], inertia: ["I"], momentum: ["p", "dp", "Lam"], impulse: ["J"], temperatur: ["T1", "T2", "dT"], heat: ["Q", "QH", "QC"], pressure: ["p1", "p2"], volume: ["V1", "V2", "dV"],
    efficien: ["eta", "etaC"], cop: ["KR", "KP"], coefficient: ["KR", "KP", "muk", "mus"], freezer: ["KR", "KRC"], fridge: ["KR", "KRC"], refrigerator: ["KR", "KRC"], "heat pump": ["KP", "KPC"],
    entropy: ["dS", "dSu"], charge: ["q", "q1", "q2"], voltage: ["DV"], current: ["Icur"], resist: ["Rres", "rho"], field: ["E", "B"], magnetic: ["B", "FB", "Fw"], flux: ["Phi", "dPhi"], emf: ["emf"],
  };
  // words in a question -> situations (Formula Finder) to tick
  const CSYN = {
    "thrown up": ["free_fall"], "thrown vertically": ["free_fall"], "straight up": ["free_fall"], vertically: ["free_fall"], dropped: ["free_fall", "from_rest"], "falls": ["free_fall"],
    "from rest": ["from_rest"], "at rest": ["from_rest"], standstill: ["from_rest"], "comes to a stop": ["ends_at_rest"], "stops": ["ends_at_rest"], "constant velocity": ["const_vel"], "constant speed": ["const_vel"],
    "not constant": ["var_acc"], "varies": ["var_acc"], "a(t)": ["var_acc"], projectile: ["projectile"], thrown: ["projectile", "free_fall"], launched: ["projectile"], horizontal: ["horizontal_launch"],
    "constant pressure": ["isobaric"], isobaric: ["isobaric"], "constant volume": ["isochoric"], "closed container": ["isochoric"], "constant temperature": ["isothermal"], "temperature does not change": ["isothermal"],
    "no heat": ["adiabatic"], insulated: ["adiabatic"], adiabatic: ["adiabatic"], diatomic: ["diatomic"], monatomic: ["monatomic"], monoatomic: ["monatomic"],
    "no friction": ["no_nc"], frictionless: ["no_nc"], smooth: ["no_nc"], height: ["pe_gravity"], spring: ["pe_spring"],
    "orbit": ["circ_orbit"], carnot: ["carnot"], "best possible": ["carnot"], melt: ["melting"], boil: ["boiling"], evaporat: ["boiling"],
    // more wordings, as exam questions put them (also used by the question reader)
    collide: ["momentum_cons"], collision: ["momentum_cons"], dock: ["momentum_cons", "perfectly_inelastic"], "stick together": ["momentum_cons", "perfectly_inelastic"], "sticks to": ["momentum_cons", "perfectly_inelastic"],
    "move together": ["momentum_cons", "perfectly_inelastic"], combined: ["perfectly_inelastic"], embed: ["momentum_cons", "perfectly_inelastic"], "elastic collision": ["elastic"], explode: ["momentum_cons", "both_rest"], recoil: ["momentum_cons", "both_rest"],
    "temperature of the gas does not change": ["isothermal"], "temperature stays": ["isothermal"], "temperature remains": ["isothermal"], "at constant temperature": ["isothermal"],
    "pressure is constant": ["isobaric"], "pressure remains": ["isobaric"], "volume is constant": ["isochoric"], "rigid container": ["isochoric"], "thermally insulated": ["adiabatic"],
    helium: ["monatomic"], argon: ["monatomic"], neon: ["monatomic"], nitrogen: ["diatomic"], oxygen: ["diatomic"], "same height": ["same_height"], "level ground": ["same_height"],
    "air resistance": ["drag_only"], "drag force": ["drag_only"], diameter: ["circular_surface"], "charge density": ["e_plane"], "infinite plane": ["e_plane"], "large plate": ["e_plane"],
    "horizontal surface": ["flat_surface"], "horizontal floor": ["flat_surface"], "horizontal table": ["flat_surface"], "level floor": ["flat_surface"], "point charge": ["e_point"],
    "slides down": ["pe_gravity"], "falls from": ["pe_gravity"], "dropped from": ["pe_gravity"], "above the horizontal": ["projectile"], "at an angle of": ["projectile"], sticks: ["momentum_cons", "perfectly_inelastic"],
    "solid disk": ["shape_disk"], "solid disc": ["shape_disk"], "solid cylinder": ["shape_disk"], flywheel: ["pure_rotation"], "rotates about": ["pure_rotation"], "accelerated through": ["pe_electric"], "accelerated from rest through": ["pe_electric"],
    "square loop": ["square_loop", "single_loop"], "circular loop": ["circular_loop", "single_loop"], "long straight wire": ["src_wire"], solenoid: ["src_solenoid"], heater: ["heat_from_power"], stove: ["heat_from_power"], delivers: ["heat_from_power"],
  };
  const R = (id, label, why, keys, topics) => ({ id, label, why, keys, topics: topics || [] });
  const ROUTES = [
    R("uncertainty.html", "Uncertainty", "± values, propagation, a series of measurements", ["uncertain", "±", "error", "precision", "standard deviation", "mean", "measurement", "significant", "propagat", "independent", "relative"]),
    R("motion.html#phases", "Setups & Motion → Several phases", "accelerates, then brakes / changes", ["phase", "then", "brake", "braking", "stops after", "for a period"], ["Kinematics"]),
    R("motion.html#two", "Setups & Motion → Two objects", "two bodies meet or overtake", ["meet", "overtake", "catch", "two cars", "same time", "another ball"], ["Kinematics"]),
    R("motion.html#incl_down", "Setups & Motion → Incline", "slope, ramp, hill (incl. friction, drag)", ["incline", "slope", "ramp", "hill", "slid", "inclined", "skier", "air resistance", "drag"], ["Forces", "Work & energy"]),
    R("motion.html#atwood", "Setups & Motion → Pulley", "masses on a string over a pulley", ["pulley", "atwood", "hanging", "string over", "rope over", "hangs"], ["Forces"]),
    R("motion.html#elevator", "Setups & Motion → Elevator / scale", "apparent weight", ["elevator", "lift", "scale", "apparent weight"], ["Forces"]),
    R("motion.html#flat_curve", "Setups & Motion → Curve", "car in a (banked) curve", ["curve", "banked", "turn", "roundabout", "corner", "road"], ["Circular motion & rotation", "Forces"]),
    R("motion.html#loop_top", "Setups & Motion → Vertical circle", "top/bottom of a loop or swing", ["loop", "vertical circle", "top of", "bottom of", "swing", "roller"], ["Circular motion & rotation"]),
    R("motion.html#conical", "Setups & Motion → Conical pendulum", "mass on a string in a horizontal circle", ["conical", "horizontal circle", "whirl"], ["Circular motion & rotation"]),
    R("motion.html#rolling", "Setups & Motion → Rolling", "rolls without slipping", ["roll", "without slipping", "cylinder", "sphere"], ["Circular motion & rotation", "Work & energy"]),
    R("motion.html#elastic", "Setups & Motion → Collision", "collisions, sticking, ballistic pendulum", ["collision", "collide", "stick", "elastic", "bullet", "ballistic", "impact", "dock"], ["Momentum & collisions"]),
    R("cycle.html", "pV Cycle", "a cycle of processes, pV-diagram", ["cycle", "cyclic", "pv", "diagram", "process"], ["Gases", "Heat engines & heat pumps"]),
    R("vectors.html", "Vectors & Fields", "directions, components, several charges/wires", ["vector", "direction", "component", "superposition", "resultant", "several charges", "net field"], ["Electric charges & fields", "Magnetism"]),
    R("graphs.html", "Graphs", "read slopes / areas of x(t), v(t), a(t)", ["graph", "figure shows", "slope of", "area under", "x(t)", "v(t)", "a(t)"], ["Kinematics"]),
  ];
  // Situations: display order inside each topic (others follow), situations ticked by default ("assumed"),
  // groups where ticking one unticks the rest, and refinements that need their parent situation.
  const CORDER = ["const_vel", "var_acc", "from_rest", "ends_at_rest", "free_fall", "projectile", "horizontal_launch", "same_height", "lands_y0",
    "flat_surface", "surface_only", "friction_only_force", "drag_only", "hanging",
    "no_rotation", "rolling", "pure_rotation", "no_nc", "friction_only", "pe_gravity", "pe_spring", "pe_grav_spring", "pe_newton", "pe_electric", "const_force",
    "momentum_cons", "elastic", "perfectly_inelastic", "obj2_rest", "both_rest",
    "const_alpha", "const_torque", "no_ext_torque", "axis_cm", "shape_point", "shape_disk", "shape_solid_sphere", "shape_hollow_sphere", "shape_rod",
    "no_phase", "heat_and_melt", "heat_and_boil", "melting", "boiling", "heat_from_power", "circular_surface",
    "monatomic", "diatomic", "isochoric", "isobaric", "isothermal", "adiabatic",
    "e_point", "e_line", "e_plane", "two_planes", "uniform_E",
    "src_wire", "src_loop_center", "src_loop_axis", "src_solenoid", "src_toroid", "v_perp_B", "velocity_selector", "hall", "single_loop", "circular_loop", "square_loop"];
  // always on behind the scenes (not shown); they switch off when a clashing situation is ticked, e.g. "Acceleration changes" or "Rolls"
  const IMPLIED = ["const_acc", "no_rotation"];
  const SWAP = [["const_vel", "var_acc"], ["projectile", "free_fall"], ["no_rotation", "rolling", "pure_rotation"], ["no_nc", "friction_only"],
    ["pe_gravity", "pe_spring", "pe_grav_spring", "pe_newton", "pe_electric"], ["elastic", "perfectly_inelastic"], ["obj2_rest", "both_rest"], ["monatomic", "diatomic"],
    ["isochoric", "isobaric", "isothermal", "adiabatic"], ["no_phase", "melting", "boiling", "heat_and_melt", "heat_and_boil"],
    ["e_point", "e_line", "e_plane"], ["src_wire", "src_loop_center", "src_loop_axis", "src_solenoid", "src_toroid"], ["square_loop", "circular_loop"],
    ["shape_point", "shape_disk", "shape_solid_sphere", "shape_hollow_sphere", "shape_rod"]];
  const REQUIRES = { horizontal_launch: "projectile", same_height: "projectile", lands_y0: "projectile", induced_E_inside: "induced_E_circle" };
  const api = { SUB, SYN, CSYN, ROUTES, CORDER, IMPLIED, SWAP, REQUIRES };
  if (typeof module !== "undefined") module.exports = api; else root.APP_MAP = api;
})(this);
