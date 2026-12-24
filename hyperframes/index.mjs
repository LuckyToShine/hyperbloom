// ES module entry. The library itself is classic scripts, because file:// blocks module loading and
// HyperFrames needs every timeline registered synchronously. See lib/core.js for the API.
import "./lib/manifest.js";
import "./lib/core.js";
import "./lib/presets/radial-ink-bloom.js";
import "./lib/presets/corner-swirl-wipe.js";
import "./lib/presets/curved-brush-slash.js";
import "./lib/presets/halftone-block-reveal.js";
import "./lib/presets/crt-scanline-glitch.js";
import "./lib/presets/chromatic-edge-split.js";
import "./lib/presets/strobe-shutter-cut.js";
import "./lib/presets/whip-ink-slash.js";

const HyperbloomFX = globalThis.HyperbloomFX;
export default HyperbloomFX;
export const { manifest, presets, mulberry32, ease, defaults, resolveParams, seedForSeam, attach } = HyperbloomFX;

// The original WebGL ink block stays where it was.
export const hyperbloomBlock = {
  composition: new URL("../compositions/hyperbloom.html", import.meta.url).href,
  engine: new URL("../scripts/hyperbloom-engine.js", import.meta.url).href,
};
