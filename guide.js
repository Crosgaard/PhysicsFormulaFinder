// The user guide (shown on the Guide tab). README.md starts with the same text: run `node tools/readme.js` after editing.
const GUIDE_MD = `# How to use the app

Offline webpage for Physics 10060

Open by running \`index.html\`.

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

The Q1 menu at the top right keeps separate saved work per question.

## Past Exams
Every past exam question, searchable by text or topic, each with a worked solution that says where in the app it can be solved (answers are checked against the solved exam sets).

## Graphs
What the slope and area mean on common graphs, and how to tell pV processes apart. The Graph Reader reads slopes and areas from a graph's corners. Step Through Time steps d(x, t) equations forward in time.

## How far can I trust it?
Formula units are tested, formulas are cross-checked against each other, answers are put back into the original formulas, and the past-exam and weekly solutions match the official keys. Parts of the app were made with AI, so double-check anything that looks off (you should probably do that no matter what though).

\nIt also only outputs the correct answer if you give it correct inputs... don't blame me for bad grades or wrong answer (I'll take credit for good grades though)`;
if (typeof module !== "undefined") module.exports = GUIDE_MD; else window.GUIDE_MD = GUIDE_MD;
