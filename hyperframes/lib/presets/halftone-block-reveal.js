// Halftone Block Reveal: live text condenses out of a 45-degree dot matrix.
(function (FX) {
  // Dots as one path in the box of the text. radiusAt(s, i) takes the position along the sweep
  // (0..1) and a stable index per dot. Merged dots overlap inside a single path, so no seams show.
  function dots(o, width, height, pitch, radiusAt) {
    var axis = FX.axes(o.direction, width, height);
    var half = pitch / Math.SQRT2;
    var data = "";
    for (var row = 0; row * half <= height + half; row++) {
      for (var col = 0; col * 2 * half <= width + 2 * half; col++) {
        var x = col * 2 * half + (row % 2 ? half : 0), y = row * half;
        var s = ((x - width / 2) * axis.c + (y - height / 2) * axis.s) / (2 * axis.U) + 0.5;
        var r = radiusAt(FX.clamp(s, 0, 1), row * 4096 + col);
        if (r < 0.3) continue;
        var d = r.toFixed(1);
        data += "M" + (x - r).toFixed(1) + " " + y.toFixed(1) +
          "a" + d + " " + d + " 0 1 0 " + (2 * r).toFixed(1) + " 0a" + d + " " + d + " 0 1 0 " + (-2 * r).toFixed(1) + " 0Z";
      }
    }
    return data;
  }

  function matte(o, width, height, scale, p) {
    var q = FX.ease(p, o.curve);
    var pitch = o.dotSize * scale;
    return dots(o, width, height, pitch, function (s, i) {
      // The sweep takes 45 percent of the way; every dot then needs the other 55 to merge.
      var start = 0.45 * (0.82 * s + 0.18 * FX.hash(o.seed, i));
      return 0.74 * pitch * FX.clamp((q - start) / 0.55, 0, 1);
    });
  }

  FX.register("halftone-block-reveal", function (stage, o, kit) {
    var k = kit.scale;
    var edge = o.edgeThickness * k;
    var pad = Math.ceil(edge + 0.02 * stage.height);

    function layer(parent, css) {
      var el = kit.doc.createElement("div");
      el.style.cssText = css;
      parent.appendChild(el);
      return el;
    }
    var fill = "position:absolute;inset:0;";
    // The glow is a drop shadow of whatever is lit, so it follows the dots and needs no copy.
    var glow = layer(stage.overlay, fill + "display:flex;align-items:center;justify-content:center");
    var box = layer(glow, "position:relative;box-sizing:border-box;flex:none;padding:" + pad + "px;white-space:nowrap;line-height:1;font-weight:900");
    box.style.fontFamily = o.fontFamily;
    var outline = layer(box, fill + "padding:inherit;color:transparent;background-clip:text;-webkit-background-clip:text");
    outline.setAttribute("aria-hidden", "true");
    outline.style.backgroundImage = "linear-gradient(90deg," + [0, 1, 2, 3, 4, 5, 6].map(function (i) {
      return FX.edgeColor(o, i / 6);
    }).join(",") + ")";
    outline.textContent = o.text;
    var text = layer(box, "position:relative;color:" + o.primaryColor);
    text.textContent = o.text;
    // The next shot is meant to cover the title during a seam.
    text.setAttribute("data-layout-allow-occlusion", "");
    var block = layer(glow, "position:absolute;background:" + o.primaryColor);

    var flashAt = Math.round(0.35 * stage.frames);
    var ruler = kit.doc.createElement("canvas").getContext("2d");

    function draw(p) {
      last = p;
      glow.style.visibility = p > 0 ? "visible" : "hidden";
      if (p <= 0) return;
      // Measured with a canvas: the runtime may seek this block while it is still hidden, when
      // layout reports a width of 0. Measured on every call: a web font may arrive late.
      var size = 0.19 * stage.height;
      ruler.font = "900 " + size + "px " + o.fontFamily;
      var length = ruler.measureText(o.text).width;
      var fit = Math.min(1, (0.84 * stage.width) / (length || 1));
      var width = Math.ceil(length * fit) + 2 * pad, height = Math.ceil(size * fit) + 2 * pad;
      box.style.fontSize = size * fit + "px";
      box.style.width = width + "px";
      box.style.height = height + "px";

      var merging = Math.min(1, 4 * (1 - p));
      outline.style.display = p < 1 && edge ? "" : "none";
      outline.style.webkitTextStroke = (2 * edge * merging).toFixed(2) + "px transparent";
      // An empty path() is invalid CSS and would show everything.
      var lit = p < 1 && matte(o, width, height, k, p);
      box.style.clipPath = lit ? 'path("' + lit + '")' : p < 1 ? "inset(100%)" : "";

      var frame = FX.frameAt(p, stage.frames);
      var flash = p < 1 && frame >= flashAt && frame < flashAt + o.flashFrames;
      block.style.display = flash ? "" : "none";
      if (flash) {
        block.style.width = width + "px";
        block.style.height = height + "px";
        block.style.clipPath = 'path("' + dots(o, width, height, o.dotSize * k, function (s, i) {
          return o.dotSize * k * (0.4 + 0.1 * FX.hash(o.seed + 9, i));
        }) + '")';
      }

      // Rises into the flash, holds through it, decays to nothing at rest.
      var peak = flashAt / stage.frames;
      var light = o.glow * (p < peak ? Math.pow(p / peak, 2) : Math.pow(1 - (p - peak) / (1 - peak), 1.6));
      glow.style.filter = light > 0.004 && p < 1
        ? "drop-shadow(0 0 " + (10 * k * light).toFixed(1) + "px " + FX.rgba(o.primaryColor, light.toFixed(3)) + ") " +
          "drop-shadow(0 0 " + (46 * k * light).toFixed(1) + "px " + FX.rgba(o.secondaryColor, light.toFixed(3)) + ")"
        : "";
    }

    // A hidden block does not make the browser fetch its font, so ask, then redraw with it.
    var last = 0;
    kit.doc.fonts.load("900 100px " + o.fontFamily, o.text).then(function () { draw(last); }, function () {});
    return draw;
  }, matte);
})(globalThis.HyperbloomFX);
