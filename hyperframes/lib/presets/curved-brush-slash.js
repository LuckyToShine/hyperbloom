// Curved Brush Slash: a bowed front of dry-brush bristles sweeps along Direction.
(function (FX) {
  FX.registerReveal("curved-brush-slash", function (o, width, height, p) {
    var k = height / 1080;
    var q = FX.ease(p, o.curve);
    var axis = FX.axes(o.direction, width, height);
    var edge = o.edgeThickness * k;
    var streak = 260 * k * o.bristle;
    var rng = FX.mulberry32(o.seed);
    function bow(v) {
      return 0.8 * axis.V * o.curvature * (1 - Math.pow(v / axis.V, 2));
    }

    // One bristle is a strip across the front with its own reach and its own load of paint.
    // Blunt ends rather than spikes: that is what makes it read as a brush and not as a tear.
    var tips = [], tails = [], strays = [];
    var low = 0, high = 0, longest = 0;
    for (var v = -axis.V - 12 * k; v < axis.V + 12 * k; ) {
      var size = (3 + 9 * rng() * rng()) * k;
      var clump = FX.noise(o.seed + 1, v / (110 * k)) + 0.5 * FX.noise(o.seed + 2, v / (32 * k));
      var reach = streak * (0.3 * clump + 0.5 * Math.pow(rng(), 6) + 0.05 * rng());
      var load = edge * (0.9 + 0.5 * rng() + 11 * o.bristle * Math.pow(rng(), 4));
      var bevel = Math.min(size * 0.3, 2 * k);
      // The bow is followed inside the strip as well, or a smooth brush would show stairs.
      tips.push([reach + bow(v), v], [reach + bow(v + size) - bevel, v + size]);
      tails.push([reach + bow(v) - load, v], [reach + bow(v + size) - load, v + size]);
      // Some bristles leave a thin dry line further back in the fresh picture.
      if (edge && rng() < 0.5 * o.bristle) {
        var gap = load + streak * 0.5 * rng(), length = streak * (0.3 + 1.1 * rng()), thin = (1 + 2 * rng()) * k;
        strays.push([reach + bow(v) - gap, v, length, thin]);
        longest = Math.max(longest, gap + length);
      }
      low = Math.min(low, reach + bow(v), reach + bow(v + size) - bevel);
      high = Math.max(high, reach + bow(v), reach + bow(v + size));
      longest = Math.max(longest, load);
      v += size;
    }
    // Starts with its longest bristle outside the frame, ends with its last paint past it.
    var base = FX.lerp(-axis.U - high - 4, axis.U - low + longest + 4, q);
    function place(point) {
      return axis.at(base + point[0], point[1]);
    }
    var front = tips.map(place);
    var start = Math.min(base + low - longest, -axis.U) - 8;
    return {
      area: front.concat([axis.at(start, v), axis.at(start, -v)]),
      bands: edge
        ? [front.concat(tails.map(place).reverse())].concat(strays.map(function (s) {
            return [[s[0], s[1]], [s[0] - s[2] * 0.2, s[1] + s[3]], [s[0] - s[2], s[1] + s[3] / 2], [s[0] - s[2] * 0.2, s[1]]].map(place);
          }))
        : [],
      gradient: function (ctx) {
        var a = axis.at(0, -axis.V), b = axis.at(0, axis.V);
        return ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
      },
    };
  });
})(globalThis.HyperbloomFX);
