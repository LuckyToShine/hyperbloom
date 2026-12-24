# Hyperbloom

Ink that floods the frame from a corner. A brush stroke that drags the next shot in behind it. A title that condenses out of halftone dots. Hyperbloom is seven transitions and one text effect, most of them over in a third of a second or less, and you can use them in HyperFrames, DaVinci Resolve, After Effects, Premiere Pro and CapCut.

Each preset runs on a seed. Change the number and the ink breaks differently; go back to the old number and you get the old splash back. Direction, colours, edge thickness and timing are yours to change too, and one checkbox turns the edge into a rainbow.

Nobody has opened these files in Resolve, After Effects, Premiere or CapCut yet. The code passes its own checks, but no `.mogrt` has been exported and no overlay has been rendered, so try your first one on a scratch project.

## Play with it first

Double-click [`preview/index.html`](preview/index.html). The gallery opens in your browser with no server or internet connection, and every preset is there to scrub.

Space plays and pauses, and the arrow keys step one frame at a time. At this length you will want the quarter-speed button. When you land on a look you like, copy the HyperFrames markup with your settings already in it.

## The eight presets

Lengths are in frames at 60 fps.

| Preset | Frames | What happens |
| --- | --- | --- |
| Radial Ink Bloom | 18 | Ink opens from a point and the next shot is inside it |
| Corner Swirl Wipe | 21 | Ink spirals out of a corner and curls across the frame |
| Curved Brush Slash | 15 | A curved dry-brush stroke crosses the frame and leaves the next shot behind it |
| Halftone Block Reveal | 30 | Text gathers from a 45-degree dot grid, with a three-frame block flash on the way |
| CRT Scanline Glitch | 16 | The picture tears into slices at the cut, then snaps clean |
| Chromatic Edge Split | 12 | Red and blue pull apart and lock back together on the next shot |
| Strobe Shutter Cut | 10 | Blades slam shut on one shot and open on the other, with a short strobe |
| Whip Ink Slash | 16 | Both shots whip the same way while a slash of ink covers the cut |

Strobe Shutter Cut flashes twice by default and never more than three times. Halftone Block Reveal flashes once. Warn viewers who are sensitive to flashing light, and keep strobes away from each other.

### What each editor gets

| Editor | How it arrives | What to expect |
| --- | --- | --- |
| HyperFrames | HTML blocks | All eight, working on your scenes |
| DaVinci Resolve | Fusion macros in one `.drfx` file | All eight, working on your clips |
| After Effects | A script and a dockable panel | All eight, built from native layers and effects |
| Premiere Pro | `.mogrt` templates you export from After Effects | The drawn graphics, with live controls |
| CapCut | Video overlays you export, plus LUTs | The drawn graphics, baked into clips |

A Premiere template or a CapCut overlay can't reach the footage underneath it. You get the ink, blades, tear lines and glow, but the CRT tearing, the channel split and the whip movement need one of the first three.

## Install

### DaVinci Resolve

Double-click `dist/Hyperbloom.drfx` and confirm. The presets show up in the Effects Library on the Edit page. For a manual install, see [`resolve/INSTALL.md`](resolve/INSTALL.md).

### After Effects

Copy `Hyperbloom_Panel.jsx` and `Hyperbloom_Builder.jsx` from `after-effects/` into your `ScriptUI Panels` folder:

- Windows: `C:\Program Files\Adobe\Adobe After Effects <version>\Support Files\Scripts\ScriptUI Panels`
- macOS: `/Applications/Adobe After Effects <version>/Scripts/ScriptUI Panels`

Restart, open the panel from the Window menu, select two layers and click Build. You need CC 2019 or newer. Details are in [`after-effects/INSTALL.md`](after-effects/INSTALL.md).

### Premiere Pro

In After Effects, run `after-effects/Hyperbloom_MOGRT_Exporter.jsx` from File > Scripts > Run Script File. It writes one `.mogrt` per preset, which you then install in Premiere. [`premiere/INSTALL.md`](premiere/INSTALL.md) shows where each one sits over a cut and how the ink presets work with Track Matte Key.

### CapCut

The LUTs in `luts/` are ready to import on Desktop. CapCut doesn't document `.cube` import on phones, so don't plan around it there. The overlays have to be rendered once, which takes ffmpeg and a HyperFrames CLI:

```bash
node scripts/export-mattes.mjs --preset all --target capcut --resolution 1080p --aspect 9:16
```

That fills `dist/capcut-pack/`. [`capcut/INSTALL.md`](capcut/INSTALL.md) covers the blend modes, including why dark ink needs a second clip under it.

### Claude Code and other coding agents

From the folder that contains this checkout:

```bash
npx skills add ./hyperbloom --skill hyperbloom
```

If your agent takes `.skill` files, use [`releases/hyperbloom.skill`](releases/hyperbloom.skill). The skill only holds instructions, so keep the checkout around.

## LUTs

LUTs grade color only; scanlines, halftone dots, and channel splits come from the overlays.

| LUT | Look | Made to sit with |
| --- | --- | --- |
| [Phosphor Bloom](luts/hyperbloom-phosphor-bloom.cube) | Green-tinted highlights over soft blacks | Halftone Block Reveal |
| [Halftone Mono](luts/hyperbloom-halftone-mono.cube) | Warm black and white with a lot of contrast | Halftone Block Reveal |
| [CRT Scan](luts/hyperbloom-crt-scan.cube) | Cool cyan-green cast, compressed highlights | CRT Scanline Glitch |
| [Prism Split](luts/hyperbloom-prism-split.cube) | Cyan shadows and magenta highlights | Chromatic Edge Split |
| [Ink Shadow](luts/hyperbloom-ink-shadow.cube) | Deep blue shadows, clean highlights | Radial Ink Bloom |

They expect ordinary Rec.709 footage. Start around half strength.

## Using it in HyperFrames

`hyperframes/` is a working project, and its `index.html` plays all eight presets in a row. For your own film, copy `compositions/`, `lib/` and `vendor/` out of it and keep the folders side by side. Then mount a block above both scenes for the length of the transition:

```html
<div
  id="fx-1"
  data-composition-id="fx-1"
  data-composition-src="compositions/radial-ink-bloom.html"
  data-start="2"
  data-duration="0.3"
  data-width="1920"
  data-height="1080"
  data-from="#scene-a"
  data-to="#scene-b"
  data-seed="12"
  data-edge-thickness="30"
  style="z-index: 10"
></div>
```

- `data-from` and `data-to` point at two full-frame elements. Scene B sits above scene A, and both have to be mounted for the whole transition.
- The block drives the scenes' `clip-path`, `filter` and `transform`. Animate what is inside them and leave the scenes themselves alone.
- Every parameter in [`manifest.json`](manifest.json) is an attribute: `edgeThickness` becomes `data-edge-thickness`. Skip one and you get its default.
- Give each mount its own `id` and repeat it in `data-composition-id`.
- `halftone-block-reveal` needs no scenes. It draws its text over the picture and holds it until its slot ends.
- `HyperbloomFX.seedForSeam(baseSeed, index)` gives neighbouring transitions different seeds.

## Working on the pack

| Command | What it does |
| --- | --- |
| `node scripts/verify-pack.mjs` | Checks the whole pack and exits 0 only when it finds no errors |
| `node scripts/sync-manifest.mjs` | Copies `manifest.json` into the HyperFrames and After Effects code. Run it after every manifest change |
| `node scripts/build-drfx.mjs` | Rebuilds `dist/Hyperbloom.drfx` |
| `node scripts/build-luts.mjs` | Rebuilds the five LUTs |
| `node scripts/export-mattes.mjs --help` | Lists the overlay and matte export options for CapCut, Alight Motion, Premiere and other editors |

`export-mattes.mjs` has never rendered a video, so run it with `--dry-run` first. It makes luma mattes for the three ink presets only, because the others hide a hard cut or draw text.

`manifest.json` is where every preset, parameter and default is defined. To add a preset:

1. Add its entry to `manifest.json`, including a `spec` that says what must be drawn, then run `node scripts/sync-manifest.mjs`.
2. For HyperFrames, add `hyperframes/lib/presets/<id>.js` and `hyperframes/compositions/<id>.html`, then list the block in `hyperframes/registry.json` and `hyperframes/blocks/<id>/registry-item.json`.
3. For Resolve, add the `.setting` file at the path the manifest gives. Input names must match the labels.
4. For After Effects, register `HB_BUILDERS["<id>"]` in `after-effects/Hyperbloom_Builder.jsx`.
5. If it uncovers the next shot gradually, add its id to `REVEALS` in `scripts/export-mattes.mjs` so it can export a matte.
6. Add the id and frame count to `skills/hyperbloom/SKILL.md` and to the table above.
7. Run `node scripts/verify-pack.mjs`. The gallery reads the manifest and needs no change.

## The original HyperBloom block

This repository started with one WebGL ink simulation, and it is still here. HyperBloom is a [HyperFrames](https://hyperframes.heygen.com) block that spreads organic ink across the frame with a single WebGL2 fragment shader. Each frame is a pure function of the reveal-curve progress, the seed and the parameters, so seeking forwards or backwards always produces the same pixels.

- `compositions/hyperbloom.html`: the block (sub-composition)
- `scripts/hyperbloom-engine.js`: the WebGL2/GLSL engine and the `window.HyperBloom` API
- `scripts/vendor/`: local GSAP and CustomEase, no CDN
- `index.html`: demo composition. It expects your own clips at `assets/1.mp4`, `assets/2.mp4` and `assets/3.mp4`, which are not in this repository
- [`HYPERBLOOM.md`](HYPERBLOOM.md): integration guide and the full `data-*` parameter table, in Spanish

`radiant/build-hyperbloom.sh` uses that block to bake ink transitions between the clips of a HyperFrames edit and adds a rainbow rim. [`radiant/README.md`](radiant/README.md) explains how it works.

## Licence

The presets, macros, scripts and compositions are original work. The only third-party code is GSAP and its CustomEase plugin, in `hyperframes/vendor/` and `scripts/vendor/`, under GSAP's own standard licence. This repository has no licence file yet, so no permission to reuse the pack has been stated.
