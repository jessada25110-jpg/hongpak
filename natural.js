// เสียงธรรมชาติ: ZONOS3-Mini (Zyphra) ทำงานบนการ์ดจอของเครื่องผู้ใช้ผ่าน WebGPU
let eng, up, vec;
const base = new URL('natural/', import.meta.url).href;

export async function supported() {
  try { const a = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }); return !!a && a.limits.maxStorageBufferBindingSize >= 128 << 20; } catch { return false; }
}
export const phone = () => navigator.userAgentData?.mobile ?? (/Android|iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1));

export function load(onProgress) {
  return up ??= (async () => {
    eng = await import('./natural/engine.js');
    vec ??= await (await fetch(new URL('voices-natural.json', import.meta.url))).json();
    await eng.engine.init(p => onProgress(p.loaded / p.total), { base });
  })().catch(e => { up = null; throw e; });
}

// ความแรงของอารมณ์ตามค่าที่ผู้สร้างโมเดลวัดไว้
export const MOODS = {
  '': ['ปกติ', {}], happy: ['ดีใจ', { 'emotions.happy': 4 }], sad: ['เศร้า', { 'emotions.sad': 6 }], angry: ['โกรธ', { 'emotions.angry': 2.5 }],
  scared: ['กลัว', { 'emotions.scared': 7 }], calm: ['สงบ', { 'emotions.serene': 4 }], whisper: ['กระซิบ', { 'delivery.whisper': 1.5 }], loud: ['ตะโกน', { 'delivery.loud': 2 }],
};
// ความเร็ว -> ระดับการสั่ง จากตารางเวลาของโมเดล
const TEMPO = [[.69, -1], [1, 0], [1.28, 1], [1.59, 2]];
function tempo(x) { for (let i = 1; i < TEMPO.length; i++) { const [a, p] = TEMPO[i - 1], [b, q] = TEMPO[i]; if (x <= b) return p + (q - p) * (x - a) / (b - a); } return 2; }

export async function say(text, voice, { mood = '', speed = 1, seed, signal } = {}) {
  const controls = { ...MOODS[mood]?.[1] };
  if (Math.abs(speed - 1) > .01) controls['delivery.tempo'] = tempo(speed);
  const r = await eng.localFetch('/v2/generate', { method: 'POST', signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({
    text, language: 'th', text_normalization: false, stream: false, format: 'wav', speaker_mode: 'embedding', speaker_embedding_base64: vec[voice] ?? voice, speaker_embedding_name: 'v.npy',
    laci: true, seed, ...(Object.keys(controls).length && { controls }) }) });
  if (!r.ok) throw Error((await r.text()).slice(0, 200));
  return new Uint8Array(await r.arrayBuffer());
}

// เสียงของผู้ใช้เอง: ไฟล์เสียง -> เวกเตอร์เสียง 192 ตัวเลข (เก็บในรูป .npy base64)
export async function learn(file, onProgress) {
  eng.engine.onEncoderProgress(p => onProgress(p.loaded / p.total));
  const b = new Uint8Array(await file.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  const h = { 'content-type': 'application/json', 'X-TTS-Session-ID': 'hongpak' };
  const mk = await eng.localFetch('/v2/speakers', { method: 'POST', headers: h, body: JSON.stringify({ speaker_audio_base64: btoa(s), speaker_audio_name: 'a.wav' }) });
  if (!mk.ok) throw Error('อ่านไฟล์เสียงนี้ไม่ได้ ลองใช้ MP3 หรือ WAV');
  const r = await eng.localFetch(`/v2/speakers/${(await mk.json()).id}/embedding`, { headers: h });
  if (!r.ok) throw Error('เรียนรู้เสียงนี้ไม่สำเร็จ ลองใช้คลิปที่สั้นกว่า 60 วินาที');
  const v = Float32Array.from((await r.json()).embedding), head = atob(Object.values(vec)[0]).slice(0, 128);
  return btoa(head + String.fromCharCode(...new Uint8Array(v.buffer)));
}
