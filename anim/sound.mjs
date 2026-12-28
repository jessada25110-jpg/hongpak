// ผสมเสียงพากย์ เพลงพื้นหลัง และเสียงประกอบ ทุกเสียงสังเคราะห์ขึ้นเอง ไม่ติดลิขสิทธิ์เพลง
import { readWav, writeWav } from './lib.mjs';
const SR = 44100, TAU = Math.PI * 2, hz = n => 440 * 2 ** ((n - 69) / 12);
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1;
export async function mix(dir, TL, C, out) {
  const N = Math.ceil(TL.total * SR), voice = new Float32Array(N), fx = new Float32Array(N), mus = new Float32Array(N);
  const add = (b, t, len, f) => { const s = Math.round(t * SR); for (let i = 0; i < len * SR; i++) if (s + i >= 0 && s + i < N) b[s + i] += f(i / SR); };
  const L = Object.fromEntries(TL.lines.map(l => [l.id, l]));
  for (const l of TL.lines) { const { x, sr } = await readWav(`${dir}/voice/${l.id}.wav`); let s = 0, n = 0, p = 0; for (const v of x) { p = Math.max(p, Math.abs(v)); } for (const v of x) if (Math.abs(v) > p * .05) s += v * v, n++; const g = Math.min(.16 / Math.sqrt(s / n), .9 / p); add(voice, l.start, x.length / sr, t => { const q = t * sr, i = q | 0, k = q - i; return g * ((x[i] || 0) * (1 - k) + (x[i + 1] || 0) * k); }); }
  /* เสียงประกอบ */
  const bell = (t, n, g, d = 4) => add(fx, t, 1.6, x => g * Math.exp(-d * x) * (Math.sin(TAU * hz(n) * x) + .35 * Math.sin(TAU * hz(n) * 2.76 * x) * Math.exp(-6 * x)));
  const door = t => { bell(t, 76, .22, 5); bell(t + .32, 72, .22, 4); };
  const thud = (t, g = .5) => add(fx, t, .3, x => g * Math.exp(-18 * x) * Math.sin(TAU * (55 * x + 6 * (1 - Math.exp(-30 * x)))) + g * .3 * rnd() * Math.exp(-60 * x));
  const pop = t => add(fx, t, .09, x => .16 * Math.exp(-38 * x) * Math.sin(TAU * (420 * x + 2600 * x * x)));
  const whoosh = (t, d = .3) => { let a = 0; add(fx, t, d, x => (a += (rnd() - a) * .22) * .3 * Math.sin(Math.PI * x / d) ** 2); };
  door(.0); for (let i = 5; i < 8; i++) thud(.12 + i * .06, .3);
  TL.lines.forEach(l => pop(l.start - .04));
  for (const k of ['d', 'e1', 'f', 'g']) whoosh(C.cut[k] - .15);
  whoosh(C.pan); thud(L.b1.start + .55, .5);
  for (const k of [0, .5]) for (let j = 0; j < 4; j++) add(fx, C.cut.stare + .2 + k + j * .055, .04, x => .07 * Math.sin(TAU * 4300 * x) * Math.sin(Math.PI * x / .04));   // จิ้งหรีด
  for (const t of C.bang) { thud(t, .95); add(fx, t, .5, x => .3 * rnd() * Math.exp(-14 * x)); bell(t + .05, 88, .1, 7); bell(t + .12, 95, .08, 7); }
  for (const t of C.click) { add(fx, t, .02, x => .5 * rnd() * Math.exp(-300 * x)); [72, 76, 79, 84].forEach((n, i) => bell(t + .03 + i * .06, n, .11, 4)); }
  add(fx, L.e2.start - .75, .5, x => .12 * Math.sin(TAU * (300 * x - 130 * x * x)) * (1 - x / .5)); door(C.cut.g + .02);
  /* เพลง: อูคูเลเลดีดสาย (Karplus-Strong) กับเบส */
  const cache = {}, pluck = n => cache[n] ??= (() => { const P = Math.round(SR / hz(n)), b = Float32Array.from({ length: P }, rnd), o = new Float32Array(SR * 1.1 | 0); let i = 0, z = 0; for (let k = 0; k < o.length; k++) { const y = (b[i] + b[(i + 1) % P]) * .497; o[k] = z = z * .3 + b[i] * .7; b[i] = y; i = (i + 1) % P; } return o; })();
  const play = (t, n, g) => { const p = pluck(n); add(mus, t, 1.05, x => g * p[x * SR | 0] * Math.min(1, (1.05 - x) * 8)); };
  const beat = 60 / 118, CH = [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]], quiet = t => (t > C.cut.b1 && t < C.cut.c1) || (t > C.cut.d - .1 && t < C.click[0]);
  for (let k = 0, t = .55; t < TL.total; t += beat / 2, k++) { if (quiet(t)) continue; const c = CH[(k >> 3) % 4], s = k % 8;
    if ([0, 3, 4, 6, 7].includes(s)) c.forEach((n, i) => play(t + i * .012, n + 7 * 0, .1)); if (s % 4 === 0) add(mus, t, .42, x => .2 * Math.exp(-5 * x) * Math.sin(TAU * hz(c[0] - 24 + (s ? 7 : 0)) * x)); if (s % 4 === 2) add(mus, t, .05, x => .06 * rnd() * Math.exp(-70 * x)); }
  for (let t = C.cut.d; t < C.bang[0] - .1; t += .52) { add(mus, t, .25, x => .3 * Math.exp(-14 * x) * Math.sin(TAU * 98 * x)); add(mus, t + .26, .2, x => .16 * Math.exp(-18 * x) * Math.sin(TAU * 147 * x)); }
  let e = 0; const o = new Float32Array(N); for (let i = 0; i < N; i++) { const v = Math.abs(voice[i]); e += (v - e) * (v > e ? .004 : .00008); o[i] = Math.tanh(voice[i] + fx[i] * .75 + mus[i] * .75 * (1 - .62 * Math.min(1, e * 9))); }
  await writeWav(out, [o], SR);
}
