// Whip Ink Slash: both shots move the same way at matched speed; a ragged ink slash hides the cut.
(function (FX) {
  // Pure geometry of the slash: its body, and one rim per edge that is inside its sweep.
  function slash(o, width, height, p) {
    var k = height / 1080;
    var axis = FX.axes(o.direction, width, height);
    var edge = o.edgeThickness * k;
    var travelled = 2 * FX.ease(p, o.curve);
    var slant = 0.28 * axis.V;
    var count = Math.ceil((2 * axis.V) / (4 * k)) + 3;
    // Both edges lean and tear the same way. Neither ever reaches further than `most`.
    var most = slant + 110 * k + 2.4 * edge;
    function side(seed, sweep, inward) {
      var base = FX.lerp(-axis.U - most, axis.U + most, FX.clamp(sweep, 0, 1));
      var points = [], inner = [];
      for (var i = 0; i < count; i++) {
        var v = -axis.V + (i - 1) * 4 * k;
        var fibre = FX.noise(seed, v / (20 * k)) * 0.5 + 0.5;
        var tear = 45 * k * FX.noise(seed + 1, v / (120 * k)) + 65 * k * Math.pow(fibre, 3);
        var wet = FX.noise(seed + 2, v / (34 * k)) * 0.5 + 0.5;
        var at = base + ((slant * v) / axis.V) * 0.98 + tear;
        points.push(axis.at(at, v));
        // Laid off along the travel, so the paint pools and thins instead of tracing an outline.
        inner.push(axis.at(at + inward * edge * (0.35 + 2 * wet * wet), v));
      }
      return { edge: points, rim: points.concat(inner.reverse()) };
    }
    // The leading edge crosses before the cut, the trailing edge after it.
    var lead = side(o.seed, travelled, -1);
    var trail = side(o.seed + 50, travelled - 1, 1);
    return { body: lead.edge.concat(trail.edge.reverse()), rims: [lead.rim, trail.rim] };
  }

  // Averages the picture with itself along the travel, five times over shrinking steps: 32 taps with
  // a soft bell weight. A Gaussian filter only smears along x or y, so it cannot follow a diagonal.
  function smear(length, axis) {
    var markup = '<feGaussianBlur in="SourceGraphic" stdDeviation="' + (length / 26).toFixed(2) + '" result="m0"/>';
    [0.24, 0.17, 0.11, 0.07, 0.04].forEach(function (share, i) {
      var step = length * share;
      var dx = (step * axis.c).toFixed(2), dy = (step * axis.s).toFixed(2);
      markup += '<feOffset in="m' + i + '" result="a" dx="' + dx + '" dy="' + dy + '"/>' +
        '<feOffset in="m' + i + '" result="b" dx="' + -dx + '" dy="' + -dy + '"/>' +
        '<feComposite in="a" in2="b" result="m' + (i + 1) + '" operator="arithmetic" k2="0.5" k3="0.5"/>';
    });
    // The sharp picture underneath fills the soft border the smear leaves inside the frame.
    return markup + '<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="m5"/></feMerge>';
  }

  FX.register("whip-ink-slash", function (stage, o, kit) {
    var W = stage.width, H = stage.height;
    var ctx = kit.canvas();
    var setFilter = kit.filter();
    var axis = FX.axes(o.direction, W, H);

    return function (p) {
      var travelled = 2 * FX.ease(p, o.curve);
      // Two halves of one in-out ease: A leaves by Travel, B covers the same distance to rest.
      var offset = o.travel * W * (p < 0.5 ? travelled : travelled - 2);
      var x = offset * axis.c, y = offset * axis.s;
      var look = { transform: "translate(" + x.toFixed(2) + "px," + y.toFixed(2) + "px)" };
      // Smear as long as the ground covered in 1.5 frames, the way a shutter would record it.
      var speed = Math.pow(p < 0.5 ? 2 * p : 2 * (1 - p), o.curve - 1);
      var length = (1.5 * o.motionBlur * o.travel * W * 2 * o.curve * speed) / stage.frames;
      if (length > 1) look.filter = setFilter(smear(length, axis));
      kit.cut(p, look);

      var shape = slash(o, W, H, p);
      kit.wipe();
      ctx.fillStyle = o.primaryColor;
      // The strip a moving shot uncovers is ink as well, never bare ground.
      if (p < 0.5 ? stage.from : stage.to) {
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.rect(x, y, W, H);
        ctx.fill("evenodd");
      }
      ctx.beginPath();
      FX.trace(ctx, shape.body);
      ctx.fill();
      if (!o.edgeThickness) return;
      var a = axis.at(0, -axis.V), b = axis.at(0, axis.V);
      // The body is Primary already, so a plain rim is Secondary all along.
      ctx.fillStyle = o.prismatic
        ? FX.edgeStops(ctx.createLinearGradient(a[0], a[1], b[0], b[1]), o)
        : o.secondaryColor;
      ctx.beginPath();
      shape.rims.forEach(function (points) {
        FX.trace(ctx, points);
      });
      ctx.fill();
    };
  }, slash);
})(globalThis.HyperbloomFX);
