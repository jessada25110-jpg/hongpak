/* เครื่องเล่น 6 แทร็กใน AudioWorklet ช่วงที่ยังแยกไม่เสร็จเล่นต้นฉบับแทน (ลดเสียงร้องแบบหักกลางให้ก่อน) */
const STORE = 23000, STEMS = 6, VOCAL = 3;
class Mixer extends AudioWorkletProcessor {
  constructor() {
    super();
    this.clear(); this.gain = new Float32Array(STEMS).fill(1); this.want = new Float32Array(STEMS).fill(1);
    this.port.onmessage = ({ data: m }) => {
      if (m.type === 'song') { this.clear(); this.L = m.L; this.R = m.R; this.len = m.L.length; this.hop = m.hop; this.last = m.count - 1; this.pos = m.at || 0; }
      if (m.type === 'part' && this.L) this.parts[m.k] = { pcm: m.pcm, len: m.len };
      if (m.type === 'gain') this.want.set(m.gain);
      if (m.type === 'play') this.on = m.on;
      if (m.type === 'rate') this.rate = m.rate;
      if (m.type === 'seek') { this.pos = Math.max(0, Math.min(this.len, m.at)); this.fade = 0; this.tell(); }
      if (m.type === 'clear') this.clear();
    };
  }
  clear() { this.L = this.R = null; this.len = 0; this.pos = 0; this.hop = 1; this.last = 0; this.parts = []; this.on = false; this.rate = this.rate || 1; this.fade = 0; this.blend = 0; this.lpA = this.lpB = 0; this.peak = new Float32Array(STEMS); this.tick = 0; }
  tell() { this.port.postMessage({ pos: this.pos, time: currentTime, peak: Array.from(this.peak), stems: this.blend > .5 }); this.peak.fill(0); this.tick = 0; }
  process(_, [out]) {
    const [oL, oR = out[0]] = out, n = oL.length, g = this.gain, w = this.want, peak = this.peak;
    for (let i = 0; i < n; i++) {
      for (let s = 0; s < STEMS; s++) { const d = w[s] - g[s]; g[s] = Math.abs(d) < 1e-5 ? w[s] : g[s] + d * .0015; }
      this.fade += ((this.on ? 1 : 0) - this.fade) * .004; if (!this.on && this.fade < 1e-5) this.fade = 0;
      if (!this.L || (!this.on && this.fade < 1e-4)) { oL[i] = oR[i] = 0; continue; }
      const p = Math.floor(this.pos), f = this.pos - p;
      if (p >= this.len - 1) { oL[i] = oR[i] = 0; if (this.on) { this.on = false; this.port.postMessage({ end: true }); } continue; }
      /* ต้นฉบับ: หักส่วนที่อยู่กลางออกตามระดับเสียงร้อง แต่เก็บเบสไว้ */
      const a = this.L[p] + (this.L[p + 1] - this.L[p]) * f, b = this.R[p] + (this.R[p + 1] - this.R[p]) * f;
      const mid = (a + b) / 2; this.lpA += (mid - this.lpA) * .02; this.lpB += (this.lpA - this.lpB) * .02;
      const v = Math.min(1, g[VOCAL]), cut = (mid - this.lpB) * (1 - v);
      let l = a - cut, r = b - cut;
      const k = Math.min(Math.floor(p / this.hop), this.last), at = p - k * this.hop, part = this.parts[k], has = !!part && at < part.len;
      this.blend += ((has ? 1 : 0) - this.blend) * .002;
      if (has) {
        const L = part.len, d = part.pcm, e = at + 1 < L ? 1 : 0; let x = 0, y = 0;
        for (let s = 0; s < STEMS; s++) {
          const q = s * 2 * L + at, c = (d[q] + (d[q + e] - d[q]) * f) / STORE * g[s], h = (d[q + L] + (d[q + L + e] - d[q + L]) * f) / STORE * g[s];
          x += c; y += h; const m = Math.abs(c + h) / 2; if (m > peak[s]) peak[s] = m;
        }
        l += (x - l) * this.blend; r += (y - r) * this.blend;
      } else { const m = Math.abs(mid); for (let s = 0; s < STEMS; s++) if (m * g[s] > peak[s]) peak[s] = m * g[s]; }
      oL[i] = l * this.fade; oR[i] = r * this.fade;
      this.pos += this.rate;
    }
    if (this.L && ++this.tick > 14) this.tell();
    return true;
  }
}
registerProcessor('band-mixer', Mixer);
