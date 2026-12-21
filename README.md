# How to use the app

Offline webpage for Physics 10060

Open by running `index.html`.

## Formula Finder
For questions where one quantity follows from others. Give it what the question states and which situations hold; it can then chain the formulas, and shows both the chain of steps and one combined general formula. Situations decide which formulas are allowed (some imply values). Paste question reads a question's numbers and target for you to check before Fill in.

## Setups & Motion
For standard mechanics situations (inclines, pulleys, collisions and so on) where several equations must be solved at once. It sets up the free-body and motion equations for the chosen situation and solves for whatever is unknown.

You can also enter custom equations (say, ones that are equal to eachother).

## pV Cycle
Enter the states and the process between each pair. It fills in the missing p, V, T and gives W, Q, ΔU and ΔS per process, plus totals and efficiency.

## Vectors & Fields
Directions from right-hand rules and Lenz's law, and the net E, V and B from point charges or wires placed at coordinates.

## Uncertainty
Propagate ± through any formula (independent or dependent), get series statistics, and check whether two measurements agree.

## Units
Convert a value to another unit, or work out what a combination of units is.

## Past Exams
Every past exam question, searchable by text or topic, each with a worked solution that says where in the app it can be solved (answers are checked against the solved exam sets).

## Graphs
What the slope and area mean on common graphs, and how to tell pV processes apart. The Graph Reader reads slopes and areas from a graph's corners. Step Through Time steps d(x, t) equations forward in time.

## How far can I trust it?
Formula units are tested, formulas are cross-checked against each other, answers are put back into the original formulas, and the past-exam and weekly solutions match the official keys. Parts of the app were made with AI, so double-check anything that looks off (you should probably do that no matter what though).


It also only outputs the correct answer if you give it correct inputs... don't blame me for bad grades or wrong answer (I'll take credit for good grades though)

# About the code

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
- `reader.js`: reads a pasted question (numbers, units, quantities, situations, target); `node tools/reader-eval.js` scores it on the past exam questions that can be solved from the text alone (`tools/reader-textonly.json`).
- `style.css`: the shared look of all pages.
- `uncertainty.js`: error propagation (numerical partial derivatives) and measurement statistics.
- `motion.js` (phases, two objects, setups), `cycle.js` (pV calculator), `vectors.js` (directions, superposition), `examsearch.js` + `exams.js` (past exams, generated from the PDFs).
- `lib/nerdamer.js`: open-source algebra library (Apache-2.0, licence in `lib/`), used to simplify and to solve quadratics.
- `test.js`: run `node test.js` (465 tests). It checks that every formula has the same SI units on both sides, that 27 questions from past exams (Dec 2024, Jun 2025, Dec 2025, Jun 2026) and 13 theme-week exercises can be solved, that each of them gets a verified general formula, that general formulas give the exams' numeric answers, that the SymPy cell runs (if Python + SymPy are installed), that the uncertainty calculator gives the exams' answers, and that the new tabs reproduce exam answers (May 2017 Q14, Jun 2025 Q18 and Q23, Dec 2025 Q2, Q13 and Q23, Jun 2026 Q2, the braking-car question) and textbook results for all 19 setups. 13 exam questions are also solved from their numbers and units exactly as printed (km/h, mL, °C, atm, kJ/(kg·K), cm, kW…), and for each one the closest answer option has to be the correct letter.

## Adding a formula
Add a line to the formula list in `data.js`, for example:
```
["x1", "Section in booklet", "Name", "F = m*a", ["some_condition"], "booklet", "optional note"],
```
Use variable ids from the variable list, plus `sqrt cbrt sin cos tan asin acos atan ln exp abs`, `^` for powers and `(1/2)` for fractions. Then run `node test.js`, which catches typos and unit errors.

## Code map (2026-12-19)
- Maths: `data.js` (formulas, quantities, situations), `engine.js` (solver), `algebra.js` (general formulas), `units.js`.
- Pages: `index.html` + `finder.js` (Formula Finder), `motion.js`, `cycle.js`, `vectors.js`, `uncertainty.html`, `units.html` (maths in `units.js`), `examsearch.js` + `examguide.js` + `exams.js`, `graphs.html` + `graph.js` (Graph Reader) + `ode.js` (Step Through Time).
- Look and motion shared by all pages: `ui.js` (contents listed at its top) and `style.css`.
- Tests: `node test.js` and `node test-weekly.js` (maths), `node tools/ui-check.js` (pages in a browser; needs Playwright).
