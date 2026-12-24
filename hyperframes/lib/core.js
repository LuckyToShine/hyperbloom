// Hyperbloom core: seeded noise, colour, easing, geometry and the preset registry.
// Classic script (file:// blocks modules). Loads in node too: nothing here touches the DOM until
// a preset is created.
(function (g) {
  var FX = (g.HyperbloomFX = g.HyperbloomFX || {});
  // Two mounts load this file twice, so shared state survives a second run.
  FX.presets = FX.presets || {};
  var shared = (FX._shared = FX._shared || { styles: new WeakMap(), ids: 0 });

  var TAU = Math.PI * 2;
  var HIDDEN = "inset(100%)";

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // ---- seeded variation -------------------------------------------------------------------

  function mulberry32(seed) {
    var a = seed | 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // One float in 0..1 per lattice cell.
  function hash(seed, x, y, z) {
    var h = Math.imul(seed + 1013, 374761393);
    h = Math.imul(h ^ (x | 0), 668265263);
    h = Math.imul(h ^ (h >>> 15) ^ (y | 0), 2246822519);
    h = Math.imul(h ^ (h >>> 13) ^ (z | 0), 3266489917);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function fade(t) {
    return t * t * (3 - 2 * t);
  }

  // Smooth value noise in -1..1. Leave y and z out for the 1D form.
  function noise(seed, x, y, z) {
    y = y || 0;
    z = z || 0;
    var ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    var fx = fade(x - ix), fy = fade(y - iy), fz = fade(z - iz);
    function row(j, k) {
      return lerp(hash(seed, ix, iy + j, iz + k), hash(seed, ix + 1, iy + j, iz + k), fx);
    }
    var near = lerp(row(0, 0), row(1, 0), fy);
    var far = lerp(row(0, 1), row(1, 1), fy);
    return lerp(near, far, fz) * 2 - 1;
  }

  // Fractal noise sampled on a circle, so it is periodic in the angle and a blob closes without a
  // seam. z moves through the noise as the blob grows. Result stays inside -1..1.
  function angleNoise(seed, angle, frequency, z, octaves) {
    var sum = 0, weight = 1, total = 0, f = frequency;
    for (var o = 0; o < octaves; o++) {
      sum += weight * noise(seed + o * 101, Math.cos(angle) * f, Math.sin(angle) * f, z);
      total += weight;
      weight *= 0.5;
      f *= 2.1;
    }
    return sum / total;
  }

  // 7919 shares no factor with 10000, so every seam of a film gets its own seed.
  function seedForSeam(baseSeed, index) {
    return ((((baseSeed | 0) + (index | 0) * 7919) % 10000) + 10000) % 10000;
  }

  // ---- easing -----------------------------------------------------------------------------

  function ease(p, k) {
    p = clamp(p, 0, 1);
    return p < 0.5 ? 0.5 * Math.pow(2 * p, k) : 1 - 0.5 * Math.pow(2 * (1 - p), k);
  }
  // Envelope of the hard-cut presets: 0 at both ends, 1 at the cut, sharpened by Curve.
  function bell(p, k) {
    return Math.sin(Math.PI * ease(p, k || 1));
  }

  // The 60 fps frame a progress value falls in. Slots are written in rounded seconds, so p can sit a
  // hair below the frame it means.
  function frameAt(p, frames) {
    return Math.floor(p * frames + 0.05);
  }

  // ---- parameters -------------------------------------------------------------------------

  function presetInfo(id) {
    var found = FX.manifest.presets.filter(function (preset) {
      return preset.id === id;
    })[0];
    if (!found) throw new Error("Hyperbloom: unknown preset " + id);
    return found;
  }

  function defaults(id) {
    var out = {};
    presetInfo(id).params.forEach(function (param) {
      out[param.key] = param.default;
    });
    return out;
  }

  // Accepts typed values or the strings of data-* attributes. Anything unusable falls back.
  function typed(param, value) {
    if (value === undefined || value === null) return param.default;
    if (param.type === "bool") {
      return typeof value === "string" ? !/^(false|0|no|off)$/i.test(value.trim()) : !!value;
    }
    if (param.type === "color") {
      var hex = String(value).trim();
      if (/^#[0-9a-f]{3}$/i.test(hex)) hex = hex.replace(/[0-9a-f]/gi, "$&$&");
      return /^#[0-9a-f]{6}$/i.test(hex) ? hex : param.default;
    }
    if (param.type === "text" || param.type === "font") return String(value);
    var number = typeof value === "string" && !value.trim() ? NaN : Number(value);
    if (!isFinite(number)) return param.default;
    if (param.type === "angle" && (number < 0 || number > 360)) number = ((number % 360) + 360) % 360;
    if (param.type === "int") number = Math.round(number);
    return clamp(number, param.min, param.max);
  }

  function resolveParams(id, overrides) {
    var out = {};
    presetInfo(id).params.forEach(function (param) {
      out[param.key] = typed(param, overrides ? overrides[param.key] : undefined);
    });
    return out;
  }

  // ---- colour -----------------------------------------------------------------------------

  function rgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, t) {
    var x = rgb(a), y = rgb(b);
    return "rgb(" + x.map(function (v, i) {
      return Math.round(lerp(v, y[i], t));
    }).join(",") + ")";
  }
  function rgba(hex, alpha) {
    return "rgba(" + rgb(hex).join(",") + "," + alpha + ")";
  }
  // Edge colour at t in 0..1. The prismatic sweep returns to its start at t = 1.
  function edgeColor(params, t) {
    return params.prismatic
      ? "hsl(" + Math.round(t * 360) + ",96%,62%)"
      : mix(params.primaryColor, params.secondaryColor, t);
  }
  // closed: the gradient has to meet itself, as around a blob.
  function edgeStops(gradient, params, closed) {
    for (var i = 0; i <= 12; i++) {
      var t = i / 12;
      gradient.addColorStop(t, edgeColor(params, closed && !params.prismatic ? 1 - Math.abs(2 * t - 1) : t));
    }
    return gradient;
  }

  // ---- geometry (pure, px) ----------------------------------------------------------------

  // Frame axes for a direction: u runs along the travel, v across it, both from the frame centre.
  // U and V are the half extents that reach the farthest corners.
  function axes(degrees, width, height) {
    var c = Math.cos((degrees / 180) * Math.PI);
    var s = Math.sin((degrees / 180) * Math.PI);
    return {
      c: c,
      s: s,
      U: (Math.abs(c) * width + Math.abs(s) * height) / 2,
      V: (Math.abs(s) * width + Math.abs(c) * height) / 2,
      at: function (u, v) {
        return [width / 2 + u * c - v * s, height / 2 + u * s + v * c];
      },
    };
  }

  // A band of varying width centred on a closed outline, as its two sides.
  function ribbon(points, widthAt) {
    var n = points.length, left = [], right = [];
    for (var i = 0; i < n; i++) {
      var a = points[(i + n - 1) % n];
      var b = points[(i + 1) % n];
      var dx = b[0] - a[0], dy = b[1] - a[1];
      var half = widthAt(i) / 2 / (Math.hypot(dx, dy) || 1);
      left.push([points[i][0] + dy * half, points[i][1] - dx * half]);
      right.push([points[i][0] - dy * half, points[i][1] + dx * half]);
    }
    return { left: left, right: right };
  }

  function pathData(points) {
    return "M" + points.map(function (point) {
      return point[0].toFixed(1) + " " + point[1].toFixed(1);
    }).join("L") + "Z";
  }

  function trace(ctx, points) {
    points.forEach(function (point, i) {
      if (i) ctx.lineTo(point[0], point[1]);
      else ctx.moveTo(point[0], point[1]);
    });
    ctx.closePath();
  }

  // ---- DOM ----------------------------------------------------------------------------------

  // One scene is `to` of one seam and `from` of the next, and seams can be sought in any order.
  // Each instance only adds or removes its own value; the authored inline value returns when
  // nobody holds the property.
  function setStyle(owner, el, prop, value) {
    if (!el) return;
    var props = shared.styles.get(el);
    if (!props) shared.styles.set(el, (props = {}));
    var slot = props[prop] || (props[prop] = { base: el.style[prop], held: new Map() });
    if (value) slot.held.set(owner, value);
    else slot.held.delete(owner);
    var next = slot.base;
    slot.held.forEach(function (held) {
      next = held;
    });
    if (el.style[prop] !== next) el.style[prop] = next;
    if (!slot.held.size) delete props[prop];
  }

  function makeKit(stage) {
    var owner = {};
    var doc = stage.overlay.ownerDocument;
    var kit = {
      doc: doc,
      scale: stage.height / 1080,
      // Sets the whole look of a scene: what is not named is cleared.
      look: function (el, styles) {
        ["clipPath", "filter", "transform"].forEach(function (prop) {
          setStyle(owner, el, prop, (styles && styles[prop]) || "");
        });
      },
      // Hard cut at the midpoint: only the scene on screen gets the look.
      cut: function (p, styles) {
        kit.look(stage.from, p < 0.5 ? styles : null);
        kit.look(stage.to, p < 0.5 ? { clipPath: HIDDEN } : styles);
      },
      canvas: function () {
        var canvas = doc.createElement("canvas");
        canvas.width = stage.width;
        canvas.height = stage.height;
        canvas.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%";
        stage.overlay.appendChild(canvas);
        var ctx = canvas.getContext("2d");
        kit.wipe = function () {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.globalAlpha = 1;
          ctx.clearRect(0, 0, stage.width, stage.height);
        };
        return ctx;
      },
      wipe: function () {},
      // An SVG filter in frame px. Returns set(markup) -> the CSS value that applies it.
      filter: function () {
        var id = "hyperbloom-filter-" + ++shared.ids;
        var holder = doc.createElement("div");
        holder.innerHTML =
          '<svg width="0" height="0" aria-hidden="true" style="position:absolute"><filter id="' + id +
          '" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="0" y="0" width="' + stage.width +
          '" height="' + stage.height + '" color-interpolation-filters="sRGB"></filter></svg>';
        var svg = holder.firstChild;
        stage.overlay.appendChild(svg);
        return function (markup) {
          svg.firstChild.innerHTML = markup;
          return "url(#" + id + ")";
        };
      },
    };
    return kit;
  }

  // build(stage, params, kit) returns draw(p). A transition's draw only sees 0 < p < 1: both rest
  // states are handled here, so no preset can leave a trace on them.
  // front(params, width, height, p) is the pure geometry of the reveal presets.
  function register(id, build, front) {
    FX.presets[id] = {
      front: front,
      create: function (stage, overrides) {
        var kit = makeKit(stage);
        var isEffect = presetInfo(id).kind === "effect";
        var draw = build(stage, resolveParams(id, overrides), kit);
        return {
          render: function (p) {
            p = clamp(Number(p) || 0, 0, 1);
            if (isEffect || (p > 0 && p < 1)) return draw(p);
            kit.wipe();
            kit.look(stage.from, null);
            kit.look(stage.to, p ? null : { clipPath: HIDDEN });
          },
          destroy: function () {
            kit.look(stage.from, null);
            kit.look(stage.to, null);
            stage.overlay.textContent = "";
          },
        };
      },
    };
  }

  // The reveal presets: one front, used for both the matte on `to` and the paint over it, so the
  // two cannot drift apart. front() returns { area, bands, gradient(ctx) }.
  function registerReveal(id, front) {
    register(id, function (stage, params, kit) {
      var ctx = kit.canvas();
      return function (p) {
        var shape = front(params, stage.width, stage.height, p);
        kit.look(stage.from, null);
        kit.look(stage.to, { clipPath: 'path("' + pathData(shape.area) + '")' });
        kit.wipe();
        if (!params.edgeThickness) return;
        ctx.beginPath();
        shape.bands.forEach(function (band) {
          trace(ctx, band);
        });
        ctx.fillStyle = edgeStops(shape.gradient(ctx), params, shape.closed);
        ctx.fill();
      };
    }, front);
  }

  // GSAP calls a function-valued property on every render, also when the HyperFrames runtime seeks
  // with callbacks suppressed. An onUpdate would be skipped there.
  function attach(timeline, instance, start, duration) {
    var progress = 0;
    var clock = {
      p: function (value) {
        if (arguments.length) instance.render((progress = value));
        return progress;
      },
    };
    instance.render(0);
    timeline.fromTo(clock, { p: 0 }, { p: 1, duration: duration, ease: "none" }, start);
    return timeline;
  }

  // Shared body of compositions/<id>.html. Parameters: data-* on the host, then mount variables.
  // `from` and `to` are selectors in the parent document and may be left out.
  function mountBlock(id, root, timeline, hyperframes) {
    var info = presetInfo(id);
    // The runtime renames data-composition-src to data-composition-file once loaded.
    var host = root.closest("[data-composition-src],[data-composition-file]") || root;
    var variables = (hyperframes && hyperframes.getVariables && hyperframes.getVariables()) || {};
    var given = Object.assign({}, host.dataset, variables);
    function find(selector) {
      if (!selector) return null;
      // ownerDocument is the real page; the block's own `document` is scoped to its root.
      var el = root.ownerDocument.querySelector(selector);
      if (!el) console.error("Hyperbloom " + id + ": no element matches " + selector);
      return el;
    }
    var slot = parseFloat(given.duration || given.hfAuthoredDuration) || info.defaultFrames60fps / 60;
    // A transition fills its slot. The text effect plays, then holds the clean text.
    var length = info.kind === "effect"
      ? Math.min(slot, parseFloat(given.length) || info.defaultFrames60fps / 60)
      : slot;
    var instance = FX.presets[id].create({
      width: parseInt(given.width, 10) || 1920,
      height: parseInt(given.height, 10) || 1080,
      frames: Math.max(1, Math.round(length * 60)),
      from: find(given.from),
      to: find(given.to),
      overlay: root,
    }, given);
    return attach(timeline, instance, 0, length);
  }

  Object.assign(FX, {
    TAU: TAU, clamp: clamp, lerp: lerp,
    mulberry32: mulberry32, hash: hash, noise: noise, angleNoise: angleNoise, seedForSeam: seedForSeam,
    ease: ease, bell: bell, frameAt: frameAt,
    defaults: defaults, resolveParams: resolveParams,
    mix: mix, rgba: rgba, edgeColor: edgeColor, edgeStops: edgeStops,
    axes: axes, ribbon: ribbon, trace: trace,
    register: register, registerReveal: registerReveal,
    attach: attach, mountBlock: mountBlock,
  });
})(typeof globalThis !== "undefined" ? globalThis : window);
