// CRT Scanline Glitch: horizontal bands of the picture tear sideways around a hard cut.
(function (FX) {
  FX.register("crt-scanline-glitch", function (stage, o, kit) {
    var W = stage.width, H = stage.height, k = kit.scale;
    var ctx = kit.canvas();
    var setFilter = kit.filter();
    var axis = FX.axes(o.direction, W, H);

    // A new deal of bands every 2 frames.
    function deal(p) {
      var rng = FX.mulberry32(o.seed * 977 + Math.floor(FX.frameAt(p, stage.frames) / 2));
      var slices = [], total = 0, y = 0;
      for (var i = 0; i < o.sliceCount; i++) {
        var size = 0.25 + Math.pow(rng(), 2) * 1.75;
        total += size;
        slices.push({ size: size, shift: (rng() * 2 - 1) * (rng() < 0.35 ? 0.15 : 1), at: rng(), width: rng() });
      }
      slices.forEach(function (slice, i) {
        slice.y = y;
        y = i === slices.length - 1 ? H : Math.round(y + (slice.size / total) * H);
        slice.height = y - slice.y;
      });
      return slices;
    }

    // Each band is an offset copy cropped to the band. A second copy one frame away fills the gap
    // the shift opens, so the picture wraps the way a tube with lost sync does.
    function band(slice, i, dx, dy) {
      return '<feOffset in="SourceGraphic" result="' + i + '" dx="' + dx + '" dy="' + dy +
        '" x="0" y="' + slice.y + '" width="' + W + '" height="' + slice.height + '"/>';
    }

    return function (p) {
      var env = FX.bell(p, o.curve);
      var slices = deal(p);
      var markup = "", names = [];
      function add(slice, dx, dy) {
        names.push("s" + names.length);
        markup += band(slice, names[names.length - 1], dx, dy);
      }
      slices.forEach(function (slice) {
        if (!slice.height) return;
        var shift = slice.shift * o.displacement * k * env;
        // Whole pixels, so the two copies meet without a hairline.
        var dx = Math.round(shift * axis.c), dy = Math.round(shift * axis.s);
        if (dx) add(slice, dx - Math.sign(dx) * W, dy);
        if (dy) add(slice, dx, dy - Math.sign(dy) * H);
        if (dx && dy) add(slice, dx - Math.sign(dx) * W, dy - Math.sign(dy) * H);
        add(slice, dx, dy);
      });
      markup += "<feMerge>" + names.map(function (name) {
        return '<feMergeNode in="' + name + '"/>';
      }).join("") + "</feMerge>";
      kit.cut(p, { filter: setFilter(markup) });

      kit.wipe();
      ctx.fillStyle = "rgba(0,0,0," + (0.9 * o.scanlines * env).toFixed(3) + ")";
      for (var y = 0; y < H; y += 5 * k) ctx.fillRect(0, y, W, 2.5 * k);

      var barHeight = 0.3 * H;
      var barTop = FX.lerp(-barHeight, H, p);
      var glow = ctx.createLinearGradient(0, barTop, 0, barTop + barHeight);
      glow.addColorStop(0, "rgba(255,255,255,0)");
      glow.addColorStop(0.85, "rgba(255,255,255," + (0.8 * o.scanlines * env).toFixed(3) + ")");
      glow.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, barTop, W, barHeight);

      if (!o.edgeThickness) return;
      ctx.globalAlpha = env;
      slices.forEach(function (slice, i) {
        if (!i) return;
        var length = W * (0.2 + 0.8 * slice.width);
        ctx.fillStyle = FX.edgeColor(o, o.prismatic ? i / slices.length : i % 2);
        ctx.fillRect((W - length) * slice.at, slice.y - (o.edgeThickness * k) / 2, length, o.edgeThickness * k);
      });
    };
  });
})(globalThis.HyperbloomFX);
