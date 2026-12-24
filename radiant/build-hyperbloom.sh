#!/usr/bin/env bash
# build-hyperbloom.sh — bake HyperBloom ink-bloom seam transitions between the fight clips.
#
#   1. plan    : node picks mode / length / style per seam (seeded mulberry32, fixed seed),
#                avoiding impact frames (data/impact-frames.json) and overlapping windows.
#   2. mattes  : a scratch HyperFrames project (.hyperbloom-build/) mounts one HyperBloom slot per
#                seam (white ink on black, 960x540 @ 60 fps) and renders it as a PNG sequence.
#   3. composite: FFmpeg upscales each matte (lanczos), mirrors it, blends the outgoing / incoming
#                clip through it, adds a thin rainbow rim on the ink frontier and writes
#                assets/transitions/seam_NN.mp4 (opaque H.264 yuv420p, 1920x1080, 60/1, no audio).
#   4. data    : data/hyperbloom-seams.json
#
# Usage: radiant/build-hyperbloom.sh [PROJECT_DIR]   (default: current directory; re-renders
#        mattes only when the plan changed)
#        FORCE_RENDER=1 radiant/build-hyperbloom.sh PROJECT_DIR
#
# INPUTS (all relative to PROJECT_DIR, a HyperFrames project):
#   assets/clips/clips.json   array of clips in edit order, each
#                             { "id", "file" (project-relative mp4, 60 fps), "editStart" (s, 3 decimals),
#                               "frames" (frame count) , ... }
#   data/impact-frames.json   array of { "clipId", "frame", ... }; frames frame..frame+2 of that clip
#                             are never covered by a seam window. Use [] if you have none.
# OUTPUTS:
#   PROJECT_DIR/.hyperbloom-build/   scratch matte projects, plan.json, rainbow.png
#   PROJECT_DIR/assets/transitions/seam_NN.mp4
#   PROJECT_DIR/data/hyperbloom-seams.json
# ENV:
#   HB_SEED        planner seed (default 20261223)
#   HB_FIRST_CLIP  id of the first clip that gets an outgoing seam (default: first clip)
#   HB_LAST_CLIP   id of the last clip that gets an incoming seam  (default: last clip)
#   HF_CLI         path to a HyperFrames CLI .mjs entry run with node; if unset, `npx hyperframes`
#   FORCE_RENDER=1 re-render every matte batch
# Requires: node, ffmpeg/ffprobe, jaq (jq-compatible), sha256sum.
#
# FRAME MAPPING (documented contract, used by the planner below)
#   A clip mounted at edit time E (data-start) shows source frame floor((t - E) * 60) at edit
#   time t. The final render samples t = k / 60 for integer k, so render frame k shows clip
#   frame floor(k - 60E). An overlay mounted at S shows its own frame j at the single render
#   frame k_j = ceil(60S + j). All edit times have 3 decimals, so 60E = 3*ms/50 with ms an
#   integer number of milliseconds and every ceil/floor is done in exact integer arithmetic.
#     cut  = editStart of the incoming clip B, K = ceil(60*cut) = first render frame of B.
#     pre  : S = cut - N/60  ->  k_j = K - N + j.  Live A frame a_j = floor(k_j - 60*E_A),
#            i.e. exactly the A frames the timeline would show there; B frame 0 is held (it is
#            what B shows at k = K, so the hard cut to live B is seamless).
#     post : S = cut         ->  k_j = K + j.      Live B frame b_j = floor(K + j - 60*cut) = j;
#            the held A frame is A's last displayed frame floor(K - 1 - 60*E_A).
#   start / duration in the JSON are exact (S and N/60 written with 6 decimals).
set -euo pipefail

HB_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"   # this repo (block source)
ROOT="$(cd "${1:-.}" && pwd)"                                  # target HyperFrames project
BUILD="$ROOT/.hyperbloom-build"
OUT="$ROOT/assets/transitions"
SEED="${HB_SEED:-20261223}"
FPS=60
MW=960
MH=540
if [[ -n "${HF_CLI:-}" ]]; then HF=(node "$HF_CLI"); else HF=(npx --yes hyperframes); fi

mkdir -p "$BUILD/compositions" "$BUILD/scripts/vendor" "$OUT"
for f in compositions/hyperbloom.html scripts/hyperbloom-engine.js scripts/vendor/gsap.min.js scripts/vendor/CustomEase.min.js; do
  [[ -f "$BUILD/$f" ]] || cp "$HB_DIR/$f" "$BUILD/$f"
done

# ---------------------------------------------------------------------------------------------
# 1. Plan (node): seams, modes, lengths, styles; writes plan.json, index.html, seams JSON
# ---------------------------------------------------------------------------------------------
ROOT="$ROOT" BUILD="$BUILD" SEED="$SEED" FPS="$FPS" MW="$MW" MH="$MH" \
FIRST_CLIP="${HB_FIRST_CLIP:-}" LAST_CLIP="${HB_LAST_CLIP:-}" node --input-type=module <<'NODE'
import fs from "node:fs";
const { ROOT, BUILD } = process.env;
const SEED = Number(process.env.SEED), FPS = Number(process.env.FPS);
const MW = Number(process.env.MW), MH = Number(process.env.MH);
const clips = JSON.parse(fs.readFileSync(`${ROOT}/assets/clips/clips.json`, "utf8"));
const impacts = JSON.parse(fs.readFileSync(`${ROOT}/data/impact-frames.json`, "utf8"));

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(SEED);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const ms = (s) => Math.round(s * 1000);
// exact integer helpers for 60*E = 3*ms/50
const floorDiv = (a, b) => Math.floor(a / b);
const ceilDiv = (a, b) => -Math.floor(-a / b);
const clipFrameAt = (k, E) => floorDiv(50 * k - 3 * ms(E), 50); // frame shown at render frame k
const firstFrame = (E) => ceilDiv(3 * ms(E), 50);               // first render frame at/after E

const hit = new Map(); // clipId -> Set of impact frames (frame..frame+2)
for (const ev of impacts) {
  if (!hit.has(ev.clipId)) hit.set(ev.clipId, new Set());
  for (let d = 0; d < 3; d++) hit.get(ev.clipId).add(ev.frame + d);
}
const clean = (id, frames) => frames.every((f) => !(hit.get(id) || new Set()).has(f));
const range = (a, n) => Array.from({ length: n }, (_, i) => a + i);

// ---- style catalogue. Directions are the effective ones after the FFmpeg mirror. ----
const MIRRORS = ["none", "hflip", "vflip", "hvflip"];
const flipPt = (x, y, m) => [m === "hflip" || m === "hvflip" ? 1 - x : x, m === "vflip" || m === "hvflip" ? 1 - y : y];
const quadrant = (x, y) => (y < 0.5 ? "top" : "bottom") + "-" + (x < 0.5 ? "left" : "right");
const STYLES = {
  "bloom-center": {
    variants: [{ attrs: { mode: "bloom", origin: "0.5,0.5" }, dir: () => "center" }],
    curve: "0.25,0.45,0.35,1", spread: 0.84,
  },
  "bloom-corner": {
    variants: [
      { attrs: { mode: "bloom", origin: "0.1,0.12" }, dir: (m) => "corner-" + quadrant(...flipPt(0.1, 0.12, m)) },
      { attrs: { mode: "bloom", origin: "0.3,0.36" }, dir: (m) => "off-" + quadrant(...flipPt(0.3, 0.36, m)) },
    ],
    curve: "0.25,0.45,0.35,1", spread: 0.86,
  },
  "path-swirl": {
    variants: [{
      attrs: { mode: "path", path: "0.5,0.5; 0.62,0.36; 0.8,0.38; 0.86,0.6; 0.7,0.84; 0.4,0.86; 0.14,0.66; 0.12,0.34; 0.34,0.12; 0.68,0.08; 0.94,0.22; 0.98,0.6" },
      dir: (m) => (m === "hflip" || m === "vflip" ? "swirl-ccw" : "swirl-cw"),
    }],
    curve: "0.35,0.25,0.85,0.5", spread: 1,
  },
  "path-slash": {
    variants: [{
      attrs: { mode: "path", path: "0.02,0.9; 0.24,0.76; 0.46,0.5; 0.7,0.26; 0.98,0.1" },
      dir: (m) => {
        const [x0, y0] = flipPt(0.02, 0.9, m), [x1, y1] = flipPt(0.98, 0.1, m);
        return `slash-${quadrant(x0, y0)}-to-${quadrant(x1, y1)}`;
      },
    }],
    curve: "0.3,0.4,0.8,0.5", spread: 1,
  },
  "sweep": {
    variants: [0, 90, 35, 62].map((deg) => ({
      attrs: { mode: "direction", direction: String(deg) },
      dir: (m) => {
        let a = deg;
        if (m === "hflip") a = 180 - deg;
        if (m === "vflip") a = -deg;
        if (m === "hvflip") a = deg + 180;
        a = ((a % 360) + 360) % 360;
        const names = { 0: "right", 90: "up", 180: "left", 270: "down" };
        return "sweep-" + (names[a] || `${a}deg`);
      },
    })),
    curve: "0.3,0.3,0.35,1", spread: 0.9,
  },
};
const STYLE_NAMES = Object.keys(STYLES);

// ---- seams ----
const idx = (id, dflt) => {
  if (!id) return dflt;
  const i = clips.findIndex((c) => c.id === id);
  if (i < 0) throw new Error(`clip id not found in clips.json: ${id}`);
  return i;
};
const i0 = idx(process.env.FIRST_CLIP, 0);
const iN = idx(process.env.LAST_CLIP, clips.length - 1);
const seams = [];
let prevEndFrame = -Infinity; // render frame index after the previous seam window
let prevKey = "", prevStyle = "";
for (let i = i0; i < iN; i++) {
  const A = clips[i], B = clips[i + 1];
  const seamNo = seams.length + 1;
  const seamId = `seam_${String(seamNo).padStart(2, "0")}`;
  const K = firstFrame(B.editStart);
  const wantN = 15 + Math.floor(rnd() * 7); // 15..21
  const prefer = rnd() < 0.5 ? "pre" : "post";
  const modes = prefer === "pre" ? ["pre", "post"] : ["post", "pre"];
  let chosen = null;
  const reasons = [];
  outer: for (const mode of modes) {
    for (let N = wantN; N >= 15; N--) {
      let aFrames, bFrames, k0;
      if (mode === "pre") {
        k0 = K - N;
        aFrames = range(clipFrameAt(k0, A.editStart), N);
        bFrames = [0];
      } else {
        k0 = K;
        aFrames = [clipFrameAt(K - 1, A.editStart)];
        bFrames = range(0, N);
      }
      if (aFrames[0] < 0 || aFrames[aFrames.length - 1] > A.frames - 1 || bFrames[bFrames.length - 1] > B.frames - 1) { reasons.push(`${mode} N=${N}: out of clip range`); continue; }
      if (k0 < prevEndFrame) { reasons.push(`${mode} N=${N}: overlaps previous seam`); continue; }
      if (!clean(A.id, aFrames)) { reasons.push(`${mode} N=${N}: impact frame in ${A.id}`); continue; }
      if (!clean(B.id, bFrames)) { reasons.push(`${mode} N=${N}: impact frame in ${B.id}`); continue; }
      chosen = { mode, N, k0, aFrames, bFrames };
      break outer;
    }
  }
  const cut = B.editStart;
  if (!chosen) {
    seams.push({ seamId, fromClip: A.id, toClip: B.id, cutTime: Number(cut.toFixed(3)), skipped: true,
      reason: [...new Set(reasons.map((r) => r.replace(/ N=\d+/, "")))].join("; ") });
    continue;
  }
  // style: never the same style twice in a row (so style+direction never repeats either)
  let style, variant, mirror, direction, key, guard = 0;
  do {
    style = pick(STYLE_NAMES);
    variant = pick(STYLES[style].variants);
    mirror = pick(MIRRORS);
    direction = variant.dir(mirror);
    key = `${style}|${direction}`;
  } while ((style === prevStyle || key === prevKey) && ++guard < 100);
  prevStyle = style; prevKey = key;
  const inkSeed = 1 + Math.floor(rnd() * 9998);
  const huePhase = Number((rnd() * 2 * Math.PI).toFixed(4));
  const { mode, N, k0, aFrames, bFrames } = chosen;
  prevEndFrame = k0 + N;
  const start = mode === "pre" ? cut - N / FPS : cut;
  seams.push({
    seamId, fromClip: A.id, toClip: B.id,
    cutTime: Number(cut.toFixed(3)),
    start: Number(start.toFixed(6)),
    duration: Number((N / FPS).toFixed(6)),
    frames: N, mode,
    asset: `assets/transitions/${seamId}.mp4`,
    style, direction, mirror,
    blendMode: "normal (opaque baked composite)",
    seed: inkSeed,
    sourceFrames: {
      [A.id]: mode === "pre" ? [aFrames[0], aFrames[aFrames.length - 1]] : [aFrames[0], aFrames[0]],
      [B.id]: mode === "pre" ? [0, 0] : [0, N - 1],
    },
    renderFrames: [k0, k0 + N - 1],
    _build: { attrs: variant.attrs, curve: STYLES[style].curve, spread: STYLES[style].spread, huePhase,
      fromFile: A.file, toFile: B.file },
  });
}

// ---- matte projects: Chrome keeps at most 16 live WebGL contexts, so slots are split into
//      batches of BATCH, each its own scratch HyperFrames project (.hyperbloom-build/batchK/).
//      Slot layout: 1 black lead frame, N ink frames, 2 white tail frames, 1 empty separator
//      frame (so floating-point slot boundaries never matter).
const BATCH = 8;
const live = seams.filter((s) => !s.skipped);
const nBatches = Math.ceil(live.length / BATCH);
for (let bi = 0; bi < nBatches; bi++) {
  let F = 1;
  const mounts = [];
  for (const s of live.slice(bi * BATCH, (bi + 1) * BATCH)) {
    const b = s._build;
    b.matteBatch = bi + 1;
    b.matteStart = F;
    const slot = (s.frames + 2) / FPS;
    const attrs = Object.entries(b.attrs).map(([k, v]) => `data-${k}="${v}"`).join(" ");
    mounts.push(`      <div id="${s.seamId}" data-composition-id="${s.seamId}" data-composition-src="compositions/hyperbloom.html"
        data-start="${(F / FPS).toFixed(6)}" data-duration="${slot.toFixed(6)}" data-track-index="1" data-track-kind="graphics"
        data-width="${MW}" data-height="${MH}" ${attrs}
        data-output="simulation" data-color-mode="solid" data-ink-color="#FFFFFF" data-bg-color="#000000"
        data-ink-duration="${((s.frames - 1) / FPS - 0.0002).toFixed(6)}" data-curve="${b.curve}" data-spread="${b.spread}"
        data-viscosity="0.22" data-edge-detail="0.7" data-turbulence="1.1" data-seed="${s.seed}"
        style="z-index: 1"></div>`);
    F += s.frames + 3;
  }
  const total = (F + 1) / FPS;
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>HyperBloom seam mattes ${bi + 1}</title>
    <script src="scripts/vendor/gsap.min.js"></script>
    <style>
      html, body { margin: 0; background: #000; }
      #root { position: relative; width: ${MW}px; height: ${MH}px; overflow: hidden; background: #000; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${total.toFixed(6)}"
      data-fps="${FPS}" data-width="${MW}" data-height="${MH}">
${mounts.join("\n")}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
  const dir = `${BUILD}/batch${bi + 1}`;
  fs.mkdirSync(`${dir}/compositions`, { recursive: true });
  fs.mkdirSync(`${dir}/scripts/vendor`, { recursive: true });
  for (const f of ["compositions/hyperbloom.html", "scripts/hyperbloom-engine.js", "scripts/vendor/gsap.min.js", "scripts/vendor/CustomEase.min.js"]) {
    fs.copyFileSync(`${BUILD}/${f}`, `${dir}/${f}`);
  }
  fs.writeFileSync(`${dir}/index.html`, html);
}
fs.writeFileSync(`${BUILD}/batches`, String(nBatches));
fs.writeFileSync(`${BUILD}/plan.json`, JSON.stringify(seams, null, 2));
const pub = seams.map(({ _build, ...rest }) => rest);
fs.writeFileSync(`${ROOT}/data/hyperbloom-seams.json`, JSON.stringify(pub, null, 2) + "\n");
console.log(`plan: ${live.length} seams, ${seams.length - live.length} skipped, ${nBatches} matte batches`);
NODE

# ---------------------------------------------------------------------------------------------
# 2. Render mattes (cached on the index.html hash)
# ---------------------------------------------------------------------------------------------
# Render output is frame_%06d.png, file 000001 = render frame 0.
t0=$SECONDS
for ((bi = 1; bi <= $(cat "$BUILD/batches"); bi++)); do
  dir="$BUILD/batch$bi"
  hash="$(cat "$dir/index.html" "$dir/scripts/hyperbloom-engine.js" | sha256sum | cut -c1-16)"
  if [[ "${FORCE_RENDER:-0}" == 1 || ! -f "$dir/mattes/frame_000001.png" || "$(cat "$dir/hash" 2>/dev/null)" != "$hash" ]]; then
    rm -rf "$dir/mattes"
    (cd "$dir" && "${HF[@]}" render--format png-sequence --quality draft -o "$dir/mattes" --quiet .)
    echo "$hash" > "$dir/hash"
  fi
  [[ -f "$dir/mattes/frame_000001.png" ]] || { echo "matte render failed: $dir" >&2; exit 1; }
done
echo "matte render: $((SECONDS - t0)) s"

# ---------------------------------------------------------------------------------------------
# 3. Composite every seam
# ---------------------------------------------------------------------------------------------
RAINBOW="$BUILD/rainbow.png"
if [[ ! -f "$RAINBOW" && -f "$HB_DIR/radiant/rainbow.png" ]]; then
  cp "$HB_DIR/radiant/rainbow.png" "$RAINBOW"
fi
if [[ ! -f "$RAINBOW" ]]; then
  # hue by angle around the frame centre plus a diagonal drift
  H='(atan2(Y-540,X-960)/(2*PI)+(X+Y)/3200)'
  ffmpeg -nostdin -v error -y -f lavfi -i "color=black:s=1920x1080,format=gbrp" -frames:v 1 \
    -vf "geq=r='128+127*cos(2*PI*${H})':g='128+127*cos(2*PI*(${H}-1/3))':b='128+127*cos(2*PI*(${H}-2/3))'" \
    "$RAINBOW"
fi

TOYUV="scale=out_color_matrix=bt709:out_range=tv,format=yuv420p"
TORGB="scale=in_color_matrix=bt709:in_range=tv,format=gbrp"
T60="settb=1/60,setpts=N"

jaq -r '.[] | select(.skipped != true) |
  [.seamId, .mode, (.frames|tostring), (.sourceFrames[.fromClip][0]|tostring),
   ._build.fromFile, ._build.toFile, (._build.matteBatch|tostring), (._build.matteStart|tostring), .mirror, (._build.huePhase|tostring)] | @tsv' \
  "$BUILD/plan.json" |
while IFS=$'\t' read -r id mode n a0 afile bfile mbatch mstart mirror phase; do
  case "$mirror" in
    hflip) MF="hflip," ;; vflip) MF="vflip," ;; hvflip) MF="hflip,vflip," ;; *) MF="" ;;
  esac
  if [[ "$mode" == pre ]]; then
    BASE="[0:v]trim=start_frame=${a0}:end_frame=$((a0 + n)),${T60},${TORGB}[base]"
    OVER="[1:v]trim=end_frame=1,${T60},loop=loop=$((n - 1)):size=1:start=0,${T60},${TORGB}[over]"
  else
    BASE="[0:v]trim=start_frame=${a0}:end_frame=$((a0 + 1)),${T60},loop=loop=$((n - 1)):size=1:start=0,${T60},${TORGB}[base]"
    OVER="[1:v]trim=end_frame=${n},${T60},${TORGB}[over]"
  fi
  LUT="clip((val-8)*255/200\,0\,255)"
  # finish ramp: residual pin-holes in the ink close over the last 3 frames (M=1 on frame N-1)
  FIN="P(X\,Y)+(255-P(X\,Y))*clip((N-${n}+4)/3\,0\,1)"
  FC="${BASE};${OVER};
[2:v]format=gbrp,lutrgb=r='${LUT}':g='${LUT}':b='${LUT}',${T60},geq=r='${FIN//P/r}':g='${FIN//P/g}':b='${FIN//P/b}',${MF}scale=1920:1080:flags=lanczos,format=gbrp,${T60},split=3[m][md][me];
[md]dilation,dilation,dilation[dl];[me]erosion,erosion,erosion[er];
[dl][er]blend=all_mode=difference,format=gbrp[band];
[3:v]trim=end_frame=${n},${T60},hue=H='${phase}+2*PI*t*2.4':s=1.15,format=gbrp[rb];
[rb][band]blend=all_mode=multiply,format=gbrp[rim];
[base][over][m]maskedmerge,format=gbrp[comp];
[comp][rim]blend=all_mode=screen:all_opacity=0.55,${TOYUV}[out]"
  ffmpeg -nostdin -v error -y \
    -i "$ROOT/$afile" -i "$ROOT/$bfile" \
    -framerate 60 -start_number "$((mstart + 1))" -i "$BUILD/batch$mbatch/mattes/frame_%06d.png" \
    -loop 1 -framerate 60 -i "$RAINBOW" \
    -filter_complex "$FC" -map "[out]" -frames:v "$n" -an -r 60 -fps_mode cfr \
    -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p \
    -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
    -movflags +faststart "$OUT/$id.mp4"
  echo "$id $mode N=$n -> assets/transitions/$id.mp4"
done

# ---------------------------------------------------------------------------------------------
# 4. Verify
# ---------------------------------------------------------------------------------------------
fail=0
while IFS=$'\t' read -r id n; do
  f="$OUT/$id.mp4"
  info="$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_read_frames,pix_fmt -of csv=p=0 "$f")"
  audio="$(ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$f")"
  if [[ "$info" != "1920,1080,yuv420p,60/1,$n" || -n "$audio" ]]; then
    echo "VERIFY FAIL $id: $info audio=[$audio]"; fail=1
  fi
done < <(jaq -r '.[] | select(.skipped != true) | [.seamId, (.frames|tostring)] | @tsv' "$BUILD/plan.json")
[[ $fail == 0 ]] && echo "verify: all transitions 1920x1080 yuv420p 60/1, exact frame counts, no audio"
exit "$fail"
