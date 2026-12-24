// Strobe Shutter Cut: blades slam closed over A, full cover at the cut, then open on B.
(function (FX) {
  FX.register("strobe-shutter-cut", function (stage, o, kit) {
    var W = stage.width, H = stage.height, k = kit.scale;
    var ctx = kit.canvas();
    var axis = FX.axes(o.direction, W, H);
    var size = (2 * axis.U) / o.blades;
    var rng = FX.mulberry32(o.seed);
    var delays = [];
    for (var i = 0; i < o.blades; i++) delays.push(0.3 * rng());

    // Single frames spread over the half of the transition in which the blades are mostly shut.
    var flashes = [];
    for (var f = 0; f < o.flashCount; f++) {
      flashes.push(Math.round(stage.frames * (0.25 + (0.5 * (f + 0.5)) / o.flashCount)));
    }

    return function (p) {
      kit.cut(p, null);
      kit.wipe();
      var closing = p < 0.5;
      var t = closing ? 2 * p : 2 * (1 - p);
      ctx.setTransform(axis.c, axis.s, -axis.s, axis.c, W / 2, H / 2);
      delays.forEach(function (delay, i) {
        var cover = Math.pow(FX.clamp((t - delay) / (1 - delay), 0, 1), o.curve);
        if (!cover) return;
        // Blades keep travelling the same way: they close from their back edge and open from it too.
        var slot = -axis.U + i * size;
        var from = closing ? slot : slot + size * (1 - cover);
        var to = closing ? slot + size * cover : slot + size;
        var fill = ctx.createLinearGradient(slot, 0, slot + size, 0);
        fill.addColorStop(0, o.primaryColor);
        fill.addColorStop(0.55, FX.mix(o.primaryColor, o.secondaryColor, 0.12));
        fill.addColorStop(1, o.secondaryColor);
        ctx.fillStyle = fill;
        // Half a pixel of overlap closes the hairline between neighbours at full cover.
        ctx.fillRect(from - 0.5, -axis.V, to - from + 1, 2 * axis.V);
        var line = Math.min(o.edgeThickness * k, to - from);
        ctx.fillStyle = o.prismatic ? FX.edgeColor(o, i / o.blades) : "#ffffff";
        ctx.fillRect(closing ? to - line : from, -axis.V, line, 2 * axis.V);
      });
      if (flashes.indexOf(FX.frameAt(p, stage.frames)) >= 0) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.fillRect(0, 0, W, H);
      }
    };
  });
})(globalThis.HyperbloomFX);
