// Chromatic Edge Split: red and blue leave green along one axis and lock back after a hard cut.
(function (FX) {
  FX.register("chromatic-edge-split", function (stage, o, kit) {
    var W = stage.width, H = stage.height, k = kit.scale;
    var ctx = kit.canvas();
    var setFilter = kit.filter();
    var axis = FX.axes(o.direction, W, H);

    function channel(name, row, dx, dy) {
      var matrix = [0, 1, 2].map(function (i) {
        return i === row ? [0, 1, 2].map(function (j) { return j === row ? 1 : 0; }).join(" ") + " 0 0" : "0 0 0 0 0";
      }).join(" ") + " 0 0 0 1 0";
      return '<feColorMatrix in="soft" values="' + matrix + '"/><feOffset result="' + name + '" dx="' +
        dx.toFixed(1) + '" dy="' + dy.toFixed(1) + '"/>';
    }
    function add(a, b, result) {
      return '<feComposite in="' + a + '" in2="' + b + '" result="' + result + '" operator="arithmetic" k2="1" k3="1"/>';
    }

    // Edges facing `sense` along the travel glow; a diagonal lights two of them by their share.
    function glow(sense, t, env, thickness) {
      var sides = [
        { facing: axis.c * sense, x: W, y: 0, dx: -1, dy: 0 },
        { facing: -axis.c * sense, x: 0, y: 0, dx: 1, dy: 0 },
        { facing: axis.s * sense, x: 0, y: H, dx: 0, dy: -1 },
        { facing: -axis.s * sense, x: 0, y: 0, dx: 0, dy: 1 },
      ];
      sides.forEach(function (side) {
        if (side.facing < 0.01) return;
        // A solid line Edge Thickness wide, then a soft falloff into the picture.
        var depth = thickness * 5;
        var fill = ctx.createLinearGradient(side.x, side.y, side.x + side.dx * depth, side.y + side.dy * depth);
        for (var i = 0; i <= 10; i++) {
          var at = i / 10;
          var alpha = at <= 0.2 ? 1 : 0.55 * Math.pow((1 - at) / 0.8, 2);
          var color = o.prismatic
            ? "hsla(" + Math.round(360 * (t * 0.5 + at * 0.5)) + ",96%,62%," + alpha + ")"
            : FX.rgba(t ? o.secondaryColor : o.primaryColor, alpha);
          fill.addColorStop(at, color);
        }
        ctx.globalAlpha = env * side.facing;
        ctx.fillStyle = fill;
        ctx.fillRect(0, 0, W, H);
      });
    }

    return function (p) {
      var env = FX.bell(p, o.curve);
      var step = FX.frameAt(p, stage.frames);
      var split = o.splitDistance * k * env * (1 + 0.3 * (FX.hash(o.seed, step) - 0.5));
      var drift = o.splitDistance * k * env * 0.16 * (FX.hash(o.seed + 1, step) - 0.5);
      var dx = split * axis.c - drift * axis.s, dy = split * axis.s + drift * axis.c;
      var blur = o.blur * k * env;
      var filter = setFilter(
        '<feGaussianBlur in="SourceGraphic" stdDeviation="' + blur.toFixed(2) + '" result="soft"/>' +
        channel("r", 0, dx, dy) + channel("g", 1, 0, 0) + channel("b", 2, -dx, -dy) +
        add("r", "g", "rg") + add("rg", "b", "rgb")
      );
      // The small overscan keeps the soft border the blur creates outside the frame.
      kit.cut(p, { filter: filter, transform: "scale(" + (1 + (5 * blur) / H).toFixed(4) + ")" });
      kit.wipe();
      if (!o.edgeThickness) return;
      glow(1, 0, env, o.edgeThickness * k);
      glow(-1, 1, env, o.edgeThickness * k);
    };
  });
})(globalThis.HyperbloomFX);
