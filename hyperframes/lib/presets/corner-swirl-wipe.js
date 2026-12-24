// Corner Swirl Wipe: a bloom out of a corner whose arms lead the front and curl with the radius.
(function (FX) {
  var POINTS = 1440;
  var ARMS = 7;

  FX.registerReveal("corner-swirl-wipe", function (o, width, height, p) {
    var q = FX.ease(p, o.curve);
    var edge = (o.edgeThickness * height) / 1080;
    var turn = (o.direction / 360) * FX.TAU;
    // The corner the direction points away from. The epsilon settles exact right angles.
    var cx = Math.cos(turn) > -1e-9 ? 0 : width;
    var cy = Math.sin(turn) > -1e-9 ? 0 : height;
    var reach = Math.hypot(width, height) * 1.02 + edge;
    var swing = 0.35 * o.roughness;
    var lead = 0.55 * Math.min(1, o.swirl) * 4 * q * (1 - q);
    var area = [];
    for (var i = 0; i < POINTS; i++) {
      var angle = (i / POINTS) * FX.TAU;
      var n = FX.angleNoise(o.seed, angle, 2.4, q * 1.2, 4);
      var arm = 0.5 + 0.5 * Math.cos(ARMS * angle + 2.2 * FX.angleNoise(o.seed + 31, angle, 1.2, 0, 1));
      var r = (reach * (q + lead * arm * arm) * (1 + swing * n)) / (1 - swing);
      // Turning every point by an amount that depends only on its radius never folds the outline.
      var bent = angle + turn + o.swirl * FX.TAU * (r / reach);
      area.push([cx + r * Math.cos(bent), cy + r * Math.sin(bent)]);
    }
    var band = FX.ribbon(area, function (i) {
      return edge * (1 + 1.1 * FX.angleNoise(o.seed + 7, (i / POINTS) * FX.TAU, 5, q * 2, 2));
    });
    return {
      area: area,
      closed: true,
      bands: [band.left, band.right.reverse()],
      gradient: function (ctx) {
        // The visible quarter starts at the corner, so the sweep is laid along the travel instead.
        var far = [cx ? 0 : width, cy ? 0 : height];
        return ctx.createLinearGradient(cx, far[1], far[0], cy);
      },
    };
  });
})(globalThis.HyperbloomFX);
