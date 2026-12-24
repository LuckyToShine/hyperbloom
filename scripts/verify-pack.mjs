#!/usr/bin/env node
// Static checks for the whole Hyperbloom pack. No dependencies, no browser, no host apps.
// Usage: node scripts/verify-pack.mjs [ROOT]     exits 0 only when there are no errors
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
const errors = [];
let group = "";
const fail = (file, line, message) => errors.push({ group, text: `${file}:${line}: ${message}` });

const abs = (rel) => path.join(root, rel);
const isFile = (rel) => fs.existsSync(abs(rel)) && fs.statSync(abs(rel)).isFile();
const read = (rel) => fs.readFileSync(abs(rel), "utf8");
const lineOf = (text, index) => text.slice(0, index).split("\n").length;
const blank = (text) => text.replace(/[^\n]/g, " ");

function walk(rel, visit) {
  if (!fs.existsSync(abs(rel))) return;
  for (const entry of fs.readdirSync(abs(rel), { withFileTypes: true })) {
    const child = path.posix.join(rel, entry.name);
    if (entry.name === ".git" || entry.name === "node_modules" || child === "tmp") continue; // tmp/ is scratch, not pack
    visit(child, entry);
    if (entry.isDirectory()) walk(child, visit);
  }
}
function filesUnder(rel, extension) {
  const out = [];
  walk(rel, (child, entry) => entry.isFile() && extension.test(child) && out.push(child));
  return out.sort();
}

// ---------------------------------------------------------------- manifest

const NATIVE = ["hyperframes", "resolve", "after-effects"]; // these have a file per preset
const TARGETS = [...NATIVE, "premiere", "capcut"]; // the last two get exported files instead
const TYPES = ["int", "number", "angle", "bool", "color", "text", "font"];
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
let manifest = { platforms: [], luts: [], categories: [], presets: [] };
const presetsFor = (target) => manifest.presets.filter((p) => p.targets?.includes(target) && p.files?.[target]);

function checkManifest() {
  if (!isFile("manifest.json")) return fail("manifest.json", 1, "file is missing");
  const text = read("manifest.json");
  try {
    manifest = JSON.parse(text);
  } catch (error) {
    return fail("manifest.json", 1, `invalid JSON: ${error.message}`);
  }
  const at = (needle) => (text.includes(needle) ? lineOf(text, text.indexOf(needle)) : 1);
  const bad = (needle, message) => fail("manifest.json", at(needle), message);

  for (const key of ["name", "version"]) {
    if (typeof manifest[key] !== "string") bad(`"${key}"`, `"${key}" must be a string`);
  }
  if (!Number.isInteger(manifest.schemaVersion)) bad('"schemaVersion"', '"schemaVersion" must be an integer');
  for (const key of ["platforms", "luts", "categories", "presets"]) {
    if (!Array.isArray(manifest[key])) {
      bad(`"${key}"`, `"${key}" must be an array`);
      manifest[key] = [];
    }
  }
  if (manifest.categories.length !== 4) bad('"categories"', `expected 4 families, found ${manifest.categories.length}`);
  if (manifest.presets.length < 8) bad('"presets"', `expected at least 8 presets, found ${manifest.presets.length}`);
  const families = manifest.categories.map((c) => c.id);
  for (const id of families) {
    if (!manifest.presets.some((p) => p.category === id)) bad(`"${id}"`, `family "${id}" has no presets`);
  }

  const entries = (key, fields) => {
    const ids = new Set();
    for (const item of manifest[key]) {
      const here = `"id": "${item.id}"`;
      for (const field of fields) {
        if (typeof item[field] !== "string" || !item[field].trim()) bad(here, `${key} ${item.id}: "${field}" must be a non-empty string`);
      }
      if (!KEBAB.test(item.id)) bad(here, `${key} ${item.id}: id is not kebab-case`);
      if (ids.has(item.id)) bad(here, `${key} ${item.id}: duplicate id`);
      ids.add(item.id);
    }
    return ids;
  };
  const platforms = entries("platforms", ["id", "badge", "name", "delivery", "guide"]);
  for (const id of TARGETS) if (!platforms.has(id)) bad('"platforms"', `platform "${id}" is missing`);
  for (const item of manifest.platforms) {
    const here = `"id": "${item.id}"`;
    const wanted = NATIVE.includes(item.id) ? "native" : "export";
    if (!TARGETS.includes(item.id)) bad(here, `unknown platform "${item.id}"`);
    else if (item.delivery !== wanted) bad(here, `platform ${item.id}: delivery must be "${wanted}", got "${item.delivery}"`);
    if (typeof item.guide === "string" && !isFile(item.guide)) bad(here, `platform ${item.id}: guide does not exist: ${item.guide}`);
  }
  entries("luts", ["id", "name", "description", "pairsWith", "file"]);
  for (const lut of manifest.luts) {
    const here = `"id": "${lut.id}"`;
    if (!manifest.presets.some((p) => p.id === lut.pairsWith)) bad(here, `luts ${lut.id}: pairsWith names no preset: "${lut.pairsWith}"`);
    if (lut.file !== `luts/${lut.id}.cube`) bad(here, `luts ${lut.id}: file must be luts/${lut.id}.cube, got ${lut.file}`);
  }

  const seen = new Set();
  for (const p of manifest.presets) {
    const here = `"id": "${p.id}"`;
    for (const key of ["id", "name", "category", "kind", "description", "spec"]) {
      if (typeof p[key] !== "string" || !p[key]) bad(here, `${p.id}: "${key}" must be a non-empty string`);
    }
    if (!KEBAB.test(p.id)) bad(here, `${p.id}: id is not kebab-case`);
    if (seen.has(p.id)) bad(here, `${p.id}: duplicate preset id`);
    seen.add(p.id);
    if (!families.includes(p.category)) bad(here, `${p.id}: unknown category "${p.category}"`);
    if (!["transition", "effect"].includes(p.kind)) bad(here, `${p.id}: unknown kind "${p.kind}"`);
    const frames = p.defaultFrames60fps;
    if (!Number.isInteger(frames) || frames < 6 || frames > 120) {
      bad(here, `${p.id}: defaultFrames60fps must be an integer from 6 to 120, got ${frames}`);
    }
    for (const target of TARGETS) {
      if (!p.targets?.includes(target)) bad(here, `${p.id}: target "${target}" is missing`);
      if (!NATIVE.includes(target)) continue;
      const file = p.files?.[target];
      if (typeof file !== "string") bad(here, `${p.id}: files["${target}"] is missing`);
      else if (!isFile(file)) bad(here, `${p.id}: referenced file does not exist: ${file}`);
    }
    if (!Array.isArray(p.params)) {
      bad(here, `${p.id}: "params" must be an array`);
      p.params = [];
    }
    const keys = new Set();
    for (const q of p.params) {
      const name = `${p.id}.${q.key}`;
      if (typeof q.key !== "string" || typeof q.label !== "string") bad(here, `${name}: key and label must be strings`);
      if (keys.has(q.key) || keys.has(q.label)) bad(here, `${name}: duplicate key or label`);
      keys.add(q.key).add(q.label);
      if (q.targets && !q.targets.every((t) => TARGETS.includes(t))) bad(here, `${name}: unknown target`);
      if (!TYPES.includes(q.type)) bad(here, `${name}: unknown type "${q.type}"`);
      else if (["int", "number", "angle"].includes(q.type)) {
        if (![q.default, q.min, q.max].every(Number.isFinite)) bad(here, `${name}: default, min and max must be numbers`);
        else if (q.min >= q.max || q.default < q.min || q.default > q.max) {
          bad(here, `${name}: default ${q.default} is outside ${q.min}..${q.max}`);
        } else if (q.type === "int" && !Number.isInteger(q.default)) bad(here, `${name}: int default is not whole`);
      } else if (q.type === "bool" ? typeof q.default !== "boolean" : typeof q.default !== "string") {
        bad(here, `${name}: default has the wrong type`);
      } else if (q.type === "color" && !/^#[0-9A-F]{6}$/i.test(q.default)) {
        bad(here, `${name}: colour default must be #RRGGBB`);
      }
    }
  }

  const known = new Set(manifest.presets.flatMap((p) => Object.values(p.files ?? {})));
  for (const p of manifest.presets) known.add(`hyperframes/lib/presets/${p.id}.js`);
  const onDisk = [
    ...filesUnder("hyperframes/compositions", /\.html$/),
    ...filesUnder("hyperframes/lib/presets", /\.js$/),
    ...filesUnder("resolve/Edit", /\.setting$/),
  ];
  for (const file of onDisk) if (!known.has(file)) fail(file, 1, "orphan: no preset in manifest.json uses this file");
  for (const p of manifest.presets) {
    const file = `hyperframes/lib/presets/${p.id}.js`;
    if (!isFile(file)) fail(file, 1, "preset script is missing");
  }

  const registry = ["registry.json", "hyperframes/registry.json"].find(isFile);
  if (!registry) fail("hyperframes/registry.json", 1, "file is missing");
  else {
    try {
      const names = new Set();
      JSON.stringify(JSON.parse(read(registry)), (key, value) => {
        if (typeof value === "string") names.add(value);
        return value;
      });
      for (const p of manifest.presets) if (!names.has(p.id)) fail(registry, 1, `block "${p.id}" is not listed`);
    } catch (error) {
      fail(registry, 1, `invalid JSON: ${error.message}`);
    }
  }

  const sync = spawnSync(process.execPath, [abs("scripts/sync-manifest.mjs"), "--check"], { encoding: "utf8" });
  if (sync.status !== 0) fail("scripts/sync-manifest.mjs", 1, `--check failed: ${(sync.stderr || "no output").trim().split("\n")[0]}`);
  return `${manifest.presets.length} presets, ${families.length} families, ${platforms.size} platforms`;
}

// ---------------------------------------------------------------- Resolve .setting (Lua table subset)

function luaTokens(text) {
  const tokens = [];
  const rules = [
    [/\s+/y, null],
    [/--\[(=*)\[[\s\S]*?\]\1\]/y, null],
    [/--[^\n]*/y, null],
    [/\[(=*)\[([\s\S]*?)\]\1\]/y, "string"],
    [/"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'/y, "string"],
    [/-?(?:0x[\da-f]+|(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)/iy, "number"],
    [/[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*/y, "name"],
    [/[{}()[\]=,;]/y, "punct"],
  ];
  let i = 0;
  let line = 1;
  next: while (i < text.length) {
    for (const [rule, type] of rules) {
      rule.lastIndex = i;
      const m = rule.exec(text);
      if (!m) continue;
      if (type) {
        let value = m[0];
        if (type === "string") value = value[0] === "[" ? m[2] : value.slice(1, -1).replace(/\\(["'\\])/g, "$1");
        tokens.push({ type, value, line });
      }
      line += m[0].split("\n").length - 1;
      i += m[0].length;
      continue next;
    }
    throw Object.assign(new Error(`unexpected character ${JSON.stringify(text[i])}`), { line });
  }
  tokens.push({ type: "eof", value: "end of file", line });
  return tokens;
}

// Tables become { ctor, line, entries: [{ key, value, line }] }; everything else { value, line }.
function parseLua(text) {
  const tokens = luaTokens(text);
  let i = 0;
  const raise = (message, line = tokens[i].line) => {
    throw Object.assign(new Error(message), { line });
  };
  const is = (value, offset = 0) => tokens[i + offset]?.type === "punct" && tokens[i + offset].value === value;
  const expect = (value) => (is(value) ? i++ : raise(`expected "${value}", found ${JSON.stringify(tokens[i].value)}`));

  function table(ctor) {
    const node = { ctor, line: tokens[i].line, entries: [] };
    expect("{");
    while (!is("}")) {
      const { type, line } = tokens[i];
      if (type === "eof") raise(`"{" opened on line ${node.line} is never closed`, node.line);
      let key = null;
      if (is("[")) {
        i++;
        key = String(value().value);
        expect("]");
        expect("=");
      } else if (type === "name" && is("=", 1)) {
        key = tokens[i].value;
        i += 2;
      }
      node.entries.push({ key, line, value: value() });
      if (is(",") || is(";")) i++;
      else if (!is("}")) {
        if (tokens[i].type === "eof") raise(`"{" opened on line ${node.line} is never closed`, node.line);
        raise(`expected "," or "}", found ${JSON.stringify(tokens[i].value)}`);
      }
    }
    i++;
    return node;
  }
  function value() {
    const token = tokens[i];
    if (is("{")) return table(null);
    i++;
    if (token.type === "string") return { value: token.value, line: token.line };
    if (token.type === "number") return { value: Number(token.value), line: token.line };
    if (token.type === "name") {
      if (is("(")) {
        i++;
        expect(")");
      }
      if (is("{")) return table(token.value);
      const literal = { true: true, false: false, nil: null };
      if (Object.hasOwn(literal, token.value)) return { value: literal[token.value], line: token.line };
    }
    i--;
    return raise(`expected a value, found ${JSON.stringify(token.value)}`);
  }

  if (tokens[i].type === "name" && tokens[i].value === "return") i++;
  const tree = value();
  if (tokens[i].type !== "eof") raise(`unexpected ${JSON.stringify(tokens[i].value)} after the last closing brace`);
  return tree;
}

const get = (node, key) => node?.entries?.find((e) => e.key === key)?.value;
function eachTable(node, visit, key = null) {
  if (!node?.entries) return;
  visit(node, key);
  for (const entry of node.entries) eachTable(entry.value, visit, entry.key);
}

const EXPRESSION_GLOBALS = new Set(["math", "string", "table", "os", "self", "comp", "fu", "fusion"]);

function checkSetting(file, preset) {
  let tree;
  try {
    tree = parseLua(read(file));
  } catch (error) {
    return fail(file, error.line ?? 1, `syntax: ${error.message}`);
  }
  const tools = new Map();
  let macro = null;
  eachTable(tree, (node, key) => {
    if (node.ctor === "MacroOperator") macro ??= node;
    if (key !== "Tools") return;
    for (const entry of node.entries) {
      if (!entry.value.ctor) fail(file, entry.line, `tool "${entry.key}" has no type`);
      if (tools.has(entry.key)) fail(file, entry.line, `duplicate tool name "${entry.key}"`);
      tools.set(entry.key, entry.value);
    }
  });
  if (!macro) return fail(file, 1, "no MacroOperator");
  for (const key of ["Tools", "Inputs", "Outputs"]) {
    if (!get(macro, key)?.entries?.length) fail(file, macro.line, `MacroOperator has no ${key}`);
  }

  eachTable(tree, (node) => {
    const instance = node.ctor === "InstanceInput" || node.ctor === "InstanceOutput";
    const target = get(node, "SourceOp");
    if (target && !tools.has(target.value)) fail(file, target.line, `SourceOp "${target.value}" is not a tool in this file`);
    if ((instance || target) && !get(node, "Source")) fail(file, node.line, `${node.ctor ?? "table"} has no Source`);
    if (instance && !target) fail(file, node.line, `${node.ctor} has no SourceOp`);

    const expression = get(node, "Expression");
    if (typeof expression?.value !== "string") return;
    const code = expression.value.replace(/"[^"]*"|'[^']*'/g, '""');
    const locals = new Set([...code.matchAll(/\b(?:local|for)\s+([\w\s,]+)/g)].flatMap((m) => m[1].split(/[\s,]+/)));
    for (const [, name] of code.matchAll(/(?<![\w.:])([A-Za-z_]\w*)\s*[.:]\s*[A-Za-z_]/g)) {
      if (!tools.has(name) && !EXPRESSION_GLOBALS.has(name) && !locals.has(name)) {
        fail(file, expression.line, `Expression refers to "${name}", which is not a tool in this file`);
      }
    }
  });

  const inputs = (get(macro, "Inputs")?.entries ?? []).filter((e) => e.value.ctor === "InstanceInput");
  // The published default and the value stored in the source tool must both agree with the manifest.
  const checkDefault = (entry, label, wanted) => {
    const same = (v) => typeof v === "number" && Math.abs(v - wanted) <= 0.0021;
    const shown = get(entry.value, "Default");
    if (!shown) fail(file, entry.line, `"${label}" has no Default (manifest: ${wanted})`);
    else if (!same(shown.value)) fail(file, shown.line, `"${label}" defaults to ${shown.value}, manifest says ${wanted}`);
    const source = get(get(tools.get(get(entry.value, "SourceOp")?.value), "Inputs"), get(entry.value, "Source")?.value);
    const stored = get(source, "Value");
    if (typeof stored?.value === "number" && !same(stored.value)) {
      fail(file, stored.line, `the tool input behind "${label}" holds ${stored.value}, manifest says ${wanted}`);
    }
  };
  for (const param of preset.params) {
    if (param.targets && !param.targets.includes("resolve")) continue;
    const index = inputs.findIndex((e) => get(e.value, "Name")?.value === param.label);
    if (index < 0) {
      fail(file, macro.line, `no InstanceInput named "${param.label}"`);
    } else if (param.type === "color") {
      const channels = [1, 3, 5].map((at) => parseInt(param.default.slice(at, at + 2), 16) / 255);
      const controlGroup = get(inputs[index].value, "ControlGroup")?.value;
      channels.forEach((wanted, n) => {
        const entry = inputs[index + n];
        if (!entry || controlGroup === undefined || get(entry.value, "ControlGroup")?.value !== controlGroup) {
          fail(file, inputs[index].line, `"${param.label}" needs three channels in one ControlGroup`);
        } else checkDefault(entry, `${param.label} ${"RGB"[n]}`, wanted);
      });
    } else checkDefault(inputs[index], param.label, Number(param.default));
  }
}

function checkResolve() {
  const presets = presetsFor("resolve").filter((p) => isFile(p.files.resolve));
  for (const preset of presets) checkSetting(preset.files.resolve, preset);
  return `${presets.length} macros parsed`;
}

// ---------------------------------------------------------------- After Effects .jsx

function scanJs(file, text) {
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const open = [];
  let previous = "";
  let line = 1;
  // A slash starts a regex unless it follows a value (name, number, closing bracket, string).
  const rule = () =>
    /[\w$)\]}"]$/.test(previous) && !/^(return|typeof|case|in|of|delete|void|throw|new|else|do)$/.test(previous)
      ? /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|[\w$]+|[\s\S]/y
      : /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\/\w*|[\w$]+|[\s\S]/y;
  for (let i = 0; i < text.length; ) {
    const matcher = rule();
    matcher.lastIndex = i;
    const token = matcher.exec(text)[0];
    const isSpace = /^(\s|\/\/|\/\*)/.test(token);
    if (!isSpace) {
      if ("([{".includes(token)) open.push({ token, line });
      if (Object.hasOwn(pairs, token)) {
        if (previous === ",") fail(file, line, `trailing comma before "${token}"`);
        const start = open.pop();
        if (start?.token !== pairs[token]) {
          return fail(file, line, `"${token}" does not match ${start ? `"${start.token}" from line ${start.line}` : "any open bracket"}`);
        }
      }
      if (token === '"' || token === "'") return fail(file, line, "unterminated string");
      previous = /^["']/.test(token) ? '"' : token;
    }
    line += token.split("\n").length - 1;
    i += token.length;
  }
  for (const start of open) fail(file, start.line, `"${start.token}" is never closed`);
}

function checkAfterEffects() {
  const files = filesUnder("after-effects", /\.jsx(inc)?$/);
  const exporter = "after-effects/Hyperbloom_MOGRT_Exporter.jsx";
  if (!files.includes(exporter)) fail(exporter, 1, "file is missing");
  let builders = "";
  for (const file of files) {
    const text = read(file);
    const own = text.replace(/\/\* manifest:begin \*\/[\s\S]*?\/\* manifest:end \*\//, blank);
    for (const m of own.matchAll(/\blet\b|\bconst\b|=>|`/g)) {
      fail(file, lineOf(own, m.index), `"${m[0]}" is not allowed: ExtendScript is ES3`);
    }
    // #target and #include lines are ExtendScript directives, not JavaScript.
    const js = text.replace(/^[ \t]*#\w[^\n]*/gm, blank);
    scanJs(file, js);
    try {
      new vm.Script(js, { filename: file });
    } catch (error) {
      const at = /:(\d+)\n/.exec(error.stack ?? "");
      fail(file, at ? Number(at[1]) : 1, `does not parse: ${error.message}`);
    }
    builders += own;
  }
  for (const p of presetsFor("after-effects")) {
    if (!isFile(p.files["after-effects"])) continue;
    if (!new RegExp(`HB_BUILDERS\\[(["'])${p.id}\\1\\]\\s*=`).test(builders)) {
      fail(p.files["after-effects"], 1, `HB_BUILDERS["${p.id}"] is not defined`);
    }
  }
  return `${files.length} scripts scanned`;
}

// ---------------------------------------------------------------- web sources

const CLOCKS = [
  "Math\\.random", "Date\\.now", "new\\s+Date\\b", "performance\\.now", "requestAnimationFrame",
  "setTimeout", "setInterval", "repeat\\s*:\\s*-\\s*1",
];

function checkWeb(dir, forbidden) {
  const files = filesUnder(dir, /\.(html|js|mjs|css|svg|json)$/)
    .filter((f) => !/\/(?:vendor|\.hyperframes)\//.test(f)); // third-party code and the CLI's local cache
  for (const file of files) {
    const text = read(file);
    const report = (regex, message) => {
      for (const m of text.matchAll(regex)) fail(file, lineOf(text, m.index), message(m[0]));
    };
    if (forbidden.length) report(new RegExp(forbidden.join("|"), "g"), (hit) => `${hit} breaks frame-exact seeking`);
    report(/https?:\/\/(?!www\.w3\.org\/)[^\s"'<>)]*/g, (hit) => `remote URL ${hit}`);
    report(/file:\/\/[\w/]|\/(?:home|Users)\/\w+|\b[A-Z]:\\\\?\w/g, (hit) => `absolute path ${hit}`);

    const code = text.replace(/<!--[\s\S]*?-->/g, blank);
    const references = [
      /(?<![\w-])(?:src|href|poster|data-composition-src)\s*=\s*(["'])([^"']*)\1/g,
      /\burl\(\s*(["']?)([^"')]+)\1\s*\)/g,
      /\b(?:from|import)\s*\(?\s*(["'])(\.{0,2}\/[^"']+)\1/g,
      /\bnew URL\(\s*(["'])([^"']+)\1\s*,\s*import\.meta\.url/g,
    ].flatMap((regex) => [...code.matchAll(regex)]);
    for (const m of references) {
      const target = m[2].split(/[?#]/)[0];
      if (!target || /\$\{|^(?:data|blob|https?):/.test(m[2])) continue;
      const line = lineOf(code, m.index);
      if (target.startsWith("/")) {
        fail(file, line, `absolute path ${m[2]}`);
        continue;
      }
      if (!fs.existsSync(abs(path.posix.join(path.posix.dirname(file), target)))) fail(file, line, `broken reference ${m[2]}`);
    }
  }
  return files.length;
}

function loadRuntime() {
  const context = vm.createContext({ console });
  const scripts = ["manifest", "core", ...manifest.presets.map((p) => `presets/${p.id}`)];
  for (const name of scripts) {
    const file = `hyperframes/lib/${name}.js`;
    if (!isFile(file)) {
      if (name === "core" || name === "manifest") fail(file, 1, "file is missing");
      continue;
    }
    try {
      vm.runInContext(read(file), context, { filename: file });
    } catch (error) {
      const at = /\.js:(\d+)/.exec(error.stack ?? "");
      fail(file, at ? Number(at[1]) : 1, `does not load in node: ${error.message}`);
    }
  }
  return vm.runInContext("globalThis.HyperbloomFX", context);
}

function checkHyperframes() {
  const count = checkWeb("hyperframes", CLOCKS);
  const core = "hyperframes/lib/core.js";
  const before = errors.length;
  const a = loadRuntime();
  if (errors.length > before) return `${count} files, runtime did not load`;
  const b = loadRuntime();
  const need = (ok, message) => ok || fail(core, 1, message);
  try {
    let distinct = true;
    let same = true;
    for (const base of [0, 7, 9999]) {
      for (let i = 0; i < 500; i++) {
        const seed = a.seedForSeam(base, i);
        same &&= Number.isInteger(seed) && seed === b.seedForSeam(base, i);
        distinct &&= seed !== a.seedForSeam(base, i + 1);
      }
    }
    need(same, "seedForSeam must return the same integer every time");
    need(distinct, "seedForSeam gives two adjacent seams the same seed");
    const draw = (fx) => JSON.stringify(Array.from({ length: 50 }, fx.mulberry32(42)));
    need(draw(a) === draw(b) && draw(a) === draw(a), "mulberry32 is not deterministic");
    for (let k = 1; k <= 5; k += 0.5) {
      need(a.ease(0, k) === 0 && a.ease(1, k) === 1, `ease must be exactly 0 at p = 0 and 1 at p = 1 (k = ${k})`);
      need(Math.abs(a.ease(0.5, k) - 0.5) < 1e-9, `ease(0.5, ${k}) must be 0.5`);
    }
    for (const p of manifest.presets) {
      const file = `hyperframes/lib/presets/${p.id}.js`;
      if (typeof a.presets?.[p.id]?.create !== "function") fail(file, 1, `HyperbloomFX.presets["${p.id}"].create is missing`);
      const defaults = a.defaults(p.id);
      const fromStrings = a.resolveParams(p.id, Object.fromEntries(p.params.map((q) => [q.key, String(q.default)])));
      for (const q of p.params) {
        const equal = (v) => String(v).toLowerCase() === String(q.default).toLowerCase() && typeof v === typeof q.default;
        need(equal(defaults[q.key]), `defaults("${p.id}").${q.key} differs from the manifest`);
        need(equal(fromStrings[q.key]), `resolveParams("${p.id}") does not parse ${q.key} from a string`);
      }
    }
  } catch (error) {
    fail(core, 1, `runtime API check threw: ${error.message}`);
  }
  return `${count} files, runtime loaded in node`;
}

// ---------------------------------------------------------------- LUTs

const LUT_SIZE = 33;

function checkCube(file) {
  const seen = new Set();
  const rows = [];
  read(file).split(/\r?\n/).forEach((raw, n) => {
    const text = raw.trim();
    if (!text || text.startsWith("#")) return;
    const [word, ...rest] = text.split(/\s+/);
    if (/^[A-Z_\d]*[A-Z_][A-Z_\d]*$/.test(word) && !/^(NAN|INF)/.test(word)) {
      const valid = {
        TITLE: () => /^TITLE\s+"[^"]*"$/.test(text),
        LUT_3D_SIZE: () => rest.join(" ") === String(LUT_SIZE),
        DOMAIN_MIN: () => rest.length === 3 && rest.every((v) => Number(v) === 0),
        DOMAIN_MAX: () => rest.length === 3 && rest.every((v) => Number(v) === 1),
      }[word];
      if (!valid) fail(file, n + 1, `unknown header "${word}"`);
      else if (!valid()) fail(file, n + 1, `invalid header: ${text}`);
      if (rows.length) fail(file, n + 1, `header "${word}" after the colour data`);
      if (seen.has(word)) fail(file, n + 1, `duplicate header "${word}"`);
      seen.add(word);
      return;
    }
    const row = [word, ...rest].map(Number);
    // One report per file is enough: a broken generator breaks every row.
    if (!rows.broken && (row.length !== 3 || !row.every((v) => v >= 0 && v <= 1))) {
      rows.broken = true;
      fail(file, n + 1, `not an RGB triplet within 0..1: ${text}`);
    }
    rows.push(row);
  });
  if (!seen.has("LUT_3D_SIZE")) fail(file, 1, `"LUT_3D_SIZE ${LUT_SIZE}" is missing`);
  if (rows.length !== LUT_SIZE ** 3) return fail(file, 1, `expected ${LUT_SIZE ** 3} RGB rows, found ${rows.length}`);
  if (rows.broken) return;

  // Swapping the red and blue axes negates both sums, so their sign tells which axis runs fastest.
  let change = 0;
  let hue = 0;
  let light = 0;
  rows.forEach(([r, g, b], i) => {
    const at = [i % LUT_SIZE, Math.floor(i / LUT_SIZE) % LUT_SIZE, Math.floor(i / LUT_SIZE ** 2)].map((v) => v / (LUT_SIZE - 1));
    change = Math.max(change, Math.abs(r - at[0]), Math.abs(g - at[1]), Math.abs(b - at[2]));
    hue += (r - b) * (at[0] - at[2]);
    light += (r + g + b) * (at[0] - at[2]); // for monochrome looks: red is brighter than blue
  });
  if (change < 1 / 255) fail(file, 1, "the LUT is the identity, it changes nothing");
  else if ((Math.abs(hue) / rows.length > 0.01 ? hue : light) <= 0) fail(file, 1, "red does not run fastest in the colour data");
}

function checkLuts() {
  const listed = manifest.luts.map((lut) => lut.file);
  const files = filesUnder("luts", /\.cube$/i);
  for (const file of listed) if (!files.includes(file)) fail(file, 1, "listed in manifest.json but missing");
  for (const file of files) {
    if (!listed.includes(file)) fail(file, 1, "orphan: not listed in manifest.json");
    checkCube(file);
  }
  return `${files.length} cubes parsed`;
}

// ---------------------------------------------------------------- agent skill

function checkSkill() {
  const file = "skills/hyperbloom/SKILL.md";
  if (!isFile(file)) return fail(file, 1, "file is missing");
  const text = read(file).replace(/\r\n/g, "\n");
  const front = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(text);
  if (!front) fail(file, 1, 'frontmatter must start on line 1 and be closed by "---"');
  else {
    // The subset of YAML a skill header needs: one-line values, quoted values and indented blocks.
    const fields = {};
    let key;
    front[1].split("\n").forEach((line, n) => {
      const m = /^([\w-]+):(?:\s+(.*))?$/.exec(line);
      if (m) {
        key = m[1];
        const value = (m[2] ?? "").trim();
        if (/^[^"'>|[{].*(: | #)/.test(value)) fail(file, n + 2, `"${key}" needs quotes: it contains ": " or " #"`);
        fields[key] = /^[>|][+-]?$/.test(value) ? "" : value.replace(/^(["'])(.*)\1$/, "$2");
      } else if (/^\s+\S/.test(line) && key) fields[key] = `${fields[key]} ${line.trim()}`.trim();
      else if (line.trim()) fail(file, n + 2, `not a "key: value" line: ${line}`);
    });
    const folder = path.posix.basename(path.posix.dirname(file));
    if (fields.name !== folder) fail(file, 2, `name must be "${folder}" like its folder, got "${fields.name}"`);
    if (!fields.description) fail(file, 2, "description is missing or empty");
    else if (fields.description.length > 1024) fail(file, 2, `description has ${fields.description.length} characters, the limit is 1024`);
  }

  const lines = text.split("\n");
  for (const p of manifest.presets) {
    const mentions = lines.filter((line) => new RegExp(`(?<![\\w-])${p.id}(?![\\w-])`).test(line));
    if (!mentions.length) fail(file, 1, `preset "${p.id}" is not listed`);
    else if (!mentions.some((line) => new RegExp(`(?<![\\w.-])${p.defaultFrames60fps}(?![\\w.-]*\\w)`).test(line))) {
      fail(file, lines.indexOf(mentions[0]) + 1, `preset "${p.id}" is listed without its default of ${p.defaultFrames60fps} frames`);
    }
  }

  let fenced = false;
  lines.forEach((line, n) => {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    else if (fenced && /Math\.random/.test(line) && !/\b(never|no|not|don't|avoid|forbidden)\b/i.test(line)) {
      fail(file, n + 1, "Math.random in a code block");
    }
    // Links resolve from the skill folder; paths in code resolve from the pack or from a HyperFrames project.
    const links = [...line.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]).filter((t) => !/^([a-z]+:|#)/i.test(t));
    const code = [...line.matchAll(/(?<![\w./<>*$:{}-])(?:\.{1,2}\/)*(?:[\w-]+\/)+[\w.-]+\.[a-z][a-z\d]*(?![\w/<>*{}-])/gi)].map((m) => m[0]);
    for (const target of new Set([...links, ...code])) {
      const rel = target.split("#")[0];
      const bases = links.includes(target) ? [path.posix.dirname(file)] : [path.posix.dirname(file), "", "hyperframes"];
      if (!bases.some((base) => fs.existsSync(abs(path.posix.join(base, rel))))) fail(file, n + 1, `broken reference ${target}`);
    }
  });
  return "SKILL.md checked";
}

function checkScripts() {
  const files = filesUnder("scripts", /\.(m?js|cjs)$/);
  for (const file of files) {
    const run = spawnSync(process.execPath, ["--check", abs(file)], { encoding: "utf8" });
    if (run.status === 0) continue;
    const at = /:(\d+)\n/.exec(run.stderr);
    fail(file, at ? Number(at[1]) : 1, `node --check failed: ${/^\w*Error: .*/m.exec(run.stderr)?.[0] ?? "no output"}`);
  }
  return `${files.length} files pass node --check`;
}

function checkTree() {
  let count = 0;
  walk("", (file, entry) => {
    count++;
    if (entry.isSymbolicLink()) fail(file, 1, "symlink");
    if (/[<>:"|?*\\]|[. ]$/.test(entry.name)) fail(file, 1, "file name is not allowed on exFAT");
  });
  return `${count} entries, no node_modules or .git`;
}

// ---------------------------------------------------------------- run

const groups = {
  manifest: checkManifest,
  resolve: checkResolve,
  "after-effects": checkAfterEffects,
  hyperframes: checkHyperframes,
  preview: () => `${checkWeb("preview", [])} files`,
  luts: checkLuts,
  skill: checkSkill,
  scripts: checkScripts,
  tree: checkTree,
};
for (const [name, check] of Object.entries(groups)) {
  group = name;
  const detail = check();
  const mine = errors.filter((e) => e.group === name);
  console.log(`${mine.length ? "FAIL" : "ok  "} ${name}: ${mine.length ? `${mine.length} error(s)` : detail}`);
  for (const e of mine) console.log(`  ${e.text}`);
}

// The original block uses timeouts to give up on a video that never loads. They are not animation
// clocks and the block is kept as it was, so they are reported but do not fail the run.
for (const file of ["compositions/hyperbloom.html", "scripts/hyperbloom-engine.js"]) {
  if (!isFile(file)) continue;
  const text = read(file);
  const lines = [...text.matchAll(/setTimeout\(/g)].map((m) => lineOf(text, m.index));
  if (lines.length) console.log(`note ${file}:${lines.join(",")}: setTimeout used as a video-loading safety timeout, left as is`);
}
console.log(errors.length ? `${errors.length} error(s)` : "All checks passed");
process.exitCode = errors.length ? 1 : 0;
