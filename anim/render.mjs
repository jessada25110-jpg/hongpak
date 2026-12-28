// ทำคลิปทั้งตอน:  node anim/render.mjs ep01         ดูภาพนิ่ง: node anim/render.mjs ep01 --at 1.2,5,9 ออก.png
import { chromium, serve, HERE } from './lib.mjs';
import { timeline } from './timeline.mjs';
import { mix } from './sound.mjs';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import os from 'node:os'; import path from 'node:path';
const [ep, flag, at, still] = process.argv.slice(2), dir = `${HERE}/${ep}`, tmp = await mkdtemp(path.join(os.tmpdir(), 'anim-'));
const TL = await timeline(dir), srv = await serve(), W = 1080, H = 1920, b = await chromium.launch();
const open = async () => { const p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', e => { console.error(e); process.exit(1); }); await p.goto(srv.url + 'anim/stage.html'); await p.evaluate(e => setup(e), ep); return p; };
const shoot = (p, t, o) => p.evaluate(t => show(t), t).then(() => p.screenshot(o));
if (flag === '--at') {
  const ts = at.split(',').map(Number), p = await open(); let i = 0;
  for (const t of ts) await writeFile(`${tmp}/${String(i++).padStart(3, '0')}.jpg`, await shoot(p, t, { type: 'jpeg', quality: 80 }));
  const c = Math.min(6, ts.length); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${tmp}/%03d.jpg`, '-vf', `scale=360:-1,tile=${c}x${Math.ceil(ts.length / c)}`, '-frames:v', '1', still]);
} else {
  const n = Math.round(TL.total * TL.fps), J = Math.max(1, Math.min(4, os.cpus().length)), part = Math.ceil(n / J);
  const p0 = await open(); await mix(dir, TL, await p0.evaluate(() => (frame(0), TL.cues)), `${tmp}/a.wav`); await p0.close();
  await Promise.all(Array.from({ length: J }, async (_, j) => {
    const p = await open(), f = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', TL.fps, '-c:v', 'mjpeg', '-i', '-', '-threads', '1', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', '-vf', 'scale=out_range=tv:out_color_matrix=bt709', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', `${tmp}/${j}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
    const end = once(f, 'close');
    for (let i = j * part; i < Math.min(n, (j + 1) * part); i++) if (!f.stdin.write(await shoot(p, i / TL.fps, { type: 'jpeg', quality: 93 }))) await once(f.stdin, 'drain');
    f.stdin.end(); if ((await end)[0]) throw Error('ffmpeg ล้มเหลว');
  }));
  await writeFile(`${tmp}/l.txt`, Array.from({ length: J }, (_, j) => `file '${j}.mp4'`).join('\n'));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${tmp}/l.txt`, '-i', `${tmp}/a.wav`, '-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '44100', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', `${dir}/${ep}.mp4`]);
  console.log(`${dir}/${ep}.mp4`, TL.total.toFixed(1), 'วินาที');
}
await b.close(); srv.close(); await rm(tmp, { recursive: true });
