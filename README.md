# Formula finder · Physics (PF) 10060

Open `index.html` in a browser. It works offline: no internet and no install needed. The menu at the top switches between the tools, and each tool is its own page: `index.html` (formula finder), `motion.html`, `cycle.html`, `vectors.html`, `uncertainty.html`, `exams.html`, `graphs.html`.

## How to use it
1. In the left column, open a topic and tick every quantity the exercise gives you. The search box finds quantities by name, symbol or unit. Hover a quantity for its full name and unit.
2. The chips at the top of each topic are **situations**: click the ones that are true in the exercise, e.g. *Constant acceleration*, *Isobaric process*, *Starts from rest*. Formulas that only hold in a special situation are used only when you pick that situation.
3. **Numbers (optional).** Each ticked quantity appears in the *What you know* box at the top left. Type the number and its unit as written in the exercise: `45 km/h`, `250 mL`, `20 °C`, `4.186 kJ/(kg·K)`, `0.13 mC`, `1 e`, `3000 rpm`, `30°`. An empty unit means SI. A unit that doesn't fit the quantity is refused, with a message (e.g. kg for a volume, or Hz for ω). °C gets +273.15 only for absolute temperatures; a ΔT in °C equals the same ΔT in K. Every quantity found then shows its value in SI. For the target, the **Answer** box can show it in any unit (min, atm, km/h, °C, kJ…).
   - How the numbers are checked: each step's formula is solved for its unknown and evaluated. The value is then put back into the original booklet formula, and only values that satisfy it are shown. The answer is also computed from the general formula, and the page says whether the two agree. When two values fit (e.g. ± from a square root), both are shown.
4. The **Everything found** tab shows what follows, step by step: first what comes straight from your givens, then what uses those results, and so on.
5. Optional: pick the quantity you want in **Find** (or hover a quantity on the left and click *find*). You get the chain of formulas, lowest level first, each solved for the quantity it gives. Below that is the **general formula**: the whole chain substituted into one expression in your givens and constants (e.g. L = v·√(2h/g)), so you can match it against multiple-choice options. If it can't be reached, the page tells you which single extra quantity or condition would be enough.
6. Or pick a **whole category** (e.g. *Category: Kinematics*) to see a general formula for every quantity in it that you can find.
7. **Copy as SymPy (Python)** gives a notebook cell with the same equations. Run it as an independent second check, or use `.subs()` to get numbers.
8. The **Uncertainty** page: type any formula (e.g. `rho*l/A`), give values and ± (absolute or %), and pick independent (quadrature) or dependent (linear). It shows the result, the relative uncertainty and each input's contribution. It also has mean / standard deviation / standard deviation of the mean for a measurement series, the std score of a new value, and a comparison of two measurements (< 2 consistent, 2–3 grey zone, > 3 not consistent).

## The other pages
- **Setups & motion.**
  - *One object, several phases*: constant acceleration in each phase, e.g. speed up with a, then brake with 2a to rest in total time T. Mark each quantity *given*, *= 0* or unknown. Put links between phases in the relations box (`a2 = -2*a1`). Equations that have to be solved together (3 equations, 3 unknowns) are solved together.
  - *Two objects at the same time*: meet or overtake questions (x₀, v₀, a for each, with the same clock t).
  - *19 standard setups*: incline (down / up / about to slip), Atwood (ideal pulley or with I), block on a table with a hanging mass, flat and banked curves (no friction / max / min speed), top and bottom of a vertical circle, conical pendulum, rolling down an incline (forces or energy), elevator, elastic and perfectly inelastic collisions, ballistic pendulum. Each one shows its free-body equations, so you can see why. Type numbers with units (`500 g`, `30°`, `45 km/h`) to get values.
  - The results are checked the same way as in the finder. **Copy as SymPy** gives the whole system as a Python cell.
- **pV cycle.** Enter 2–6 states and the process between them (isobaric, isochoric, isothermal, adiabatic, straight line). Fill in whatever is given in any units, and it calculates the rest: missing p, V, T, plus W, Q, ΔU and ΔS with their signs for each process. It also gives the totals, efficiency or K_R/K_P, the Carnot limit and a pV sketch so you can check you entered the right cycle. For symbolic answers (like 6p₁V₁/nR) put p₁ = V₁ = 1 and press *nR = 1*.
- **Directions & superposition.**
  - The right-hand rule for F = qv×B (charge sign included), F = IL×B and τ = μ×B.
  - The B direction around a wire.
  - Lenz's law: which way the induced current runs.
  - Point charges and long wires placed at coordinates give the net E, V, B and the force on a test charge or wire, with each source's contribution.
- **Past exams.** 148 questions from 8 exam sets (Dec 2025, Jun 2026, Jun 2025, Dec 2024, Jun 2024, Training 2025, Aug + May 2017), searchable and filterable by topic. The answer key is shown when you click, with the official short solution where one exists (Dec 2025, 2017). Formulas and figures come out garbled from the PDFs, so each question tells you the PDF and page.
- **Graph cheat sheet.** What slope and area mean on x(t), v(t), a(t), F(x), F(t), p(V), T(S), U(x), V(x), Φ(t)… and how to tell pV processes apart.

## How the general formulas are checked
Every general formula is checked before it is shown. 60 sets of random numbers are plugged into the givens, the result is computed, and every original formula in the chain must hold (to 1e-7 relative). A result that fails is not shown. When a square root or a quadratic gives two solutions, both are shown: pick the physical one (positive time, a speed with the right sign, Δy negative when falling). sin⁻¹, cos⁻¹ and tan⁻¹ give the calculator's principal value.

## Tips
- **The page says you need m (or another quantity) that the exercise never gives?** It probably cancels out. Tick it as known anyway and follow the chain. You'll see it cancel when you do the algebra.
- **Only a ratio is given** (e.g. "the volume becomes 10 % smaller")? Tick both quantities (V₁ and V₂).
- **The page doesn't set up force balances for you.** Newton's 2nd law is there (F_net = ma), but deciding which forces add up to F_net is your free-body diagram.
- **Two objects or two time intervals** (e.g. a ball thrown up while another is dropped): run the finder once per object or interval.
- Convert units yourself (°C → K, L → m³, km/h → m/s).
- **Sign conventions** are yours: Δy is negative when something falls, Q is negative when heat leaves a gas, and so on. The general formula follows whatever sign you put in.
- **Two phases that share unknowns** (e.g. accelerate with a, then brake with 2a, total time T): use the *Setups & motion* page.

## How it works
Each formula connects some quantities. If you know all of them except one, you can solve for that one. The finder keeps doing this until a full pass finds nothing new. This method is called *forward chaining*. Constants (g, R, k_B, μ₀ …) always count as known.

## Files
- `data.js`: all quantities, conditions and formulas, each with its booklet section.
  - Tag *corrected from booklet*: the booklet has a typo, which is fixed here (3 places: y(t) uses v₀ᵧ, θ(t) needs ½αt², a straight wire's B has 2πr).
  - Tag *not in booklet*: follows directly from the booklet (e.g. Q = mcΔT + mL_f, K_P = K_R + 1, areas from diameters). The note says why.
  - Tag *from lecture slides*: the two theme weeks, which the booklet doesn't cover. Spring week 13 (flywheels: stress, strain, energy density, air drag) and fall week 12 (generators & electric motors: rotating-coil emf, coil wire length, induced E-field).
- `engine.js`: the search, the unit checker and the formula renderer.
- `algebra.js`: solving each formula for one quantity, substituting up the chain, the random-number check and the SymPy export.
- `units.js`: reading units (prefixes, compound units like kJ/(kg·K)) and converting to SI, with a dimension check.
- `style.css`: the shared look of all pages.
- `uncertainty.js`: error propagation (numerical partial derivatives) and measurement statistics.
- `motion.js` (phases, two objects, setups), `cycle.js` (pV calculator), `vectors.js` (directions, superposition), `examsearch.js` + `exams.js` (past exams, generated from the PDFs).
- `lib/nerdamer.js`: open-source algebra library (Apache-2.0, licence in `lib/`), used to simplify and to solve quadratics.
- `test.js`: run `node test.js` (414 tests). It checks that every formula has the same SI units on both sides, that 27 questions from past exams (Dec 2024, Jun 2025, Dec 2025, Jun 2026) and 13 theme-week exercises can be solved, that each of them gets a verified general formula, that general formulas give the exams' numeric answers, that the SymPy cell runs (if Python + SymPy are installed), that the uncertainty calculator gives the exams' answers, and that the new tabs reproduce exam answers (May 2017 Q14, Jun 2025 Q18 and Q23, Dec 2025 Q2, Q13 and Q23, Jun 2026 Q2, the braking-car question) and textbook results for all 19 setups. 13 exam questions are also solved from their numbers and units exactly as printed (km/h, mL, °C, atm, kJ/(kg·K), cm, kW…), and for each one the closest answer option has to be the correct letter.

## Adding a formula
Add a line to the formula list in `data.js`, for example:
```
["x1", "Section in booklet", "Name", "F = m*a", ["some_condition"], "booklet", "optional note"],
```
Use variable ids from the variable list, plus `sqrt cbrt sin cos tan asin acos atan ln exp abs`, `^` for powers and `(1/2)` for fractions. Then run `node test.js`, which catches typos and unit errors.

## Code map (2026-12-19)
- Maths: `data.js` (formulas, quantities, situations), `engine.js` (solver), `algebra.js` (general formulas), `units.js`.
- Pages: `index.html` + `finder.js` (Formula Finder), `motion.js`, `cycle.js`, `vectors.js`, `uncertainty.html`, `examsearch.js` + `examguide.js` + `exams.js`, `graphs.html`.
- Look and motion shared by all pages: `ui.js` (contents listed at its top) and `style.css`.
- Tests: `node test.js` and `node test-weekly.js` (maths), `node tools/ui-check.js` (pages in a browser; needs Playwright).
