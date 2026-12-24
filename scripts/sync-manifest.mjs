#!/usr/bin/env node
// Copies manifest.json into the two places that cannot read JSON at run time:
//   hyperframes/lib/manifest.js               (classic script, also loads from file://)
//   after-effects/Hyperbloom_Builder.jsx      (between the manifest:begin / manifest:end markers)
// Usage: node scripts/sync-manifest.mjs [--check]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const check = process.argv.includes("--check");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
const json = JSON.stringify(manifest, null, 2);

const jsFile = path.join(root, "hyperframes/lib/manifest.js");
const jsText = `// Generated from manifest.json by scripts/sync-manifest.mjs. Do not edit.
(function (g) {
  g.HyperbloomFX = g.HyperbloomFX || {};
  g.HyperbloomFX.manifest = ${json.replace(/\n/g, "\n  ")};
})(typeof globalThis !== "undefined" ? globalThis : window);
`;

const jsxFile = path.join(root, "after-effects/Hyperbloom_Builder.jsx");
const BEGIN = "/* manifest:begin */";
const END = "/* manifest:end */";

const stale = [];
function put(file, text) {
  const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
  if (current === text) return;
  stale.push(path.relative(root, file));
  if (!check) fs.writeFileSync(file, text);
}

put(jsFile, jsText);
if (fs.existsSync(jsxFile)) {
  const src = fs.readFileSync(jsxFile, "utf8");
  const a = src.indexOf(BEGIN);
  const b = src.indexOf(END);
  if (a < 0 || b < a) {
    console.error(`${path.relative(root, jsxFile)}: manifest markers not found`);
    process.exit(1);
  }
  put(jsxFile, `${src.slice(0, a)}${BEGIN}\nvar HB_MANIFEST = ${json};\n${src.slice(b)}`);
} else if (check) {
  stale.push(path.relative(root, jsxFile));
}

if (check && stale.length) {
  console.error(`Out of sync with manifest.json: ${stale.join(", ")}. Run node scripts/sync-manifest.mjs`);
  process.exit(1);
}
console.log(stale.length ? `Updated ${stale.join(", ")}` : "In sync with manifest.json");
