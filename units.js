// Unit parsing and conversion to SI. Dimensions are [kg, m, s, A, K, mol], as in data.js.
(function (root) {
  const D = (kg, m, s, A, K, mol) => [kg || 0, m || 0, s || 0, A || 0, K || 0, mol || 0];
  // base symbol -> [factor to SI, dims]
  const BASE = {
    m: [1, D(0, 1)], g: [1e-3, D(1)], s: [1, D(0, 0, 1)], A: [1, D(0, 0, 0, 1)], K: [1, D(0, 0, 0, 0, 1)], mol: [1, D(0, 0, 0, 0, 0, 1)],
    N: [1, D(1, 1, -2)], J: [1, D(1, 2, -2)], W: [1, D(1, 2, -3)], Pa: [1, D(1, -1, -2)], C: [1, D(0, 0, 1, 1)], V: [1, D(1, 2, -3, -1)],
    "Ω": [1, D(1, 2, -3, -2)], ohm: [1, D(1, 2, -3, -2)], T: [1, D(1, 0, -2, -1)], Wb: [1, D(1, 2, -2, -1)], F: [1, D(-1, -2, 4, 2)], H: [1, D(1, 2, -2, -2)],
    S: [1, D(-1, -2, 3, 2)], Hz: [1, D(0, 0, -1)], L: [1e-3, D(0, 3)], l: [1e-3, D(0, 3)], min: [60, D(0, 0, 1)], h: [3600, D(0, 0, 1)],
    eV: [1.602e-19, D(1, 2, -2)], atm: [101325, D(1, -1, -2)], bar: [1e5, D(1, -1, -2)], cal: [4.186, D(1, 2, -2)], Wh: [3600, D(1, 2, -2)],
    rad: [1, D()], deg: [Math.PI / 180, D()], "°": [Math.PI / 180, D()], rpm: [(2 * Math.PI) / 60, D(0, 0, -1)], "%": [0.01, D()],
    "°C": [1, D(0, 0, 0, 0, 1)], degC: [1, D(0, 0, 0, 0, 1)], u: [1.6605e-27, D(1)], e: [1.602e-19, D(0, 0, 1, 1)],
  };
  const PREFIX = { G: 1e9, M: 1e6, k: 1e3, h: 1e2, d: 1e-1, c: 1e-2, m: 1e-3, "μ": 1e-6, "µ": 1e-6, u: 1e-6, n: 1e-9, p: 1e-12 };
  const NO_PREFIX = new Set(["min", "h", "atm", "rpm", "%", "°", "deg", "°C", "degC", "u", "rad", "e"]);
  const SUP = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁻": "-" };

  function symbol(tok) {
    if (BASE[tok]) return BASE[tok];
    for (const p of Object.keys(PREFIX)) {
      if (tok.startsWith(p) && tok.length > p.length) {
        const b = tok.slice(p.length);
        if (BASE[b] && !NO_PREFIX.has(b)) return [PREFIX[p] * BASE[b][0], BASE[b][1]];
      }
    }
    throw new Error(`unknown unit "${tok}"`);
  }
  // Parse e.g. "km/h", "kJ/(kg·K)", "g/cm³", "m s^-2", "N·m". Returns {factor, dims, celsius}.
  function parse(str) {
    let s = String(str || "").trim().replace(/[⁰¹²³⁴⁻]/g, (c) => SUP[c]).replace(/\*\*/g, "^");
    if (s === "" || s === "1") return { factor: 1, dims: D(), celsius: false };
    const celsius = s === "°C" || s === "degC";
    let pos = 0;
    const peek = () => s[pos];
    const ws = () => { while (s[pos] === " ") pos++; };
    function factorExpr() { // product/quotient of terms
      let r = term(); ws();
      for (;;) {
        ws();
        const c = peek();
        if (c === "/" ) { pos++; const t = term(); r = mul(r, pow(t, -1)); }
        else if (c === "·" || c === "*" || c === "⋅" || c === ".") { pos++; r = mul(r, term()); }
        else if (c && c !== ")" ) { if (/[A-Za-zΩμµ°%]/.test(c)) r = mul(r, term()); else throw new Error(`can't read "${s}"`); }
        else return r;
      }
    }
    function term() {
      ws();
      let base;
      if (peek() === "(") { pos++; base = factorExpr(); if (peek() !== ")") throw new Error(`missing ) in "${s}"`); pos++; }
      else if (peek() === "1" && /[\s/]|$/.test(s[pos + 1] || "")) { pos++; base = { factor: 1, dims: D() }; }
      else {
        const m = s.slice(pos).match(/^(°C|degC|[A-Za-zΩμµ°%]+)/);
        if (!m) throw new Error(`can't read "${s}"`);
        pos += m[0].length;
        const [f, d] = symbol(m[0]);
        base = { factor: f, dims: d };
      }
      const e = s.slice(pos).match(/^\^?\(?(-?\d+(?:\.\d+)?)\)?/);
      if (e && (s[pos] === "^" || /^-?\d/.test(s.slice(pos)))) { pos += e[0].length; base = pow(base, Number(e[1])); }
      return base;
    }
    const mul = (a, b) => ({ factor: a.factor * b.factor, dims: a.dims.map((x, i) => x + b.dims[i]) });
    const pow = (a, n) => ({ factor: Math.pow(a.factor, n), dims: a.dims.map((x) => x * n) });
    const r = factorExpr();
    if (pos < s.length) throw new Error(`can't read "${s}"`);
    return { factor: r.factor, dims: r.dims, celsius };
  }
  const same = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1e-9);
  const dimText = (d) => { const n = ["kg", "m", "s", "A", "K", "mol"]; const p = d.map((x, i) => (x ? n[i] + (x !== 1 ? "^" + x : "") : "")).filter(Boolean); return p.length ? p.join("·") : "no unit"; };

  // Convert `value` typed in `unitStr` to SI for a variable whose SI unit is `varUnit` (a key of data.units).
  // `absTemp`: the variable is an absolute temperature (°C gets +273.15). Throws with a readable message.
  function toSI(value, unitStr, varUnit, unitsTable, absTemp) {
    const want = unitsTable[varUnit];
    const u = parse(unitStr === undefined || String(unitStr).trim() === "" ? varUnit : unitStr);
    const angular = varUnit === "rad/s" || varUnit === "rad/s²";
    if (/^\s*(k|M|G)?Hz\s*$/.test(unitStr || "") && angular) throw new Error("Hz is cycles per second. For ω use rad/s or rpm (ω = 2πf).");
    if (!same(u.dims, want)) throw new Error(`${unitStr} doesn't fit this quantity (needs ${varUnit}, which is ${dimText(want)})`);
    if (u.celsius) return absTemp ? value + 273.15 : value;
    return value * u.factor;
  }
  function fromSI(x, unitStr, varUnit, unitsTable, absTemp) {
    const u = parse(unitStr);
    if (!same(u.dims, unitsTable[varUnit])) throw new Error(`${unitStr} doesn't fit (${varUnit})`);
    if (u.celsius) return absTemp ? x - 273.15 : x;
    return x / u.factor;
  }
  // "1,5" or "1.5e3" or "2·10^-3" -> number
  function parseNumber(s) {
    s = String(s).trim().replace(",", ".").replace(/\s*[·x×*]\s*10\^?\(?(-?\d+)\)?/, "e$1").replace("−", "-");
    if (s === "") return null;
    const v = Number(s);
    return Number.isFinite(v) ? v : NaN;
  }
  // °C needs +273.15 only for absolute temperatures, not for differences (ΔT) or per-degree units
  const isAbsTemp = (v) => v.unit === "K" && !/^d/.test(v.id);
  // units offered in the unit pickers, smallest first ("" = the SI unit itself)
  const COMMON = { N: "N kN mN", "N/m": "N/m N/cm kN/m", mol: "mol mmol", "kg·m/s": "kg·m/s g·cm/s", "N·m": "N·m kN·m", m: "m cm mm km μm nm", s: "s ms min h", kg: "kg g mg u", "m/s": "m/s km/h", K: "K °C", Pa: "Pa kPa hPa bar atm", "m³": "m³ L mL cm³", "m²": "m² cm² mm²",
    J: "J kJ MJ kWh eV cal", W: "W kW MW", C: "C mC μC nC e", "Ω": "Ω mΩ kΩ", A: "A mA", V: "V mV kV", T: "T mT μT", rad: "rad °", "rad/s": "rad/s rpm", "J/(kg·K)": "J/(kg·K) kJ/(kg·K)", "J/kg": "J/kg kJ/kg", "kg/m³": "kg/m³ g/cm³ kg/L", "1": "%" };
  function choices(unit, units, cur) {
    const si = unit === "1" ? "" : unit;
    const size = (x) => { try { return toSI(1, x, unit, units, false); } catch (e) { return 1; } };
    const list = [...new Set([si, ...(COMMON[unit] || unit).split(" ")])].filter((x) => x !== "1");
    if (cur && !list.includes(cur)) list.push(cur);
    return list.sort((a, b) => size(a || unit) - size(b || unit));
  }
  const api = { parse, toSI, fromSI, parseNumber, dimText, isAbsTemp, choices };
  root.Units = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
