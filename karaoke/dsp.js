/* STFT / iSTFT ให้ตรงกับที่ HTDemucs ใช้ (n_fft 4096, hop 1024, hann, normalized) ทำสองช่องพร้อมกันใน FFT เดียว */
export const SR = 44100, SEG = 343980, FRAMES = 336, BINS = 2048;
const N = 4096, HOP = 1024, PAD = 1536, HALF = N / 2, NORM = 1 / Math.sqrt(N);
const win = new Float32Array(N), cos = new Float32Array(HALF), sin = new Float32Array(HALF), rev = new Uint16Array(N);
for (let i = 0; i < N; i++) { win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N); let r = 0; for (let b = 0; b < 12; b++) r |= (i >> b & 1) << (11 - b); rev[i] = r; }
for (let i = 0; i < HALF; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = -Math.sin(2 * Math.PI * i / N); }
const re = new Float32Array(N), im = new Float32Array(N);

/* ข้อมูลใน re/im ต้องเรียงแบบกลับบิตมาแล้ว */
function fft() {
  for (let size = 2; size <= N; size <<= 1) {
    const h = size >> 1, step = N / size;
    for (let i = 0; i < N; i += size) for (let j = i, k = 0; j < i + h; j++, k += step) {
      const l = j + h, c = cos[k], s = sin[k], x = re[l] * c - im[l] * s, y = re[l] * s + im[l] * c;
      re[l] = re[j] - x; im[l] = im[j] - y; re[j] += x; im[j] += y;
    }
  }
}

/* mix = [ซ้าย SEG ค่า, ขวา SEG ค่า] -> [ซ้ายจริง, ซ้ายจินตภาพ, ขวาจริง, ขวาจินตภาพ] แต่ละก้อน BINS x FRAMES */
export function stft(mix, out = new Float32Array(4 * BINS * FRAMES)) {
  const total = FRAMES * HOP + 2 * PAD, wrap = (i, n) => { const p = 2 * (n - 1); i = Math.abs(i) % p; return i < n ? i : p - i; };
  const at = i => wrap(wrap(i, total) - PAD, SEG), A = BINS * FRAMES;
  for (let t = 0; t < FRAMES; t++) {
    const start = (t + 2) * HOP - HALF;
    const inside = start >= PAD && start - PAD + N <= SEG;
    for (let i = 0; i < N; i++) { const p = inside ? start - PAD + i : at(start + i), r = rev[i], w = win[i] * NORM; re[r] = mix[p] * w; im[r] = mix[SEG + p] * w; }
    fft();
    for (let f = 0, o = t; f < BINS; f++, o += FRAMES) {
      const g = (N - f) & (N - 1), a = re[f], b = im[f], c = re[g], d = im[g];
      out[o] = (a + c) / 2; out[A + o] = (b - d) / 2; out[2 * A + o] = (b + d) / 2; out[3 * A + o] = (c - a) / 2;
    }
  }
  return out;
}

/* บวกเสียงที่แปลงกลับของแทร็กที่ s เข้าไปใน wave (แทร็ก x 2 ช่อง x SEG) */
export function istftAdd(spec, s, wave) {
  const A = BINS * FRAMES, base = s * 4 * A, L = s * 2 * SEG, R = L + SEG, scale = NORM / 1.5;
  for (let t = 0; t < FRAMES; t++) {
    re.fill(0); im.fill(0);
    for (let f = 0, o = base + t; f < BINS; f++, o += FRAMES) {
      const lr = spec[o], li = f ? spec[A + o] : 0, rr = spec[2 * A + o], ri = f ? spec[3 * A + o] : 0;
      /* Z = L + iR แล้วใช้ conj(FFT(conj Z)) แทน inverse */
      const p = rev[f]; re[p] = lr - ri; im[p] = -(li + rr);
      if (f) { const q = rev[N - f]; re[q] = lr + ri; im[q] = -(rr - li); }
    }
    fft();
    const start = (t + 2) * HOP - HALF - PAD, from = Math.max(0, -start), to = Math.min(N, SEG - start);
    for (let i = from; i < to; i++) { const w = win[i] * scale; wave[L + start + i] += re[i] * w; wave[R + start + i] -= im[i] * w; }
  }
}
