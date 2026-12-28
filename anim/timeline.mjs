// วางเวลาจากความยาวเสียงจริง และวัดความดังรายเฟรมไว้ขยับปาก
import { readWav } from './lib.mjs';
import { readFile, writeFile } from 'node:fs/promises';
export async function timeline(dir) {
  const S = JSON.parse(await readFile(`${dir}/script.json`)), FPS = 30; let t = 0;
  const lines = [];
  for (const l of S.lines) {
    const { x, sr } = await readWav(`${dir}/voice/${l.id}.wav`), n = Math.ceil(x.length / sr * FPS), env = [];
    for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = i * sr / FPS | 0; j < Math.min(x.length, (i + 1) * sr / FPS); j++) s += x[j] * x[j], c++; env.push(Math.sqrt(s / (c || 1))); }
    const m = Math.max(...env); t += l.before;
    lines.push({ id: l.id, who: l.who, show: l.show, start: t, end: t += x.length / sr, env: env.map(v => +(v / m).toFixed(3)) });
  }
  const TL = { fps: FPS, total: Math.ceil((t + (S.tail ?? .9)) * FPS) / FPS, image: S.image || '', product: S.product || '', lines };
  await writeFile(`${dir}/timeline.json`, JSON.stringify(TL)); return TL;
}
