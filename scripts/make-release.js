// Builds release/krishimitra-release.zip from the project folder WITHOUT secrets or build output.
// Run: npm run release      (no extra packages needed: it writes the zip file itself)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'release');
const outFile = path.join(outDir, 'krishimitra-release.zip');

const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'release', 'test-results', 'playwright-report', 'coverage', '.vscode', '.idea']);
const isSecretOrJunk = (name) =>
  (name.startsWith('.env') && !name.endsWith('.example')) || name.endsWith('.log') || name === '.DS_Store' || name === 'Thumbs.db';

function crc32(buf) {
  if (typeof zlib.crc32 === 'function') return zlib.crc32(buf) >>> 0;
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    let c = (crc ^ buf[i]) & 0xff;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function dosDateTime(date) {
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const day = ((Math.max(date.getFullYear(), 1980) - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { time, day };
}

function collect(dir, base = '') {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) files.push(...collect(path.join(dir, entry.name), `${base}${entry.name}/`));
    } else if (entry.isFile() && !isSecretOrJunk(entry.name)) {
      files.push({ full: path.join(dir, entry.name), name: `${base}${entry.name}` });
    }
  }
  return files;
}

const files = collect(root).sort((a, b) => a.name.localeCompare(b.name));
const leaked = files.filter((f) => /(^|\/)(\.env(\..*)?|node_modules|dist|\.git)(\/|$)/.test(f.name) && !f.name.endsWith('.example'));
if (leaked.length) {
  console.error(`Refusing to release: forbidden files found: ${leaked.map((f) => f.name).join(', ')}`);
  process.exit(1);
}

const locals = [];
const centrals = [];
let offset = 0;

for (const { full, name } of files) {
  const data = fs.readFileSync(full);
  const packed = zlib.deflateRawSync(data, { level: 9 });
  const useDeflate = packed.length < data.length;
  const body = useDeflate ? packed : data;
  const nameBuf = Buffer.from(`krishimitra/${name}`, 'utf8');
  const { time, day } = dosDateTime(fs.statSync(full).mtime);
  const crc = crc32(data);

  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(0x0800, 6); // UTF-8 file names
  local.writeUInt16LE(useDeflate ? 8 : 0, 8);
  local.writeUInt16LE(time, 10);
  local.writeUInt16LE(day, 12);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(body.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(nameBuf.length, 26);
  locals.push(local, nameBuf, body);

  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(0x0800, 8);
  central.writeUInt16LE(useDeflate ? 8 : 0, 10);
  central.writeUInt16LE(time, 12);
  central.writeUInt16LE(day, 14);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(body.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(nameBuf.length, 28);
  central.writeUInt32LE(offset, 42);
  centrals.push(central, nameBuf);

  offset += local.length + nameBuf.length + body.length;
}

const centralSize = centrals.reduce((n, b) => n + b.length, 0);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(centralSize, 12);
end.writeUInt32LE(offset, 16);

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outFile, Buffer.concat([...locals, ...centrals, end]));
console.log(`Wrote ${path.relative(root, outFile)} with ${files.length} files (no .env, node_modules, dist or .git).`);
