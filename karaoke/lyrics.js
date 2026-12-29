/* อ่าน LRC เป็นบรรทัดพร้อมเวลา ถ้าไม่มีเวลาเลยคืน synced: false */
export function parse(text) {
  const lines = []; let synced = false, off = 0;
  for (const row of String(text || '').split(/\r?\n/)) {
    const o = row.match(/^\s*\[offset:\s*([+-]?\d+)\s*\]/i); if (o) { off = +o[1] / 1000; continue; }
    if (/^\s*\[[a-z#]+:.*\]\s*$/i.test(row)) continue;
    const stamps = [...row.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)], words = row.replace(/\[\d+:\d+(?:[.:]\d+)?\]/g, '').replace(/<\d+:\d+(?:[.:]\d+)?>/g, '').trim();
    if (stamps.length) { synced = true; for (const s of stamps) lines.push({ t: Math.max(0, +s[1] * 60 + parseFloat(s[2].replace(':', '.')) - off), words }); }
    else if (words) lines.push({ t: null, words });
  }
  if (!synced) return { synced, lines };
  const timed = lines.filter(l => l.t !== null).sort((a, b) => a.t - b.t);
  return { synced, lines: timed.map((l, i) => ({ ...l, end: Math.min(timed[i + 1]?.t ?? Infinity, l.t + .8 + [...l.words].length * .24) })).filter(l => l.words) };
}
export const toLrc = lines => lines.map(l => { const c = Math.max(0, Math.round(l.t * 100)); return `[${String(Math.floor(c / 6000)).padStart(2, '0')}:${String(Math.floor(c / 100) % 60).padStart(2, '0')}.${String(c % 100).padStart(2, '0')}]${l.words}`; }).join('\n');

/* ชื่อเพลงจากแท็ก ID3v2 ถ้าไม่มีค่อยเดาจากชื่อไฟล์ */
export async function nameOf(f) {
  const tag = {};
  try {
    const h = new Uint8Array(await f.slice(0, 262144).arrayBuffer());
    if (h[0] === 73 && h[1] === 68 && h[2] === 51 && h[3] >= 3) {
      const safe = p => h[p] << 21 | h[p + 1] << 14 | h[p + 2] << 7 | h[p + 3], end = Math.min(h.length, 10 + safe(6));
      for (let p = 10; p + 10 < end && h[p];) {
        const id = String.fromCharCode(...h.subarray(p, p + 4)), n = h[3] === 4 ? safe(p + 4) : (h[p + 4] << 24 | h[p + 5] << 16 | h[p + 6] << 8 | h[p + 7]) >>> 0;
        if (n > end - p) break;
        if (id === 'TIT2' || id === 'TPE1') {
          const e = h[p + 10], d = h.subarray(p + 11, p + 10 + n);
          /* ไฟล์ไทยเก่ามักบอกว่าเป็น Latin-1 แต่จริงๆ เป็น TIS-620 */
          tag[id] = new TextDecoder(e === 1 ? (d[0] === 254 ? 'utf-16be' : 'utf-16le') : e === 2 ? 'utf-16be' : e === 3 ? 'utf-8' : d.some(x => x >= 161) ? 'windows-874' : 'latin1').decode(d).replace(/\0[\s\S]*$/, '').trim();
        }
        p += 10 + n;
      }
    }
  } catch {}
  const plain = f.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ').replace(/[\[(【][^\])】]*(official|mv|m\/v|lyric|audio|video|karaoke|คาราโอเกะ|เนื้อเพลง|hd|4k)[^\])】]*[\])】]/gi, '').replace(/^\s*\d{1,3}[\s.\-]+(?=\D)/, '').replace(/\s+/g, ' ').trim();
  const cut = plain.split(/\s+[-–—|]\s+/);
  return { title: tag.TIT2 || (cut.length > 1 ? cut.slice(1).join(' ') : plain) || 'ไม่มีชื่อ', artist: tag.TPE1 || (cut.length > 1 ? cut[0] : '') };
}
