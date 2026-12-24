// Hyperbloom MOGRT exporter for After Effects CC 2019 (16.1) or newer.
// Keep it next to Hyperbloom_Builder.jsx and run it from File > Scripts > Run Script File.
//
// It exports one Motion Graphics template (.mogrt) per preset for Premiere Pro. A template cannot see the
// clips below it, so each one holds only what the preset draws itself, on a transparent background.
// The three ink presets also get a Matte checkbox that swaps the edge for a white fill of the revealed
// area, for the Track Matte Key. See premiere/INSTALL.md.
//
// All work happens in a temporary project. The open project is closed first and reopened at the end.

(function () {
  var TITLE = "Hyperbloom MOGRT Exporter";
  var MIN_VERSION = 16.1;

  // Match these to your sequence, for example 1080, 1920 and 30 for a vertical 30 fps video.
  var WIDTH = 1920;
  var HEIGHT = 1080;
  var FPS = 60;

  // Length of the text template. The transitions are exactly as long as the preset.
  var TEXT_SECONDS = 5;
  var WAIT_SECONDS = 20;

  function loadBuilder() {
    var file = new File(new File($.fileName).parent.fsName + "/Hyperbloom_Builder.jsx");
    if (!file.exists) {
      throw new Error("Hyperbloom_Builder.jsx was not found. Keep it in the same folder as this script.");
    }
    $.global.HB_API = undefined;
    $.global.HB_PANEL_LOADING = true;
    try {
      $.evalFile(file);
    } finally {
      $.global.HB_PANEL_LOADING = false;
    }
    if (!$.global.HB_API) { throw new Error("Hyperbloom_Builder.jsx could not be loaded."); }
    return $.global.HB_API;
  }

  // Runs the builder on two stand-in scenes, then removes everything that needs footage.
  function makeComp(api, preset, name) {
    var isText = preset.kind === "effect";
    var isInk = preset.category === "liquid-ink-blooms";
    // The builder rounds to an even count too, so that p = 0.5 falls on a real frame.
    var frames = 2 * Math.max(1, Math.round(preset.defaultFrames60fps / 60 * FPS / 2));
    var comp = app.project.items.addComp(name, WIDTH, HEIGHT, 1, isText ? TEXT_SECONDS : frames / FPS, FPS);
    var sceneA, sceneB, idA, idB, keep, ctrl, layer, marker, drawn, i;
    comp.openInViewer();
    // The builder works on the active comp, so make sure that is this one.
    if (!app.project.activeItem || app.project.activeItem.id !== comp.id) {
      throw new Error("After Effects did not activate the template comp.");
    }
    if (!isText) {
      sceneA = comp.layers.addSolid([1, 1, 1], "Scene A", WIDTH, HEIGHT, 1, comp.duration);
      sceneB = comp.layers.addSolid([1, 1, 1], "Scene B", WIDTH, HEIGHT, 1, comp.duration);
      idA = sceneA.source.id;
      idB = sceneB.source.id;
      for (i = 1; i <= comp.numLayers; i++) { comp.layer(i).selected = true; }
    }
    ctrl = api.build(preset.id, {});

    if (isInk) {
      // The builder masked scene B to the revealed area, so the white solid is the matte.
      addMatteSwitch(comp, ctrl, sceneB);
      keep = sceneB.index;
    }
    // Adjustment layers only move or blur footage. Copies of a scene share its source.
    for (i = comp.numLayers; i >= 1; i--) {
      layer = comp.layer(i);
      if (i === keep) { continue; }
      if (layer.adjustmentLayer || (!isText && layer.source && (layer.source.id === idA || layer.source.id === idB))) {
        layer.remove();
      }
    }
    drawn = 0;
    for (i = 1; i <= comp.numLayers; i++) {
      if (comp.layer(i).enabled && !comp.layer(i).nullLayer) { drawn++; }
    }
    if (!drawn) { throw new Error("Skipped, because this preset draws nothing without footage."); }

    if (isText) {
      // A protected region keeps the reveal at its own speed when the clip is made longer in Premiere.
      marker = new MarkerValue("Reveal");
      marker.duration = frames / FPS;
      marker.protectedRegion = true;
      comp.markerProperty.setValueAtTime(0, marker);
    }
    return { comp: comp, ctrl: ctrl };
  }

  function addMatteSwitch(comp, ctrl, fill) {
    var fx = ctrl.property("ADBE Effect Parade").addProperty("ADBE Checkbox Control");
    var on = 'thisComp.layer("' + ctrl.name + '").effect("Matte")(1).value>0.5?';
    fx.name = "Matte";
    fx.property(1).setValue(0);
    fill.name = "Matte Fill";
    opacity(fill).expression = on + "100:0;";
    opacity(comp.layer(ctrl.name + " - Rim Color")).expression = on + "0:100;";
  }

  function opacity(layer) {
    return layer.property("ADBE Transform Group").property("ADBE Opacity");
  }

  function control(ctrl, label) {
    return ctrl.property("ADBE Effect Parade").property(label).property(1);
  }

  // Progress and Seed Phase stay hidden: Progress is keyframed over the clip, Seed Phase is a helper.
  function exposeAll(preset, comp, ctrl, notes) {
    var i, param;
    function expose(prop, label) {
      if (!prop.canAddToMotionGraphicsTemplate(comp) || !prop.addToMotionGraphicsTemplateAs(comp, label)) {
        notes.push("\"" + label + "\" could not be exposed.");
      }
    }
    if (preset.category === "liquid-ink-blooms") { expose(control(ctrl, "Matte"), "Matte"); }
    for (i = 0; i < preset.params.length; i++) {
      param = preset.params[i];
      if (param.type === "font") { continue; }
      if (param.type === "text") {
        expose(comp.layer(ctrl.name + " - Text").property("ADBE Text Properties").property("ADBE Text Document"), param.label);
      } else {
        expose(control(ctrl, param.label), param.label);
      }
    }
  }

  function modified(file) {
    return file.exists ? file.modified.getTime() : 0;
  }

  // Since After Effects 24.1 the export call can return false, before the file is there, even when it
  // works. So the file on disk decides: it has to be new and to have stopped growing.
  function exportComp(comp, name, folder, project) {
    var path = folder.fsName + "/" + name + ".mogrt";
    var before = modified(new File(path));
    var size = -1;
    var waited, file;
    comp.motionGraphicsTemplateName = name;
    // After Effects asks to save a changed project before it exports, so save every time.
    app.project.save(project);
    comp.exportAsMotionGraphicsTemplate(true, folder.fsName);
    for (waited = 0; waited <= WAIT_SECONDS * 1000; waited += 250) {
      file = new File(path);
      if (file.exists && modified(file) !== before) {
        if (file.length > 0 && file.length === size) { return; }
        size = file.length;
      }
      $.sleep(250);
    }
    throw new Error("After Effects did not write the file.");
  }

  function exportPresets(api, folder, project) {
    var presets = api.manifest.presets;
    var done = [], failed = [], check = [];
    var i, j, name, built, notes, problem;
    for (i = 0; i < presets.length; i++) {
      name = "Hyperbloom " + presets[i].name;
      notes = [];
      try {
        built = makeComp(api, presets[i], name);
        problem = /(Expression problem|No expression possible|Font .+ was not found).*/.exec(api.status());
        if (problem) { notes.push(problem[0]); }
        exposeAll(presets[i], built.comp, built.ctrl, notes);
        exportComp(built.comp, name, folder, project);
        done.push(name);
      } catch (e) {
        failed.push(name + ": " + e.message);
      }
      for (j = 0; j < notes.length; j++) { check.push(name + ": " + notes[j]); }
    }
    return "Exported " + done.length + " of " + presets.length + " templates to " + folder.fsName + "\n" +
      done.join("\n") +
      (failed.length ? "\n\nNot exported:\n" + failed.join("\n") : "") +
      (check.length ? "\n\nCheck these:\n" + check.join("\n") : "");
  }

  function run() {
    var api, original, folder, project, summary;
    if (parseFloat(app.version) < MIN_VERSION) {
      throw new Error("This script needs After Effects CC 2019 (16.1) or newer. This is " + app.version + ".");
    }
    api = loadBuilder();
    original = app.project ? app.project.file : null;
    if (app.project && !original && app.project.numItems > 0) {
      throw new Error("This project has never been saved. Save it first, then run the script again. " +
        "The exporter closes the open project, works in a temporary one and reopens yours at the end.");
    }
    folder = Folder.selectDialog("Choose a folder for the .mogrt files. Files with the same name are replaced.");
    if (!folder) { return ""; }
    if (original && !confirm("Your project will be closed, and reopened when the export is done. Continue?", false, TITLE)) {
      return "";
    }
    if (app.project && app.project.close(CloseOptions.PROMPT_TO_SAVE_CHANGES) === false) { return ""; }

    try {
      if (!app.newProject() || app.project.file) { throw new Error("After Effects did not open a new project."); }
      project = new File(Folder.temp.fsName + "/hyperbloom-mogrt-" + new Date().getTime() + ".aep");
      app.project.save(project);
      if (!app.project.file) { throw new Error("The temporary project could not be saved in " + Folder.temp.fsName + "."); }
      app.beginSuppressDialogs();
      try {
        summary = exportPresets(api, folder, project);
      } finally {
        app.endSuppressDialogs(false);
      }
    } catch (e) {
      summary = "Nothing was exported. " + e.message;
    }
    // Only the temporary project may be closed without saving.
    if (project) {
      try { app.project.close(CloseOptions.DO_NOT_SAVE_CHANGES); } catch (ignore) {}
      try { project.remove(); } catch (ignore2) {}
    }
    if (original) {
      try {
        if (!app.open(original)) { throw new Error("no project"); }
      } catch (e2) {
        summary += "\n\nYour project could not be reopened. Open it yourself: " + original.fsName;
      }
    }
    return summary;
  }

  var message;
  try {
    message = run();
  } catch (e) {
    message = e.message;
  }
  if (message) { alert(message, TITLE); }
})();
