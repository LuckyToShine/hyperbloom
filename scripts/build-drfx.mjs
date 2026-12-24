// Packs resolve/Edit into dist/Hyperbloom.drfx, a zip that DaVinci Resolve installs on double-click.
// Usage: node scripts/build-drfx.mjs
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateRawSync, inflateRawSync } from 'node:zlib';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = join(root, 'resolve');
const target = join(root, 'dist', 'Hyperbloom.drfx');

const fail = (message) => {
  console.error(`build-drfx: ${message}`);
  process.exit(1);
};

const names = readdirSync(join(source, 'Edit'), { recursive: true })
  .map((name) => 'Edit/' + name.replaceAll('\\', '/'))
  .filter((name) => /\.(setting|png)$/.test(name))
  .sort();

const { presets } = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
const expected = presets.map((preset) => preset.files.resolve.replace(/^resolve\//, ''));
for (const name of expected) if (!names.includes(name)) fail(`missing preset file resolve/${name}`);
for (const name of names) {
  if (name.endsWith('.setting') && !expected.includes(name)) fail(`resolve/${name} is not in manifest.json`);
}

// 1980-01-01 00:00, the zip epoch, so that equal sources give equal bytes.
const DOS_TIME = 0;
const DOS_DATE = 0x21;

const chunks = [];
const directory = [];
let offset = 0;
for (const name of names) {
  const data = readFileSync(join(source, name));
  const packed = deflateRawSync(data, { level: 9 });
  const path = Buffer.from(name);

  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(8, 8);
  local.writeUInt16LE(DOS_TIME, 10);
  local.writeUInt16LE(DOS_DATE, 12);
  local.writeUInt32LE(crc32(data), 14);
  local.writeUInt32LE(packed.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(path.length, 26);

  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  local.copy(central, 6, 4, 30);
  central.writeUInt32LE(offset, 42);

  chunks.push(local, path, packed);
  directory.push(central, path);
  offset += local.length + path.length + packed.length;
}
const directorySize = directory.reduce((sum, chunk) => sum + chunk.length, 0);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(names.length, 8);
end.writeUInt16LE(names.length, 10);
end.writeUInt32LE(directorySize, 12);
end.writeUInt32LE(offset, 16);

mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(target, Buffer.concat([...chunks, ...directory, end]));

// Read the archive back from disk through its central directory and compare it with the source files.
const zip = readFileSync(target);
const eocd = zip.length - 22;
if (zip.readUInt32LE(eocd) !== 0x06054b50) fail('end record not found');
if (zip.readUInt16LE(eocd + 10) !== names.length) fail('wrong entry count');
let at = zip.readUInt32LE(eocd + 16);
for (const name of names) {
  if (zip.readUInt32LE(at) !== 0x02014b50) fail(`bad directory entry for ${name}`);
  const crc = zip.readUInt32LE(at + 16);
  const packedSize = zip.readUInt32LE(at + 20);
  const size = zip.readUInt32LE(at + 24);
  const nameLength = zip.readUInt16LE(at + 28);
  const start = zip.readUInt32LE(at + 42);
  const stored = zip.toString('utf8', at + 46, at + 46 + nameLength);
  const localName = zip.toString('utf8', start + 30, start + 30 + zip.readUInt16LE(start + 26));
  if (stored !== name || localName !== name) fail(`expected ${name}, found ${stored} / ${localName}`);
  const body = start + 30 + nameLength;
  const data = readFileSync(join(source, name));
  const unpacked = inflateRawSync(zip.subarray(body, body + packedSize));
  if (size !== data.length || crc !== crc32(data) || !unpacked.equals(data)) fail(`${name} does not match its source`);
  at += 46 + nameLength;
}
if (at !== eocd) fail('unexpected data after the directory');

console.log(`dist/Hyperbloom.drfx: ${names.length} templates, ${zip.length} bytes, verified`);
