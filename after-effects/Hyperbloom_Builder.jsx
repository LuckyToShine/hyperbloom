// Hyperbloom builder for After Effects CC 2019 (16.0) or newer.
// Run it from File > Scripts > Run Script File, or use it through Hyperbloom_Panel.jsx.
//
// Public entry: HB_build(id, options). options holds manifest param keys, for example
// { seed: 12, primaryColor: "#FF0000", text: "HELLO", fontFamily: "ArialMT" }.
// It returns the controller layer, or the new comp when it had to make one. HB_STATUS says what happened.
//
// The file is ES3 only, and so are the expressions, because they must run in both expression engines.

/* manifest:begin */
var HB_MANIFEST = {
  "schemaVersion": 1,
  "name": "Hyperbloom",
  "version": "1.1.0",
  "conventions": {
    "progress": "p is linear 0..1 over the transition. p = 0 is exactly the outgoing scene A, p = 1 is exactly the incoming scene B.",
    "curve": "Eased progress q(p, k) with k = Curve: p < 0.5 ? 0.5 * (2p)^k : 1 - 0.5 * (2(1 - p))^k. k = 1 is linear, 3 is cubic in-out, 4 is quartic in-out.",
    "direction": "Degrees clockwise on screen: 0 = left to right, 90 = top to bottom, 180 = right to left, 270 = bottom to top.",
    "pixels": "Pixel values are measured on a 1080-pixel-high frame and scale with frame height.",
    "seed": "All variation derives from Seed. The same seed and progress always give the same frame.",
    "prismatic": "When on, the edge uses a full rainbow hue sweep instead of the Primary-to-Secondary gradient."
  },
  "platforms": [
    {
      "id": "hyperframes",
      "badge": "HF",
      "name": "HyperFrames",
      "delivery": "native",
      "guide": "README.md"
    },
    {
      "id": "resolve",
      "badge": "Resolve",
      "name": "DaVinci Resolve",
      "delivery": "native",
      "guide": "resolve/INSTALL.md"
    },
    {
      "id": "after-effects",
      "badge": "AE",
      "name": "After Effects",
      "delivery": "native",
      "guide": "after-effects/INSTALL.md"
    },
    {
      "id": "premiere",
      "badge": "Premiere",
      "name": "Premiere Pro",
      "delivery": "export",
      "guide": "premiere/INSTALL.md"
    },
    {
      "id": "capcut",
      "badge": "CapCut",
      "name": "CapCut",
      "delivery": "export",
      "guide": "capcut/INSTALL.md"
    }
  ],
  "categories": [
    {
      "id": "liquid-ink-blooms",
      "name": "Liquid Ink Blooms"
    },
    {
      "id": "kinetic-typography",
      "name": "Kinetic Typography FX"
    },
    {
      "id": "seam-overlays",
      "name": "Stylized Seam Overlays"
    },
    {
      "id": "directional-wipes",
      "name": "Directional Energy Wipes"
    }
  ],
  "presets": [
    {
      "id": "radial-ink-bloom",
      "name": "Radial Ink Bloom",
      "category": "liquid-ink-blooms",
      "kind": "transition",
      "defaultFrames60fps": 18,
      "description": "Ink blooms from a point and reveals the next shot inside it.",
      "spec": "B shows inside an organic blob centred on the origin. Its radius is q times the distance to the farthest corner (plus margin so p = 1 is full cover), modulated by seeded multi-octave noise around the angle, scaled by Roughness. A rim band Edge Thickness wide hugs the frontier, coloured Primary to Secondary by angle. Direction rotates the noise and the rim colours.",
      "targets": [
        "hyperframes",
        "resolve",
        "after-effects",
        "premiere",
        "capcut"
      ],
      "files": {
        "hyperframes": "hyperframes/compositions/radial-ink-bloom.html",
        "resolve": "resolve/Edit/Transitions/Hyperbloom/radial-ink-bloom.setting",
        "after-effects": "after-effects/Hyperbloom_Builder.jsx"
      },
      "params": [
        {
          "key": "seed",
          "label": "Seed",
          "type": "int",
          "default": 7,
          "min": 0,
          "max": 9999
        },
        {
          "key": "direction",
          "label": "Direction",
          "type": "angle",
          "default": 0,
          "min": 0,
          "max": 360
        },
        {
          "key": "edgeThickness",
          "label": "Edge Thickness",
          "type": "number",
          "default": 22,
          "min": 0,
          "max": 80
        },
        {
          "key": "prismatic",
          "label": "Prismatic Edge",
          "type": "bool",
          "default": false
        },
        {
          "key": "primaryColor",
          "label": "Primary Color",
          "type": "color",
          "default": "#12B5FF"
        },
        {
          "key": "secondaryColor",
          "label": "Secondary Color",
          "type": "color",
          "default": "#FF3D9A"
        },
        {
          "key": "curve",
          "label": "Curve",
          "type": "number",
          "default": 2.2,
          "min": 1,
          "max": 5
        },
        {
          "key": "originX",
          "label": "Origin X",
          "type": "number",
          "default": 0.5,
          "min": 0,
          "max": 1
        },
        {
          "key": "originY",
          "label": "Origin Y",
          "type": "number",
          "default": 0.5,
          "min": 0,
          "max": 1
        },
        {
          "key": "roughness",
          "label": "Roughness",
          "type": "number",
          "default": 0.35,
          "min": 0,
          "max": 1
        }
      ]
    },
    {
      "id": "corner-swirl-wipe",
      "name": "Corner Swirl Wipe",
      "category": "liquid-ink-blooms",
      "kind": "transition",
      "defaultFrames60fps": 21,
      "description": "Ink spirals out of a corner and curls across the frame.",
      "spec": "Like the radial bloom, but the origin is the frame corner that Direction points away from (45 = top-left to bottom-right) and the front is twisted: the reveal angle is offset by Swirl turns times normalised radius, so curling arms lead the front and fill in by p = 1.",
      "targets": [
        "hyperframes",
        "resolve",
        "after-effects",
        "premiere",
        "capcut"
      ],
      "files": {
        "hyperframes": "hyperframes/compositions/corner-swirl-wipe.html",
        "resolve": "resolve/Edit/Transitions/Hyperbloom/corner-swirl-wipe.setting",
        "after-effects": "after-effects/Hyperbloom_Builder.jsx"
      },
      "params": [
        {
          "key": "seed",
          "label": "Seed",
          "type": "int",
          "default": 19,
          "min": 0,
          "max": 9999
        },
        {
          "key": "direction",
          "label": "Direction",
          "type": "angle",
          "default": 45,
          "min": 0,
          "max": 360
        },
        {
          "key": "edgeThickness",
          "label": "Edge Thickness",
          "type": "number",
          "default": 26,
          "min": 0,
          "max": 80
        },
        {
          "key": "prismatic",
          "label": "Prismatic Edge",
          "type": "bool",
          "default": false
        },
        {
          "key": "primaryColor",
          "label": "Primary Color",
          "type": "color",
          "default": "#7C4DFF"
        },
        {
          "key": "secondaryColor",
          "label": "Secondary Color",
          "type": "color",
          "default": "#21E6C1"
        },
        {
          "key": "curve",
          "label": "Curve",
          "type": "number",
          "default": 2.4,
          "min": 1,
          "max": 5
        },
        {
          "key": "swirl",
          "label": "Swirl",
          "type": "number",
          "default": 0.6,
          "min": 0,
          "max": 2
        },
        {
          "key": "roughness",
          "label": "Roughness",
          "type": "number",
          "default": 0.3,
          "min": 0,
          "max": 1
        }
      ]
    },
    {
      "id": "curved-brush-slash",
      "name": "Curved Brush Slash",
      "category": "liquid-ink-blooms",
      "kind": "transition",
      "defaultFrames60fps": 15,
      "description": "A curved dry-brush stroke slashes across and leaves the next shot behind it.",
      "spec": "A front perpendicular to Direction sweeps the frame. It is bowed into an arc by Curvature and broken into seeded bristle streaks parallel to the travel, whose length scales with Bristle. The rim band trails the front like wet paint.",
      "targets": [
        "hyperframes",
        "resolve",
        "after-effects",
        "premiere",
        "capcut"
      ],
      "files": {
        "hyperframes": "hyperframes/compositions/curved-brush-slash.html",
        "resolve": "resolve/Edit/Transitions/Hyperbloom/curved-brush-slash.setting",
        "after-effects": "after-effects/Hyperbloom_Builder.jsx"
      },
      "params": [
        {
          "key": "seed",
          "label": "Seed",
          "type": "int",
          "default": 31,
          "min": 0,
          "max": 9999
        },
        {
          "key": "direction",
          "label": "Direction",
          "type": "angle",
          "default": 20,
          "min": 0,
          "max": 360
        },
        {
          "key": "edgeThickness",
          "label": "Edge Thickness",
          "type": "number",
          "default": 34,
          "min": 0,
          "max": 80
        },
        {
          "key": "prismatic",
          "label": "Prismatic Edge",
          "type": "bool",
          "default": false
        },
        {
          "key": "primaryColor",
          "label": "Primary Color",
          "type": "color",
          "default": "#FF5A36"
        },
        {
          "key": "secondaryColor",
          "label": "Secondary Color",
          "type": "color",
          "default": "#FFC53D"
        },
        {
          "key": "curve",
          "label": "Curve",
          "type": "number",
          "default": 3,
          "min": 1,
          "max": 5
        },
        {
          "key": "curvature",
          "label": "Curvature",
          "type": "number",
          "default": 0.35,
          "min": -1,
          "max": 1
        },
        {
          "key": "bristle",
          "label": "Bristle",
          "type": "number",
          "default": 0.5,
          "min": 0,
          "max": 1
        }
      ]
    },
    {
      "id": "halftone-block-reveal",
      "name": "Halftone Block Reveal",
      "category": "kinetic-typography",
      "kind": "effect",
      "defaultFrames60fps": 30,
      "description": "Text condenses out of a 45-degree dot matrix, punched by a solid halftone block flash.",
      "spec": "The text is masked by a 45-degree halftone grid whose dots grow from nothing until they merge into solid glyphs, sweeping along Direction. A block of Primary halftone dots covers the text bounds for Flash Frames frames at 35 percent of the way through, then is gone. A phosphor bloom matched to the text colour peaks at the flash and decays to rest. Never draws a dark backing box: everything outside the dots is transparent. Primary is the text and flash colour, Secondary is the bloom tint, Edge Thickness is the outline width while dots are merging. p = 0 is empty, p = 1 is clean solid text.",
      "targets": [
        "hyperframes",
        "resolve",
        "after-effects",
        "premiere",
        "capcut"
      ],
      "files": {
        "hyperframes": "hyperframes/compositions/halftone-block-reveal.html",
        "resolve": "resolve/Edit/Effects/Hyperbloom/halftone-block-reveal.setting",
        "after-effects": "after-effects/Hyperbloom_Builder.jsx"
      },
      "params": [
        {
          "key": "seed",
          "label": "Seed",
          "type": "int",
          "default": 5,
          "min": 0,
          "max": 9999
        },
        {
          "key": "direction",
          "label": "Direction",
          "type": "angle",
          "default": 0,
          "min": 0,
          "max": 360
        },
        {
          "key": "edgeThickness",
          "label": "Edge Thickness",
          "type": "number",
          "default": 3,
          "min": 0,
          "max": 80
        },
        {
          "key": "prismatic",
          "label": "Prismatic Edge",
          "type": "bool",
          "default": false
        },
        {
          "key": "primaryColor",
          "label": "Primary Color",
          "type": "color",
          "default": "#F4FF5C"
        },
        {
          "key": "secondaryColor",
          "label": "Secondary Color",
          "type": "color",
          "default": "#8DFF3D"
        },
        {
          "key": "curve",
          "label": "Curve",
          "type": "number",
          "default": 2,
          "min": 1,
          "max": 5
        },
        {
          "key": "dotSize",
          "label": "Dot Size",
          "type": "number",
          "default": 14,
          "min": 4,
          "max": 60
        },
        {
          "key": "glow",
          "label": "Glow",
          "type": "number",
          "default": 0.6,
          "min": 0,
          "max": 1
        },
        {
          "key": "flashFrames",
          "label": "Flash Frames",
          "type": "int",
          "default": 3,
          "min": 2,
          "max": 3
        },
        {
          "key": "text",
          "label": "Text",
          "type": "text",
          "default": "HYPERBLOOM",
          "targets": [
            "hyperframes",
            "after-effects",
            "premiere"
          ]
        },
        {
          "key": "fontFamily",
          "label": "Font Family",
          "type": "font",
          "default": "sans-serif",
          "targets": [
            "hyperframes",
            "after-effects"
          ]
        }
      ]
    },
    {
      "id": "crt-scanline-glitch",
      "name": "CRT Scanline Glitch",
      "category": "seam-overlays",
      "kind": "transition",
      "defaultFrames60fps": 16,
      "description": "Tube-style tearing and scanlines spike at the cut, then snap clean.",
      "spec": "Hard cut from A to B at p = 0.5, hidden by horizontal slice tearing. Intensity is a bell that is 0 at p = 0 and p = 1 and peaks at the cut. Slices are Slice Count seeded bands re-dealt every 2 frames, each shifted up to Displacement along Direction. Scanlines and a rolling bright bar fade with the same bell. Edge Thickness is the height of the coloured tear lines between slices.",
      "targets": [
        "hyperframes",
        "resolve",
        "after-effects",
        "premiere",
        "capcut"
      ],
      "files": {
        "hyperframes": "hyperframes/compositions/crt-scanline-glitch.html",
        "resolve": "resolve/Edit/Transitions/Hyperbloom/crt-scanline-glitch.setting",
        "after-effects": "after-effects/Hyperbloom_Builder.jsx"
      },
      "params": [
        {
          "key": "seed",
          "label": "Seed",
          "type": "int",
          "default": 11,
          "min": 0,
          "max": 9999
        },
        {
          "key": "direction",
          "label": "Direction",
          "type": "angle",
          "default": 0,
          "min": 0,
          "max": 360
        },
        {
          "key": "edgeThickness",
          "label": "Edge Thickness",
          "type": "number",
          "default": 4,
          "min": 0,
          "max": 80
        },
        {
          "key": "prismatic",
          "label": "Prismatic Edge",
          "type": "bool",
          "default": false
        },
        {
          "key": "primaryColor",
          "label": "Primary Color",
          "type": "color",
          "default": "#39FFB6"
        },
        {
          "key": "secondaryColor",
          "label": "Secondary Color",
          "type": "color",
          "default": "#FF2E63"
        },
        {
          "key": "curve",
          "label": "Curve",
          "type": "number",
          "default": 2,
          "min": 1,
          "max": 5
        },
        {
          "key": "sliceCount",
          "label": "Slice Count",
          "type": "int",
          "default": 14,
          "min": 2,
          "max": 40
        },
        {
          "key": "displacement",
          "label": "Displacement",
          "type": "number",
          "default": 120,
          "min": 0,
          "max": 400
        },
        {
          "key": "scanlines",
          "label": "Scanlines",
          "type": "number",
          "default": 0.35,
          "min": 0,
          "max": 1
        }
      ]
    },
    {
      "id": "chromatic-edge-split",
      "name": "Chromatic Edge Split",
      "category": "seam-overlays",
      "kind": "transition",
      "defaultFrames60fps": 12,
      "description": "Colour channels tear apart along one axis and lock back together on the next shot.",
      "spec": "Hard cut from A to B at p = 0.5. Red and blue channels separate by up to Split Distance in opposite senses along Direction with a bell envelope that peaks at the cut; green stays put. Blur softens the picture with the same bell. A frame-edge glow Edge Thickness wide, Primary on the leading side and Secondary on the trailing side, follows the split. Seed varies the split jitter.",
      "targets": [
        "hyperframes",
        "resolve",
        "after-effects",
        "premiere",
        "capcut"
      ],
      "files": {
        "hyperframes": "hyperframes/compositions/chromatic-edge-split.html",
        "resolve": "resolve/Edit/Transitions/Hyperbloom/chromatic-edge-split.setting",
        "after-effects": "after-effects/Hyperbloom_Builder.jsx"
      },
      "params": [
        {
          "key": "seed",
          "label": "Seed",
          "type": "int",
          "default": 3,
          "min": 0,
          "max": 9999
        },
        {
          "key": "direction",
          "label": "Direction",
          "type": "angle",
          "default": 0,
          "min": 0,
          "max": 360
        },
        {
          "key": "edgeThickness",
          "label": "Edge Thickness",
          "type": "number",
          "default": 10,
          "min": 0,
          "max": 80
        },
        {
          "key": "prismatic",
          "label": "Prismatic Edge",
          "type": "bool",
          "default": false
        },
        {
          "key": "primaryColor",
          "label": "Primary Color",
          "type": "color",
          "default": "#FF2D55"
        },
        {
          "key": "secondaryColor",
          "label": "Secondary Color",
          "type": "color",
          "default": "#2DE2FF"
        },
        {
          "key": "curve",
          "label": "Curve",
          "type": "number",
          "default": 2.5,
          "min": 1,
          "max": 5
        },
        {
          "key": "splitDistance",
          "label": "Split Distance",
          "type": "number",
          "default": 36,
          "min": 0,
          "max": 200
        },
        {
          "key": "blur",
          "label": "Blur",
          "type": "number",
          "default": 6,
          "min": 0,
          "max": 40
        }
      ]
    },
    {
      "id": "strobe-shutter-cut",
      "name": "Strobe Shutter Cut",
      "category": "seam-overlays",
      "kind": "transition",
      "defaultFrames60fps": 10,
      "description": "Shutter blades slam closed and open on the next shot with a brief strobe.",
      "spec": "Parallel blades (Blade Count) perpendicular to Direction close over A until full cover at p = 0.5, then open on B. Each blade starts with a small seeded offset. Blades are filled with a Primary to Secondary gradient. Flash Count single-frame light pulses are spread through the closed half. Edge Thickness is the bright line on every blade edge. Flash Count stays at 3 or below so one use never exceeds three flashes.",
      "targets": [
        "hyperframes",
        "resolve",
        "after-effects",
        "premiere",
        "capcut"
      ],
      "files": {
        "hyperframes": "hyperframes/compositions/strobe-shutter-cut.html",
        "resolve": "resolve/Edit/Transitions/Hyperbloom/strobe-shutter-cut.setting",
        "after-effects": "after-effects/Hyperbloom_Builder.jsx"
      },
      "params": [
        {
          "key": "seed",
          "label": "Seed",
          "type": "int",
          "default": 23,
          "min": 0,
          "max": 9999
        },
        {
          "key": "direction",
          "label": "Direction",
          "type": "angle",
          "default": 90,
          "min": 0,
          "max": 360
        },
        {
          "key": "edgeThickness",
          "label": "Edge Thickness",
          "type": "number",
          "default": 6,
          "min": 0,
          "max": 80
        },
        {
          "key": "prismatic",
          "label": "Prismatic Edge",
          "type": "bool",
          "default": false
        },
        {
          "key": "primaryColor",
          "label": "Primary Color",
          "type": "color",
          "default": "#101318"
        },
        {
          "key": "secondaryColor",
          "label": "Secondary Color",
          "type": "color",
          "default": "#F5F7FA"
        },
        {
          "key": "curve",
          "label": "Curve",
          "type": "number",
          "default": 2.5,
          "min": 1,
          "max": 5
        },
        {
          "key": "blades",
          "label": "Blade Count",
          "type": "int",
          "default": 6,
          "min": 1,
          "max": 16
        },
        {
          "key": "flashCount",
          "label": "Flash Count",
          "type": "int",
          "default": 2,
          "min": 0,
          "max": 3
        }
      ]
    },
    {
      "id": "whip-ink-slash",
      "name": "Whip Ink Slash",
      "category": "directional-wipes",
      "kind": "transition",
      "defaultFrames60fps": 16,
      "description": "Both shots whip the same way at matched speed while an ink slash carries the cut.",
      "spec": "A accelerates along Direction by Travel (fraction of frame width) and B arrives from the opposite side, still moving the same way, decelerating to rest: the two halves of one ease in-out, so velocity matches at the hard cut at p = 0.5. A slanted ink slash with a seeded ragged edge crosses the frame in the same direction and fully covers it at the cut. Motion Blur is directional and peaks at the cut. The ink slash rim uses Edge Thickness.",
      "targets": [
        "hyperframes",
        "resolve",
        "after-effects",
        "premiere",
        "capcut"
      ],
      "files": {
        "hyperframes": "hyperframes/compositions/whip-ink-slash.html",
        "resolve": "resolve/Edit/Transitions/Hyperbloom/whip-ink-slash.setting",
        "after-effects": "after-effects/Hyperbloom_Builder.jsx"
      },
      "params": [
        {
          "key": "seed",
          "label": "Seed",
          "type": "int",
          "default": 13,
          "min": 0,
          "max": 9999
        },
        {
          "key": "direction",
          "label": "Direction",
          "type": "angle",
          "default": 180,
          "min": 0,
          "max": 360
        },
        {
          "key": "edgeThickness",
          "label": "Edge Thickness",
          "type": "number",
          "default": 18,
          "min": 0,
          "max": 80
        },
        {
          "key": "prismatic",
          "label": "Prismatic Edge",
          "type": "bool",
          "default": false
        },
        {
          "key": "primaryColor",
          "label": "Primary Color",
          "type": "color",
          "default": "#0B0F1A"
        },
        {
          "key": "secondaryColor",
          "label": "Secondary Color",
          "type": "color",
          "default": "#19D3FF"
        },
        {
          "key": "curve",
          "label": "Curve",
          "type": "number",
          "default": 4,
          "min": 1,
          "max": 5
        },
        {
          "key": "travel",
          "label": "Travel",
          "type": "number",
          "default": 0.12,
          "min": 0,
          "max": 0.5
        },
        {
          "key": "motionBlur",
          "label": "Motion Blur",
          "type": "number",
          "default": 0.6,
          "min": 0,
          "max": 1
        }
      ]
    }
  ],
  "luts": [
    {
      "id": "hyperbloom-phosphor-bloom",
      "name": "Phosphor Bloom",
      "description": "Lifted green-tinted glow in the highlights over soft, slightly green blacks.",
      "pairsWith": "halftone-block-reveal",
      "file": "luts/hyperbloom-phosphor-bloom.cube"
    },
    {
      "id": "hyperbloom-halftone-mono",
      "name": "Halftone Mono",
      "description": "High-contrast warm monochrome, like ink on newsprint. Colour only: it does not draw dots.",
      "pairsWith": "halftone-block-reveal",
      "file": "luts/hyperbloom-halftone-mono.cube"
    },
    {
      "id": "hyperbloom-crt-scan",
      "name": "CRT Scan",
      "description": "Cool cyan-green tube cast with compressed highlights. Colour only: it does not draw scanlines.",
      "pairsWith": "crt-scanline-glitch",
      "file": "luts/hyperbloom-crt-scan.cube"
    },
    {
      "id": "hyperbloom-prism-split",
      "name": "Prism Split",
      "description": "Cyan shadows against magenta highlights with richer saturation. Colour only: it does not shift channels.",
      "pairsWith": "chromatic-edge-split",
      "file": "luts/hyperbloom-prism-split.cube"
    },
    {
      "id": "hyperbloom-ink-shadow",
      "name": "Ink Shadow",
      "description": "Deep blue ink shadows, held midtones and clean paper highlights.",
      "pairsWith": "radial-ink-bloom",
      "file": "luts/hyperbloom-ink-shadow.cube"
    }
  ]
};
/* manifest:end */

var HB_BUILDERS = {};
var HB_STATUS = "";
var HB_MIN_VERSION = 16;

// Generic CSS families have no PostScript name, so they map to fonts that ship with both systems.
var HB_FONTS = {
  "sans-serif": "Arial-BoldMT",
  "serif": "TimesNewRomanPS-BoldMT",
  "monospace": "CourierNewPS-BoldMT"
};

// ---------------------------------------------------------------------------------------------
// Expression library. An expression gets only the blocks it uses, in this order.
//
// Randomness starts at one point: Seed Phase on the controller is the only property that calls
// seedRandom(). That function also mixes in layer and property ids, so if every layer called it they
// could not agree on the same slice. They hash the shared phase instead. The ids still make two
// separate builds with one Seed look different.
// ---------------------------------------------------------------------------------------------

var HB_LIB = [
  ["W", 'var W=thisComp.width;'],
  ["H", 'var H=thisComp.height;'],
  ["S", 'var S=thisComp.height/1080;'],
  // Rounded so that the frame on the cut reads exactly 0.5 and not 0.4999999.
  ["p", 'var p=Math.min(1,Math.max(0,Math.round(C.effect("Progress")(1).value*10000)/1000000));'],
  ["q", 'var q=p<0.5?0.5*Math.pow(2*p,u_curve):1-0.5*Math.pow(2*(1-p),u_curve);'],
  ["env", 'var env=(p<=0||p>=1)?0:Math.sin(Math.PI*q);'],
  ["deal", 'var deal=Math.floor(p*F60/2+0.000001);'],
  ["ca", 'var ca=Math.cos(u_direction*Math.PI/180);'],
  ["sa", 'var sa=Math.sin(u_direction*Math.PI/180);'],
  // Half extents of the frame along the travel (U) and across it (V).
  ["UU", 'var UU=(Math.abs(W*ca)+Math.abs(H*sa))/2;'],
  ["VV", 'var VV=(Math.abs(W*sa)+Math.abs(H*ca))/2;'],
  ["at", 'function at(u,v){return [W/2+u*ca-v*sa,H/2+u*sa+v*ca];}'],
  // Reaches full strength soon after p = 0 and is exactly 0 at both ends.
  ["fade", 'var fade=(p<=0||p>=1)?0:Math.min(1,3*Math.sin(Math.PI*p));'],
  ["phase", 'var phase=C.effect("Seed Phase")(1).value;'],
  ["hs", 'function hs(n){var x=Math.sin(n*127.1+phase)*43758.5453;return x-Math.floor(x);}'],
  ["wave", 'function wave(x,n,s){x=(x-Math.floor(x))*n;var i=Math.floor(x),f=x-i,a=hs(s+i%n),b=hs(s+(i+1)%n);return a+(b-a)*f*f*(3-2*f);}'],
  ["ring", 'function ring(x){return wave(x,5,0)*0.55+wave(x,11,20)*0.28+wave(x,23,50)*0.17;}'],
  ["none", 'var none=[[-20000,-20000],[-19999,-20000],[-20000,-19999]];'],
  ["full", 'var full=[[-W,-H],[2*W,-H],[2*W,2*H],[-W,2*H]];'],
  ["poly", 'function poly(a){var z=[],i;for(i=0;i<a.length;i++){z.push([0,0]);}return createPath(a,z,z,true);}'],
  ["curvy", 'function curvy(a){var m=[],o=[],n=a.length,i,b,c,x,y;for(i=0;i<n;i++){b=a[(i+n-1)%n];c=a[(i+1)%n];x=(c[0]-b[0])/6;y=(c[1]-b[1])/6;m.push([-x,-y]);o.push([x,y]);}return createPath(a,m,o,true);}'],
  // Many bands in one path: neighbours are joined by zero-width lines outside the frame.
  ["comb", 'function comb(b,f,L){var a=[],i;for(i=0;i<b.length;i++){a.push(f(b[i][0],-L),f(b[i][0],L),f(b[i][1],L),f(b[i][1],-L));}return a.length?a:none;}'],
  ["row", 'function row(u,v){return [v,u];}'],
  ["cut", 'function cut(i){return i<=0?-2:i>=u_sliceCount?H+2:H*(i+0.7*(hs(deal*41+i+3)-0.5))/u_sliceCount;}'],
  ["tint", 'function tint(t,h,w){var a,i,r=[];if(u_prismatic){return hslToRgb([h-Math.floor(h),1,0.55,1]);}for(i=0;i<3;i++){a=u_primaryColor[i]+(u_secondaryColor[i]-u_primaryColor[i])*t;r.push(a+(1-a)*w);}r.push(1);return r;}'],
  ["here", 'function here(a){var r=thisLayer.fromComp(a);return [r[0],r[1]];}']
];

function HB_expression(b, body) {
  var used = body;
  var blocks = [];
  var i, params = b.preset.params, p, read;
  for (i = HB_LIB.length - 1; i >= 0; i--) {
    if (new RegExp("\\b" + HB_LIB[i][0] + "\\b").test(used)) {
      blocks.unshift(HB_LIB[i][1]);
      used += "\n" + HB_LIB[i][1];
    }
  }
  for (i = params.length - 1; i >= 0; i--) {
    p = params[i];
    if (!new RegExp("\\bu_" + p.key + "\\b").test(used)) { continue; }
    read = 'C.effect("' + p.label + '")(1).value';
    if (p.type === "bool") {
      read += ">0.5";
    } else if (p.type === "number" || p.type === "int") {
      read = "Math.min(" + p.max + ",Math.max(" + p.min + "," + read + "))";
      if (p.type === "int") { read = "Math.round(" + read + ")"; }
    }
    blocks.unshift("var u_" + p.key + "=" + read + ";");
  }
  return ('var C=thisComp.layer("' + b.name + '");\n' + blocks.join("\n") + "\n" + body)
    .replace(/\bF60\b/g, String(b.frames60))
    .replace(/\bNF\b/g, String(b.frames));
}

function HB_express(b, prop, body) {
  if (!prop.canSetExpression) {
    b.notes.push("No expression possible on " + prop.name + ".");
    return;
  }
  prop.expression = HB_expression(b, body);
  if (prop.expressionError) {
    b.notes.push("Expression problem on " + prop.name + ": " + prop.expressionError);
  }
}

// ---------------------------------------------------------------------------------------------
// Small wrappers around the AE object model. Everything is addressed by matchName.
//
// Adding a property to an indexed group invalidates older references into that group, so each
// property is finished before the next one is added.
// ---------------------------------------------------------------------------------------------

function HB_transform(layer, matchName) {
  return layer.property("ADBE Transform Group").property(matchName);
}

function HB_own(b, layer, label) {
  layer.name = b.name + " - " + label;
  layer.inPoint = b.t0;
  layer.outPoint = b.t1;
  b.made.push(layer);
  b.undo.push(function () { layer.remove(); });
  return layer;
}

// values: [[param matchName, value or null, expression body or undefined], ...]
function HB_effect(b, layer, matchName, values) {
  var fx = layer.property("ADBE Effect Parade").addProperty(matchName);
  var i, prop;
  for (i = 0; i < values.length; i++) {
    prop = fx.property(values[i][0]);
    if (!prop) { throw new Error("This After Effects version has no " + values[i][0] + "."); }
    if (values[i][1] !== null) { prop.setValue(values[i][1]); }
    if (values[i][2]) { HB_express(b, prop, values[i][2]); }
  }
}

function HB_solid(b, label, color) {
  var c = b.comp;
  return HB_own(b, c.layers.addSolid(color, label, c.width, c.height, c.pixelAspect, c.duration), label);
}

function HB_adjustment(b, label) {
  var layer = HB_solid(b, label, [1, 1, 1]);
  layer.adjustmentLayer = true;
  return layer;
}

// Layer space equals comp space, so path expressions can use comp coordinates.
function HB_shape(b, label) {
  var layer = HB_own(b, b.comp.layers.addShape(), label);
  HB_transform(layer, "ADBE Position").setValue([0, 0]);
  return layer;
}

function HB_shapeGroup(layer, name) {
  var group = layer.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
  group.name = name;
  return group.property("ADBE Vectors Group");
}

function HB_fill(b, items, color, body) {
  var fill = items.addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color");
  fill.setValue(color);
  if (body) { HB_express(b, fill, body); }
}

function HB_pathItem(b, items, body) {
  var path = items.addProperty("ADBE Vector Shape - Group");
  path.name = "Path";
  HB_express(b, path.property("ADBE Vector Shape"), body);
}

// A shape layer with one expression-driven path, used as a matte: filled, or stroked when width is given.
function HB_front(b, label, body, width) {
  var layer = HB_shape(b, label);
  var items = HB_shapeGroup(layer, "Front");
  var stroke;
  HB_pathItem(b, items, body);
  if (width) {
    stroke = items.addProperty("ADBE Vector Graphic - Stroke");
    stroke.property("ADBE Vector Stroke Color").setValue([1, 1, 1, 1]);
    stroke.property("ADBE Vector Stroke Line Join").setValue(2);
    HB_express(b, stroke.property("ADBE Vector Stroke Width"), width);
  } else {
    HB_fill(b, items, [1, 1, 1, 1]);
  }
  return layer;
}

function HB_frontPath(b, label) {
  return 'var F=thisComp.layer("' + b.name + " - " + label + '").content("Front").content("Path").path;\n';
}

// Fine organic detail. Displacement (a quarter) plus erosion (a fifth) stay under half of Edge
// Thickness, so a rim centred on the frontier still hides it. scale: extra factor for the amount.
function HB_turbulence(b, layer, scale) {
  HB_effect(b, layer, "ADBE Turbulent Displace", [
    ["ADBE Turbulent Displace-0002", null, "Math.min(10,0.25*u_edgeThickness)*S*fade*" + scale + ";"],
    ["ADBE Turbulent Displace-0003", null, "60*S;"],
    ["ADBE Turbulent Displace-0005", 2],
    ["ADBE Turbulent Displace-0006", null, "phase*7+p*90;"],
    ["ADBE Turbulent Displace-0010", null, "Math.floor(phase);"]
  ]);
}

function HB_inkEdge(b, layer, scale) {
  HB_turbulence(b, layer, scale);
  HB_effect(b, layer, "ADBE Roughen Edges", [
    ["ADBE Roughen Edges-0001", 1],
    ["ADBE Roughen Edges-0002", null, "Math.min(6,0.2*u_edgeThickness)*S*fade*" + scale + ";"],
    ["ADBE Roughen Edges-0005", null, "60*S;"],
    ["ADBE Roughen Edges-0009", null, "phase*3+p*90;"],
    ["ADBE Roughen Edges-0014", null, "Math.floor(phase);"]
  ]);
  // The layer is a matte, so its white halo lets the rim colour, rainbow included, glow outwards.
  HB_effect(b, layer, "ADBE Glo2", [
    ["ADBE Glo2-0001", 2],
    ["ADBE Glo2-0002", 0],
    ["ADBE Glo2-0003", null, "Math.min(40,10+u_edgeThickness)*S;"],
    ["ADBE Glo2-0004", null, "u_edgeThickness>0?0.8*fade:0;"]
  ]);
}

function HB_opacity(b, layer, body) {
  HB_express(b, HB_transform(layer, "ADBE Opacity"), body);
}

function HB_matte(b, layer, matte, type) {
  b.mattes.push([layer, matte, type]);
}

// Gradient colours of shape layers cannot be scripted, so edge colour is a fan or a stack of flat
// cells, matted by the edge. It follows Primary, Secondary and Prismatic without rebuilding.
// o.fan: cells around a point, else bands across the frame. o.position / o.rotation: expression bodies.
// o.extent: half length covered by the bands. o.cycles / o.hues: repeats around the fan. o.white: lighten.
function HB_colors(b, label, o) {
  var layer = HB_shape(b, label);
  var count = 36;
  var i, a0, a1, y0, y1, items, path, shape, t, h;
  HB_express(b, HB_transform(layer, "ADBE Position"), o.position || "[W/2,H/2]");
  if (o.rotation) { HB_express(b, HB_transform(layer, "ADBE Rotate Z"), o.rotation); }
  HB_express(b, HB_transform(layer, "ADBE Scale"), o.fan
    ? "[100*S,100*S]"
    : "[100*S,(" + o.extent + ")/10]");
  for (i = 0; i < count; i++) {
    items = HB_shapeGroup(layer, "Color " + (i + 1));
    path = items.addProperty("ADBE Vector Shape - Group");
    shape = new Shape();
    if (o.fan) {
      // Half a cell of overlap hides antialiasing seams between neighbours.
      a0 = 2 * Math.PI * i / count;
      a1 = 2 * Math.PI * (i + 1.5) / count;
      shape.vertices = [[0, 0], [9000 * Math.cos(a0), 9000 * Math.sin(a0)], [9000 * Math.cos(a1), 9000 * Math.sin(a1)]];
      shape.inTangents = [[0, 0], [0, 0], [0, 0]];
      shape.outTangents = [[0, 0], [0, 0], [0, 0]];
      t = "0.5-0.5*Math.cos(" + (2 * Math.PI * (o.cycles || 1) * i / count).toFixed(5) + ")";
      h = (i / count * (o.hues || 1)).toFixed(5);
    } else {
      y0 = i === 0 ? -9000 : -1000 + 2000 * i / count;
      y1 = i === count - 1 ? 9000 : -1000 + 2000 * (i + 1.5) / count;
      shape.vertices = [[-9000, y0], [9000, y0], [9000, y1], [-9000, y1]];
      shape.inTangents = [[0, 0], [0, 0], [0, 0], [0, 0]];
      shape.outTangents = [[0, 0], [0, 0], [0, 0], [0, 0]];
      t = (i / (count - 1)).toFixed(5);
      h = (i / count).toFixed(5);
    }
    shape.closed = true;
    path.property("ADBE Vector Shape").setValue(shape);
    HB_fill(b, items, [1, 1, 1, 1], "tint(" + t + "," + h + "," + (o.white || 0) + ")");
  }
  return layer;
}

// ---------------------------------------------------------------------------------------------
// User layers are only ever given a mask named Hyperbloom. It combines with masks they already have.
// ---------------------------------------------------------------------------------------------

function HB_addMask(b, layer, body, invert) {
  var parade = layer.property("ADBE Mask Parade");
  var active = 0;
  var i, mask, path, shape, index;
  for (i = 1; i <= parade.numProperties; i++) {
    if (parade.property(i).maskMode !== MaskMode.NONE) { active++; }
  }
  mask = parade.addProperty("ADBE Mask Atom");
  index = mask.propertyIndex;
  b.undo.push(function () { layer.property("ADBE Mask Parade").property(index).remove(); });
  mask.name = "Hyperbloom";
  mask.maskMode = invert ? MaskMode.SUBTRACT : (active ? MaskMode.INTERSECT : MaskMode.ADD);
  path = mask.property("ADBE Mask Shape");
  shape = new Shape();
  shape.vertices = [[0, 0], [layer.width, 0], [layer.width, layer.height], [0, layer.height]];
  shape.closed = true;
  path.setValue(shape);
  HB_express(b, path, body);
}

function HB_showWhile(b, layer, condition) {
  HB_addMask(b, layer, "var a=(" + condition + ")?full:none,r=[],i;\n" +
    "for(i=0;i<a.length;i++){r.push(here(a[i]));}\npoly(r);", false);
}

function HB_hardCut(b) {
  HB_showWhile(b, b.A, "p<0.5");
  HB_showWhile(b, b.B, "p>=0.5");
}

// Whichever user layer is on top gets the moving mask: B is uncovered, or A is cut away.
function HB_reveal(b, label) {
  var body = HB_frontPath(b, label) +
    "var a=F.points(),m=F.inTangents(),o=F.outTangents(),P=[],M=[],O=[],i,x,y;\n" +
    "for(i=0;i<a.length;i++){x=here(a[i]);P.push(x);\n" +
    "y=here([a[i][0]+m[i][0],a[i][1]+m[i][1]]);M.push([y[0]-x[0],y[1]-x[1]]);\n" +
    "y=here([a[i][0]+o[i][0],a[i][1]+o[i][1]]);O.push([y[0]-x[0],y[1]-x[1]]);}\n" +
    "createPath(P,M,O,true);";
  if (b.B.index < b.A.index) {
    HB_addMask(b, b.B, body, false);
    HB_showWhile(b, b.A, "p<1");
  } else {
    HB_addMask(b, b.A, body, true);
    HB_showWhile(b, b.B, "p>0");
  }
}

// ---------------------------------------------------------------------------------------------
// Presets
// ---------------------------------------------------------------------------------------------

var HB_FAR = "var far=Math.sqrt(Math.max(ox*ox,(W-ox)*(W-ox))+Math.max(oy*oy,(H-oy)*(H-oy)));\n" +
  "var R=far*1.03+u_edgeThickness*S,a=[],i,t,m,r;\n";
var HB_RIM_WIDTH = "(p<=0||p>=1)?0:u_edgeThickness*S;";

HB_BUILDERS["radial-ink-bloom"] = function (b) {
  var origin = "[u_originX*W,u_originY*H]";
  var colors = HB_colors(b, "Rim Color", { fan: true, position: origin, rotation: "u_direction" });
  // The noise only pushes the front ahead and fades with q, so q = 1 is a clean full cover.
  var front = HB_front(b, "Front",
    "var ox=u_originX*W,oy=u_originY*H;\n" + HB_FAR +
    "for(i=0;i<120;i++){t=i/120;m=Math.max(0,Math.min(1,(ring(t-u_direction/360)-0.2)*1.7));r=R*q*(1+u_roughness*(1-q)*m);t=t*2*Math.PI;\n" +
    "a.push([ox+r*Math.cos(t),oy+r*Math.sin(t)]);}\n" +
    "p<=0?poly(none):p>=1?poly(full):curvy(a);", HB_RIM_WIDTH);
  HB_inkEdge(b, front, "1");
  HB_matte(b, colors, front, "ALPHA");
  HB_reveal(b, "Front");
};

HB_BUILDERS["corner-swirl-wipe"] = function (b) {
  // The corner Direction points away from. The tolerance keeps 90 and 270 on the same side.
  var corner = "var ox=ca>=-0.000001?0:W,oy=sa>=-0.000001?0:H;\n";
  var colors = HB_colors(b, "Rim Color", { fan: true, position: corner + "[ox,oy]", cycles: 2, hues: 4 });
  // Eight arms lead the front; turning each point by its own radius curls them.
  var front = HB_front(b, "Front",
    corner + HB_FAR +
    "var arm=0.6*Math.min(1,u_swirl*2);\n" +
    "for(i=0;i<180;i++){t=i/180;m=arm*(0.5+0.5*Math.cos(2*Math.PI*(t*8+hs(7))))+0.4*u_roughness*ring(t);\n" +
    "r=R*q*(1+(1-q)*m);t=2*Math.PI*(t+u_swirl*r/R);\n" +
    "a.push([ox+r*Math.cos(t),oy+r*Math.sin(t)]);}\n" +
    "p<=0?poly(none):p>=1?poly(full):curvy(a);", HB_RIM_WIDTH);
  HB_inkEdge(b, front, "1");
  HB_matte(b, colors, front, "ALPHA");
  HB_reveal(b, "Front");
};

HB_BUILDERS["curved-brush-slash"] = function (b) {
  var colors, rim, path;
  // This layer only carries the reveal path; the rim reads it, so its own fill is hidden.
  path = HB_front(b, "Front",
    "var bow=u_curvature*VV*0.5,len=(0.02+0.6*u_bristle)*UU,lo=Math.abs(bow)+2.4*u_edgeThickness*S+2;\n" +
    "var f=-UU-lo-len+q*(2*UU+2*lo+len),n=40,a=[],i,x,g,c;\n" +
    "function arc(x){return f+bow*(1-2*x*x);}\n" +
    "for(i=0;i<n;i++){x=-1+2*i/n;c=0.3*wave(i/n,9,200);g=c+0.7*hs(i+100);\n" +
    "a.push(at(arc(x)+len*c,x*VV*1.02));x+=0.6/n;\n" +
    "a.push(at(arc(x)+len*g,x*VV*1.02));x+=0.9/n;\n" +
    "a.push(at(arc(x)+len*g*0.95,x*VV*1.02));}\n" +
    "a.push(at(f-bow,VV*1.02),at(-4*UU-4*lo,VV*1.02),at(-4*UU-4*lo,-VV*1.02));\n" +
    "p<=0?poly(none):p>=1?poly(full):poly(a);");
  HB_opacity(b, path, "0");
  colors = HB_colors(b, "Rim Color", { rotation: "u_direction", extent: "VV" });
  // The band trails the front by a different length per bristle, like paint that is still wet. It also
  // starts half a thickness ahead, so roughening its outer side does not bare the frontier.
  rim = HB_front(b, "Rim", HB_frontPath(b, "Front") +
    "var a=F.points(),r=[],i,n=a.length-2,d,g=0.5*u_edgeThickness*S;\n" +
    "for(i=0;i<n;i++){r.push([a[i][0]+g*ca,a[i][1]+g*sa]);}\n" +
    "for(i=n-1;i>=0;i--){d=u_edgeThickness*S*(1+1.4*hs(Math.floor(i/3)+500));r.push([a[i][0]-d*ca,a[i][1]-d*sa]);}\n" +
    "(p<=0||p>=1||n<3||u_edgeThickness<=0)?poly(none):poly(r);");
  HB_inkEdge(b, rim, "1");
  HB_matte(b, colors, rim, "ALPHA");
  HB_reveal(b, "Front");
};

HB_BUILDERS["crt-scanline-glitch"] = function (b) {
  var lanes = 8;
  var i, lane, items, rep, bar, colors, tears;
  HB_hardCut(b);
  // Each lane moves every 8th slice, so 8 adjustment layers cover up to 40 live slices.
  for (i = 0; i < lanes; i++) {
    lane = HB_adjustment(b, "Slices " + (i + 1));
    HB_addMask(b, lane, "var b=[],i;for(i=" + i + ";i<u_sliceCount;i+=" + lanes + "){b.push([cut(i),cut(i+1)]);}\n" +
      "poly(comb(b,row,2*W));", false);
    HB_effect(b, lane, "ADBE Tile", [
      ["ADBE Tile-0004", 300], ["ADBE Tile-0005", 300], ["ADBE Tile-0006", 1]
    ]);
    HB_effect(b, lane, "ADBE Geometry2", [["ADBE Geometry2-0002", null,
      "var d=(hs(deal*67+" + (700 + i) + ")*2-1)*u_displacement*S*env;\n[value[0]+d*ca,value[1]+d*sa];"]]);
  }
  lane = HB_shape(b, "Scanlines");
  items = HB_shapeGroup(lane, "Lines");
  rep = items.addProperty("ADBE Vector Shape - Rect");
  HB_express(b, rep.property("ADBE Vector Rect Size"), "[W*1.02,2*S]");
  HB_express(b, rep.property("ADBE Vector Rect Position"), "[W/2,S]");
  HB_fill(b, items, [0, 0, 0, 1]);
  rep = items.addProperty("ADBE Vector Filter - Repeater");
  rep.property("ADBE Vector Repeater Copies").setValue(271);
  HB_express(b, rep.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position"), "[0,4*S]");
  HB_opacity(b, lane, "100*env*u_scanlines;");

  bar = HB_shape(b, "Rolling Bar");
  items = HB_shapeGroup(bar, "Bar");
  rep = items.addProperty("ADBE Vector Shape - Rect");
  HB_express(b, rep.property("ADBE Vector Rect Size"), "[W*1.4,H*0.09]");
  HB_express(b, rep.property("ADBE Vector Rect Position"), "[W/2,H*(-0.15+1.3*((p*1.5+hs(900))%1))]");
  HB_fill(b, items, [1, 1, 1, 1]);
  HB_effect(b, bar, "ADBE Gaussian Blur 2", [["ADBE Gaussian Blur 2-0001", null, "60*S;"], ["ADBE Gaussian Blur 2-0003", 0]]);
  bar.blendingMode = BlendingMode.SCREEN;
  HB_opacity(b, bar, "45*env;");

  colors = HB_colors(b, "Tear Color", { rotation: "-90", extent: "W/2" });
  HB_opacity(b, colors, "100*Math.min(1,env*1.4);");
  tears = HB_front(b, "Tears",
    "var b=[],i,y,d;for(i=1;i<u_sliceCount;i++){y=cut(i);d=u_edgeThickness*S*(0.2+0.3*hs(deal*13+i+400));b.push([y-d,y+d]);}\n" +
    "poly((env<=0||u_edgeThickness<=0)?none:comb(b,row,2*W));");
  HB_matte(b, colors, tears, "ALPHA");
};

HB_BUILDERS["chromatic-edge-split"] = function (b) {
  // Green is the base; red and blue are added to it. Source numbers follow the Shift Channels menu.
  var FULL_OFF = 10;
  var channels = [["Green", 0, 2], ["Red", 1, 1], ["Blue", -1, 3]];
  var scenes = [[b.A, "A", "p>0&&p<0.5"], [b.B, "B", "p>=0.5&&p<1"]];
  var i, j, k, layer, copy, from, to, shift, soft, colors, frame;
  for (i = 0; i < 2; i++) {
    layer = scenes[i][0];
    if (layer.hasTrackMatte && !layer.setTrackMatte) {
      throw new Error("\"" + layer.name + "\" uses a track matte. Pre-compose it first, then build again.");
    }
    from = Math.max(layer.inPoint, b.t0);
    to = Math.min(layer.outPoint, b.t1);
    for (j = 0; j < 3; j++) {
      copy = HB_own(b, layer.duplicate(), scenes[i][1] + " " + channels[j][0]);
      copy.inPoint = from;
      copy.outPoint = to;
      if (copy.hasAudio) { copy.audioEnabled = false; }
      if (layer.hasTrackMatte) { copy.setTrackMatte(layer.trackMatteLayer, layer.trackMatteType); }
      if (j > 0) { copy.blendingMode = BlendingMode.ADD; }
      shift = [["ADBE Shift Channels-0001", 1]];
      for (k = 1; k <= 3; k++) {
        shift.push(["ADBE Shift Channels-000" + (k + 1), channels[j][2] === k ? k + 1 : FULL_OFF]);
      }
      HB_effect(b, copy, "ADBE Shift Channels", shift);
      if (channels[j][1]) {
        HB_effect(b, copy, "ADBE Geometry2", [["ADBE Geometry2-0002", null,
          "var d=" + channels[j][1] + "*u_splitDistance*S*env*(0.7+0.3*hs(deal+9));\n" +
          "var a=here([W/2,H/2]),c=here([W/2+d*ca,H/2+d*sa]);\n[value[0]+c[0]-a[0],value[1]+c[1]-a[1]];"]]);
      }
      HB_showWhile(b, copy, scenes[i][2]);
    }
  }
  HB_showWhile(b, b.A, "p<=0");
  HB_showWhile(b, b.B, "p>=1");
  soft = HB_adjustment(b, "Blur");
  HB_effect(b, soft, "ADBE Gaussian Blur 2", [
    ["ADBE Gaussian Blur 2-0001", null, "u_blur*S*env;"], ["ADBE Gaussian Blur 2-0003", 1]
  ]);
  colors = HB_colors(b, "Edge Color", { fan: true, rotation: "u_direction" });
  colors.blendingMode = BlendingMode.SCREEN;
  HB_opacity(b, colors, "100*env;");
  frame = HB_front(b, "Edge", "poly([[0,0],[W,0],[W,H],[0,H]]);", "2*u_edgeThickness*S;");
  HB_effect(b, frame, "ADBE Gaussian Blur 2", [
    ["ADBE Gaussian Blur 2-0001", null, "u_edgeThickness*S;"], ["ADBE Gaussian Blur 2-0003", 0]
  ]);
  HB_matte(b, colors, frame, "ALPHA");
};

// Calls each(i, start, end, moving edge, closed 0..1) for every blade.
var HB_BLADES = "var b=[],i,X=UU+2,w=2*X/u_blades,e=p<0.5?2*q:2*q-1,d,c,s,t,m;\n" +
  "for(i=0;i<u_blades;i++){d=0.25*hs(i+5);c=Math.max(0,Math.min(1,(e-d)/(1-d)));s=-X+w*i;t=-X+w*(i+1);m=c>=1?t:s+w*c;\n";

HB_BUILDERS["strobe-shutter-cut"] = function (b) {
  var colors, blades, lineColors, lines, flash, items, rect;
  HB_hardCut(b);
  colors = HB_colors(b, "Blade Color", { rotation: "u_direction-90", extent: "UU" });
  blades = HB_front(b, "Blades", HB_BLADES +
    "if(p<0.5){if(c>0){b.push([s,m]);}}else if(c<1){b.push([m,t]);}}\n" +
    "poly((p<=0||p>=1)?none:comb(b,at,2*VV));");
  HB_matte(b, colors, blades, "ALPHA");
  lineColors = HB_colors(b, "Line Color", { rotation: "u_direction", extent: "VV", white: 0.65 });
  lines = HB_front(b, "Lines", HB_BLADES +
    "if(c>0&&c<1){b.push([m-u_edgeThickness*S/2,m+u_edgeThickness*S/2]);}}\n" +
    "poly((p<=0||p>=1||u_edgeThickness<=0)?none:comb(b,at,2*VV));");
  HB_matte(b, lineColors, lines, "ALPHA");
  flash = HB_shape(b, "Flash");
  items = HB_shapeGroup(flash, "Light");
  rect = items.addProperty("ADBE Vector Shape - Rect");
  HB_express(b, rect.property("ADBE Vector Rect Size"), "[W,H]");
  HB_express(b, rect.property("ADBE Vector Rect Position"), "[W/2,H/2]");
  HB_fill(b, items, [1, 1, 1, 1]);
  HB_opacity(b, flash, "var f=Math.round(p*NF),on=0,i;\n" +
    "for(i=0;i<u_flashCount;i++){if(Math.round(NF*(0.25+0.5*(i+0.5)/u_flashCount))==f){on=1;}}\n85*on;");
};

HB_BUILDERS["whip-ink-slash"] = function (b) {
  var whip, ink, items, colors, rim;
  // Exactly 0 on the cut frame, so nothing can open a hole while the ink covers the frame.
  var calm = "Math.min(1,10*Math.abs(q-0.5))";
  HB_hardCut(b);
  whip = HB_adjustment(b, "Whip");
  // Mirrored tiles fill the strip that the move would leave empty.
  HB_effect(b, whip, "ADBE Tile", [
    ["ADBE Tile-0004", 300], ["ADBE Tile-0005", 300], ["ADBE Tile-0006", 1]
  ]);
  HB_effect(b, whip, "ADBE Geometry2", [["ADBE Geometry2-0002", null,
    "var d=(p<0.5?2*q:2*q-2)*u_travel*W;\n[value[0]+d*ca,value[1]+d*sa];"]]);
  HB_effect(b, whip, "ADBE Motion Blur", [
    ["ADBE Motion Blur-0001", null, "u_direction+90;"],
    ["ADBE Motion Blur-0002", null, "160*S*u_motionBlur*env;"]
  ]);
  // Half width covers the frame plus slant, raggedness and rim, so q = 0.5 hides the cut completely.
  ink = HB_shape(b, "Ink");
  items = HB_shapeGroup(ink, "Front");
  HB_pathItem(b, items,
    "var g=u_edgeThickness*S,sl=0.45*VV,rag=0.16*UU,hw=UU+sl+rag+g+4,c=(q-0.5)*2*(UU+hw+1.1*sl+rag+g),n=28,a=[],i,x;\n" +
    "function rough(k){return rag*(0.6*wave(k/n,7,60)+0.4*hs(k+100));}\n" +
    "for(i=0;i<=n;i++){x=1.1*(2*i/n-1);a.push(at(c+hw+sl*x+rough(i),x*VV));}\n" +
    "for(i=n;i>=0;i--){x=1.1*(2*i/n-1);a.push(at(c-hw+sl*x-rough(i+40),x*VV));}\n" +
    "poly((p<=0||p>=1)?none:a);");
  HB_fill(b, items, [0, 0, 0, 1], "u_primaryColor;");
  HB_turbulence(b, ink, calm);
  colors = HB_colors(b, "Rim Color", { rotation: "u_direction", extent: "VV" });
  rim = HB_front(b, "Rim", HB_frontPath(b, "Ink") + "poly(F.points());", HB_RIM_WIDTH);
  HB_inkEdge(b, rim, calm);
  HB_matte(b, colors, rim, "ALPHA");
};

// Text bounds in comp space: centre (bx, by) and half size (hw, hh).
function HB_bounds(b) {
  return 'var T=thisComp.layer("' + b.name + ' - Text"),k=T.sourceRectAtTime(time,false);\n' +
    "var c0=T.toComp([k.left,k.top]),c1=T.toComp([k.left+k.width,k.top+k.height]);\n" +
    "var bx=(c0[0]+c1[0])/2,by=(c0[1]+c1[1])/2,hw=Math.abs(c1[0]-c0[0])/2,hh=Math.abs(c1[1]-c0[1])/2;\n";
}

// A blurred checkerboard peaks on a 45-degree lattice, so a threshold turns it into halftone dots.
// strength is how much of it is laid over what the solid already shows.
function HB_dots(b, layer, strength, black, white) {
  var side = "u_dotSize*S/Math.SQRT2";
  HB_effect(b, layer, "ADBE Checkerboard", [
    ["ADBE Checkerboard-0001", null, "[W/2+40*hs(1),H/2+40*hs(2)];"],
    ["ADBE Checkerboard-0002", 2],
    ["ADBE Checkerboard-0004", null, side + ";"],
    ["ADBE Checkerboard-0010", [1, 1, 1, 1]],
    ["ADBE Checkerboard-0011", strength],
    ["ADBE Checkerboard-0012", 2]
  ]);
  HB_effect(b, layer, "ADBE Gaussian Blur 2", [
    ["ADBE Gaussian Blur 2-0001", null, "0.8*" + side + ";"], ["ADBE Gaussian Blur 2-0003", 1]
  ]);
  HB_effect(b, layer, "ADBE Easy Levels2", [["ADBE Easy Levels2-0003", black], ["ADBE Easy Levels2-0004", white]]);
}

function HB_setFont(b, doc, family) {
  var name = HB_FONTS[family] || family;
  var found;
  // Family lookup exists from After Effects 24.0; older versions need the PostScript name.
  if (!HB_FONTS[family] && app.fonts && app.fonts.getFontsByFamilyNameAndStyleName) {
    found = app.fonts.getFontsByFamilyNameAndStyleName(family, "Bold");
    if (!found || !found.length) { found = app.fonts.getFontsByFamilyNameAndStyleName(family, "Regular"); }
    if (found && found.length) { name = found[0].postScriptName; }
  }
  doc.font = name;
}

// A copy that follows the main text layer: same words, same place.
function HB_textCopy(b, text, label) {
  var copy = HB_own(b, text.duplicate(), label);
  copy.parent = text;
  HB_transform(copy, "ADBE Anchor Point").setValue([0, 0]);
  HB_transform(copy, "ADBE Position").setValue([0, 0]);
  HB_express(b, copy.property("ADBE Text Properties").property("ADBE Text Document"),
    'thisComp.layer("' + b.name + ' - Text").text.sourceText;');
  return copy;
}

HB_BUILDERS["halftone-block-reveal"] = function (b) {
  var comp = b.comp;
  var text = HB_own(b, comp.layers.addText(b.values.text), "Text");
  var source = text.property("ADBE Text Properties").property("ADBE Text Document");
  var doc = source.value;
  var wanted, rect, dots, outline, animator, colors, bloom, flash, block;
  text.outPoint = comp.duration;
  doc.resetCharStyle();
  HB_setFont(b, doc, b.values.fontFamily);
  wanted = doc.font;
  doc.fontSize = 200 * comp.height / 1080;
  doc.applyFill = true;
  doc.fillColor = [1, 1, 1];
  doc.applyStroke = false;
  doc.justification = ParagraphJustification.CENTER_JUSTIFY;
  source.setValue(doc);
  if (source.value.font !== wanted) {
    b.notes.push("Font " + wanted + " was not found, so After Effects used " + source.value.font + ".");
  }
  rect = text.sourceRectAtTime(b.t0, false);
  if (rect.width > comp.width * 0.86) {
    doc = source.value;
    doc.fontSize = doc.fontSize * comp.width * 0.86 / rect.width;
    source.setValue(doc);
  }
  HB_transform(text, "ADBE Position").setValue([comp.width / 2, comp.height / 2]);

  bloom = HB_textCopy(b, text, "Bloom");
  outline = HB_textCopy(b, text, "Outline");

  HB_express(b, HB_transform(text, "ADBE Anchor Point"),
    "var k=thisLayer.sourceRectAtTime(time,false);\n[k.left+k.width/2,k.top+k.height/2];");
  HB_effect(b, text, "ADBE Fill", [["ADBE Fill-0002", null, "u_primaryColor;"]]);

  // The ramp sweeps along Direction. Where it is dark no dot passes the threshold; where it is
  // bright every pixel does, so p = 0 is empty and p = 1 is solid at any bit depth.
  dots = HB_solid(b, "Dots", [0, 0, 0]);
  dots.outPoint = comp.duration;
  var sweep = HB_bounds(b) + "var X=Math.abs(hw*ca)+Math.abs(hh*sa)+2*u_dotSize*S+4,Z=0.9*X,s=-X-Z+q*(2*X+Z);\n";
  HB_effect(b, dots, "ADBE Ramp", [
    ["ADBE Ramp-0001", null, sweep + "[bx+ca*s,by+sa*s];"],
    ["ADBE Ramp-0002", [1, 1, 1, 1]],
    ["ADBE Ramp-0003", null, sweep + "[bx+ca*(s+Z),by+sa*(s+Z)];"],
    ["ADBE Ramp-0004", [0, 0, 0, 1]],
    ["ADBE Ramp-0005", 1]
  ]);
  HB_dots(b, dots, 45, 0.46, 0.54);
  HB_matte(b, text, dots, "LUMA");

  doc = outline.property("ADBE Text Properties").property("ADBE Text Document").valueAtTime(b.t0, true);
  doc.applyFill = false;
  doc.applyStroke = true;
  doc.strokeColor = [1, 1, 1];
  doc.strokeWidth = 0;
  outline.property("ADBE Text Properties").property("ADBE Text Document").setValue(doc);
  animator = outline.property("ADBE Text Properties").property("ADBE Text Animators").addProperty("ADBE Text Animator");
  animator.property("ADBE Text Selectors").addProperty("ADBE Text Selector");
  HB_express(b, animator.property("ADBE Text Animator Properties").addProperty("ADBE Text Stroke Width"),
    "u_edgeThickness*S;");
  colors = HB_colors(b, "Outline Color", { rotation: "u_direction-90", extent: "UU" });
  HB_opacity(b, colors, "u_edgeThickness>0?100*env:0;");
  HB_matte(b, colors, outline, "ALPHA");

  HB_effect(b, bloom, "ADBE Fill", [["ADBE Fill-0002", null,
    "var r=[],i;for(i=0;i<3;i++){r.push((u_primaryColor[i]+u_secondaryColor[i])/2);}\n[r[0],r[1],r[2],1];"]]);
  // Composite Original is None (3): the layer adds only the halo, never a second set of letters.
  HB_effect(b, bloom, "ADBE Glo2", [
    ["ADBE Glo2-0001", 2],
    ["ADBE Glo2-0002", 0],
    ["ADBE Glo2-0003", null, "50*S;"],
    ["ADBE Glo2-0004", null, "2*u_glow*(p<0.35?Math.pow(p/0.35,3):Math.pow((1-p)/0.65,2));"],
    ["ADBE Glo2-0005", 3]
  ]);
  bloom.blendingMode = BlendingMode.ADD;
  HB_opacity(b, bloom, "(p<=0||p>=1||u_glow<=0)?0:100;");

  flash = HB_solid(b, "Flash", [1, 1, 1]);
  HB_effect(b, flash, "ADBE Fill", [["ADBE Fill-0002", null, "u_primaryColor;"]]);
  // At low frame rates the flash still lasts one whole comp frame.
  HB_opacity(b, flash, "var f=p*F60-0.35*F60+0.0001;\n(f>=0&&f<Math.max(u_flashFrames,F60/NF))?100:0;");
  block = HB_solid(b, "Flash Dots", [0, 0, 0]);
  HB_addMask(b, block, HB_bounds(b) + "var g=u_dotSize*S;hw+=g;hh+=g;\n" +
    "poly([[bx-hw,by-hh],[bx+hw,by-hh],[bx+hw,by+hh],[bx-hw,by+hh]]);", false);
  HB_dots(b, block, 100, 0.45, 0.55);
  HB_matte(b, flash, block, "LUMA");

  // Drawing order, bottom to top. Each matte sits right above the layer it cuts.
  b.made = [text, dots, colors, outline, bloom, flash, block];
};

// ---------------------------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------------------------

function HB_find(id) {
  var i;
  for (i = 0; i < HB_MANIFEST.presets.length; i++) {
    if (HB_MANIFEST.presets[i].id === id) { return HB_MANIFEST.presets[i]; }
  }
  return null;
}

function HB_hexToRgb(hex) {
  var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex));
  if (!m) { throw new Error("\"" + hex + "\" is not a colour like #12B5FF."); }
  return [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255, 1];
}

function HB_values(preset, options) {
  var out = {};
  var i, p, v;
  for (i = 0; i < preset.params.length; i++) {
    p = preset.params[i];
    v = options[p.key];
    if (v === undefined || v === null || v === "") { v = p["default"]; }
    if (p.type === "color") {
      v = HB_hexToRgb(v);
    } else if (p.type === "bool") {
      v = v === true || v === 1 || v === "true" || v === "1";
    } else if (p.type === "int" || p.type === "number" || p.type === "angle") {
      v = Number(v);
      if (isNaN(v)) { throw new Error(p.label + " must be a number."); }
      v = Math.min(p.max, Math.max(p.min, v));
      if (p.type === "int") { v = Math.round(v); }
    } else {
      v = String(v);
    }
    out[p.key] = v;
  }
  return out;
}

function HB_controller(b) {
  var kinds = { "int": "Slider", "number": "Slider", "angle": "Angle", "bool": "Checkbox", "color": "Color" };
  var layer = b.comp.layers.addNull(b.comp.duration);
  var i, p, fx, key;
  b.ctrl = layer;
  b.undo.push(function () { layer.remove(); });
  layer.name = b.name;
  fx = layer.property("ADBE Effect Parade").addProperty("ADBE Slider Control");
  fx.name = "Progress";
  key = fx.property(1);
  key.setValueAtTime(b.t0, 0);
  key.setValueAtTime(b.t1, 100);
  for (i = 1; i <= key.numKeys; i++) {
    key.setInterpolationTypeAtKey(i, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
  }
  for (i = 0; i < b.preset.params.length; i++) {
    p = b.preset.params[i];
    // Text and font have no expression control. They live in the text layer's Source Text.
    if (!kinds[p.type]) { continue; }
    fx = layer.property("ADBE Effect Parade").addProperty("ADBE " + kinds[p.type] + " Control");
    fx.name = p.label;
    fx.property(1).setValue(p.type === "bool" ? (b.values[p.key] ? 1 : 0) : b.values[p.key]);
  }
  fx = layer.property("ADBE Effect Parade").addProperty("ADBE Slider Control");
  fx.name = "Seed Phase";
  HB_express(b, fx.property(1), "seedRandom(u_seed,true);\nrandom(0,10000);");
}

// An even frame count puts p = 0.5 on a real frame, where the hard cuts are hidden.
function HB_defaultFrames(preset, comp) {
  return Math.max(2, 2 * Math.round(preset.defaultFrames60fps / 60 / comp.frameDuration / 2));
}

function HB_demoComp(preset) {
  var comp = app.project.items.addComp("Hyperbloom - " + preset.name, 1920, 1080, 1, 3, 60);
  comp.openInViewer();
  return comp;
}

function HB_checkLayer(layer) {
  if (!layer.property("ADBE Mask Parade") || layer.hasVideo === false || layer.nullLayer || layer.adjustmentLayer) {
    throw new Error("\"" + layer.name + "\" has no picture. Select two video, image, comp, text or shape layers.");
  }
  if (layer.locked) { throw new Error("\"" + layer.name + "\" is locked. Unlock it and build again."); }
}

// Finds the two layers and the time span, and fills b.A, b.B, b.t0 and b.t1.
function HB_place(b) {
  var comp = b.comp;
  var fd = comp.frameDuration;
  var needsOverlap = b.preset.category === "liquid-ink-blooms";
  var sel = comp.selectedLayers;
  var one, two, start, end, count, cut, half, before;
  if (sel.length !== 2) {
    throw new Error("Select exactly two layers (the outgoing shot and the incoming shot), or none for a demo. " +
      sel.length + (sel.length === 1 ? " is" : " are") + " selected now.");
  }
  HB_checkLayer(sel[0]);
  HB_checkLayer(sel[1]);
  one = sel[0];
  two = sel[1];
  if (Math.abs(one.inPoint - two.inPoint) >= fd / 2) {
    b.A = one.inPoint < two.inPoint ? one : two;
    b.notes.push("Outgoing and incoming were chosen by start time.");
  } else {
    b.A = one.index > two.index ? one : two;
    b.notes.push("Both layers start together, so the lower one is the outgoing shot.");
  }
  b.B = b.A === one ? two : one;

  start = Math.max(b.A.inPoint, b.B.inPoint);
  end = Math.min(b.A.outPoint, b.B.outPoint);
  count = Math.round((end - start) / fd);
  b.frames = HB_defaultFrames(b.preset, comp);
  if (count >= 2) {
    if (count * fd <= 2.0001) {
      b.frames = 2 * Math.floor(count / 2);
      b.notes.push("Built over the overlap of \"" + b.A.name + "\" and \"" + b.B.name + "\".");
    } else {
      // Clips that overlap for long are stacked, not trimmed to a transition, so the playhead decides.
      cut = Math.min(end, Math.max(start, comp.time));
      start = Math.min(end - b.frames * fd, Math.max(start, cut - b.frames * fd / 2));
      b.notes.push("The layers overlap for more than 2 seconds, so the transition sits at the playhead.");
    }
  } else if (count >= -1) {
    cut = b.B.inPoint;
    half = b.frames / 2;
    if (needsOverlap) {
      before = [b.A.outPoint, b.B.inPoint, b.B.outPoint];
      b.undo.push(function () {
        b.A.outPoint = before[0];
        b.B.inPoint = before[1];
        b.B.outPoint = before[2];
      });
      b.A.outPoint = cut + half * fd;
      b.B.inPoint = cut - half * fd;
      b.B.outPoint = before[2];
      // Footage without handles does not extend, so read back what After Effects accepted.
      start = Math.max(b.A.inPoint, b.B.inPoint);
      end = Math.min(b.A.outPoint, b.B.outPoint);
      b.frames = Math.min(b.frames, 2 * Math.floor(Math.round((end - start) / fd) / 2));
      if (b.frames < 2) {
        throw new Error("These clips have no spare frames at the cut. Overlap them by a few frames and build again.");
      }
      b.notes.push("Extended both layers around the cut so they overlap for " + b.frames + " frames.");
    } else {
      half = Math.min(half, Math.floor((b.A.outPoint - b.A.inPoint) / fd + 0.01), Math.floor((b.B.outPoint - b.B.inPoint) / fd + 0.01));
      if (half < 1) { throw new Error("The selected layers are shorter than one frame."); }
      b.frames = 2 * half;
      start = cut - half * fd;
      b.notes.push("Built at the cut between \"" + b.A.name + "\" and \"" + b.B.name + "\".");
    }
  } else {
    throw new Error("There is a gap of " + (-count) + " frames between the two layers. Move them together first.");
  }
  b.t0 = Math.round(start / fd) * fd;
  b.t1 = b.t0 + b.frames * fd;
}

function HB_finish(b) {
  var anchor = null;
  var i, pair;
  if (b.A) { anchor = b.A.index < b.B.index ? b.A : b.B; }
  b.made.push(b.ctrl);
  for (i = 0; i < b.made.length; i++) {
    if (anchor) { b.made[i].moveBefore(anchor); } else { b.made[i].moveToBeginning(); }
    anchor = b.made[i];
  }
  // Mattes come last: before After Effects 23 a matte is simply the layer directly above.
  for (i = 0; i < b.mattes.length; i++) {
    pair = b.mattes[i];
    if (pair[0].setTrackMatte) {
      pair[0].setTrackMatte(pair[1], TrackMatteType[pair[2]]);
    } else {
      pair[0].trackMatteType = TrackMatteType[pair[2]];
    }
    pair[1].enabled = false;
  }
}

function HB_build(id, options) {
  var preset = HB_find(id);
  var b, demo, i, n, half;
  if (parseFloat(app.version) < HB_MIN_VERSION) {
    throw new Error("Hyperbloom needs After Effects CC 2019 (16.0) or newer. This is " + app.version + ".");
  }
  if (!preset || !HB_BUILDERS[id]) { throw new Error("Unknown preset: " + id); }
  if (!app.project) { throw new Error("Open or create a project first."); }
  b = { preset: preset, values: HB_values(preset, options || {}), made: [], mattes: [], undo: [], notes: [], A: null, B: null };
  b.comp = app.project.activeItem instanceof CompItem ? app.project.activeItem : null;

  app.beginUndoGroup("Hyperbloom - " + preset.name);
  try {
    demo = !b.comp || (preset.kind === "transition" && b.comp.selectedLayers.length === 0);
    if (demo) {
      b.notes.push((b.comp ? "No layers were selected" : "No composition was open") + ", so a new demo comp was made.");
      b.comp = HB_demoComp(preset);
      b.undo.push(function () { b.comp.remove(); });
    }
    if (preset.kind === "transition" && !demo) {
      HB_place(b);
    } else {
      b.frames = HB_defaultFrames(preset, b.comp);
      if (preset.kind === "transition") {
        half = b.frames / 2 * b.comp.frameDuration;
        b.A = b.comp.layers.addSolid([0.16, 0.2, 0.3], "Scene A", b.comp.width, b.comp.height, 1, b.comp.duration);
        b.B = b.comp.layers.addSolid([0.92, 0.86, 0.74], "Scene B", b.comp.width, b.comp.height, 1, b.comp.duration);
        b.t0 = b.comp.duration / 2 - half;
        b.A.outPoint = b.comp.duration / 2 + half;
        b.B.inPoint = b.t0;
      } else {
        b.t0 = demo ? 0 : Math.max(0, Math.min(b.comp.time, b.comp.duration - b.frames * b.comp.frameDuration));
        if (!demo) { b.notes.push("Added at the playhead."); }
      }
      b.t1 = b.t0 + b.frames * b.comp.frameDuration;
    }
    b.frames60 = Math.round((b.t1 - b.t0) * 60 * 1000) / 1000;
    b.name = preset.name;
    for (n = 2; b.comp.layers.byName(b.name); n++) { b.name = preset.name + " " + n; }
    HB_controller(b);
    HB_BUILDERS[id](b);
    HB_finish(b);
    for (i = 1; i <= b.comp.numLayers; i++) { b.comp.layer(i).selected = false; }
    b.ctrl.selected = true;
    HB_STATUS = preset.name + " built. " + b.notes.join(" ");
  } catch (e) {
    for (i = b.undo.length - 1; i >= 0; i--) {
      // Keep going: one failed step must not stop the others from being restored.
      try { b.undo[i](); } catch (ignore) {}
    }
    HB_STATUS = e.message;
    throw e;
  } finally {
    app.endUndoGroup();
  }
  return demo ? b.comp : b.ctrl;
}

function HB_choose() {
  var win = new Window("dialog", "Hyperbloom");
  var list, buttons, go, i;
  win.orientation = "column";
  win.alignChildren = ["fill", "top"];
  win.add("statictext", undefined, "Select two layers for a transition, or none for a demo comp.");
  list = win.add("dropdownlist", undefined, []);
  for (i = 0; i < HB_MANIFEST.presets.length; i++) { list.add("item", HB_MANIFEST.presets[i].name); }
  list.selection = 0;
  buttons = win.add("group");
  buttons.alignment = ["right", "top"];
  buttons.add("button", undefined, "Cancel", { name: "cancel" });
  go = buttons.add("button", undefined, "Build", { name: "ok" });
  go.onClick = function () { win.close(1); };
  if (win.show() !== 1) { return; }
  try {
    HB_build(HB_MANIFEST.presets[list.selection.index].id, {});
    alert(HB_STATUS, "Hyperbloom");
  } catch (e) {
    alert(e.message, "Hyperbloom");
  }
}

// The panel sets HB_PANEL_LOADING and reads this object, so it does not depend on evalFile scope.
$.global.HB_API = {
  manifest: HB_MANIFEST,
  build: HB_build,
  status: function () { return HB_STATUS; }
};
if (!$.global.HB_PANEL_LOADING) { HB_choose(); }
