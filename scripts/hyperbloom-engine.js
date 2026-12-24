/*
 * HyperBloom engine — deterministic WebGL2 organic-ink simulation.
 *
 * Every frame is a pure function of (progress, seed, params, video frame).
 * Nothing is accumulated between frames, so seeking forwards or backwards in a
 * HyperFrames timeline always produces identical pixels.
 *
 * Public API (window.HyperBloom):
 *   createInstance(canvas, params)          -> instance
 *   updateParams(instance, params)          -> instance
 *   renderAtProgress(instance, p, time)     -> Promise (resolves once drawn)
 *   parseConfig(element, overrides)         -> params from data-* attributes
 *   DEFAULTS                                -> default parameter set
 *
 * Video textures: pass HTMLVideoElement objects as params.videoA / params.videoB.
 * Inside HyperFrames the runtime owns those elements (it seeks them and, while
 * rendering, swaps them for the exact decoded frame inside texImage2D), so the
 * engine never seeks them. Elements created by the engine itself (standalone
 * use, params.videoSrc without an element) are seeked here and awaited on the
 * "seeked" event, with a safety timeout, before upload.
 */
(function () {
  "use strict";
  if (window.HyperBloom) return;

  var MAX_PATH = 64;
  var MAX_COLORS = 6;

  var DEFAULTS = {
    mode: "bloom", // bloom | direction | path
    direction: "up", // up | down | left | right | angle in degrees
    path: null, // "x,y; x,y; ..." or SVG path d (normalized 0..1, y down) or [[x,y],...]
    origin: [0.5, 0.5], // normalized, y down
    output: "matte", // simulation | matte | transition
    colorMode: "multi", // multi | gradient | solid
    colors: ["#4CE8FF", "#B388FF", "#FF7AC6", "#FFAB91", "#FFE680"],
    colorStart: "#4CE8FF",
    colorEnd: "#FF7AC6",
    inkColor: "#000000",
    useGradientColors: true,
    bgColor: "#000000", // hex or "transparent"
    videoSrc: null,
    videoNext: null,
    videoOffset: 0,
    textureStrength: 65, // 0..100
    fringe: 0.25, // fringe intensity 0..1
    fringeWidth: 0.035, // aspect-corrected units
    turbulence: 1.15, // 0.2..2.5
    warpStrength: 2.6,
    scale: 1.5,
    edgeDetail: 0.6,
    featherBand: 0.08,
    spread: 1.0,
    viscosity: 0.35,
    rampWidth: 0.55,
    curve: "0.16,1,0.3,1",
    duration: 3.0,
    seed: 42,
  };

  /* ------------------------------------------------------------------ */
  /* Shaders                                                             */
  /* ------------------------------------------------------------------ */

  var VERT = [
    "#version 300 es",
    "in vec2 aPos;",
    "void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }",
  ].join("\n");

  var FRAG = `#version 300 es
precision highp float;
precision highp int;

uniform vec2  uResolution;
uniform float uProgress;      // eased appearance progress 0..1
uniform float uSeed;
uniform int   uMode;          // 0 bloom, 1 direction, 2 path
uniform vec2  uDir;           // unit advance vector (GL space, y up)
uniform vec2  uOrigin;        // GL uv space
uniform vec2  uPath[${MAX_PATH}];
uniform float uPathS[${MAX_PATH}];
uniform int   uPathCount;
uniform float uTurbulence;
uniform float uWarpStrength;
uniform float uScale;
uniform float uEdgeDetail;
uniform float uFeatherBand;
uniform float uSpread;
uniform float uViscosity;
uniform float uRampWidth;
uniform vec3  uColors[${MAX_COLORS}];
uniform int   uColorCount;
uniform int   uColorMode;     // 0 multi, 1 gradient, 2 solid
uniform int   uSmooth;        // 1 = interpolated ramp, 0 = posterized bands
uniform vec4  uBg;            // straight (non-premultiplied) rgba
uniform int   uOutput;        // 0 simulation, 1 matte, 2 transition
uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform int   uHasA;
uniform int   uHasB;
uniform vec2  uTexSizeA;
uniform vec2  uTexSizeB;
uniform float uTextureStrength; // 0..100
uniform float uFringe;
uniform float uFringeWidth;

out vec4 fragColor;

/* ---- 2D simplex noise (Ashima Arts / Stefan Gustavson, MIT) ---- */
vec3 permute(vec3 x){ return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                     -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m; m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x  = a0.x  * x0.x   + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

/* Fractal Brownian motion: 5 octaves, lacunarity 2.05, gain 0.50, range ~0..1.
   Each octave is rotated to break up axis-aligned artefacts. */
float fbm(vec2 p){
  const mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  float sum = 0.0, amp = 0.5;
  p += vec2(uSeed * 0.731, uSeed * 1.317);
  for (int i = 0; i < 5; i++) {
    sum += amp * snoise(p);
    p = rot * p * 2.05 + vec2(17.0, 31.0);
    amp *= 0.50;
  }
  return 0.5 + 0.5 * sum;
}

/* Cover-fit a texture of size ts onto the canvas, GL uv in, texture uv out. */
vec2 coverUV(vec2 uv, vec2 ts){
  float ca = uResolution.x / uResolution.y;
  float ta = ts.x / max(ts.y, 1.0);
  vec2 s = (ta > ca) ? vec2(ca / ta, 1.0) : vec2(1.0, ta / ca);
  return (uv - 0.5) * s + 0.5;
}

float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

/* Luma and Sobel edge magnitude of the driving texture at uv. */
vec2 lumaSobel(sampler2D tex, vec2 ts, vec2 uv){
  vec2 tuv = coverUV(uv, ts);
  vec2 px = 1.5 / uResolution;
  float tl = luma(texture(tex, tuv + vec2(-px.x,  px.y)).rgb);
  float tc = luma(texture(tex, tuv + vec2( 0.0,   px.y)).rgb);
  float tr = luma(texture(tex, tuv + vec2( px.x,  px.y)).rgb);
  float ml = luma(texture(tex, tuv + vec2(-px.x,  0.0)).rgb);
  float mc = luma(texture(tex, tuv).rgb);
  float mr = luma(texture(tex, tuv + vec2( px.x,  0.0)).rgb);
  float bl = luma(texture(tex, tuv + vec2(-px.x, -px.y)).rgb);
  float bc = luma(texture(tex, tuv + vec2( 0.0,  -px.y)).rgb);
  float br = luma(texture(tex, tuv + vec2( px.x, -px.y)).rgb);
  float gx = (tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl);
  float gy = (tl + 2.0 * tc + tr) - (bl + 2.0 * bc + br);
  return vec2(mc, clamp(length(vec2(gx, gy)), 0.0, 1.0));
}

/* False-colour ramp across uColors[0..uColorCount-1], evenly spaced stops. */
vec3 ramp(float d){
  int n = max(uColorCount, 1);
  if (n == 1) return uColors[0];
  float x = clamp(d, 0.0, 1.0) * float(n - 1);
  if (uSmooth == 0) {
    int band = int(min(floor(clamp(d, 0.0, 0.9999) * float(n)), float(n - 1)));
    vec3 c = uColors[0];
    for (int k = 0; k < ${MAX_COLORS}; k++) if (k == band) c = uColors[k];
    return c;
  }
  int i0 = int(min(floor(x), float(n - 2)));
  float f = smoothstep(0.0, 1.0, x - float(i0));
  vec3 a = uColors[0], b = uColors[1];
  for (int k = 0; k < ${MAX_COLORS} - 1; k++) {
    if (k == i0) { a = uColors[k]; b = uColors[k + 1]; }
  }
  return mix(a, b, f);
}

vec3 inkColor(float density, float fluid, float swirl){
  if (uColorMode == 2) {
    // solid: monochrome ink with a slight tonal variation from the fluid field
    return clamp(uColors[0] + (fluid - 0.5) * 0.14 + swirl * 0.03, 0.0, 1.0);
  }
  if (uColorMode == 1) {
    float t = clamp(density, 0.0, 1.0);
    if (uSmooth == 0) t = floor(t * 4.0 + 0.5) / 4.0;
    return mix(uColors[0], uColors[1], t);
  }
  return ramp(density);
}

void main(){
  vec2 uv = gl_FragCoord.xy / uResolution;          // GL space, y up
  float aspect = uResolution.x / uResolution.y;
  vec2 aspectUV = (uv - 0.5) * vec2(aspect, 1.0) + 0.5;  // isotropic space
  float P = clamp(uProgress, 0.0, 1.0);

  // Viscosity: high viscosity damps the fractal front and softens the feather.
  float visc = clamp(uViscosity, 0.0, 1.0);
  float turb = uTurbulence * mix(1.0, 0.55, visc);

  /* ---- two-stage domain warp (Inigo Quilez) ---- */
  vec2 p = aspectUV * uScale + vec2(0.0, P * 0.55);
  vec2 q = vec2(fbm(p + vec2(0.0, 0.0)), fbm(p + vec2(5.2, 1.3)));
  vec2 r = vec2(fbm(p + uWarpStrength * q + vec2(1.7, 9.2)),
                fbm(p + uWarpStrength * q + vec2(8.3, 2.8)));
  float fluidField = fbm(p + uWarpStrength * r);
  float swirl = length(r) - 0.75;

  /* ---- signed distance of this pixel to the ink front (<0 = inside) ---- */
  float signedDist;
  float pad = 0.08 + 0.22 * turb + 0.06 * uEdgeDetail; // margin so P=1 covers the frame
  if (uMode == 0) {
    // BLOOM: radial growth from uOrigin with low-frequency lobes and turbulence.
    vec2 o = (uv - uOrigin) * vec2(aspect, 1.0);
    float d = length(o);
    float angle = atan(o.y, o.x);
    float grow = smoothstep(0.0, 0.25, d);   // perturbations grow with the blob
    d += sin(angle * 3.0 + uSeed) * 0.04 * grow;
    d += sin(angle * 5.0 - uSeed * 1.7) * 0.02 * grow;
    d += (fluidField - 0.5) * turb * 0.42 * grow;
    vec2 oc = uOrigin * vec2(aspect, 1.0);
    float maxR = 0.0;
    maxR = max(maxR, length(oc));
    maxR = max(maxR, length(oc - vec2(aspect, 0.0)));
    maxR = max(maxR, length(oc - vec2(0.0, 1.0)));
    maxR = max(maxR, length(oc - vec2(aspect, 1.0)));
    float front = mix(-0.03, (maxR + pad) * uSpread, P);
    signedDist = d - front;
  } else if (uMode == 1) {
    // DIRECTION: turbulent wave advancing along uDir with stretched FBM plumes.
    vec2 c = (uv - 0.5) * vec2(aspect, 1.0);
    float ext = 0.5 * (abs(uDir.x) * aspect + abs(uDir.y));
    float along = dot(c, uDir) + ext;                    // 0 at the entry edge
    vec2 perpV = vec2(-uDir.y, uDir.x);
    float across = dot(c, perpV);
    float plume = fbm(vec2(across * uScale * 1.6, along * uScale * 0.55 - P * 0.4) + vec2(3.1, 7.7));
    float f = along - (plume - 0.5) * turb * 0.55 - (fluidField - 0.5) * turb * 0.22;
    float front = mix(-pad, (2.0 * ext + pad) * uSpread, P);
    signedDist = f - front;
  } else {
    // PATH: calligraphic stroke along the arc-length-parametrised curve.
    float head = P * 1.6;                          // drawing head (s units)
    float swell = pow(smoothstep(0.45, 1.0, P), 2.0) * (length(vec2(aspect, 1.0)) * 0.75 + pad);
    float best = 1e5;
    float bestAge = 0.0;
    vec2 c = uv * vec2(aspect, 1.0);
    for (int i = 0; i < ${MAX_PATH} - 1; i++) {
      if (i >= uPathCount - 1) break;
      float s0 = uPathS[i];
      if (s0 > head) break;
      float s1 = uPathS[i + 1];
      vec2 a = uPath[i] * vec2(aspect, 1.0);
      vec2 b = uPath[i + 1] * vec2(aspect, 1.0);
      // clip the last segment at the drawing head
      float segT = (s1 > s0) ? clamp((head - s0) / (s1 - s0), 0.0, 1.0) : 1.0;
      b = mix(a, b, segT);
      vec2 ab = b - a;
      float t = clamp(dot(c - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
      float dist = length(c - (a + ab * t));
      float s = mix(s0, mix(s0, s1, segT), t);
      float age = max(head - s, 0.0);
      // the tip is born thin like a brush, then swells laterally with age
      float radius = 0.004 + 0.012 * smoothstep(0.0, 0.08, age) + pow(age, 1.25) * 0.32 + swell;
      float v = dist - radius;
      if (v < best) { best = v; bestAge = age; }
    }
    float ageTurb = 0.025 + 0.16 * min(bestAge, 1.0) + 0.1 * swell;
    signedDist = best + (fluidField - 0.5) * turb * ageTurb;
  }

  /* ---- video texture drives the threshold (matte / transition) ---- */
  vec4 texA = vec4(0.0), texB = vec4(0.0);
  if (uHasA == 1) texA = texture(uTexA, coverUV(uv, uTexSizeA));
  if (uHasB == 1) texB = texture(uTexB, coverUV(uv, uTexSizeB));
  if (uOutput > 0 && uTextureStrength > 0.0) {
    vec2 ls = vec2(0.5, 0.0);
    if (uOutput == 1 && uHasA == 1) ls = lumaSobel(uTexA, uTexSizeA, uv);
    if (uOutput == 2 && uHasB == 1) ls = lumaSobel(uTexB, uTexSizeB, uv);
    // fade the influence in and out so P=0 is empty and P=1 is full coverage
    float env = smoothstep(0.0, 0.12, P) * (1.0 - smoothstep(0.82, 1.0, P));
    float k = uTextureStrength / 100.0;
    float threshold = (ls.x - 0.5) * k * 0.28 + ls.y * k * 0.12;
    signedDist -= threshold * env;
  }

  /* ---- capillary edge detail: high-frequency FBM only near the front ---- */
  float band = max(uFeatherBand, 1e-3);
  float nearFront = 1.0 - smoothstep(0.0, band, abs(signedDist));
  if (nearFront > 0.0 && uEdgeDetail > 0.0) {
    float hf = fbm(aspectUV * uScale * 6.5 + r * 1.5 + vec2(P * 0.9, 0.0));
    // biased outward so filaments run ahead of the body of the stain
    signedDist += (0.42 - hf) * uEdgeDetail * 0.09 * nearFront * mix(1.0, 0.35, visc);
  }

  // anti-aliased coverage; viscosity widens the feather
  float feather = 1.5 / uResolution.y + visc * 0.012;
  float alphaMask = 1.0 - smoothstep(-feather, feather, signedDist);
  if (P <= 0.0) alphaMask = 0.0;

  /* ---- colour ---- */
  float density = clamp(-signedDist / max(uRampWidth, 1e-3) + swirl * 0.28 * smoothstep(0.0, 0.08, -signedDist), 0.0, 1.0);
  vec3 ink = inkColor(density, fluidField, swirl);
  if (uColorMode == 0) ink *= 0.9 + 0.2 * fluidField;   // subtle internal shading

  vec3 bgPm = uBg.rgb * uBg.a;   // premultiplied background
  vec4 outc;
  if (uOutput == 0) {
    outc = vec4(ink * alphaMask + bgPm * (1.0 - alphaMask), alphaMask + uBg.a * (1.0 - alphaMask));
  } else {
    vec4 under = (uOutput == 1) ? vec4(bgPm, uBg.a) : vec4(texA.rgb, uHasA == 1 ? 1.0 : 0.0);
    vec4 over  = (uOutput == 1) ? vec4(texA.rgb, uHasA == 1 ? 1.0 : 0.0) : vec4(texB.rgb, uHasB == 1 ? 1.0 : 0.0);
    outc = over * alphaMask + under * (1.0 - alphaMask);
    // fine halo of the ink ramp right where the video is revealed
    float fw = max(uFringeWidth, 1e-3);
    float ring = (1.0 - smoothstep(0.0, fw, abs(signedDist))) * step(0.0001, P) * (1.0 - step(0.9999, P));
    vec3 fringeCol = inkColor(clamp(-signedDist / fw * 0.5 + 0.1, 0.0, 1.0), fluidField, swirl);
    float fa = clamp(ring * uFringe * 1.6, 0.0, 1.0);
    outc = vec4(fringeCol * fa, fa) + outc * (1.0 - fa);
  }
  fragColor = outc;
}
`;

  /* ------------------------------------------------------------------ */
  /* Parameter parsing                                                   */
  /* ------------------------------------------------------------------ */

  function hexToRgba(hex) {
    if (!hex || String(hex).trim().toLowerCase() === "transparent") return [0, 0, 0, 0];
    var h = String(hex).trim().replace("#", "");
    if (h.length === 3 || h.length === 4) h = h.split("").map(function (c) { return c + c; }).join("");
    var n = parseInt(h.slice(0, 6), 16);
    if (!isFinite(n)) return [0, 0, 0, 1];
    var a = h.length >= 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, a];
  }

  function parsePair(v, fallback) {
    if (Array.isArray(v)) return [+v[0], +v[1]];
    if (typeof v !== "string") return fallback;
    var m = v.split(/[ ,]+/).map(Number);
    return m.length >= 2 && isFinite(m[0]) && isFinite(m[1]) ? [m[0], m[1]] : fallback;
  }

  function dirVector(direction) {
    var named = { up: 90, down: 270, right: 0, left: 180 };
    var deg = named[String(direction).trim().toLowerCase()];
    if (deg === undefined) deg = parseFloat(direction);
    if (!isFinite(deg)) deg = 90;
    // Angles are measured counter-clockwise from +x in screen terms ("up" = 90°),
    // which is the same orientation as GL space (y up).
    var rad = (deg * Math.PI) / 180;
    return [Math.cos(rad), Math.sin(rad)];
  }

  /* Default "Mask path" preset: a curve that loops once before exiting. */
  var DEFAULT_PATH = [
    [0.06, 0.82], [0.22, 0.62], [0.42, 0.48], [0.62, 0.40], [0.74, 0.52],
    [0.66, 0.70], [0.50, 0.64], [0.52, 0.40], [0.70, 0.24], [0.94, 0.16],
  ];

  function parsePathPoints(v) {
    if (!v) return DEFAULT_PATH;
    if (Array.isArray(v)) return v.map(function (pt) { return [+pt[0], +pt[1]]; });
    var s = String(v).trim();
    if (/[a-df-z]/i.test(s)) return samplePathD(s);
    var pts = s.split(";").map(function (pair) { return parsePair(pair.trim(), null); })
      .filter(function (pt) { return pt && isFinite(pt[0]) && isFinite(pt[1]); });
    return pts.length >= 2 ? pts : DEFAULT_PATH;
  }

  /* SVG path "d" in normalized 0..1 coordinates, sampled with the browser's own geometry. */
  function samplePathD(d) {
    var el = document.createElementNS("http://www.w3.org/2000/svg", "path");
    el.setAttribute("d", d);
    var len = el.getTotalLength ? el.getTotalLength() : 0;
    if (!(len > 0)) return DEFAULT_PATH;
    var pts = [];
    for (var i = 0; i < MAX_PATH; i++) {
      var pt = el.getPointAtLength((len * i) / (MAX_PATH - 1));
      pts.push([pt.x, pt.y]);
    }
    return pts;
  }

  /* Catmull-Rom through the control points, resampled to MAX_PATH points with
     cumulative arc length normalised to s in [0,1]. Input y is screen-down. */
  function buildPath(points) {
    var dense = [];
    var n = points.length;
    var steps = 48;
    for (var i = 0; i < n - 1; i++) {
      var p0 = points[Math.max(i - 1, 0)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(i + 2, n - 1)];
      for (var k = 0; k < steps; k++) {
        var t = k / steps, t2 = t * t, t3 = t2 * t;
        dense.push([0, 1].map(function (j) {
          return 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
        }));
      }
    }
    dense.push(points[n - 1].slice());
    var cum = [0];
    for (var a = 1; a < dense.length; a++) {
      cum.push(cum[a - 1] + Math.hypot(dense[a][0] - dense[a - 1][0], dense[a][1] - dense[a - 1][1]));
    }
    var total = cum[cum.length - 1] || 1;
    var out = new Float32Array(MAX_PATH * 2), sArr = new Float32Array(MAX_PATH);
    var j = 0;
    for (var m = 0; m < MAX_PATH; m++) {
      var target = (total * m) / (MAX_PATH - 1);
      while (j < cum.length - 2 && cum[j + 1] < target) j++;
      var seg = cum[j + 1] - cum[j] || 1;
      var f = Math.min(Math.max((target - cum[j]) / seg, 0), 1);
      out[m * 2] = dense[j][0] + (dense[j + 1][0] - dense[j][0]) * f;
      out[m * 2 + 1] = 1 - (dense[j][1] + (dense[j + 1][1] - dense[j][1]) * f); // to GL y-up
      sArr[m] = target / total;
    }
    return { points: out, s: sArr, count: MAX_PATH };
  }

  /* data-* attribute name -> param key and type. */
  var ATTRS = {
    mode: ["mode", "s"], direction: ["direction", "s"], path: ["path", "s"],
    origin: ["origin", "pair"], originX: ["originX", "n"], originY: ["originY", "n"],
    output: ["output", "s"], colorMode: ["colorMode", "s"], colors: ["colors", "list"],
    colorStart: ["colorStart", "s"], colorEnd: ["colorEnd", "s"], inkColor: ["inkColor", "s"],
    useGradientColors: ["useGradientColors", "b"], bgColor: ["bgColor", "s"],
    videoSrc: ["videoSrc", "s"], videoNext: ["videoNext", "s"], videoOffset: ["videoOffset", "n"],
    textureStrength: ["textureStrength", "n"], fringe: ["fringe", "n"], fringeWidth: ["fringeWidth", "n"],
    turbulence: ["turbulence", "n"], warpStrength: ["warpStrength", "n"], scale: ["scale", "n"],
    edgeDetail: ["edgeDetail", "n"], featherBand: ["featherBand", "n"], spread: ["spread", "n"],
    viscosity: ["viscosity", "n"], rampWidth: ["rampWidth", "n"], curve: ["curve", "s"],
    duration: ["duration", "n"], seed: ["seed", "n"],
  };

  function coerce(type, raw) {
    if (raw === undefined || raw === null || raw === "") return undefined;
    if (type === "n") { var n = parseFloat(raw); return isFinite(n) ? n : undefined; }
    if (type === "b") return raw === true || String(raw).toLowerCase() === "true" || raw === "1";
    if (type === "list") return Array.isArray(raw) ? raw : String(raw).split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    if (type === "pair") return parsePair(raw, undefined);
    return String(raw);
  }

  /* Reads a param set from an element's dataset (data-color-mode -> colorMode, ...)
     and layers plain-object overrides on top. data-duration on a HyperFrames host
     is its slot length, so the ink duration is read from data-ink-duration first. */
  function parseConfig(el, overrides) {
    var out = {};
    var ds = (el && el.dataset) || {};
    Object.keys(ATTRS).forEach(function (key) {
      var spec = ATTRS[key];
      var v = coerce(spec[1], ds[key]);
      if (v !== undefined) out[spec[0]] = v;
    });
    // data-video-next is the documented name; data-video-src-next is accepted too.
    if (ds.videoSrcNext && !out.videoNext) out.videoNext = ds.videoSrcNext;
    if (ds.inkDuration) out.duration = parseFloat(ds.inkDuration);
    if (overrides) {
      Object.keys(overrides).forEach(function (k) {
        var spec = ATTRS[k];
        var v = spec ? coerce(spec[1], overrides[k]) : overrides[k];
        if (v !== undefined) out[spec ? spec[0] : k] = v;
      });
    }
    if (out.originX !== undefined || out.originY !== undefined) {
      var o = out.origin || DEFAULTS.origin;
      out.origin = [out.originX !== undefined ? out.originX : o[0], out.originY !== undefined ? out.originY : o[1]];
    }
    delete out.originX; delete out.originY;
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* WebGL                                                               */
  /* ------------------------------------------------------------------ */

  function compile(gl, type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      var log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error("HyperBloom shader compile error: " + log);
    }
    return sh;
  }

  function makeTexture(gl) {
    var t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    return t;
  }

  var UNIFORMS = [
    "uResolution", "uProgress", "uSeed", "uMode", "uDir", "uOrigin", "uPath", "uPathS", "uPathCount",
    "uTurbulence", "uWarpStrength", "uScale", "uEdgeDetail", "uFeatherBand", "uSpread", "uViscosity",
    "uRampWidth", "uColors", "uColorCount", "uColorMode", "uSmooth", "uBg", "uOutput", "uTexA", "uTexB",
    "uHasA", "uHasB", "uTexSizeA", "uTexSizeB", "uTextureStrength", "uFringe", "uFringeWidth",
  ];

  function createInstance(canvas, params) {
    var gl = canvas.getContext("webgl2", {
      premultipliedAlpha: true,
      alpha: true,
      antialias: false,
      // keeps the last frame readable for frame capture / screenshots
      preserveDrawingBuffer: true,
    });
    if (!gl) throw new Error("HyperBloom: WebGL2 is not available");
    var prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(prog, 0, "aPos");
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error("HyperBloom program link error: " + gl.getProgramInfoLog(prog));
    }
    var vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    // one oversized triangle covers the viewport
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    var loc = {};
    UNIFORMS.forEach(function (u) {
      loc[u] = gl.getUniformLocation(prog, u) || gl.getUniformLocation(prog, u + "[0]");
    });

    var inst = {
      canvas: canvas, gl: gl, program: prog, vao: vao, loc: loc,
      texA: makeTexture(gl), texB: makeTexture(gl),
      params: {}, path: null, ownedVideos: [],
      lastProgress: 0, lastTime: 0,
    };
    updateParams(inst, Object.assign({}, DEFAULTS, params || {}));
    return inst;
  }

  /* Creates an engine-owned hidden <video> for standalone use (outside HyperFrames). */
  function ownedVideo(inst, src) {
    var v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.src = src;
    v.style.cssText = "position:absolute;width:1px;height:1px;opacity:0;pointer-events:none";
    (inst.canvas.parentNode || document.body).appendChild(v);
    v.__hbOwned = true;
    inst.ownedVideos.push(v);
    return v;
  }

  function updateParams(inst, params) {
    var p = Object.assign(inst.params, params || {});
    inst.path = buildPath(parsePathPoints(p.path));
    if (!p.videoA && p.videoSrc && typeof p.videoSrc === "string") p.videoA = ownedVideo(inst, p.videoSrc);
    if (!p.videoB && p.videoNext && typeof p.videoNext === "string") p.videoB = ownedVideo(inst, p.videoNext);
    return inst;
  }

  /* Standalone-only: seek an engine-owned video to its deterministic time and
     resolve after "seeked" (or a safety timeout). */
  function syncOwnedVideo(video, timelineTime, offset) {
    if (!video || !video.__hbOwned) return Promise.resolve();
    var dur = video.duration;
    if (!(dur > 0)) {
      return new Promise(function (res) {
        var done = function () { video.removeEventListener("loadedmetadata", done); res(); };
        video.addEventListener("loadedmetadata", done);
        setTimeout(done, 3000); // safety timeout while metadata loads, not a render clock
      }).then(function () { return video.duration > 0 ? syncOwnedVideo(video, timelineTime, offset) : null; });
    }
    var target = (((offset || 0) + timelineTime) % dur + dur) % dur;
    if (Math.abs(video.currentTime - target) <= 0.001 && video.readyState >= 2) return Promise.resolve();
    return new Promise(function (res) {
      var finish = function () { video.removeEventListener("seeked", finish); res(); };
      video.addEventListener("seeked", finish);
      setTimeout(finish, 1500); // safety timeout
      video.currentTime = target;
    });
  }

  function uploadVideo(gl, tex, unit, video) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (!video) return null;
    // The HyperFrames runtime patches texImage2D to substitute the exact render
    // frame for a <video>; outside rendering the element itself must have data.
    var renderFrame = video.nextElementSibling;
    var hasRenderFrame = renderFrame && renderFrame.classList && renderFrame.classList.contains("__render_frame__") && renderFrame.complete && renderFrame.naturalWidth > 0;
    if (!hasRenderFrame && video.readyState < 2) return null;
    try {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    } catch (e) {
      return null;
    }
    var w = video.videoWidth || (hasRenderFrame && renderFrame.naturalWidth) || 16;
    var h = video.videoHeight || (hasRenderFrame && renderFrame.naturalHeight) || 9;
    return [w, h];
  }

  /* Synchronous draw: uses whatever frame the video elements hold right now. */
  function draw(inst, progress) {
    var gl = inst.gl, p = inst.params, L = inst.loc;
    var w = inst.canvas.width, h = inst.canvas.height;
    gl.viewport(0, 0, w, h);
    gl.useProgram(inst.program);
    gl.bindVertexArray(inst.vao);

    var output = { simulation: 0, matte: 1, transition: 2 }[p.output] || 0;
    var needA = output >= 1, needB = output === 2;
    var sizeA = needA ? uploadVideo(gl, inst.texA, 0, p.videoA) : null;
    var sizeB = needB ? uploadVideo(gl, inst.texB, 1, p.videoB) : null;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, inst.texA);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, inst.texB);

    var colors = (p.colorMode === "solid") ? [p.inkColor]
      : (p.colorMode === "gradient") ? [p.colorStart || p.colors[0], p.colorEnd || p.colors[1] || p.colors[0]]
      : p.colors;
    colors = (colors && colors.length ? colors : DEFAULTS.colors).slice(0, MAX_COLORS);
    var cArr = new Float32Array(MAX_COLORS * 3);
    colors.forEach(function (c, i) { var rgba = hexToRgba(c); cArr.set(rgba.slice(0, 3), i * 3); });

    var origin = parsePair(p.origin, DEFAULTS.origin);
    var dir = dirVector(p.direction);

    gl.uniform2f(L.uResolution, w, h);
    gl.uniform1f(L.uProgress, progress);
    gl.uniform1f(L.uSeed, (Number(p.seed) % 1000) * 0.0137 + 0.5);
    gl.uniform1i(L.uMode, { bloom: 0, direction: 1, path: 2 }[p.mode] || 0);
    gl.uniform2f(L.uDir, dir[0], dir[1]);
    gl.uniform2f(L.uOrigin, origin[0], 1 - origin[1]);
    gl.uniform2fv(L.uPath, inst.path.points);
    gl.uniform1fv(L.uPathS, inst.path.s);
    gl.uniform1i(L.uPathCount, inst.path.count);
    gl.uniform1f(L.uTurbulence, p.turbulence);
    gl.uniform1f(L.uWarpStrength, p.warpStrength);
    gl.uniform1f(L.uScale, p.scale);
    gl.uniform1f(L.uEdgeDetail, p.edgeDetail);
    gl.uniform1f(L.uFeatherBand, p.featherBand);
    gl.uniform1f(L.uSpread, p.spread);
    gl.uniform1f(L.uViscosity, p.viscosity);
    gl.uniform1f(L.uRampWidth, p.rampWidth);
    gl.uniform3fv(L.uColors, cArr);
    gl.uniform1i(L.uColorCount, colors.length);
    gl.uniform1i(L.uColorMode, { multi: 0, gradient: 1, solid: 2 }[p.colorMode] || 0);
    gl.uniform1i(L.uSmooth, p.useGradientColors === false ? 0 : 1);
    gl.uniform4fv(L.uBg, hexToRgba(p.bgColor));
    gl.uniform1i(L.uOutput, output);
    gl.uniform1i(L.uTexA, 0);
    gl.uniform1i(L.uTexB, 1);
    gl.uniform1i(L.uHasA, sizeA ? 1 : 0);
    gl.uniform1i(L.uHasB, sizeB ? 1 : 0);
    gl.uniform2f(L.uTexSizeA, sizeA ? sizeA[0] : 16, sizeA ? sizeA[1] : 9);
    gl.uniform2f(L.uTexSizeB, sizeB ? sizeB[0] : 16, sizeB ? sizeB[1] : 9);
    gl.uniform1f(L.uTextureStrength, p.textureStrength);
    gl.uniform1f(L.uFringe, p.fringe);
    gl.uniform1f(L.uFringeWidth, p.fringeWidth);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
    inst.lastProgress = progress;
  }

  /* Draws the frame for eased progress `progress` at local timeline time `time`.
     Engine-owned videos are seeked first; runtime-owned videos are used as-is. */
  function renderAtProgress(inst, progress, time) {
    var p = inst.params;
    inst.lastTime = time || 0;
    var waits = [p.videoA, p.videoB].filter(function (v) { return v && v.__hbOwned; })
      .map(function (v) { return syncOwnedVideo(v, inst.lastTime, p.videoOffset); });
    if (!waits.length) { draw(inst, progress); return Promise.resolve(); }
    var token = (inst.token = (inst.token || 0) + 1);
    return Promise.all(waits).then(function () {
      if (token === inst.token) draw(inst, progress); // a newer seek supersedes this one
    });
  }

  window.HyperBloom = {
    DEFAULTS: DEFAULTS,
    createInstance: createInstance,
    updateParams: updateParams,
    renderAtProgress: renderAtProgress,
    draw: draw,
    parseConfig: parseConfig,
    _internals: { buildPath: buildPath, parsePathPoints: parsePathPoints, dirVector: dirVector, hexToRgba: hexToRgba },
  };
})();
