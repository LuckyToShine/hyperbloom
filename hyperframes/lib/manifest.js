// Generated from manifest.json by scripts/sync-manifest.mjs. Do not edit.
(function (g) {
  g.HyperbloomFX = g.HyperbloomFX || {};
  g.HyperbloomFX.manifest = {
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
})(typeof globalThis !== "undefined" ? globalThis : window);
