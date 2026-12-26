// สร้างเสียงในเครื่องผู้ใช้ ไม่มีการส่งข้อความออกไปไหน
import * as ort from './ort.js';
import { Mp3Encoder } from './lame.js';
import { Thai } from './thai.js';

const SR = 24000, MODEL = ['model-0.bin', 'model-1.bin', 'model-2.bin'], MODEL_SIZE = 82975870;
let ready, readyText, thai, rules, session, voices;
const cancelled = new Set();
const send = (m, t = []) => postMessage(m, t);

async function get(url, onBytes) {
  const r = await fetch(url);
  if (!r.ok) throw Error('โหลดไฟล์ ' + url + ' ไม่ได้');
  if (!onBytes) return new Uint8Array(await r.arrayBuffer());
  const parts = []; let n = 0;
  for (const rd = r.body.getReader(); ;) {
    const { done, value } = await rd.read();
    if (done) break;
    parts.push(value); n += value.length; onBytes(value.length);
  }
  const out = new Uint8Array(n); n = 0;
  for (const p of parts) { out.set(p, n); n += p.length; }
  return out;
}

async function loadText() {
  const text = async u => new TextDecoder().decode(await get(u));
  const [dict, r] = await Promise.all([text('dict.txt'), text('rules.json')]);
  rules = JSON.parse(r); thai = new Thai(dict, rules);
}
const needText = () => readyText ??= loadText().catch(e => { readyText = null; throw e; });

async function load() {
  let got = 0, last = 0;
  const onBytes = n => { got += n; const p = Math.min(99, Math.floor(got / MODEL_SIZE * 100)); if (p !== last) send({ type: 'load', percent: last = p }); };
  const [wasm, v, , ...parts] = await Promise.all([get('ort-wasm.bin'), get('voices.bin'), needText(), ...MODEL.map(u => get(u, onBytes))]);
  voices = new Uint16Array(v.buffer);
  const model = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0; for (const p of parts) { model.set(p, o); o += p.length; } parts.length = 0;
  send({ type: 'load', percent: 100 });
  ort.env.wasm.wasmBinary = wasm.buffer;
  ort.env.wasm.wasmPaths = { mjs: new URL('ort-glue.js', self.location.href).href };
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  ort.env.logLevel = 'error';
  session = await ort.InferenceSession.create(model, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  send({ type: 'ready' });
}

function half(h) {
  const s = h & 0x8000 ? -1 : 1, e = h >> 10 & 31, f = h & 1023;
  return e ? s * 2 ** (e - 15) * (1 + f / 1024) : s * 2 ** -14 * (f / 1024);
}

// โมเดลใส่เสียงซ่ามาก่อนและหลังคำพูด ตัดออกโดยเก็บเสียงพูดที่เริ่มก่อนขอบไว้
function trim(a, dur) {
  const total = dur.reduce((s, d) => s + Number(d), 0), spf = a.length / total;
  const bos = Math.floor(Number(dur[0]) * spf), eos = a.length - Math.floor(Number(dur.at(-1)) * spf), win = 240, n = Math.floor(a.length / win);
  if (!n) return [a, 0];
  const rms = i => { let s = 0; for (let j = i * win; j < i * win + win; j++) s += a[j] * a[j]; return Math.sqrt(s / win); };
  let max = 0; for (let i = 0; i < n; i++) max = Math.max(max, rms(i));
  const voiced = i => {
    if (rms(i) < max * .1) return false;
    const x = a.subarray(i * win, i * win + win); let m = 0; for (const v of x) m += v / win;
    const ac = l => { let s = 0; for (let j = 0; j + l < win; j++) s += (x[j] - m) * (x[j + l] - m); return s; };
    const z = ac(0); if (z < 1e-9) return false;
    for (let l = 60; l < win; l++) if (ac(l) / z > .5) return true;
    return false;
  };
  const walk = (i, d) => { let at = i; for (let gap = 0; i >= 0 && i < n && gap <= 5; i += d) voiced(i) ? (at = i, gap = 0) : gap++; return at; };
  const s = Math.max(0, Math.min(walk(Math.min(bos / win | 0, n - 1), -1) * win, bos) - 600);
  const e = Math.min(a.length, Math.max(walk(Math.min(eos / win | 0, n - 1), 1) * win + win, eos) + 600);
  const out = a.slice(s, e), f = Math.min(240, out.length >> 1);
  for (let i = 0; i < f; i++) { out[i] *= i / f; out[out.length - 1 - i] *= i / f; }
  return [out, s];
}

// โมเดลอ่านวรรคติดกันไม่หยุดหายใจ จึงแทรกความเงียบสั้นๆ ตรงจุดที่เบาที่สุดใกล้วรรค
function breathe(a, off, full, dur, marks, speed) {
  const spf = full / dur.reduce((s, d) => s + Number(d), 0), cum = [-off]; for (const d of dur) cum.push(cum.at(-1) + Number(d) * spf);
  const cuts = marks.map(k => {
    let at = (cum[k] + cum[k + 1]) / 2 | 0, low = 1e9;
    for (let c = Math.max(240, cum[k] - 960 | 0), e = Math.min(a.length - 240, cum[k + 1] + 960); c < e; c += 48) { let s = 0; for (let j = c - 96; j < c + 96; j++) s += a[j] * a[j]; if (s < low) low = s, at = c; }
    return at;
  });
  const out = []; let from = 0;
  for (const c of [...cuts, a.length]) {
    const p = a.slice(from, c), f = Math.min(120, p.length >> 1);
    if (from) for (let i = 0; i < f; i++) p[i] *= i / f;
    if (c < a.length) for (let i = 0; i < f; i++) p[p.length - 1 - i] *= i / f;
    out.push(p); if (c < a.length) out.push(new Float32Array((.14 + Math.random() * .1) / speed * SR));
    from = c;
  }
  return join(out);
}

async function speak(src, voice, speed) {
  const ph = src.replace(/\|/g, ' '), marks = [];
  let k = 1; for (const c of src) { if (c === '|') marks.push(k); if (rules.vocab[c === '|' ? ' ' : c] !== undefined) k++; }
  const ids = [0, ...[...ph].map(c => rules.vocab[c]).filter(x => x !== undefined), 0].map(BigInt);
  const row = (voice * 510 + Math.min(ph.length, 510) - 1) * 256, ref = Float32Array.from(voices.subarray(row, row + 256), half);
  const o = await session.run({ input_ids: new ort.Tensor('int64', BigInt64Array.from(ids), [1, ids.length]), ref_s: new ort.Tensor('float32', ref, [1, 256]), speed: new ort.Tensor('float32', [speed], [1]) });
  const dur = [...o.duration.data];
  const [a, off] = trim(o.waveform.data, dur);
  return marks.length && dur.length === ids.length ? breathe(a, off, o.waveform.data.length, dur, marks, speed) : a;
}

// แบ่งข้อความเป็นช่วงสั้นๆ ตามวรรคตอน เว้นจังหวะหลังจบประโยค
function chunks(text) {
  const out = [];
  for (const sent of text.split(/(?<=[.!?…]["”']?\s)|\n+/)) {
    let cur = '';
    const push = () => { if (cur) out.push([cur, .12]); cur = ''; };
    for (const phrase of sent.trim().split(/\s+/)) {
      const words = thai.convert(phrase).split(' ').filter(Boolean);
      const p = words.join(' ');
      if (cur && cur.length + p.length > 170) push();
      let sep = '|';
      for (const w of words) { if (cur && cur.length + w.length > 400) push(); cur += (cur ? sep : '') + w; sep = ' '; }
    }
    push();
    if (out.length) out.at(-1)[1] = .3;
  }
  return out;
}

// เสียงธรรมชาติ: ส่งทีละช่วงยาวพอให้น้ำเสียงต่อเนื่อง
function passages(text) {
  const out = [], max = 200;
  // โมเดลอ่าน ๆ เพี้ยน จึงเขียนคำซ้ำให้เต็ม
  const full = thai.normalize(text, true).replace(/([ก-ฺเ-ๅ็-๎]+)\s*((?:ๆ\s?)+)/g, (_, w, m) => w + (thai.words(w).at(-1) || '').repeat(m.replace(/\s/g, '').length) + (/\s$/.test(m) ? ' ' : ''));
  for (const sent of full.split(/(?<=[.!?…]["”']?\s)|\n+/)) {
    for (const phrase of sent.trim().split(/\s+/)) {
      if (!phrase) continue;
      let bits = [phrase];
      if (phrase.length > max) { bits = ['']; for (const w of thai.words(phrase)) (bits.at(-1) + w).length > max ? bits.push(w) : bits[bits.length - 1] += w; }
      for (const b of bits) out.length && (out.at(-1) + ' ' + b).length <= max ? out[out.length - 1] += ' ' + b : out.push(b);
    }
  }
  return out.filter(p => /[ก-๎A-Za-z]/.test(p));
}
// ตัดความเงียบหัวท้าย เหลือไว้เล็กน้อย
function edges(x, sr) {
  const w = sr / 100 | 0, n = x.length / w | 0; let max = 0;
  const e = Array.from({ length: n }, (_, i) => { let s = 0; for (let j = i * w; j < i * w + w; j++) s += x[j] * x[j]; s = Math.sqrt(s / w); max = Math.max(max, s); return s; });
  const a = e.findIndex(v => v > max * .03), b = e.findLastIndex(v => v > max * .02);
  if (a < 0) return x;
  const o = x.slice(Math.max(0, a - 6) * w, Math.min(x.length, (b + 12) * w)), f = Math.min(w, o.length >> 1);
  for (let i = 0; i < f; i++) { o[i] *= i / f; o[o.length - 1 - i] *= i / f; }
  return o;
}
const rate = w => new DataView(w.buffer, w.byteOffset).getUint32(24, true);

function level(x, gain = 1) {
  let peak = 0, s = 0, n = 0;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  for (const v of x) if (Math.abs(v) > peak * .03) { s += v * v; n++; }
  if (!n || peak < 1e-4) return x;
  const g = Math.min(.112 * gain / Math.sqrt(s / n), .94 / peak);
  return x.map(v => v * g);
}
const join = parts => { const o = new Float32Array(parts.reduce((s, p) => s + p.length, 0)); let i = 0; for (const p of parts) { o.set(p, i); i += p.length; } return o; };
const pcm = x => Int16Array.from(x, v => Math.max(-1, Math.min(1, v)) * 32767);

function wav(p, sr = SR) {
  const b = new ArrayBuffer(44 + p.length * 2), d = new DataView(b), s = (o, t) => [...t].forEach((c, i) => d.setUint8(o + i, c.charCodeAt()));
  s(0, 'RIFF'); d.setUint32(4, 36 + p.length * 2, true); s(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); s(36, 'data'); d.setUint32(40, p.length * 2, true);
  new Int16Array(b, 44).set(p);
  return new Uint8Array(b);
}
function mp3(p, sr) {
  const e = new Mp3Encoder(1, sr, sr > 32000 ? 192 : 128), out = [];
  for (let i = 0; i < p.length; i += 1152) out.push(new Uint8Array(e.encodeBuffer(p.subarray(i, i + 1152))));
  out.push(new Uint8Array(e.flush()));
  const r = new Uint8Array(out.reduce((s, x) => s + x.length, 0)); let n = 0;
  for (const x of out) { r.set(x, n); n += x.length; }
  return r;
}
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n; });
function zip(files) {
  const enc = new TextEncoder(), body = [], dir = []; let at = 0;
  const t = new Date(), time = t.getHours() << 11 | t.getMinutes() << 5 | t.getSeconds() >> 1, date = t.getFullYear() - 1980 << 9 | t.getMonth() + 1 << 5 | t.getDate();
  for (const [name, data] of files) {
    const n = enc.encode(name); let c = -1; for (const b of data) c = CRC[(c ^ b) & 255] ^ c >>> 8; c = (c ^ -1) >>> 0;
    const h = central => { const b = new Uint8Array(central ? 46 : 30), d = new DataView(b.buffer), o = central ? 2 : 0;
      d.setUint32(0, central ? 0x02014b50 : 0x04034b50, true); if (central) d.setUint16(4, 20, true);
      d.setUint16(4 + o, 20, true); d.setUint16(6 + o, 0x800, true); d.setUint16(10 + o, time, true); d.setUint16(12 + o, date, true);
      d.setUint32(14 + o, c, true); d.setUint32(18 + o, data.length, true); d.setUint32(22 + o, data.length, true); d.setUint16(26 + o, n.length, true);
      if (central) d.setUint32(42, at, true); return b; };
    body.push(h(false), n, data); dir.push(h(true), n); at += 30 + n.length + data.length;
  }
  const size = dir.reduce((s, x) => s + x.length, 0), end = new Uint8Array(22), d = new DataView(end.buffer);
  d.setUint32(0, 0x06054b50, true); d.setUint16(8, files.length, true); d.setUint16(10, files.length, true); d.setUint32(12, size, true); d.setUint32(16, at, true);
  return new Blob([...body, ...dir, end], { type: 'application/zip' });
}
const stamp = t => { const m = Math.round(t * 1000), p = (x, n = 2) => String(x).padStart(n, '0'); return `${p(m / 36e5 | 0)}:${p((m / 6e4 | 0) % 60)}:${p((m / 1e3 | 0) % 60)},${p(m % 1000, 3)}`; };

let chain = Promise.resolve();
onmessage = ({ data: m }) => {
  if (m.type === 'cancel') return void cancelled.add(m.run);
  if (m.type === 'load') return void (ready ??= load()).catch(e => { ready = null; send({ type: 'loadError', message: e.message }); });
  chain = chain.then(() => job(m)).catch(e => { console.error(e); send({ type: 'error', id: m.id, key: m.key, run: m.run, message: e.message || String(e) }); });
};
async function job(m) {
  if (m.type === 'prep') {
    await needText();
    let text = m.text;
    for (const [a, b] of m.fix) text = text.split(a).join(b);
    return send({ type: 'prep', key: m.key, passages: passages(text) });
  }
  if (m.type === 'join') {
    const sr = rate(m.wavs[0]), parts = [];
    m.wavs.forEach((w, i) => { if (i) parts.push(new Float32Array(.22 * sr)); parts.push(level(edges(Float32Array.from(new Int16Array(w.slice(44).buffer), v => v / 32768), sr), m.gain)); });
    const p = pcm(join(parts)), w = wav(p, sr);
    return send({ type: 'done', id: m.id, wav: w, seconds: p.length / sr }, [w.buffer]);
  }
  if (m.type === 'say') {
    if (cancelled.has(m.run)) return;
    await (ready ??= load().catch(e => { ready = null; throw e; }));
    let text = m.text;
    for (const [a, b] of m.fix) text = text.split(a).join(b);
    const cs = chunks(text), parts = [];
    if (!cs.length) throw Error('ไม่มีคำให้อ่านในบรรทัดนี้');
    for (let i = 0; i < cs.length; i++) {
      if (cancelled.has(m.run)) return;
      send({ type: 'progress', id: m.id, run: m.run, done: i, total: cs.length });
      parts.push(level(await speak(cs[i][0], m.voice, m.speed)));
      if (i < cs.length - 1) parts.push(new Float32Array(cs[i][1] / m.speed * SR));
      await new Promise(r => setTimeout(r));      // เปิดทางให้คำสั่งหยุดเข้ามา
    }
    if (cancelled.has(m.run)) return;
    const p = pcm(join(parts)), w = wav(p);
    send({ type: 'done', id: m.id, run: m.run, wav: w, seconds: p.length / SR }, [w.buffer]);
  } else if (m.type === 'export') {
    const sr = rate(m.lines[0].wav), gap = new Int16Array(m.gap * sr), parts = [], srt = []; let t = 0;
    m.lines.forEach((l, i) => {
      if (i) { parts.push(gap); t += gap.length / sr; }
      const p = new Int16Array(l.wav.slice(44).buffer); parts.push(p);
      srt.push(`${i + 1}\n${stamp(t)} --> ${stamp(t += p.length / sr)}\n${l.text}\n`);
    });
    const all = new Int16Array(parts.reduce((s, p) => s + p.length, 0)); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
    const music = mp3(all, sr);
    if (m.format === 'mp3') return send({ type: 'file', id: m.id, blob: new Blob([music], { type: 'audio/mpeg' }) });
    send({ type: 'file', id: m.id, blob: zip([['เสียงพากย์รวม.mp3', music], ['เสียงพากย์รวม.wav', wav(all, sr)], ['ซับไตเติล.srt', new TextEncoder().encode('\ufeff' + srt.join('\n'))],
      ...m.lines.map((l, i) => [`แยกบรรทัด/${String(i + 1).padStart(3, '0')}_${l.name.replace(/[\\/:*?"<>|]/g, '')}.wav`, l.wav])]) });
  }
}
