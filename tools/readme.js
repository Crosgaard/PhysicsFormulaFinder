// Rebuilds README.md: the user guide (guide.js) followed by the developer notes (everything from "## How it works").
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, ".."), file = path.join(root, "README.md");
const old = fs.readFileSync(file, "utf8"), i = old.indexOf("\n# For developers");
const dev = i >= 0 ? old.slice(i + 1) : "# For developers\n\n" + old.slice(old.indexOf("## How it works"));
fs.writeFileSync(file, require(path.join(root, "guide.js")) + "\n\n" + dev);
