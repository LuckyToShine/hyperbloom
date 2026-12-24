# Hyperbloom for DaVinci Resolve

Seven transitions and one text effect, built as native Fusion macros. No plugins, fonts or media files are needed.

> **Not yet opened in Resolve.** The macros were written without access to DaVinci Resolve. Their structure, wiring, controls and maths were checked statically, and the first and last frames were calculated outside Resolve. Try each one on a spare timeline before you use it in a real project.

## Install the bundle

1. Double-click `dist/Hyperbloom.drfx`. Resolve starts and asks whether to install the template bundle.
2. Confirm the installation.
3. Restart Resolve if the templates do not show up.

If double-clicking does nothing, drag the `.drfx` file onto the Fusion page.

To rebuild the bundle after editing a `.setting` file, run `node scripts/build-drfx.mjs` (Node 22 or newer).

## Install by hand

Use this instead of the bundle, not together with it, or every item appears twice. Copy the contents of `resolve/Edit/` into the `Edit` folder below, then restart Resolve. Create any folder that is missing.

| System | Folder |
| --- | --- |
| Windows | `%APPDATA%\Blackmagic Design\DaVinci Resolve\Support\Fusion\Templates\Edit\` |
| macOS | `~/Library/Application Support/Blackmagic Design/DaVinci Resolve/Fusion/Templates/Edit/` |
| Linux | `~/.local/share/DaVinciResolve/Fusion/Templates/Edit/` |

The result should look like this:

```
Templates/Edit/Transitions/Hyperbloom/radial-ink-bloom.setting   (and six more)
Templates/Edit/Effects/Hyperbloom/halftone-block-reveal.setting
```

## Where to find them

Open the Effects Library on the Edit page. The items are listed under their file names, so searching for part of a name is the quickest way to reach one.

| Item | Section |
| --- | --- |
| `radial-ink-bloom`, `corner-swirl-wipe`, `curved-brush-slash`, `crt-scanline-glitch`, `chromatic-edge-split`, `strobe-shutter-cut`, `whip-ink-slash` | Video Transitions, Fusion Transitions |
| `halftone-block-reveal` | Effects, Fusion Effects |

## Use a transition

1. Drag it onto a cut between two clips. Both clips need spare frames (handles) past the cut.
2. Set its length on the timeline. The animation always fills the whole transition. These lengths are good starting points at 60 fps; halve them for 30 fps.

   | Transition | Frames |
   | --- | --- |
   | `radial-ink-bloom` | 18 |
   | `corner-swirl-wipe` | 21 |
   | `curved-brush-slash` | 15 |
   | `crt-scanline-glitch` | 16 |
   | `chromatic-edge-split` | 12 |
   | `strobe-shutter-cut` | 10 |
   | `whip-ink-slash` | 16 |

3. Select the transition and change its controls in the Inspector.

`strobe-shutter-cut` flashes the whole frame up to three times. Set **Flash Count** to 0 for viewers who are sensitive to flashing light, and avoid placing several of them close together.

## Use the halftone text effect

1. Put a **Text+** title on the timeline. Set its words, font and size there; the effect uses whatever the clip shows.
2. Drag `halftone-block-reveal` onto that clip.
3. Set the colours in the effect. **Primary Color** replaces the colour of the text.

The reveal runs over the whole clip. For a quick reveal followed by a hold, cut the title about 30 frames (at 60 fps) after its start and keep the effect only on the first part. Then give the second part the same text colour as Primary Color.

The effect needs a clip with a transparent background. On ordinary footage it fills the whole frame with dots.

## Uninstall

- **Bundle:** quit Resolve and delete `Hyperbloom.drfx` from the `Templates` folder (one level above the `Edit` folder in the table). Deleting it removes all eight items.
- **By hand:** quit Resolve and delete the two `Hyperbloom` folders, one in `Edit/Transitions` and one in `Edit/Effects`.

Timelines that already use these items may keep their own copy, but check them before you delete anything.
