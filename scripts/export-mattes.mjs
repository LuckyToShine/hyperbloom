#!/usr/bin/env node
// Renders presets to video files for editors that cannot run HyperFrames, Resolve macros or AE scripts.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const HELP = `Usage: node scripts/export-mattes.mjs --preset <id|all> [options]

  --preset <id|all>     preset to export, or all of them (required)
  --target <name>       a ready-made pack for one editor, written to dist/<name>-pack:
                        capcut     H.264 .mp4 at a constant 60 fps: overlays, keys, mattes, and the LUTs
                        alight     the same .mp4 files for Alight Motion, without the LUTs
                        premiere   overlays with alpha: ProRes 4444 .mov and VP9 .webm
                        universal  the same two alpha files for any other editor
  --resolution <name>   1080p (default) or 4k: 1080 or 2160 pixels on the short side
  --aspect <W:H>        16:9 (default) or 9:16
  --format <name>       one kind of file instead of a pack:
                        luma    greyscale matte, white = incoming shot B, ProRes 422 HQ .mov (default)
                        prores  the layer the preset draws over the footage, ProRes 4444 .mov with alpha
                        webm    the same layer, VP9 .webm with alpha
  --size <WxH>          exact frame size, instead of --resolution and --aspect
  --seeds <list>        comma-separated seeds, one set of files each (default: the preset's own seed)
  --prismatic           rainbow edge (overlays only; a matte has no colour)
  --fps <n>             whole frame rate; the length in seconds stays the same (default 60)
  --out <dir>           output folder (default: the pack folder, or renders/mattes with --format)
  --dry-run             print the plan and the exact commands, run nothing
  --help                this text

Every file has one more frame than the transition: the first frame is all A, the last is all B.
Alpha is straight (unmatted).

The capcut and alight packs hold, for editors that only have blend modes:
  overlays/*_overlay.mp4      the drawn layer over black. Blend: Screen.
  keys/*_key.mp4              white where the footage stays, black where the layer covers it. Blend: Multiply,
                              under the overlay. Screen cannot show dark ink, so whip-ink-slash,
                              strobe-shutter-cut and crt-scanline-glitch need it. The others look right
                              over bright footage only with it.
  mattes/*_matte.mp4          white = incoming shot B. Blend: Multiply over B.
  mattes/*_matte-inverse.mp4  white = outgoing shot A. Blend: Multiply over A, then Screen the two results.

A luma matte only makes sense for presets that uncover B progressively: radial-ink-bloom,
corner-swirl-wipe and curved-brush-slash. The others hide a hard cut (crt-scanline-glitch,
chromatic-edge-split, strobe-shutter-cut, whip-ink-slash) or draw text (halftone-block-reveal).
They are skipped for luma; export them as an overlay. An overlay holds only what the preset draws
itself: tearing, channel splits and whip moves change the footage and are not in it.

Needs ffmpeg and a HyperFrames CLI: set HF_CLI to its .mjs entry, otherwise "npx hyperframes" is used.
Scratch projects go to .hyperbloom-build/export/ and can be deleted at any time.`;

const REVEALS = new Set(["radial-ink-bloom", "corner-swirl-wipe", "curved-brush-slash"]);
const TARGETS = ["capcut", "premiere", "alight", "universal"];
const SHORT_SIDE = { "1080p": 1080, "4k": 2160 };
const ASPECTS = ["16:9", "9:16"];

// The tags are set on the frames as well, because some ffmpeg versions ignore the encoder options.
const toVideo = (pixels) =>
  `scale=out_color_matrix=bt709:out_range=tv,format=${pixels},setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709`;
const TAGS = ["-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"];
const CODECS = {
  luma: { ext: "mov", pixels: "yuv422p10le", args: ["-c:v", "prores_ks", "-profile:v", "3", ...TAGS] },
  prores: { ext: "mov", pixels: "yuva444p10le", args: ["-c:v", "prores_ks", "-profile:v", "4", "-alpha_bits", "16", ...TAGS] },
  webm: { ext: "webm", pixels: "yuva420p", args: ["-c:v", "libvpx-vp9", "-crf", "18", "-b:v", "0", "-auto-alt-ref", "0", ...TAGS] },
  h264: { ext: "mp4", pixels: "yuv420p", args: ["-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "14", "-r", "60", ...TAGS, "-movflags", "+faststart"] },
};

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
function fail(message) {
  throw new Error(message);
}
function oneOf(flag, value, allowed) {
  return allowed.includes(value) ? value : fail(`Unknown ${flag} "${value}". Use ${allowed.join(", ")}`);
}

export function readSettings(argv, presets) {
  const { values: given } = parseArgs({
    args: argv,
    options: {
      preset: { type: "string" },
      target: { type: "string" },
      resolution: { type: "string" },
      aspect: { type: "string" },
      format: { type: "string" },
      seeds: { type: "string" },
      prismatic: { type: "boolean", default: false },
      size: { type: "string" },
      fps: { type: "string", default: "60" },
      out: { type: "string" },
      "dry-run": { type: "boolean", default: false },
      help: { type: "boolean", default: false },
    },
  });
  if (given.help) return { help: true };

  const ids = presets.map((p) => p.id);
  if (!given.preset) fail(`--preset is required: all, ${ids.join(", ")}`);
  oneOf("--preset", given.preset, ["all", ...ids]);
  const { target } = given;
  if (target !== undefined) oneOf("--target", target, TARGETS);
  if (target && given.format !== undefined) fail("--target already decides the file formats. Use --target or --format, not both");
  const format = target ? undefined : oneOf("--format", given.format ?? "luma", ["luma", "prores", "webm"]);

  if (given.size !== undefined && (given.resolution !== undefined || given.aspect !== undefined)) {
    fail("--size sets the exact frame. Use it alone, or use --resolution and --aspect without --size");
  }
  let width, height;
  if (given.size !== undefined) {
    [, width, height] = (/^(\d{2,5})x(\d{2,5})$/.exec(given.size) ?? fail(`--size must look like 1920x1080, got "${given.size}"`)).map(Number);
    if (width % 2 || height % 2) fail("--size needs even numbers");
  } else {
    const short = SHORT_SIDE[oneOf("--resolution", given.resolution ?? "1080p", Object.keys(SHORT_SIDE))];
    const long = (short * 16) / 9;
    [width, height] = oneOf("--aspect", given.aspect ?? "16:9", ASPECTS) === "16:9" ? [long, short] : [short, long];
  }

  const fps = /^\d+$/.test(given.fps) ? Number(given.fps) : NaN;
  if (!(fps >= 1 && fps <= 240)) fail(`--fps must be a whole number from 1 to 240, got "${given.fps}"`);
  const blendOnly = target === "capcut" || target === "alight";
  if (blendOnly && fps !== 60) fail(`--target ${target} is a constant 60 fps pack. Leave --fps out, or use --format for another rate`);
  const seeds = given.seeds?.split(",").map((s) => (/^\d{1,4}$/.test(s.trim()) ? Number(s) : fail(`--seeds takes whole numbers from 0 to 9999, got "${s}"`)));

  return {
    target, format, blendOnly, width, height, fps, seeds,
    prismatic: given.prismatic,
    dryRun: given["dry-run"],
    presets: presets.filter((p) => given.preset === "all" || p.id === given.preset),
    out: path.resolve(given.out ?? path.join(root, target ? `dist/${target}-pack` : "renders/mattes")),
  };
}

// The renders one preset needs: which layer, and what ffmpeg makes of its frames.
function layers(settings, preset) {
  const file = (folder, suffix, codec) => ({ folder, suffix, codec });
  const reveal = REVEALS.has(preset.id);
  if (settings.format === "luma") {
    return reveal ? [{ matte: true, graph: `[0:v]${toVideo(CODECS.luma.pixels)}[v0]`, files: [file("", "luma", "luma")] }] : [];
  }
  if (settings.format) {
    return [{ matte: false, graph: `[0:v]${toVideo(CODECS[settings.format].pixels)}[v0]`, files: [file("", settings.format, settings.format)] }];
  }
  if (!settings.blendOnly) {
    return [{
      matte: false,
      graph: `[0:v]split[a][b];[a]${toVideo(CODECS.prores.pixels)}[v0];[b]${toVideo(CODECS.webm.pixels)}[v1]`,
      files: [file("overlays", "overlay", "prores"), file("overlays", "overlay", "webm")],
    }];
  }
  const h264 = toVideo(CODECS.h264.pixels);
  // Straight alpha has to be laid over the ground: dropping it would turn every soft edge hard. The
  // grounds are repainted copies of the same frames, so they cannot differ in size, rate or length.
  // Overlay = ink over black. Key = the same shape in black over white, which is 1 - alpha.
  const overlay = {
    matte: false,
    graph: [
      "[0:v]format=gbrap,split=4[ink][a][b][c]",
      "[a]lutrgb=r=0:g=0:b=0,format=gbrp[black]",
      "[b]lutrgb=r=255:g=255:b=255,format=gbrp[white]",
      "[c]lutrgb=r=0:g=0:b=0[shape]",
      `[black][ink]overlay=format=gbrp,${h264}[v0]`,
      `[white][shape]overlay=format=gbrp,${h264}[v1]`,
    ].join(";"),
    files: [file("overlays", "overlay", "h264"), file("keys", "key", "h264")],
  };
  const matte = {
    matte: true,
    graph: `[0:v]format=gbrp,split[a][b];[a]${h264}[v0];[b]negate,${h264}[v1]`,
    files: [file("mattes", "matte", "h264"), file("mattes", "matte-inverse", "h264")],
  };
  return reveal ? [overlay, matte] : [overlay];
}

export function planJobs(settings) {
  const { width, height, fps } = settings;
  const cli = process.env.HF_CLI
    ? { command: process.execPath, args: [path.resolve(process.env.HF_CLI)] }
    : { command: "npx", args: ["--yes", "hyperframes"] };
  return settings.presets.flatMap((preset) => {
    const seeds = settings.seeds ?? [preset.params.find((q) => q.key === "seed").default];
    return seeds.flatMap((seed) => layers(settings, preset).map(({ matte, graph, files }) => {
      const length = Math.max(1, Math.round((preset.defaultFrames60fps * fps) / 60));
      const prismatic = settings.prismatic && !matte;
      const name = [preset.id, `seed${seed}`, `${width}x${height}`, `${fps}fps`, ...(prismatic ? ["prismatic"] : [])].join("_");
      const dir = path.join(root, ".hyperbloom-build/export", `${name}_${files[0].suffix}`);
      const frames = path.join(dir, "frames");
      const outputs = files.map(({ folder, suffix, codec }) => ({
        file: path.join(settings.out, folder, `${name}_${suffix}.${CODECS[codec].ext}`),
        args: CODECS[codec].args,
      }));
      return {
        preset, matte, dir, frames, length, width, height, fps,
        params: { seed, prismatic },
        files: outputs.map((output) => output.file),
        render: {
          command: cli.command,
          args: [...cli.args, "render", "--format", "png-sequence", "--fps", String(fps), "--quality", "delivery", "--output", frames, "--quiet", dir],
        },
        encode: {
          command: "ffmpeg",
          args: [
            "-hide_banner", "-loglevel", "error", "-y", "-framerate", String(fps), "-i", path.join(frames, "frame_%06d.png"),
            "-filter_complex", graph,
            ...outputs.flatMap(({ file, args }, i) => ["-map", `[v${i}]`, ...args, file]),
          ],
        },
      };
    }));
  });
}

// Matte: B over A on black and white scenes. The rim is hidden, not switched off, because the shape
// of the front depends on Edge Thickness and the matte has to fit the overlay of the same preset.
export function projectHtml({ preset, matte, length, params, width, height, fps }) {
  const scripts = ["gsap.min.js", "manifest.js", "core.js", `${preset.id}.js`];
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${preset.id}</title>
${scripts.map((s) => `    <script src="lib/${s}"></script>`).join("\n")}
    <style>
      html, body { margin: 0; background: transparent; }
      #root { position: relative; width: ${width}px; height: ${height}px; overflow: hidden; }
      #from, #to, #overlay { position: absolute; inset: 0; }
      #from { background: #000; }
      #to { background: #fff; }${matte ? "\n      #overlay { opacity: 0; }" : ""}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${((length + 1) / fps).toFixed(6)}"
      data-fps="${fps}" data-width="${width}" data-height="${height}">
${matte ? '      <div id="from"></div>\n      <div id="to"></div>\n' : ""}      <div id="overlay"></div>
    </div>
    <script>
      const FX = globalThis.HyperbloomFX;
      const timeline = gsap.timeline({ paused: true });
      const instance = FX.presets["${preset.id}"].create({
        width: ${width}, height: ${height}, frames: ${preset.defaultFrames60fps},
        from: document.getElementById("from"), to: document.getElementById("to"), overlay: document.getElementById("overlay"),
      }, FX.resolveParams("${preset.id}", ${JSON.stringify(params)}));
      instance.render(0);
      FX.attach(timeline, instance, 0, ${length} / ${fps});
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = timeline;
    </script>
  </body>
</html>
`;
}

function writeProject(job) {
  fs.rmSync(job.dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(job.dir, "lib"), { recursive: true });
  for (const file of ["vendor/gsap.min.js", "lib/manifest.js", "lib/core.js", `lib/presets/${job.preset.id}.js`]) {
    fs.copyFileSync(path.join(root, "hyperframes", file), path.join(job.dir, "lib", path.basename(file)));
  }
  fs.writeFileSync(path.join(job.dir, "index.html"), projectHtml(job));
}

const show = ({ command, args }) => [command, ...args].map((a) => (/^[\w@%+=:,./-]+$/.test(a) ? a : `'${a.replaceAll("'", "'\\''")}'`)).join(" ");
function run({ command, args }) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.error) fail(`Could not start ${command}: ${result.error.message}`);
  if (result.status !== 0) fail(`${command} failed with exit code ${result.status}`);
}

function main() {
  const { presets, luts } = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  const settings = readSettings(process.argv.slice(2), presets);
  if (settings.help) return console.log(HELP);

  if (settings.format === "luma") {
    for (const p of settings.presets) {
      if (!REVEALS.has(p.id)) console.log(`Skipped ${p.id}: it has no A/B matte. Export it with --format prores or --format webm.`);
    }
  }
  const jobs = planJobs(settings);
  if (!jobs.length) fail("Nothing to export.");
  const copies = settings.target === "capcut" ? luts.map((lut) => path.join(root, lut.file)) : [];
  const missing = copies.filter((file) => !fs.existsSync(file));
  if (missing.length) fail(`Missing ${missing.join(", ")}. Run node scripts/build-luts.mjs first.`);
  const lutFolder = path.join(settings.out, "luts");

  if (settings.dryRun) {
    for (const job of jobs) {
      console.log(`\n${job.files.join("\n")}\n  ${job.length + 1} frames, params ${JSON.stringify(job.params)}, project ${job.dir}\n  ${show(job.render)}\n  ${show(job.encode)}`);
    }
    if (copies.length) console.log(`\n${copies.length} LUTs copied to ${lutFolder}`);
    return;
  }

  for (const job of jobs) {
    writeProject(job);
    run(job.render);
    const count = fs.existsSync(job.frames) ? fs.readdirSync(job.frames).filter((f) => f.endsWith(".png")).length : 0;
    if (count !== job.length + 1) fail(`${job.preset.id}: expected ${job.length + 1} frames in ${job.frames}, found ${count}`);
    for (const file of job.files) fs.mkdirSync(path.dirname(file), { recursive: true });
    run(job.encode);
    for (const file of job.files) console.log(`Wrote ${file}`);
  }
  if (copies.length) fs.mkdirSync(lutFolder, { recursive: true });
  for (const file of copies) {
    fs.copyFileSync(file, path.join(lutFolder, path.basename(file)));
    console.log(`Wrote ${path.join(lutFolder, path.basename(file))}`);
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(error.code?.startsWith("ERR_PARSE_ARGS") ? `${error.message}\nRun with --help for the options.` : error.message);
    process.exit(1);
  }
}
