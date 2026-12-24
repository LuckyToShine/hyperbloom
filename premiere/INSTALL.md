# Hyperbloom for Premiere Pro

Premiere uses Hyperbloom through Motion Graphics templates (`.mogrt`). The pack does not include the template files. You export them once from After Effects with `after-effects/Hyperbloom_MOGRT_Exporter.jsx`.

> **Not yet run in After Effects or Premiere.** The exporter was tested against a mock of the After Effects object model: all 8 presets were built, their controls exposed and the error paths tried. No real `.mogrt` has been made or opened yet. Try one template on a spare sequence before you use them in a real project.

## What you need

- After Effects CC 2019 (16.1) or newer. The call that names a template control does not exist in older versions.
- Premiere Pro from the same release as After Effects, or newer. Users report that templates from a newer After Effects do not open in an older Premiere.
- No After Effects? `node scripts/export-mattes.mjs --preset all --target premiere` renders overlays with alpha instead. That route has no live controls.

## 1. Export from After Effects

1. Keep `Hyperbloom_MOGRT_Exporter.jsx` and `Hyperbloom_Builder.jsx` in the same folder.
2. Save your open project. The exporter stops if the project has content and has never been saved.
3. Optional: open the exporter in a text editor and set `WIDTH`, `HEIGHT` and `FPS` near the top to match your sequence. The default is 1920 x 1080 at 60 fps. For a vertical 30 fps video use 1080, 1920 and 30. Matching the frame rate matters for the presets that hide a hard cut.
4. In After Effects choose **File > Scripts > Run Script File** and pick the exporter.
5. Choose an output folder. Templates with the same name in it are replaced, so use one folder per size.
6. Confirm that the open project may be closed. The exporter works in a temporary project, deletes it, and reopens yours. Your comps are not touched.
7. Read the summary at the end. It lists every exported template and the reason for any that failed.

If After Effects refuses to write files, turn on **Allow Scripts To Write Files And Access Network** in **Preferences > Scripting & Expressions** (**Settings** on macOS).

After Effects 24.1 and newer can report a failed export although it worked. The exporter therefore looks for a new file on disk and waits up to 20 seconds for each one.

## 2. Install in Premiere

**Premiere 25.0 and newer.** The Essential Graphics panel no longer exists. Open **Window > Graphics Templates**, go to **My Templates** and use the install button, or drop the `.mogrt` files onto that tab.

**Older versions.** Open the **Essential Graphics** panel, go to **Browse** and use the button that installs a Motion Graphics template.

Then drag a template from the panel onto a video track. Select the clip to change its controls: in the **Properties** panel from 25.0, in the **Edit** tab of Essential Graphics before that.

## 3. Place it over a cut

A template cannot see the clips below it. It holds only what the preset draws itself, on a transparent background.

| Template | What it contains | Where it goes |
| --- | --- | --- |
| Radial Ink Bloom, Corner Swirl Wipe, Curved Brush Slash | The coloured ink edge, or a white matte when **Matte** is on | From the first frame of the incoming shot. See the next section. |
| Strobe Shutter Cut | Blades, bright blade lines and flashes | Centred on the cut. The blades are closed at the cut and hide it. |
| Whip Ink Slash | The ink slash and its rim | Centred on the cut. The ink covers the frame at the cut. |
| CRT Scanline Glitch | Scanlines, rolling bar and coloured tear lines | Centred on the cut |
| Chromatic Edge Split | The coloured glow along the frame border | Centred on the cut |
| Halftone Block Reveal | The complete text effect, 5 seconds long | Anywhere above the picture. Change the words with **Text**. |

"Centred" means that the middle of the template sits exactly on the cut. Transitions are as long as the preset: 10 to 22 frames at 60 fps.

### Ink presets with Track Matte Key

The ink edge alone does not reveal anything. The same template also makes the matte, so use it twice:

1. Put the outgoing shot on V1 and the incoming shot on V2. Overlap them for the length of the template.
2. Put the template on V4, starting on the first frame of the incoming shot. Set its controls.
3. Copy that clip to V3, directly below, and turn on **Matte** in the copy. Every other control must be the same in both, Seed included.
4. Cut the incoming shot where the template ends. There is no matte after that point, so a keyed shot would disappear there.
5. Drag **Video Effects > Keying > Track Matte Key** onto the first part of the incoming shot only.
6. In Effect Controls set **Matte** to Video 3 and **Composite Using** to **Matte Alpha**.

If a white shape covers the picture, check that **Matte** points to the track that holds the matte copy. Do not scale the keyed clip: users report that this scales the matte too. Nest it first.

## Limits

- **CRT Scanline Glitch** cannot tear your footage. **Displacement** is in the panel but changes nothing.
- **Chromatic Edge Split** cannot separate the colour channels or blur the shot. **Seed**, **Split Distance** and **Blur** change nothing.
- **Whip Ink Slash** cannot move or blur the shots. **Travel** and **Motion Blur** change nothing.
- For those effects on footage, use the After Effects builder on the clips themselves.
- Font Family is not a control. To use another font, change the default of `fontFamily` in `manifest.json`, run `node scripts/sync-manifest.mjs` and export again.
- Sliders may show a range that is wider than the preset accepts. The template clamps values to the ranges in `manifest.json`.
- A longer clip is expected to stretch a transition in time. The text template marks its first half second as a protected region, so its reveal should keep its speed. Neither has been checked in Premiere.
- The two copies of an ink template should draw the same shape, because they share one composition. This has not been checked in Premiere either. If the edge and the matte do not line up, render the pair with `scripts/export-mattes.mjs` instead.

**Flashing light.** Strobe Shutter Cut flashes up to 3 times and Halftone Block Reveal once. Warn viewers who may be sensitive, and do not place strobes back to back.
