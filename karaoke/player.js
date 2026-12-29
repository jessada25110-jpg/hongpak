/* กราฟเสียงทั้งหมด: วง -> คีย์ -> ลำโพง และไมค์ -> เอคโค -> ลำโพง */
import Stretch from './lib/stretch.js';
import { SR, SEG } from './dsp.js';
export { SR };
export const HOP = SEG - 44100, partCount = T => Math.max(1, Math.ceil((T - 44100) / HOP));
let ctx, mixer, out, dry, wet, stretch, mic, stream, micGain, echoSend, echoTone, rec, base = { pos: 0, time: 0 }, lag = 0;
export const state = { playing: false, len: 0, key: 0, rate: 1, peak: [0, 0, 0, 0, 0, 0], stems: false };
export let onend = () => {}; export const whenEnd = f => { onend = f; };

export async function ready() {
  if (!ctx) {
    ctx = new AudioContext({ sampleRate: SR, latencyHint: 'interactive' });
    const boot = async () => {
      await ctx.audioWorklet.addModule(new URL('./mixer.js', import.meta.url));
      mixer = new AudioWorkletNode(ctx, 'band-mixer', { numberOfInputs: 0, outputChannelCount: [2] });
      const limit = new DynamicsCompressorNode(ctx, { threshold: -3, knee: 2, ratio: 12, attack: .003, release: .15 });
      out = new GainNode(ctx); out.connect(limit).connect(ctx.destination); out.tap = limit;
      dry = new GainNode(ctx); wet = new GainNode(ctx, { gain: 0 }); mixer.connect(dry).connect(out); wet.connect(out);
      mixer.port.onmessage = ({ data: m }) => { if (m.end) { state.playing = false; onend(); return; } base = m; state.peak = m.peak; state.stems = m.stems; };
    };
    ready.wait = boot();
  }
  ctx.resume(); await ready.wait;
}
export async function decode(blob) {
  const b = await new OfflineAudioContext(2, 1, SR).decodeAudioData(await blob.arrayBuffer());
  const L = b.getChannelData(0); return { L, R: b.numberOfChannels > 1 ? b.getChannelData(1) : L };
}
export function load(L, R) { state.len = L.length; state.playing = false; base = { pos: 0, time: 0 }; mixer.port.postMessage({ type: 'song', L, R, hop: HOP, count: partCount(L.length) }); tune(); }
export const addPart = (k, len, pcm) => mixer.port.postMessage({ type: 'part', k, len, pcm }, [pcm.buffer]);
export const clear = () => { state.len = 0; state.playing = false; base = { pos: 0, time: 0 }; mixer?.port.postMessage({ type: 'clear' }); };
export const gains = g => mixer?.port.postMessage({ type: 'gain', gain: g });
export function play(on) { if (!state.len) return; if (on) { ctx.resume(); if (at() >= state.len / SR - .1) seek(0); base = { pos: base.pos, time: ctx.currentTime }; } else base = { pos: raw(), time: ctx.currentTime }; state.playing = on; mixer.port.postMessage({ type: 'play', on }); }
export function seek(sec) { base = { pos: Math.max(0, Math.min(state.len, sec * SR)), time: ctx.currentTime }; mixer.port.postMessage({ type: 'seek', at: base.pos }); }
const raw = () => Math.min(state.len, base.pos + (state.playing ? (ctx.currentTime - base.time) * state.rate * SR : 0));
/* เวลาที่หูได้ยินจริง หักความหน่วงของลำโพงและตัวปรับคีย์ */
export const at = () => ctx ? Math.max(0, raw() / SR - (state.playing ? ((ctx.outputLatency || 0) + lag) * state.rate : 0)) : 0;

/* เล่นช้าหรือเร็วทำให้เสียงเพี้ยนคีย์ จึงดันคีย์กลับด้วยตัวเดียวกับที่ใช้เปลี่ยนคีย์ */
export async function tune(key = state.key, rate = state.rate) {
  state.key = key; base = { pos: raw(), time: ctx?.currentTime || 0 }; state.rate = rate;
  if (!mixer) return;
  mixer.port.postMessage({ type: 'rate', rate });
  const semis = key - 12 * Math.log2(rate), use = Math.abs(semis) > .01;
  if (use && !stretch) { tune.wait ??= Stretch(ctx); const s = await tune.wait; if (!stretch) { stretch = s; mixer.connect(s); s.connect(wet); s.wait = await s.latency(); } return tune(); }
  if (stretch) stretch.schedule({ active: use, semitones: use ? semis : 0, tonalityHz: 8000 });
  lag = use ? stretch.wait || 0 : 0;
  dry.gain.setTargetAtTime(use ? 0 : 1, ctx.currentTime, .03); wet.gain.setTargetAtTime(use ? 1 : 0, ctx.currentTime, .03);
}

export async function micOn(vol, echo) {
  await ready();
  stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, latency: 0 } });
  mic = ctx.createMediaStreamSource(stream);
  if (!micGain) {
    micGain = new GainNode(ctx); echoSend = new GainNode(ctx);
    const cut = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 90 }), delay = new DelayNode(ctx, { delayTime: .19, maxDelayTime: 1 }), back = new GainNode(ctx, { gain: .38 });
    echoTone = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 3200 }); micGain.input = cut;
    const n = SR * 1.4, ir = ctx.createBuffer(2, n, SR); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
    const room = new ConvolverNode(ctx, { buffer: ir }), roomGain = new GainNode(ctx, { gain: .5 });
    cut.connect(micGain).connect(out); micGain.connect(echoSend); echoSend.connect(delay).connect(echoTone).connect(back).connect(delay); echoTone.connect(out); echoSend.connect(room).connect(roomGain).connect(out);
    micGain.meter = new AnalyserNode(ctx, { fftSize: 512 }); micGain.connect(micGain.meter);
  }
  mic.connect(micGain.input); micSet(vol, echo);
}
export function micSet(vol, echo) { if (!micGain) return; micGain.gain.setTargetAtTime(vol, ctx.currentTime, .02); echoSend.gain.setTargetAtTime(echo * .7, ctx.currentTime, .02); }
export function micOff() { stream?.getTracks().forEach(t => t.stop()); mic?.disconnect(); stream = mic = null; }
const wave = new Float32Array(512);
export function micLevel() { if (!mic) return 0; micGain.meter.getFloatTimeDomainData(wave); let m = 0; for (const x of wave) m = Math.max(m, Math.abs(x)); return m; }

export function record() {
  const d = ctx.createMediaStreamDestination(); out.tap.connect(d);
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)), bits = [];
  rec = new MediaRecorder(d.stream, { mimeType: type, audioBitsPerSecond: 192000 });
  rec.ondataavailable = e => bits.push(e.data);
  const done = new Promise(ok => { rec.onstop = () => { out.tap.disconnect(d); ok({ blob: new Blob(bits, { type }), ext: type.includes('mp4') ? 'm4a' : 'webm' }); }; });
  rec.start(1000); return { stop: () => { rec.state !== 'inactive' && rec.stop(); return done; } };
}
