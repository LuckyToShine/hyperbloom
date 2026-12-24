# Hyperbloom for CapCut

CapCut cannot load the live presets, so this track is made of files: 5 colour LUTs and, once you export them, video overlays and mattes.

**Not tested yet.** Nothing here has been opened in CapCut, and no overlay has been rendered. The steps come from published guides checked on 24 December 2026, listed at the end. Menu names change between versions. Try one clip before you plan an edit around this.

## 1. Get the files

The LUTs are already in `luts/`. The overlay pack does not exist until someone runs this from the repository root (it needs Node.js, ffmpeg and a HyperFrames CLI):

```sh
node scripts/export-mattes.mjs --preset all --target capcut --resolution 1080p --aspect 9:16
```

Use `--aspect 16:9` for wide video and `--resolution 4k` for 2160x3840 or 3840x2160. For one preset, replace `all` with its id. The result is `dist/capcut-pack/`:

| Folder | Contents | Blend mode |
| --- | --- | --- |
| `overlays/` | What the preset draws, on black | Screen |
| `keys/` | White where your footage stays, black where the drawing covers it | Multiply |
| `mattes/` | `_matte` (white = incoming shot) and `_matte-inverse` (white = outgoing shot) | Multiply |
| `luts/` | The 5 `.cube` files | none |

The clips are silent H.264 at 60 fps. Use a 60 fps project: at 30 fps every second frame is dropped, and so may be the single-frame flashes. For a phone, copy the pack to its photo library or files first.

## 2. LUTs

**Desktop**

1. Open the **Adjustment** tab above the media area, choose **LUT**, then **Import**, and pick the `.cube` files.
2. Select the clip and go to **Adjust > Basic > LUT**.
3. Choose the LUT under **Name** and set **Intensity**. Start near 50 percent.

**Mobile**

Do not count on it. CapCut documents `.cube` import for Desktop only and tells phone users to check whether their version shows a LUT import control. Other guides disagree about whether any version has one. If yours has none, grade on Desktop, or apply the LUT in another app and import the graded clip.

The LUTs expect normal Rec.709 footage, not log or HDR. They change colour only: they do not add dots, scanlines or channel splits. Halftone Mono is monochrome by design.

## 3. Overlays

**Desktop**

1. Put the key clip on a track above your footage. Select it, open **Basic > Blend** and choose **Multiply**.
2. Put the overlay clip on the track above the key, starting on the same frame. Choose **Screen**.

**Mobile**

1. Tap **Overlay > Add overlay** and add the key clip. Scale it to fill the frame, open **Blending mode** in the clip toolbar and choose **Multiply**.
2. Add the overlay clip above it, starting on the same frame, and choose **Screen**.

CapCut's guides name Multiply and Screen. We could not confirm that both appear in every mobile version.

**When you need the key.** Screen and Lighten can only brighten, so dark ink disappears. `whip-ink-slash`, `strobe-shutter-cut` and `crt-scanline-glitch` lose their cover or their dark lines without the key. The other presets work with the overlay alone on dark footage, but wash out on bright footage. **Lighten** is an alternative to Screen without the key. With the key, use Screen.

**Where to cut.** Four presets hide a hard cut. Start the key and the overlay this many frames (at 60 fps) before the first frame of the new shot:

| Preset | Frames before the cut |
| --- | --- |
| `crt-scanline-glitch` | 8 |
| `chromatic-edge-split` | 6 |
| `strobe-shutter-cut` | 5 |
| `whip-ink-slash` | 8 |

These clips hold only what the preset draws. The picture tearing, the channel split and the whip movement change your footage, so they are not included. `halftone-block-reveal` always shows its default text, "HYPERBLOOM".

> **Photosensitivity:** `strobe-shutter-cut` flashes. It has 2 flashes by default and never more than 3, plus bright moving blades. Do not repeat it or loop it within the same second, and warn viewers. Leave it out if your audience may include people with photosensitive epilepsy.

## 4. Luma matte wipes

We found no luma matte or track matte feature documented for CapCut. Its masks are shapes such as circle and rectangle, and we found no way to use a video as a mask. The matte clips of `radial-ink-bloom`, `corner-swirl-wipe` and `curved-brush-slash` therefore need blend modes. A single matte is not enough.

**Desktop**

1. Overlap the outgoing shot A and the incoming shot B for the whole length of the matte clip.
2. Put `_matte-inverse` above A and set it to **Multiply**. Select both, right-click and choose **Create compound clip**. A is now black where B will appear.
3. Put `_matte` above B and set it to **Multiply**. Make a second compound clip.
4. Stack the second compound clip above the first, on the same start frame, and set it to **Screen**.
5. Optional: add the preset's key (Multiply) and overlay (Screen) on top for the coloured edge. Use the same seed and size, or the edge will not follow the wipe.

We could not confirm that CapCut offers blend modes on a compound clip. If yours does not, export each pair from steps 2 and 3 as a video, import both, and continue with step 4.

**Mobile**

Compound clips are documented for Desktop only. Export the two pairs as separate videos, then stack them with **Screen**. Each export costs some quality.

## 5. Files with transparency

CapCut Desktop lists MOV and WebM among its inputs, but we found no statement that it keeps their transparency, and one user reports a black background from a ProRes 4444 file. The pack avoids transparency for this reason. To test it yourself, export with `--target universal`.

## Sources

- [CapCut: add LUTs](https://www.capcut.com/resource/how-to-add-luts-to-capcut-import-cube-files)
- [CapCut: add an overlay](https://www.capcut.com/resource/how-to-add-an-overlay-to-a-video)
- [CapCut: blend modes](https://www.capcut.com/create/blend-modes-creative-video-photo-effects)
- [CapCut: video formats](https://www.capcut.com/resource/how-to-change-video-format)
- [capcutguide.com: masks](https://capcutguide.com/capcut-masking-tutorial/) and [compound clips](https://capcutguide.com/capcut-compound-clip/) (not official)
- [Apple forum: ProRes 4444 with a black background](https://discussions-jp-prz.apple.com/en/thread/255582342) (one user's report)
