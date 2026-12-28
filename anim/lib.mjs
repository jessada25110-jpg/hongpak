// ของใช้ร่วม: เสิร์ฟไฟล์ใน repo ให้เบราว์เซอร์ และอ่าน/เขียน WAV
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const req = createRequire(import.meta.url);
export const { chromium } = req('playwright');
export const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.dirname(HERE);
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.ttf': 'font/ttf', '.png': 'image/png' };
export async function serve() {
  const s = http.createServer(async (q, r) => {
    const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    try { if (!f.startsWith(ROOT + path.sep)) throw 0; const b = await readFile(f); r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream', 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'credentialless' }); r.end(b); }
    catch { r.writeHead(404); r.end(); }
  });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${s.address().port}/`, close: () => s.close() };
}
export async function readWav(f) {
  const b = await readFile(f); let o = 12, sr = 24000, ch = 1, data;
  while (o + 8 <= b.length) { const id = b.toString('latin1', o, o + 4), n = b.readUInt32LE(o + 4); if (id === 'fmt ') { ch = b.readUInt16LE(o + 10); sr = b.readUInt32LE(o + 12); if (b.readUInt16LE(o + 22) !== 16) throw Error(f + ' ต้องเป็น WAV 16 บิต'); } if (id === 'data') { data = b.subarray(o + 8, o + 8 + n); break; } o += 8 + n + (n & 1); }
  const x = new Float32Array(data.length / 2 / ch | 0); for (let i = 0; i < x.length; i++) x[i] = data.readInt16LE(i * 2 * ch) / 32768;
  return { x, sr };
}
export async function writeWav(f, chans, sr) {
  const n = chans[0].length, c = chans.length, b = Buffer.alloc(44 + n * c * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * c * 2, 28); b.writeUInt16LE(c * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * c * 2, 40);
  for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) b.writeInt16LE(Math.max(-1, Math.min(1, chans[k][i])) * 32767 | 0, 44 + (i * c + k) * 2);
  await writeFile(f, b);
}
