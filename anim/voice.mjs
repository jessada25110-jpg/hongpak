// พากย์ทุกบรรทัดของตอนด้วยเสียงแบบเบาของห้องพากย์:  node anim/voice.mjs ep01 [id ...]
import { chromium, serve, HERE } from './lib.mjs';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const [ep, ...only] = process.argv.slice(2), dir = `${HERE}/${ep}`, S = JSON.parse(await readFile(`${dir}/script.json`));
const VOICE = ['som', 'fah', 'pim', 'meena', 'khem', 'chai', 'ton', 'boy'];
await mkdir(`${dir}/voice`, { recursive: true });
const srv = await serve(), b = await chromium.launch(), p = await b.newPage();
await p.goto(srv.url + 'anim/stage.html');
for (const l of S.lines.filter(l => !only.length || only.includes(l.id))) {
  const r = await p.evaluate(m => new Promise((ok, no) => {
    self.W ??= new Worker('/worker.js', { type: 'module' });
    W.onmessage = ({ data: d }) => { if (d.type === 'done') { let s = ''; for (let i = 0; i < d.wav.length; i += 8192) s += String.fromCharCode(...d.wav.subarray(i, i + 8192)); ok({ wav: btoa(s), sec: d.seconds }); } if (/rror/.test(d.type)) no(Error(d.message)); };
    W.postMessage({ type: 'say', run: 1, fix: [], ...m });
  }), { id: l.id, text: l.say, voice: VOICE.indexOf(l.who), speed: l.speed || S.speed || 1 });
  await writeFile(`${dir}/voice/${l.id}.wav`, Buffer.from(r.wav, 'base64'));
  console.log(l.id, l.who, r.sec.toFixed(2), l.say);
}
await b.close(); srv.close();
