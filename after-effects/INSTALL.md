# Hyperbloom for After Effects

Needs After Effects CC 2019 (16.0) or newer. Everything is built from native layers and effects, so there are no plug-ins to install.

These scripts were checked outside After Effects: they parse as ES3, all 8 presets were built against a mock of the After Effects object model, and every expression was evaluated. They have not been run inside After Effects yet. Try them in a test project first.

## Install the panel

Copy both files into the `ScriptUI Panels` folder:

- `Hyperbloom_Panel.jsx`
- `Hyperbloom_Builder.jsx`

| System | Folder |
| --- | --- |
| Windows | `C:\Program Files\Adobe\Adobe After Effects <version>\Support Files\Scripts\ScriptUI Panels` |
| macOS | `/Applications/Adobe After Effects <version>/Scripts/ScriptUI Panels` |

Restart After Effects and open **Window > Hyperbloom_Panel.jsx**. The Window menu also lists `Hyperbloom_Builder.jsx`; you do not need that entry.

If the builder is not next to the panel, the panel asks for it and remembers the location. The "Allow Scripts to Write Files and Access Network" preference is not needed.

## Run without the panel

Choose **File > Scripts > Run Script File** and pick `Hyperbloom_Builder.jsx`. A small dialog lists the presets and builds with default settings. You can change every setting afterwards in Effect Controls.

## Transitions

1. Select the two layers in the timeline: the outgoing shot and the incoming shot.
2. Pick a family and a preset, set the controls and click **Build**.

The layer that starts first is the outgoing shot. If both start together, the lower one is. The status line says which rule was used and where the transition went:

- **Overlap of up to 2 seconds:** the transition fills the overlap.
- **Longer overlap:** the transition uses its default length at the playhead.
- **Clips that meet at a cut:** the transition is centred on the cut. Liquid Ink Blooms need both shots on screen, so they extend the two layers around the cut and need spare frames in the footage.

With nothing selected, Build makes a new demo comp with two placeholder solids. With one layer, or more than two, it stops and tells you.

Your layers are kept. The build adds a mask named `Hyperbloom` to each and, for Liquid Ink Blooms at a cut, changes their in and out points. One Undo reverses the whole build. Chromatic Edge Split also adds trimmed copies of both layers.

The other effects use adjustment layers, so CRT Scanline Glitch, Chromatic Edge Split and Whip Ink Slash also affect layers below your two shots while they run.

## Halftone Block Reveal

This preset ignores the selection. It adds a text layer at the playhead of the open comp, or in a new comp if none is open. Outside the dots it is transparent.

- **Text:** set it in the panel, or edit the text layer named `Halftone Block Reveal - Text`. The bloom and outline copy the words. The panel's Glow setting drives a native Glow effect on the bloom layer.
- **Font Family:** enter a PostScript name such as `Arial-BoldMT`. After Effects 24 or newer also accepts a family name. `sans-serif`, `serif` and `monospace` map to Arial, Times New Roman and Courier New. If you change the font later in the Character panel, change it on the `Bloom` and `Outline` layers too.

## Adjust after building

Select the controller, the null named after the preset. Its Effect Controls hold every setting except Text and Font Family, and all of them can be keyframed.

- **Progress** runs from 0 to 100. Move its two keyframes to change the timing. The helper layers are trimmed to the original span, so extend them if you make the transition longer.
- **Seed** changes the variation. On one controller the same seed always gives the same picture. A second build with the same seed looks different, because After Effects mixes the layer's own ID into `seedRandom`.
- **Seed Phase**, the last control, is a helper that every layer reads. Leave its expression in place and change Seed instead.
- **Direction** is in degrees, clockwise: 0 is left to right, 90 is top to bottom.

Do not rename the controller or the layers whose names start with the preset name unless After Effects updates the expressions for you.
