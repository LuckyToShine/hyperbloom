// Hyperbloom panel for After Effects CC 2019 (16.0) or newer.
// Put this file and Hyperbloom_Builder.jsx in the ScriptUI Panels folder, then open it from the Window menu.

(function (host) {
  var SECTION = "Hyperbloom";
  var KEY = "builderPath";
  var api = null;
  var preset = null;
  var values = {};
  var seedField = null;
  var ui = {};

  function loadBuilder(file) {
    api = null;
    $.global.HB_API = undefined;
    $.global.HB_PANEL_LOADING = true;
    try {
      $.evalFile(file);
      api = $.global.HB_API || null;
    } finally {
      $.global.HB_PANEL_LOADING = false;
    }
    return api !== null;
  }

  function findBuilder() {
    var file = new File(new File($.fileName).parent.fsName + "/Hyperbloom_Builder.jsx");
    if (file.exists) { return file; }
    if (app.settings.haveSetting(SECTION, KEY)) {
      file = new File(app.settings.getSetting(SECTION, KEY));
      if (file.exists) { return file; }
    }
    return File.openDialog("Find Hyperbloom_Builder.jsx");
  }

  function say(message) {
    ui.status.text = message;
    ui.status.helpTip = message;
  }

  function rgbFromHex(hex) {
    return parseInt(hex.substring(1), 16);
  }

  function hexFromRgb(rgb) {
    var text = rgb.toString(16).toUpperCase();
    while (text.length < 6) { text = "0" + text; }
    return "#" + text;
  }

  function addSlider(row, param) {
    var slider = row.add("slider", undefined, values[param.key], param.min, param.max);
    var field = row.add("edittext", undefined, String(values[param.key]));
    slider.alignment = ["fill", "center"];
    slider.minimumSize = [40, 0];
    field.characters = 6;
    field.alignment = ["right", "center"];
    function store(value) {
      value = Math.min(param.max, Math.max(param.min, value));
      value = param.type === "int" ? Math.round(value) : Math.round(value * 1000) / 1000;
      values[param.key] = value;
      slider.value = value;
      field.text = String(value);
    }
    slider.onChanging = slider.onChange = function () { store(slider.value); };
    field.onChange = function () {
      var typed = parseFloat(field.text);
      store(isNaN(typed) ? values[param.key] : typed);
    };
    if (param.key === "seed") { seedField = { store: store, param: param }; }
  }

  function addColor(row, param) {
    var swatch = row.add("panel");
    var button = row.add("button", undefined, values[param.key]);
    swatch.preferredSize = [36, 20];
    swatch.alignment = ["left", "center"];
    button.alignment = ["left", "center"];
    button.helpTip = "Click to choose a colour";
    function paint() {
      var n = rgbFromHex(values[param.key]);
      var g = swatch.graphics;
      g.backgroundColor = g.newBrush(g.BrushType.SOLID_COLOR,
        [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1]);
      button.text = values[param.key];
    }
    button.onClick = function () {
      var picked = $.colorPicker(rgbFromHex(values[param.key]));
      if (picked < 0) { return; }
      values[param.key] = hexFromRgb(picked);
      paint();
    };
    paint();
  }

  function addParam(param) {
    var row = ui.params.add("group");
    var label, control;
    row.alignment = ["fill", "top"];
    row.alignChildren = ["left", "center"];
    row.spacing = 6;
    values[param.key] = param["default"];
    label = row.add("statictext", undefined, param.label);
    label.preferredSize.width = 96;
    if (param.type === "color") {
      addColor(row, param);
    } else if (param.type === "bool") {
      control = row.add("checkbox", undefined, "");
      control.value = param["default"];
      control.onClick = function () { values[param.key] = control.value; };
    } else if (param.type === "text" || param.type === "font") {
      control = row.add("edittext", undefined, param["default"]);
      control.alignment = ["fill", "center"];
      control.onChange = function () { values[param.key] = control.text; };
      if (param.type === "font") {
        control.helpTip = "PostScript name, for example Arial-BoldMT. After Effects 24 or newer also accepts a family name.";
      }
    } else {
      addSlider(row, param);
    }
  }

  function showPreset() {
    var i, param;
    if (!ui.presets.selection) { return; }
    preset = ui.presets.selection.preset;
    values = {};
    seedField = null;
    while (ui.params.children.length) { ui.params.remove(ui.params.children[0]); }
    for (i = 0; i < preset.params.length; i++) { addParam(preset.params[i]); }
    ui.window.layout.layout(true);
    ui.window.layout.resize();
    say(preset.description);
  }

  function showFamily() {
    var list = api.manifest.presets;
    var family = ui.families.selection;
    var i, item;
    if (!family) { return; }
    ui.presets.removeAll();
    for (i = 0; i < list.length; i++) {
      if (list[i].category !== family.family) { continue; }
      item = ui.presets.add("item", list[i].name);
      item.preset = list[i];
    }
    ui.presets.selection = 0;
    // Setting a selection from code does not fire onChange in every version.
    showPreset();
  }

  function build() {
    if (!api || !preset) { return; }
    try {
      api.build(preset.id, values);
      say(api.status());
    } catch (e) {
      say("Not built. " + e.message);
    }
  }

  function randomize() {
    if (!seedField) { return; }
    // The clock is fine here: the chosen seed is stored in the controls, so the result stays repeatable.
    var span = seedField.param.max - seedField.param.min + 1;
    seedField.store(seedField.param.min + new Date().getTime() % span);
    say("Seed " + values.seed + ".");
  }

  function makeWindow() {
    var win = host instanceof Panel ? host : new Window("palette", "Hyperbloom", undefined, { resizeable: true });
    var buttons;
    ui.window = win;
    win.orientation = "column";
    win.alignChildren = ["fill", "top"];
    win.spacing = 8;
    win.margins = 10;
    ui.families = win.add("dropdownlist", undefined, []);
    ui.presets = win.add("listbox", undefined, []);
    ui.presets.preferredSize = [260, 70];
    ui.params = win.add("group");
    ui.params.orientation = "column";
    ui.params.alignChildren = ["fill", "top"];
    ui.params.spacing = 4;
    buttons = win.add("group");
    buttons.alignChildren = ["fill", "center"];
    ui.random = buttons.add("button", undefined, "Randomize Seed");
    ui.build = buttons.add("button", undefined, "Build");
    ui.status = win.add("statictext", undefined, "", { multiline: true });
    ui.status.preferredSize = [260, 48];
    ui.families.onChange = showFamily;
    ui.presets.onChange = showPreset;
    ui.random.onClick = randomize;
    ui.build.onClick = build;
    win.onResizing = win.onResize = function () { this.layout.resize(); };
    return win;
  }

  function fill() {
    var i, item, file, message = "Hyperbloom_Builder.jsx was not found. Put it next to this panel, then reopen the panel.";
    try {
      file = findBuilder();
      if (file && loadBuilder(file)) {
        app.settings.saveSetting(SECTION, KEY, file.fsName);
      } else if (file) {
        message = "That file is not the Hyperbloom builder. Reopen the panel to choose again.";
      }
    } catch (e) {
      message = "The builder could not be loaded. " + e.message;
    }
    if (!api) {
      ui.build.enabled = ui.random.enabled = false;
      say(message);
      return;
    }
    for (i = 0; i < api.manifest.categories.length; i++) {
      item = ui.families.add("item", api.manifest.categories[i].name);
      item.family = api.manifest.categories[i].id;
    }
    ui.families.selection = 0;
    showFamily();
  }

  var win = makeWindow();
  fill();
  if (win instanceof Window) {
    win.center();
    win.show();
  } else {
    win.layout.layout(true);
    win.layout.resize();
  }
})(this);
