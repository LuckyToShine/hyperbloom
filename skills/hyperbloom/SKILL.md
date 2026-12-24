---
name: hyperbloom
description: Use the Hyperbloom motion pack - seven seeded scene transitions (ink bloom, swirl wipe, brush slash, CRT glitch, chromatic split, strobe shutter, whip slash) and one halftone text reveal. Use when a HyperFrames video needs a Hyperbloom, ink, glitch, strobe or whip transition between two scenes, when seams need deterministic preset and seed cycling, or when installing or exporting Hyperbloom for DaVinci Resolve (.drfx), After Effects (.jsx), Premiere Pro (.mogrt) or CapCut (.cube LUTs, overlays). Not for full-quality video rendering or export without approval, not for general video editing, and not for non-video design such as websites, app UI, logos or slides.
---

# Hyperbloom

Eight presets, defined once in `manifest.json` and built for several video tools. The same seed and progress always give the same HyperFrames frame.

## Find the pack

This skill holds instructions only. It needs a checkout of the Hyperbloom pack, called `$PACK` below: the folder with `manifest.json` (its `name` is `Hyperbloom`), `hyperframes/lib/core.js` and `after-effects/`.

1. Try the current project and its parents, then folders the user names.
2. If this skill was installed from a local checkout, that checkout is the pack.
3. Not found: ask the user for the path or the repository. Do not guess a URL.

Run every `node scripts/...` command from `$PACK`. Parameters, ranges and defaults are in `$PACK/manifest.json`; read the preset's entry before you set any.

## Presets

Frames are the default length at 60 fps.

| id | Name | Kind | Frames |
| --- | --- | --- | --- |
| `radial-ink-bloom` | Radial Ink Bloom | transition | 18 |
| `corner-swirl-wipe` | Corner Swirl Wipe | transition | 21 |
| `curved-brush-slash` | Curved Brush Slash | transition | 15 |
| `halftone-block-reveal` | Halftone Block Reveal | effect | 30 |
| `crt-scanline-glitch` | CRT Scanline Glitch | transition | 16 |
| `chromatic-edge-split` | Chromatic Edge Split | transition | 12 |
| `strobe-shutter-cut` | Strobe Shutter Cut | transition | 10 |
| `whip-ink-slash` | Whip Ink Slash | transition | 16 |

**Flashing light.** `strobe-shutter-cut` flashes up to 3 times (`flashCount`, default 2) and `halftone-block-reveal` once. Never raise the limit of 3 or place strobes close together. Tell the user that the video needs a photosensitivity warning.

## HyperFrames

`hyperframes add` cannot install these blocks yet. Copy the folders into the root of the project and keep their layout, because the blocks load `../lib/` and `../vendor/`:

```bash
mkdir -p compositions
cp -r "$PACK"/hyperframes/compositions/. compositions/
cp -r "$PACK"/hyperframes/lib "$PACK"/hyperframes/vendor .
```

If the project already has a `lib/` or `vendor/`, check for files with the same names first.

### Complete example: two scenes, one seam

`index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Two scenes, one seam</title>
    <script src="vendor/gsap.min.js"></script>
    <style>
      html, body { margin: 0; background: #000; }
      #root { position: relative; width: 1920px; height: 1080px; overflow: hidden; background: #000; }
      .scene { position: absolute; inset: 0; display: grid; place-items: center; font: 400 160px "Archivo Black", sans-serif; }
      #scene-a { z-index: 1; background: #0b1020; color: #f6ead7; }
      #scene-b { z-index: 2; background: #f6ead7; color: #17302f; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="4" data-fps="60" data-width="1920" data-height="1080">
      <!-- A runs until the seam ends. B starts when the seam starts, stacked above A. -->
      <div id="scene-a" class="clip scene" data-layout-allow-occlusion data-start="0" data-duration="2.3" data-track-index="1"><span id="a-text" data-layout-allow-occlusion>First shot</span></div>
      <div id="scene-b" class="clip scene" data-layout-allow-occlusion data-start="2" data-duration="2" data-track-index="2"><span id="b-text" data-layout-allow-occlusion>Second shot</span></div>
      <!-- The seam: above both scenes, for exactly the overlap. 18 frames / 60 = 0.3 s. -->
      <div id="fx-1" data-composition-id="fx-1" data-composition-src="compositions/radial-ink-bloom.html"
           data-start="2" data-duration="0.3" data-track-index="3" data-width="1920" data-height="1080"
           data-from="#scene-a" data-to="#scene-b" data-seed="7" style="z-index: 10"></div>
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      tl.fromTo("#a-text", { x: 80 }, { x: 0, duration: 2.3, ease: "power2.out" }, 0);
      tl.fromTo("#b-text", { x: 120 }, { x: 0, duration: 1.6, ease: "power2.out" }, 2);
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
```

Scenes can also be sub-composition hosts (`data-composition-src`); `$PACK/hyperframes/index.html` does that with all eight presets.

### Rules for a seam

- Seam length is `frames / 60` seconds. With the seam at `T` and length `D`: scene A ends at `T + D`, scene B starts at `T`, and the block has `data-start="T"` and `data-duration="D"`.
- Both scenes stay mounted for the whole seam. B is above A, the block is above both.
- `data-from` and `data-to` point to full-frame elements. The block drives their `clip-path`, `filter` and `transform`, so animate their children, never the scenes themselves.
- `#root` needs an opaque background, or a gap during the seam shows white.
- Every mount needs its own `id`, with the same value in `data-composition-id`.
- Parameters are kebab-case attributes: `edgeThickness` is `data-edge-thickness`.
- The four presets that hide a hard cut (`crt-scanline-glitch`, `chromatic-edge-split`, `strobe-shutter-cut`, `whip-ink-slash`) cut at `T + D / 2`.
- `data-layout-allow-occlusion` tells the checker that B is meant to cover A.
- `halftone-block-reveal` takes no scenes. Mount it over the picture with `data-text`; it reveals the text, then holds it until its slot ends.

### Choose presets and seeds

Never use `Math.random()`, the clock or any other unseeded source. Choose a pool of two or three presets for the film, then run this once from the project root and copy the output into the markup. Two seams in a row never share a preset or a seed.

```js
// seams.mjs
import "./lib/manifest.js";
import "./lib/core.js";

const { manifest, mulberry32, seedForSeam } = globalThis.HyperbloomFX;
const FILM_SEED = 7;
const POOL = ["radial-ink-bloom", "whip-ink-slash", "curved-brush-slash"]; // two ids or more
const STARTS = [2]; // when each incoming scene starts, in seconds

const random = mulberry32(FILM_SEED);
let last = -1;
STARTS.forEach((start, i) => {
  // Draw from the presets other than the previous one.
  let pick = Math.floor(random() * (POOL.length - (last < 0 ? 0 : 1)));
  if (last >= 0 && pick >= last) pick++;
  last = pick;
  const frames = manifest.presets.find((preset) => preset.id === POOL[pick]).defaultFrames60fps;
  console.log(`${POOL[pick]}  start=${start}  duration=${+(frames / 60).toFixed(4)}  seed=${seedForSeam(FILM_SEED, i)}`);
});
```

### Check the seams

Run the project's HyperFrames CLI (`npx hyperframes`, or the launcher of the `hyperframes` skill):

```bash
npx hyperframes check --json --snapshots --at 2.1,2.15,2.2   # times inside the seam
```

Fix every error. Then look at a mid-seam image in `.hyperframes/artifacts/snapshots/` and confirm that both scenes and the edge show. In a preset that hides its cut, look on both sides of the middle too. A contrast or canvas-edge warning at a mid-seam time comes from the transition itself.

**Seam Gate.** If the film uses the `motion-doctrine` skill, keep running its Seam Gate on the ordinary cuts. Leave Hyperbloom seams out of `ledger.json`: the gate judges visibility by opacity, but these presets overlap the scenes and hide them with `clip-path`, so `zero-overlap` fails. Of the eight, only `whip-ink-slash` moves the scenes. Its `data-direction` (default 180, leftward) must follow the film's main direction. Use the mid-seam images as the gate for all Hyperbloom seams.

## Stop rule

Stop when `hyperframes check --json` reports 0 errors, and report the result. **Never run a full-quality render or a video export without the user's explicit approval.** That includes `hyperframes render` and `scripts/export-mattes.mjs` without `--dry-run`. A request to "finish" or "check" the video is not approval.

## Other hosts

Nothing has been opened in Resolve, After Effects, Premiere or CapCut yet. The files were only checked outside those programs. Say so, and suggest a scratch project first.

| Host | Use | Rebuild or export | Guide in `$PACK` |
| --- | --- | --- | --- |
| DaVinci Resolve | Double-click `dist/Hyperbloom.drfx`, confirm, restart Resolve if needed | `node scripts/build-drfx.mjs` | `resolve/INSTALL.md` |
| After Effects 16.0+ | **File > Scripts > Run Script File**, pick `after-effects/Hyperbloom_Builder.jsx`. For the panel, copy it and `Hyperbloom_Panel.jsx` into `ScriptUI Panels` | none | `after-effects/INSTALL.md` |
| Premiere Pro | Install the `.mogrt` files: **Window > Graphics Templates** from 25.0, the Essential Graphics panel before | Run `after-effects/Hyperbloom_MOGRT_Exporter.jsx` in After Effects 16.1+ | `premiere/INSTALL.md` |
| CapCut | Import `luts/*.cube` as LUTs and the exported overlays as clips | `node scripts/export-mattes.mjs --preset all --target capcut --resolution 1080p --aspect 9:16`, written to `dist/capcut-pack/` | `capcut/INSTALL.md` |

- The CapCut export renders video, so it falls under the stop rule. Add `--dry-run` to print the plan. It needs ffmpeg and a HyperFrames CLI.
- Templates and overlays hold only what a preset draws. Tearing, channel splits and whip moves change footage and are not in them.
- LUTs change colour only. They cannot draw scanlines or dots, or shift channels. Rebuild them with `node scripts/build-luts.mjs`.

## Install this skill

The `skills` CLI looks for `SKILL.md` files under `skills/` in a repository, so it finds `skills/hyperbloom/`. From a local checkout:

```bash
npx skills add ./path/to/hyperbloom --skill hyperbloom
```

From a published repository: `npx skills add <owner>/hyperbloom`. Add `-g` to install for all projects. Only this folder is copied, so the checkout of the pack is still needed.
