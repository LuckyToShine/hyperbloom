// Preset gallery. A classic script, because file:// blocks modules and fetch.
(function () {
  "use strict";

  var FX = globalThis.HyperbloomFX;
  var WIDTH = 1280;
  var HEIGHT = 720;
  var HOLD = 0.45; // seconds of plain A before and plain B after the transition
  var STROBE = "strobe-shutter-cut";
  var DELIVERY = [["native", "Native"], ["export", "Export only"]];
  var PALETTES = [
    { name: "Preset default" },
    { name: "Brick kiln", colors: ["#D8432B", "#F4B860"] },
    { name: "Tide pool", colors: ["#0E8C9B", "#B6F2CF"] },
    { name: "Wild iris", colors: ["#5A3BC4", "#F58FB8"] },
    { name: "Soot and chalk", colors: ["#1B1B1A", "#F3F0E8"] },
    { name: "Road flare", colors: ["#FF3B1F", "#FFE14A"] },
  ];

  function kebab(key) {
    return key.replace(/[A-Z]/g, function (c) { return "-" + c.toLowerCase(); });
  }

  // The markup of one block mount. Only params that differ from the manifest are written.
  function snippet(preset, params) {
    // The text effect plays at its own length and then holds the clean text for the rest of its slot.
    var seconds = preset.defaultFrames60fps / 60 + (preset.kind === "effect" ? 1.5 : 0);
    var attributes = [
      'id="fx-1"',
      'data-composition-id="fx-1"',
      'data-composition-src="' + preset.files.hyperframes.replace(/^hyperframes\//, "") + '"',
      'data-start="0"',
      'data-duration="' + seconds.toFixed(6).replace(/\.?0+$/, "") + '"',
      'data-width="1920"',
      'data-height="1080"',
      'data-track-index="1"',
    ];
    if (preset.kind === "transition") attributes.push('data-from="#scene-a"', 'data-to="#scene-b"');
    preset.params.forEach(function (param) {
      var value = params[param.key];
      if (String(value).toLowerCase() === String(param.default).toLowerCase()) return;
      var safe = String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
      attributes.push("data-" + kebab(param.key) + '="' + safe + '"');
    });
    attributes.push('style="z-index: 10"');
    return "<div\n  " + attributes.join("\n  ") + "\n></div>";
  }

  function $(id) { return document.getElementById(id); }

  function make(tag, properties, children) {
    var node = Object.assign(document.createElement(tag), properties);
    (children || []).forEach(function (child) { node.append(child); });
    return node;
  }

  function problem(message) {
    $("problem").textContent = message;
    $("problem").hidden = !message;
  }

  function boot() {
    var reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    var preset, params, instance, timeline;
    var frame = 0;
    var playing = false;
    var speed = 1;
    var loop = !reducedMotion;
    var palette = 0;
    var prismatic = false;

    // ---------------------------------------------------------------- playback

    function frames() { return preset.defaultFrames60fps; }
    function seconds() { return frames() / 60 / speed; }

    // Snaps to whole 60 fps frames, so slow playback shows the frames an export would contain.
    function show(p) {
      frame = Math.round(p * frames());
      if (instance) instance.render(frame / frames());
      var cells = $("cells").children;
      for (var i = 0; i < cells.length; i++) cells[i].classList.toggle("now", i === frame);
      $("scrub").value = frame;
      $("scrub").setAttribute("aria-valuetext", "Frame " + frame + " of " + frames());
      $("frame-number").textContent = "Frame " + frame + " of " + frames();
      $("progress").textContent = "p " + (frame / frames()).toFixed(2);
    }

    function setPlaying(next) {
      playing = next;
      $("play-label").textContent = playing ? "Pause" : "Play";
      $("play-icon").setAttribute("d", playing ? "M5 3h4v14H5zM11 3h4v14h-4z" : "M5 3l12 7-12 7z");
    }

    function pause() {
      if (timeline) timeline.pause();
      setPlaying(false);
    }

    function play() {
      if (!instance) return;
      if (frame === 0 || frame === frames()) {
        timeline.time(0);
        show(0);
      }
      setPlaying(true);
      timeline.play();
    }

    function toggle() { playing ? pause() : play(); }

    function seek(next) {
      pause();
      if (!instance) return;
      next = Math.max(0, Math.min(frames(), next));
      timeline.time(HOLD + (next / frames()) * seconds());
      show(next / frames());
    }

    function looping() { return loop && preset.id !== STROBE; }

    // Recreates the live instance and its timeline from the current settings, keeping the frame.
    function rebuild() {
      var resume = playing;
      var keep = frame;
      if (timeline) timeline.kill();
      if (instance) instance.destroy();
      timeline = instance = null;
      problem("");
      try {
        params = FX.resolveParams(preset.id, params);
        instance = FX.presets[preset.id].create(
          { width: WIDTH, height: HEIGHT, frames: frames(), from: $("scene-a"), to: $("scene-b"), overlay: $("overlay") },
          params
        );
        timeline = gsap.timeline({
          paused: true,
          onComplete: function () {
            if (!looping()) return setPlaying(false);
            show(0);
            timeline.restart();
          },
        });
        FX.attach(timeline, { render: show, destroy: function () {} }, HOLD, seconds());
        timeline.to({}, { duration: HOLD }, HOLD + seconds());
        seek(keep);
        if (resume) play();
      } catch (error) {
        setPlaying(false);
        problem(preset.name + " could not be drawn: " + error.message);
      }
      $("snippet").value = snippet(preset, params);
      $("copy-status").textContent = "";
    }

    // ---------------------------------------------------------------- controls

    function setParam(key, value) {
      params[key] = value;
      rebuild();
      if (key === "curve") drawCells();
    }

    function drawCells() {
      var total = frames();
      $("cells").replaceChildren.apply($("cells"), Array.from({ length: total + 1 }, function (_, i) {
        var cell = make("i", { className: i === frame ? "now" : "" });
        cell.style.setProperty("--q", (FX.ease(i / total, params.curve) * 100).toFixed(1) + "%");
        return cell;
      }));
      $("ticks").replaceChildren.apply($("ticks"), Array.from({ length: total + 1 }, function (_, i) {
        var labelled = i === total || (i % 5 === 0 && total - i > 2);
        return make("span", { textContent: labelled ? i : "" });
      }));
      $("scrub").max = total;
      measure();
    }

    function measure() {
      $("frame").style.transform = "scale(" + $("viewport").clientWidth / WIDTH + ")";
      if (preset) $("scrub").style.setProperty("--cell", $("cells").clientWidth / (frames() + 1) + "px");
    }

    function markPalette() {
      Array.from($("palettes").children).forEach(function (button, i) {
        button.setAttribute("aria-pressed", String(i === palette));
      });
    }

    function applyPalette() {
      var colors = PALETTES[palette] && PALETTES[palette].colors;
      preset.params.filter(function (p) { return p.type === "color"; }).forEach(function (param, i) {
        params[param.key] = colors ? colors[i] : param.default;
      });
    }

    function drawPalettes() {
      var defaults = preset.params.filter(function (p) { return p.type === "color"; }).map(function (p) { return p.default; });
      $("palettes").replaceChildren.apply($("palettes"), PALETTES.map(function (entry, i) {
        var swatch = make("i");
        swatch.style.setProperty("--p", (entry.colors || defaults)[0]);
        swatch.style.setProperty("--s", (entry.colors || defaults)[1]);
        return make("button", {
          type: "button",
          onclick: function () {
            palette = i;
            applyPalette();
            markPalette();
            drawColours();
            rebuild();
          },
        }, [swatch, entry.name]);
      }));
      markPalette();
    }

    function drawColours() {
      $("colours").replaceChildren.apply($("colours"), preset.params.filter(function (p) { return p.type === "color"; }).map(function (param) {
        return make("label", {}, [param.label, make("input", {
          type: "color",
          value: params[param.key].toLowerCase(),
          oninput: function () {
            palette = -1;
            markPalette();
            setParam(param.key, this.value);
          },
        })]);
      }));
    }

    function drawParams() {
      var shown = preset.params.filter(function (p) { return p.type !== "color" && p.key !== "seed" && p.key !== "prismatic"; });
      $("params").replaceChildren.apply($("params"), shown.map(function (param) {
        var id = "param-" + param.key;
        var text = param.type === "text" || param.type === "font";
        var output = make("output", { textContent: text ? "" : params[param.key] });
        output.htmlFor = id;
        var input = make("input", { id: id, type: text ? "text" : param.type === "bool" ? "checkbox" : "range" });
        if (input.type === "range") {
          input.min = param.min;
          input.max = param.max;
          input.step = param.type === "number" && param.max - param.min <= 5 ? 0.01 : 1;
        }
        if (input.type === "checkbox") input.checked = params[param.key];
        else input.value = params[param.key];
        input.oninput = function () {
          setParam(param.key, input.type === "checkbox" ? input.checked : text ? input.value : Number(input.value));
          if (!text) output.textContent = params[param.key];
        };
        return make("div", { className: "param" }, [make("label", { htmlFor: id, textContent: param.label }), output, input]);
      }));
    }

    function stepSeed(delta) {
      var param = preset.params.find(function (p) { return p.key === "seed"; });
      var span = param.max - param.min + 1;
      $("seed").value = param.min + ((params.seed + delta - param.min + span) % span);
      setParam("seed", Number($("seed").value));
    }

    function select(id) {
      pause();
      preset = FX.manifest.presets.find(function (p) { return p.id === id; });
      params = FX.defaults(id);
      params.prismatic = prismatic;
      if (palette < 0) palette = 0;
      applyPalette();

      document.querySelectorAll("#presets button").forEach(function (button) {
        if (button.dataset.id === id) button.setAttribute("aria-current", "true");
        else button.removeAttribute("aria-current");
      });
      $("preset-name").textContent = preset.name;
      $("description").textContent = preset.description;
      $("viewport").setAttribute("aria-label", "Live preview of " + preset.name);
      $("flash-warning").hidden = id !== STROBE;
      $("loop").disabled = id === STROBE;
      $("badges").replaceChildren.apply($("badges"), DELIVERY.map(function (delivery) {
        var items = FX.manifest.platforms.filter(function (platform) {
          return platform.delivery === delivery[0] && preset.targets.indexOf(platform.id) >= 0;
        }).map(function (platform) {
          var badge = make("span", { textContent: platform.badge });
          badge.setAttribute("aria-hidden", "true");
          return make("li", { title: platform.name }, [badge, make("span", { className: "hidden-text", textContent: platform.name })]);
        });
        var list = make("ul", {}, items);
        list.setAttribute("aria-label", delivery[1]);
        return make("div", { hidden: !items.length }, [make("span", { textContent: delivery[1] + ":" }), list]);
      }));
      var seed = preset.params.find(function (p) { return p.key === "seed"; });
      Object.assign($("seed"), { min: seed.min, max: seed.max, value: params.seed });
      $("prismatic").checked = prismatic;

      // A still picture should show the preset at work, so paused presets open a little before the cut.
      var autoplay = !reducedMotion && id !== STROBE;
      frame = autoplay ? 0 : Math.round(frames() * 0.4);
      drawPalettes();
      drawColours();
      drawParams();
      drawCells();
      rebuild();
      if (autoplay) play();
    }

    // ---------------------------------------------------------------- wiring

    FX.manifest.categories.forEach(function (family) {
      var items = FX.manifest.presets.filter(function (p) { return p.category === family.id; }).map(function (p) {
        var button = make("button", {
          type: "button",
          disabled: !FX.presets || !FX.presets[p.id],
          // Pressing the selected preset again plays or pauses it, so Space keeps working after a click.
          onclick: function () { preset && preset.id === p.id ? toggle() : select(p.id); },
        }, [p.name, make("span", { textContent: p.defaultFrames60fps + " frames" })]);
        button.dataset.id = p.id;
        return make("li", {}, [button]);
      });
      $("presets").append(make("div", {}, [make("h2", { textContent: family.name }), make("ul", {}, items)]));
    });

    $("luts").replaceChildren.apply($("luts"), FX.manifest.luts.map(function (lut) {
      var pair = FX.manifest.presets.find(function (p) { return p.id === lut.pairsWith; });
      return make("li", {}, [
        make("b", { textContent: lut.name }),
        make("span", { textContent: lut.description }),
        make("span", { textContent: "Pairs with " + pair.name }),
        make("span", {}, [make("a", { href: "../" + lut.file, download: "", textContent: "Download " + lut.name + " (.cube)" })]),
      ]);
    }));

    $("play").onclick = toggle;
    $("back").onclick = function () { seek(frame - 1); };
    $("forward").onclick = function () { seek(frame + 1); };
    $("scrub").oninput = function () { seek(Number(this.value)); };
    $("loop").setAttribute("aria-pressed", String(loop));
    $("loop").onclick = function () {
      loop = !loop;
      this.setAttribute("aria-pressed", String(loop));
    };
    $("speeds").onclick = function (event) {
      var chosen = event.target.closest("button");
      if (!chosen) return;
      speed = Number(chosen.dataset.speed);
      Array.from(this.children).forEach(function (button) { button.setAttribute("aria-pressed", String(button === chosen)); });
      rebuild();
    };
    $("prismatic").onchange = function () {
      prismatic = this.checked;
      setParam("prismatic", prismatic);
    };
    $("seed").oninput = function () { if (this.value !== "") setParam("seed", Number(this.value)); };
    $("seed").onblur = function () { this.value = params.seed; };
    $("seed-previous").onclick = function () { stepSeed(-1); };
    $("seed-next").onclick = function () { stepSeed(1); };

    $("copy").onclick = function () {
      var field = $("snippet");
      var status = $("copy-status");
      function copied() { status.textContent = "Snippet copied."; }
      // The clipboard API is often blocked on file://, so fall back to the selection.
      function fallback() {
        field.focus();
        field.select();
        var ok = false;
        try { ok = document.execCommand("copy"); } catch (error) { /* reported below */ }
        if (ok) copied();
        else status.textContent = "The browser blocked copying. The snippet is selected: press Ctrl+C or Cmd+C.";
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(field.value).then(copied, fallback);
      else fallback();
    };

    document.addEventListener("keydown", function (event) {
      if (event.ctrlKey || event.metaKey || event.altKey || !preset) return;
      var target = event.target;
      var field = target.closest("input:not([type=checkbox]), textarea, select");
      if (event.key === " ") {
        // Buttons and checkboxes keep their own Space; the scrub bar has none.
        if (target.closest("button, input:not(#scrub), textarea, select")) return;
        toggle();
      } else if (field) return; // the scrub bar already handles arrows, Home and End itself
      else if (event.key === "ArrowLeft") seek(frame - 1);
      else if (event.key === "ArrowRight") seek(frame + 1);
      else if (event.key === "Home") seek(0);
      else if (event.key === "End") seek(frames());
      else return;
      event.preventDefault();
    });

    new ResizeObserver(measure).observe($("viewport"));
    measure();
    var first = FX.manifest.presets.find(function (p) { return FX.presets && FX.presets[p.id]; });
    if (first) select(first.id);
    var missing = FX.manifest.presets.filter(function (p) { return !FX.presets || !FX.presets[p.id]; });
    if (missing.length) problem("Not loaded: " + missing.map(function (p) { return "hyperframes/lib/presets/" + p.id + ".js"; }).join(", "));
  }

  if (typeof document === "undefined") {
    globalThis.HyperbloomGallery = { snippet: snippet }; // for checks in node
    return;
  }
  if (!FX || !FX.manifest || !FX.resolveParams || typeof gsap === "undefined") {
    problem("The gallery could not load ../hyperframes/. Keep the preview folder next to the hyperframes folder.");
    return;
  }
  // Presets come from the manifest, so a new preset appears here without editing this folder.
  var waiting = FX.manifest.presets.length;
  FX.manifest.presets.forEach(function (preset) {
    var script = document.createElement("script");
    script.src = "../hyperframes/lib/presets/" + preset.id + ".js";
    script.async = false;
    script.onload = script.onerror = function () { if (--waiting === 0) boot(); };
    document.head.append(script);
  });
})();
