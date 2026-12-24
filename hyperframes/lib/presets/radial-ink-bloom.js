// Radial Ink Bloom: B shows inside an organic blob that grows from the origin.
(function (FX) {
  var POINTS = 540;

  FX.registerReveal("radial-ink-bloom", function (o, width, height, p) {
    var q = FX.ease(p, o.curve);
    var edge = (o.edgeThickness * height) / 1080;
    var cx = o.originX * width, cy = o.originY * height;
    var turn = (o.direction / 360) * FX.TAU;
    var reach = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy)) + edge + 8;
    var swing = 0.8 * o.roughness;
    var angleAt = function (i) {
      return (i / POINTS) * FX.TAU;
    };
    var dent = function (i, grown) {
      return 1 + swing * FX.angleNoise(o.seed, angleAt(i) - turn, 1.3, grown * 1.4, 3);
    };
    // Scaled by the deepest dent of the finished blob, so q = 1 just covers the farthest corner.
    var deepest = Infinity;
    for (var j = 0; j < POINTS; j++) deepest = Math.min(deepest, dent(j, 1));
    var area = [];
    for (var i = 0; i < POINTS; i++) {
      var r = (q * reach * dent(i, q)) / deepest;
      area.push([cx + r * Math.cos(angleAt(i)), cy + r * Math.sin(angleAt(i))]);
    }
    var band = FX.ribbon(area, function (i) {
      return edge * (1 + 1.1 * FX.angleNoise(o.seed + 7, angleAt(i) - turn, 2.2, q * 2, 2));
    });
    return {
      area: area,
      closed: true,
      bands: [band.left, band.right.reverse()],
      gradient: function (ctx) {
        return ctx.createConicGradient(turn, cx, cy);
      },
    };
  });
})(globalThis.HyperbloomFX);
