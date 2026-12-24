# HyperBloom

HyperBloom is a [HyperFrames](https://hyperframes.heygen.com) block that simulates organic ink
spreading across the frame with a single WebGL2 fragment shader. Each frame is a pure function of
the reveal-curve progress, the seed and the parameters, so seeking forwards or backwards always
produces the same pixels.

- `compositions/hyperbloom.html`: the block (sub-composition).
- `scripts/hyperbloom-engine.js`: WebGL2/GLSL engine and the `window.HyperBloom` API.
- `scripts/vendor/`: local GSAP + CustomEase (no CDN).
- `index.html`: demo composition.
- [`HYPERBLOOM.md`](HYPERBLOOM.md): integration guide and the full `data-*` parameter table
  (in Spanish).

The demo `index.html` expects your own clips at `assets/1.mp4`, `assets/2.mp4` and
`assets/3.mp4`. They are not in this repository.

## Radiant seam pipeline (`radiant/`)

`radiant/build-hyperbloom.sh` bakes HyperBloom ink transitions between consecutive clips of a
HyperFrames edit and adds a rainbow rim on the ink frontier. It was built for a 60 fps,
1920x1080 edit.

1. **Plan** (node). For each seam between clip A and clip B it picks:
   - a length of 15 to 21 frames and a preferred mode, `pre` or `post`, with a seeded
     `mulberry32` PRNG (`HB_SEED`, default `20261223`), so the plan is reproducible;
   - **pre**: the transition plays over the last N frames of A and ends on B's frame 0, so the
     hard cut to live B is seamless; **post**: it holds A's last displayed frame and plays over
     B's first N frames. If the preferred mode does not fit, N shrinks to 15, then the other mode
     is tried; if neither fits, the seam is recorded as `skipped` with the reason;
   - **impact-frame avoidance**: a window is rejected if it covers any frame `frame..frame+2`
     listed for that clip in `data/impact-frames.json`, falls outside the clip, or overlaps the
     previous seam;
   - a style (`bloom-center`, `bloom-corner`, `path-swirl`, `path-slash`, `sweep`) plus variant
     and mirror (`none`, `hflip`, `vflip`, `hvflip`). The same style never appears twice in a row.
2. **Mattes**. The planner writes scratch HyperFrames projects in `.hyperbloom-build/batchK/`,
   each mounting one HyperBloom slot per seam: white ink on black (`data-output="simulation"`,
   `data-color-mode="solid"`), 960x540 at 60 fps. Chrome keeps at most 16 live WebGL contexts,
   so slots are split into batches of at most 8. Each slot is 1 black lead frame, N ink frames,
   2 white tail frames and 1 separator frame. Every batch is rendered as a PNG sequence and
   cached on a hash of its `index.html` and the engine.
3. **Composite** (FFmpeg). Each matte is levelled, closed over its last 3 frames, mirrored,
   upscaled to 1920x1080 with lanczos and used as a `maskedmerge` mask between A and B. The rim
   is the difference of 3x dilation and 3x erosion of the matte (a band about 6 px wide on the
   ink frontier), multiplied with `rainbow.png` (hue by angle around the centre plus a diagonal
   drift) whose hue rotates over time from a per-seam phase. It is screened over the composite
   at 55 % opacity. Output: `assets/transitions/seam_NN.mp4`, H.264 yuv420p, 60/1, no audio.
4. **Verify**. ffprobe checks size, pixel format, frame rate, exact frame count and no audio.

### Frame mapping

A clip mounted at edit time `E` (`data-start`) shows source frame `floor((t - E) * 60)` at edit
time `t`. Render frame `k` samples `t = k / 60`, so it shows clip frame `floor(k - 60E)`. An
overlay mounted at `S` shows its own frame `j` at render frame `k_j = ceil(60S + j)`. Edit
times have 3 decimals, so `60E = 3*ms/50` with `ms` an integer and all floor/ceil math is exact
integer arithmetic.

- `cut` = `editStart` of B, `K = ceil(60 * cut)` = first render frame of B.
- **pre**: `S = cut - N/60`, `k_j = K - N + j`, A frame `a_j = floor(k_j - 60*E_A)`; B frame 0 held.
- **post**: `S = cut`, `k_j = K + j`, B frame `b_j = j`; held A frame `floor(K - 1 - 60*E_A)`.

`start` and `duration` in `data/hyperbloom-seams.json` are written with 6 decimals so the
overlay lands on exactly those frames.

### Running it

Requirements: node, ffmpeg/ffprobe, `jaq` (jq-compatible), `sha256sum`, and a HyperFrames CLI.

```bash
# PROJECT is a HyperFrames project with:
#   assets/clips/clips.json   [{ "id", "file", "editStart", "frames", ... }] in edit order
#   data/impact-frames.json   [{ "clipId", "frame", ... }]  ([] if none)
radiant/build-hyperbloom.sh PROJECT

# options
HB_SEED=7 HB_FIRST_CLIP=c01 HB_LAST_CLIP=c22 radiant/build-hyperbloom.sh PROJECT
HF_CLI=/path/to/hyperframes-cli.mjs radiant/build-hyperbloom.sh PROJECT   # else `npx hyperframes`
FORCE_RENDER=1 radiant/build-hyperbloom.sh PROJECT
```

Then mount each `assets/transitions/seam_NN.mp4` as a muted `<video>` at the `start` /
`duration` from `data/hyperbloom-seams.json`, above the clips.

### Files in `radiant/`

- `build-hyperbloom.sh`: the pipeline above.
- `rainbow.png`: the 1920x1080 hue gradient the script generates when it is missing.
- `template/batch-index.example.html`: a generated matte batch project `index.html`.
- `example/hyperbloom-seams.json`: example planner output (21 seams, 3 skipped by impact-frame avoidance).
- `mattes/batchN/frame_*.png`: the white-on-black ink mattes rendered for that example (shader
  output only, 960x540). A seam mounted at `data-start = F/60` in its batch `index.html` starts at file `frame_{F+1}` (file 000001 = render frame 0).

The finished seam composites of the original edit are not included because they contain
third-party footage.
