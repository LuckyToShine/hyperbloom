#!/usr/bin/env node
// Writes the .cube files listed in manifest.json. Usage: node scripts/build-luts.mjs
// Input and output are display-referred Rec.709 values from 0 to 1.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SIZE = 33;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const mix = (a, b, t) => a + (b - a) * t;
const luma = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const screen = (a, b) => a + b - a * b;
// Contrast around 0.5 that keeps 0 and 1 in place. amount 0 changes nothing, 1 is a full smoothstep.
const contrast = (x, amount) => mix(x, x * x * (3 - 2 * x), amount);
const toward = (rgb, tint, t) => rgb.map((v, i) => mix(v, tint[i], t));

// Every step maps 0..1 into 0..1 (powers, mixes, screens), so no grade needs a clamp, which would
// leave a hard edge in the colour.
const grades = {
  "hyperbloom-phosphor-bloom"(rgb) {
    const y = luma(rgb);
    const lifted = rgb.map((v, i) => mix([0.022, 0.05, 0.03][i], 1, v));
    const glowing = lifted.map((v, i) => screen(v, [0.06, 0.26, 0.08][i] * y ** 2));
    return glowing.map((v, i) => v * mix(1, [0.9, 1, 0.86][i], y ** 1.5));
  },

  "hyperbloom-halftone-mono"([r, g, b]) {
    const grey = contrast(0.3 * r + 0.59 * g + 0.11 * b, 0.9);
    return toward([0.055, 0.045, 0.04], [0.975, 0.94, 0.86], grey);
  },

  "hyperbloom-crt-scan"(rgb) {
    const y = luma(rgb);
    return toward(rgb, [y, y, y], 0.15).map((v, i) => {
      const shoulder = (1.9 * v ** 1.25) / (1 + 0.9 * v ** 1.25);
      return mix([0.008, 0.035, 0.04][i], [0.8, 0.93, 0.9][i], shoulder);
    });
  },

  "hyperbloom-prism-split"(rgb) {
    const y = luma(rgb);
    // Colours with room to move gain the most; one that already touches 0 or 1 gains nothing.
    const room = rgb.reduce((product, v) => product * 4 * v * (1 - v), 1);
    const rich = rgb.map((v) => contrast(mix(y, v, 1 + 0.6 * room), 0.6));
    const shadows = toward(rich, [0, 0.36, 0.42], 0.22 * (1 - y) ** 2);
    return toward(shadows, [1, 0.6, 0.96], 0.26 * y ** 2);
  },

  "hyperbloom-ink-shadow"(rgb) {
    const y = luma(rgb);
    const inked = toward(rgb.map((v) => contrast(v, 0.3)), [0.01, 0.05, 0.2], 0.55 * (1 - y) ** 2.5);
    return toward(inked, [1, 0.985, 0.95], 0.35 * y ** 4);
  },
};

function cube(lut) {
  const grade = grades[lut.id];
  const lines = [`TITLE "Hyperbloom ${lut.name}"`, `LUT_3D_SIZE ${SIZE}`, "DOMAIN_MIN 0.0 0.0 0.0", "DOMAIN_MAX 1.0 1.0 1.0"];
  const at = (...node) => {
    const out = grade(node.map((n) => n / (SIZE - 1)));
    if (!out.every((v) => v >= 0 && v <= 1)) throw new Error(`${lut.id}: ${out} at node ${node} is outside 0..1`);
    return out;
  };
  for (let i = 1; i < SIZE; i++) {
    if (luma(at(i, i, i)) <= luma(at(i - 1, i - 1, i - 1))) throw new Error(`${lut.id}: grey ramp is not rising at node ${i}`);
  }
  for (let b = 0; b < SIZE; b++) {
    for (let g = 0; g < SIZE; g++) {
      for (let r = 0; r < SIZE; r++) lines.push(at(r, g, b).map((v) => v.toFixed(6)).join(" "));
    }
  }
  return `${lines.join("\n")}\n`;
}

const { luts } = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
const listed = luts.map((lut) => lut.id);
const unmatched = [
  ...listed.filter((id) => !Object.hasOwn(grades, id)).map((id) => `${id} is in manifest.json but has no grade here`),
  ...Object.keys(grades).filter((id) => !listed.includes(id)).map((id) => `${id} has a grade here but is not in manifest.json`),
];
if (unmatched.length) throw new Error(unmatched.join("\n"));

// Build everything first, so a bad grade leaves the files on disk alone.
const built = luts.map((lut) => [lut.file, cube(lut)]);
for (const [file, text] of built) {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  fs.writeFileSync(path.join(root, file), text);
  console.log(`Wrote ${file}`);
}
