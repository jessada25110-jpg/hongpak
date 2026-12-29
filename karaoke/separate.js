/* แยกเพลงเป็น 6 แทร็กในเครื่องผู้ใช้ ทำช่วงที่กำลังจะเล่นก่อนเสมอ */
import * as ort from './lib/ort.js';
import { stft, istftAdd, SEG, BINS, FRAMES } from './dsp.js';
const MODEL = 'https://huggingface.co/PepeR0nni/earbox-htdemucs-6s-onnx/resolve/1db365f35e03438e1918fa6f787f979bcdee81d7/htdemucs_6s_core.onnx';
const MODEL_SIZE = 114560331, LAP = 44100, HOP = SEG - LAP; /* แต่ละช่วงซ้อนกัน 1 วินาที */
const STEMS = 6, STORE = 23000; /* เก็บเป็น int16 เผื่อหัวไว้ราว 3 dB */
let session, job = 0, playhead = 0;
const say = (type, o = {}, move = []) => postMessage({ type, ...o }, move);

async function fetchModel() {
  const box = self.caches ? await caches.open('karaoke-model').catch(() => null) : null;
  const hit = box && await box.match(MODEL);
  if (hit) { const b = new Uint8Array(await hit.arrayBuffer()); if (b.length === MODEL_SIZE) return b; await box.delete(MODEL); }
  const r = await fetch(MODEL);
  if (!r.ok) throw Error('โหลดโมเดลไม่ได้ (' + r.status + ')');
  const buf = new Uint8Array(MODEL_SIZE), rd = r.body.getReader(); let n = 0, last = 0;
  for (;;) {
    const { done, value } = await rd.read(); if (done) break;
    if (n + value.length > MODEL_SIZE) throw Error('ไฟล์โมเดลผิดขนาด');
    buf.set(value, n); n += value.length;
    if (n - last > 1e6) { last = n; say('model', { part: n / MODEL_SIZE }); }
  }
  if (n !== MODEL_SIZE) throw Error('โหลดโมเดลไม่ครบ ลองใหม่อีกครั้ง');
  if (box) await box.put(MODEL, new Response(buf)).catch(() => {});
  return buf;
}

async function start() {
  const bytes = await fetchModel();
  say('model', { part: 1 });
  const here = new URL('./lib/', import.meta.url).href;
  const wasm = await fetch(here + 'ort-wasm.bin'); if (!wasm.ok) throw Error('โหลดตัวรันโมเดลไม่ได้');
  ort.env.wasm.wasmPaths = { mjs: here + 'ort-wasm.js' };
  ort.env.wasm.wasmBinary = await wasm.arrayBuffer();
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(8, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)) : 1;
  ort.env.logLevel = 'error';
  let gpu = false;
  try { gpu = !!(navigator.gpu && await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })); } catch {}
  if (gpu) try {
    const s = await ort.InferenceSession.create(bytes, { executionProviders: ['webgpu'] });
    /* บางการ์ดจอสร้างได้แต่รันแล้วพัง จึงลองหนึ่งรอบก่อนใช้จริง */
    await infer(s, new Float32Array(2 * SEG));
    say('engine', { gpu: true }); return s;
  } catch (e) { console.warn('WebGPU ใช้ไม่ได้ เปลี่ยนไปใช้ CPU', e); }
  const s = await ort.InferenceSession.create(bytes, { executionProviders: ['wasm'] });
  say('engine', { gpu: false }); return s;
}

const mag = new Float32Array(4 * BINS * FRAMES);
async function infer(s, mix) {
  const a = new ort.Tensor('float32', mix, [1, 2, SEG]), b = new ort.Tensor('float32', stft(mix, mag), [1, 4, BINS, FRAMES]);
  const o = await s.run({ mix: a, mag: b });
  const wave = new Float32Array(o.wave_out.data), spec = o.spec_out.data;
  for (let i = 0; i < STEMS; i++) istftAdd(spec, i, wave);
  o.wave_out.dispose(); o.spec_out.dispose();
  for (let i = 0; i < wave.length; i += 997) if (!Number.isFinite(wave[i])) throw Error('ผลลัพธ์จากโมเดลเสีย');
  return wave;
}

async function run(id, L, R, have) {
  const T = L.length, count = Math.max(1, Math.ceil((T - LAP) / HOP));
  let sum = 0, sq = 0; for (let i = 0; i < T; i++) { const m = (L[i] + R[i]) / 2; sum += m; sq += m * m; }
  const mean = sum / T, std = Math.sqrt(Math.max(0, sq / T - mean * mean)) + 1e-8;
  const sent = new Set(have), body = new Map(), tail = new Map(), mix = new Float32Array(2 * SEG);
  /* ช่วง k ต้องใช้ผลรอบ k และหางของรอบ k-1 */
  const flush = k => {
    if (sent.has(k) || !body.has(k) || (k && !tail.has(k - 1))) return;
    const w = body.get(k), prev = tail.get(k - 1), len = k === count - 1 ? Math.min(SEG, T - k * HOP) : HOP, pcm = new Int16Array(STEMS * 2 * len);
    for (let c = 0; c < STEMS * 2; c++) for (let i = 0; i < len; i++) {
      let v = w[c * SEG + i]; if (prev && i < LAP) { const x = i / LAP; v = v * x + prev[c * LAP + i] * (1 - x); }
      v = (v * std + mean / STEMS) * STORE; pcm[c * len + i] = v > 32767 ? 32767 : v < -32768 ? -32768 : v;
    }
    body.delete(k); tail.delete(k - 1); sent.add(k);
    say('part', { id, k, at: k * HOP, len, pcm, done: sent.size, count }, [pcm.buffer]);
  };
  say('begin', { id, count, done: sent.size });
  while (sent.size < count) {
    const first = Math.min(count - 1, Math.max(0, Math.floor(playhead / HOP)));
    let k = -1; for (let i = 0; i < count && k < 0; i++) { const j = (first + i) % count; if (!sent.has(j)) k = j; }
    if (k && !tail.has(k - 1)) k--;
    for (let c = 0; c < 2; c++) { const src = c ? R : L; for (let i = 0; i < SEG; i++) { const p = k * HOP + i; mix[c * SEG + i] = p < T ? (src[p] - mean) / std : 0; } }
    const w = await infer(session, mix);
    if (id !== job) return;
    if (!sent.has(k)) body.set(k, w);
    if (k < count - 1 && !sent.has(k + 1)) { const t = new Float32Array(STEMS * 2 * LAP); for (let c = 0; c < STEMS * 2; c++) t.set(w.subarray(c * SEG + HOP, (c + 1) * SEG), c * LAP); tail.set(k, t); }
    flush(k); flush(k + 1);
    await new Promise(r => setTimeout(r)); /* ให้ข้อความเลื่อนเพลงหรือยกเลิกเข้ามาได้ */
    if (id !== job) return;
  }
  say('done', { id });
}

let chain = Promise.resolve();
onmessage = ({ data: m }) => {
  if (m.type === 'at') playhead = m.at;
  if (m.type === 'stop') job = 0;
  if (m.type === 'song') {
    job = m.id; playhead = m.at || 0;
    chain = chain.then(async () => {
      if (job !== m.id) return;
      session ??= await start();
      if (job === m.id) await run(m.id, m.L, m.R, m.have);
    }).catch(e => { console.error(e); say('fail', { id: m.id, text: e.message || String(e) }); });
  }
};
