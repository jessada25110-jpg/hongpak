import * as P from './player.js';
import * as DB from './store.js';
import * as S from './sources.js';
import { parse, toLrc, nameOf } from './lyrics.js';
const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const ico = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, PLAY = 'M6 3v18l15-9z', PAUSE = 'M5 4h5v16H5zM14 4h5v16h-5z';
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const err = t => { $('err').textContent = t || ''; };

/* ---------- วงดนตรี ลำดับช่องตามโมเดล: กลอง เบส อื่นๆ ร้อง กีตาร์ เปียโน ---------- */
const K = '#241a10';
const BAND = [
  { s: 3, n: 'เสียงร้อง', h: '#6b2f12', hair: '<path d="M20 50C20 26 34 17 50 17s30 9 30 33C70 46 62 38 58 30 50 42 34 46 20 50z"/>', back: '<path d="M16 50C12 18 34 8 50 8s38 10 34 42l4 38H72V50H28v38H12z"/>', gear: `<path d="M66 88l8 20" stroke="${K}" stroke-width="7" stroke-linecap="round"/><circle cx="63" cy="81" r="9" fill="#d42f1c" stroke="${K}" stroke-width="2.5"/>` },
  { s: 0, n: 'กลอง', h: '#1e6b47', hair: '<path d="M20 44C20 22 36 13 50 13s30 9 30 31H20z"/><path d="M18 40h52c14 0 24 3 26 8-10 1-24 0-30-1H18z" fill="#164f35"/>', back: '', gear: `<rect x="24" y="90" width="52" height="24" rx="4" fill="#d42f1c" stroke="${K}" stroke-width="2.5"/><ellipse cx="50" cy="90" rx="26" ry="7" fill="#fffdf6" stroke="${K}" stroke-width="2.5"/><path d="M14 70l26 18M86 70L60 88" stroke="${K}" stroke-width="4" stroke-linecap="round"/>` },
  { s: 1, n: 'เบส', h: '#241a10', hair: '<path d="M19 48C16 22 34 13 52 13s32 11 29 35l-6-14c-16 2-34 0-46-6-4 6-8 12-10 20z"/>', back: '', gear: `<path d="M44 103L96 72" stroke="${K}" stroke-width="8" stroke-linecap="round"/><path d="M44 103L96 72" stroke="#8a4a12" stroke-width="4"/><path d="M22 98c2-10 14-10 19-5 5-4 13-1 11 7-1 8-9 8-13 12-7 5-20-2-17-14z" fill="#1f4f8f" stroke="${K}" stroke-width="2.5"/>` },
  { s: 4, n: 'กีตาร์', h: '#8a4a12', hair: '<path d="M19 50l-5-18 11 3-2-16 14 7 5-15 11 12 12-11 1 15 14-3-4 14 9 6-9 6C70 40 60 34 50 34S28 40 19 50z"/>', back: '', gear: `<path d="M44 101L92 76" stroke="${K}" stroke-width="8" stroke-linecap="round"/><path d="M44 101L92 76" stroke="#fffdf6" stroke-width="4"/><circle cx="30" cy="103" r="12" fill="#e07b1a" stroke="${K}" stroke-width="2.5"/><circle cx="46" cy="96" r="9" fill="#e07b1a" stroke="${K}" stroke-width="2.5"/><circle cx="38" cy="99" r="4" fill="${K}"/>` },
  { s: 5, n: 'เปียโน', h: '#1f4f8f', hair: '<path d="M20 52V42C22 24 36 17 50 17s28 7 30 25v10L70 40H30z"/>', back: '<path d="M14 56C10 20 32 10 50 10s40 10 36 46c0 12-4 18-10 18H24c-6 0-10-6-10-18z"/>', gear: `<rect x="10" y="92" width="80" height="20" rx="3" fill="#fffdf6" stroke="${K}" stroke-width="2.5"/><path d="M21 93v11M32 93v11M43 93v11M57 93v11M68 93v11M79 93v11" stroke="${K}" stroke-width="5"/>` },
  { s: 2, n: 'เครื่องอื่น', h: '#a3264f', hair: '<path d="M20 50C18 24 34 15 50 15s32 9 30 35c-4-8-10-12-16-20-10 8-30 10-44 20z"/>', back: '<path d="M72 20c26-2 26 34 14 56-8-6-10-24-16-34z"/>', gear: `<path d="M30 92l46 14" stroke="${K}" stroke-width="3"/><path d="M30 101c0-9 11-10 15-4 6-3 14 2 12 8-3 9-27 8-27-4z" fill="#a3561a" stroke="${K}" stroke-width="2.5"/><path d="M22 84l54 8" stroke="${K}" stroke-width="2.5" stroke-linecap="round"/>` },
];
$('band').innerHTML = BAND.map((b, i) => `<div class="who" data-i="${i}"><button aria-pressed="true" aria-label="${b.n}"><svg viewBox="0 0 100 116" aria-hidden="true"><g class="body"><g fill="${b.h}">${b.back}</g><circle cx="50" cy="54" r="31" fill="#fffdf6" stroke="${K}" stroke-width="2.5"/><g fill="${b.h}">${b.hair}</g><g class="open" fill="${K}"><circle cx="39" cy="56" r="3.4"/><circle cx="61" cy="56" r="3.4"/><path class="mouth" d="M42 68q8 7 16 0-8 2-16 0z" fill="#7c1d12" stroke="#7c1d12" stroke-width="1.5" stroke-linejoin="round"/></g><path class="zz" d="M34 57q5 4 10 0M56 57q5 4 10 0M46 70h8" fill="none" stroke="${K}" stroke-width="2.8" stroke-linecap="round"/></g><g class="gear">${b.gear}</g></svg><span class="b">${b.n}</span><small></small></button><input type="range" min="0" max="1.5" step="0.05" value="1" aria-label="ความดัง${b.n}"></div>`).join('');
const whos = [...document.querySelectorAll('.who')], vol = BAND.map(() => 1), on = BAND.map(() => true);
function band() {
  const g = [0, 0, 0, 0, 0, 0];
  whos.forEach((w, i) => {
    const live = on[i] && vol[i] > 0; g[BAND[i].s] = live ? vol[i] : 0;
    w.firstElementChild.setAttribute('aria-pressed', live); w.querySelector('small').textContent = live ? `${Math.round(vol[i] * 100)}%` : 'ปิดอยู่'; w.lastElementChild.value = vol[i];
  });
  P.gains(g);
  const rest = on.slice(1).every(Boolean) && vol.slice(1).every(v => v === 1), v = on[0] ? vol[0] : 0;
  const m = !rest ? '' : v === 0 ? 'sing' : v === .35 ? 'help' : v === 1 ? 'all' : '';
  document.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
}
whos.forEach((w, i) => {
  w.firstElementChild.onclick = () => { if (on[i] && vol[i] > 0) on[i] = false; else { on[i] = true; if (!vol[i]) vol[i] = 1; } band(); };
  w.lastElementChild.oninput = e => { vol[i] = +e.target.value; on[i] = vol[i] > 0; band(); };
});
document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { on.fill(true); vol.fill(1); if (b.dataset.m === 'sing') on[0] = false; if (b.dataset.m === 'help') vol[0] = .35; band(); });

/* ---------- ตัวแยกเสียง ---------- */
let song = null, lyr = { synced: false, lines: [] }, turn = 0, made = [], count = 1, began = 0, beganDone = 0, worker, keep = true;
function sep() {
  if (worker) return worker;
  worker = new Worker(new URL('./separate.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data: m }) => {
    if (m.type === 'model') return work(m.part < 1 ? `กำลังโหลดตัวแยกเสียง ${Math.round(m.part * 100)}% (ครั้งแรกครั้งเดียว)` : 'กำลังเปิดตัวแยกเสียง');
    if (m.type === 'engine') { sep.gpu = m.gpu; return; }
    if (m.id !== turn || !song) return;
    if (m.type === 'begin') { began = performance.now(); beganDone = m.done; work('กำลังแยกเครื่องดนตรี'); }
    if (m.type === 'part') {
      const id = song.id, rec = { len: m.len, pcm: m.pcm };
      const go = () => { if (m.id === turn) P.addPart(m.k, m.len, m.pcm); };
      (keep ? DB.savePart(id, m.k, rec).catch(() => { keep = false; }) : Promise.resolve()).then(go);
      made[m.k] = true; paint();
      const left = (performance.now() - began) / Math.max(1, m.done - beganDone) * (m.count - m.done) / 1000;
      work(`แยกเครื่องดนตรีแล้ว ${Math.round(m.done / m.count * 100)}%` + (m.done < m.count ? ` เหลือราว ${left > 90 ? Math.ceil(left / 60) + ' นาที' : Math.ceil(left) + ' วินาที'} ฟังระหว่างรอได้` + (sep.gpu === false && left > 90 ? ' (เครื่องนี้ใช้การ์ดจอไม่ได้ จึงช้าหน่อย)' : '') : ''));
    }
    if (m.type === 'done') { work(keep ? '' : 'พื้นที่ในเครื่องไม่พอ เพลงนี้จะไม่ถูกจำไว้'); library(); }
    if (m.type === 'fail') { work(''); err('แยกเครื่องดนตรีไม่สำเร็จ: ' + m.text + ' ตอนนี้ลดเสียงร้องแบบคร่าวๆ ได้อย่างเดียว'); }
  };
  worker.onerror = e => { work(''); err('เปิดตัวแยกเสียงไม่ได้ ' + (e.message || '')); worker = null; };
  return worker;
}
const work = t => { $('work').textContent = t; };
function paint() { const c = $('made'), x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.fillStyle = getComputedStyle($('stage')).color; const T = P.state.len / P.HOP || 1; for (let k = 0; k < count; k++) if (made[k]) x.fillRect(k / T * c.width, 0, (k === count - 1 ? c.width : c.width / T + 1), c.height); }

/* ---------- เปิดเพลง ---------- */
const fresh = () => { turn++; worker?.postMessage({ type: 'stop' }); P.clear(); $('tube').replaceChildren(); $('tube').hidden = true; $('words').hidden = false; song = null; made = []; tapping = null; btn(); err(''); work(''); };
function screen(x) { $('idle').hidden = x !== 'idle'; $('show').hidden = x === 'idle'; $('transport').hidden = x !== 'song'; document.body.dataset.x = x; }
async function openBlob(blob, info) {
  fresh(); const id = turn; screen('song'); head(info); say('กำลังเปิดเพลง');
  try {
    await P.ready(); const { L, R } = await P.decode(blob); if (id !== turn) return;
    if (L.length > 12 * 60 * P.SR) throw Error('ยาวเกิน 12 นาที ใช้เพลงที่สั้นกว่านี้');
    if (L.length < P.SR) throw Error('ไฟล์สั้นเกินไป');
    const old = info.id && (await DB.songs().catch(() => [])).find(s => s.id === info.id);
    song = { added: Date.now(), offset: 0, lyrics: '', ...info, ...old, id: info.id || crypto.randomUUID?.() || String(Date.now()), sec: L.length / P.SR };
    count = P.partCount(L.length); made = Array(count).fill(false); keep = true;
    const have = old ? await DB.partKeys(song.id).catch(() => []) : [];
    if (!old) try { await DB.save(song); await DB.saveFile(song.id, blob); navigator.storage?.persist?.(); } catch { keep = false; }
    if (id !== turn) return;
    P.load(L.slice(), R.slice()); band(); $('seek').max = song.sec; $('t1').textContent = mmss(song.sec);
    setLyrics(song.lyrics); P.play(true); btn(); library();
    for (const k of have) { const p = await DB.part(song.id, k); if (id !== turn) return; P.addPart(k, p.len, p.pcm); made[k] = true; }
    paint();
    if (have.length < count) { const l = L.slice(), r = R.slice(); sep().postMessage({ type: 'song', id, L: l, R: r, have, at: P.at() * P.SR }, [l.buffer, r.buffer]); }
    if (!song.lyrics) autoLyrics(id);
  } catch (e) { if (id === turn) { console.error(e); fresh(); screen('idle'); err('เปิดเพลงนี้ไม่ได้: ' + (/decode/i.test(e.name + e.message) ? 'เบราว์เซอร์อ่านไฟล์แบบนี้ไม่ออก' : e.message)); } }
}
const head = i => { $('title').textContent = i.title || ''; $('artist').textContent = i.artist || ''; };
const openFile = async (f, extra) => { if (!f) return; picking = true; scrollTo({ top: 0, behavior: 'smooth' }); openBlob(f, { ...await nameOf(f), ...extra }); };
async function openTrack(t) {
  const old = (await DB.songs().catch(() => [])).find(s => s.id === t.key); if (old) return openSaved(old.id);
  P.ready().catch(() => {}); fresh(); const id = turn; screen('song'); head(t); say('กำลังโหลดเพลง'); scrollTo({ top: 0, behavior: 'smooth' });
  try { const b = await S.download(await t.url(), p => { if (id === turn) say(`กำลังโหลดเพลง ${Math.round(p * 100)}%`); }); if (id === turn) openBlob(b, { id: t.key, title: t.title, artist: t.artist, from: t.from, page: t.page }); }
  catch (e) { if (id === turn) { fresh(); screen('idle'); err('โหลดเพลงจาก ' + t.from + ' ไม่ได้ ลองเพลงอื่น'); } }
}
async function openSaved(id) { P.ready().catch(() => {}); const s = (await DB.songs()).find(x => x.id === id), b = await DB.file(id); if (s && b) { scrollTo({ top: 0, behavior: 'smooth' }); openBlob(b, s); } else err('ไม่พบไฟล์เพลงนี้ในเครื่องแล้ว'); }
let extra = null, picking = false; /* กำลังเลือกหรือเปิดไฟล์ ห้ามรีโหลดหน้า */
$('pick').onclick = () => { picking = true; extra = null; $('file').click(); };
$('file').onchange = e => { openFile(e.target.files[0], extra); extra = null; e.target.value = ''; };
$('change').onclick = () => { fresh(); screen('idle'); $('q').focus(); };
addEventListener('dragover', e => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); $('screen').classList.add('drop'); } });
addEventListener('dragleave', e => { if (!e.relatedTarget) $('screen').classList.remove('drop'); });
addEventListener('drop', e => { e.preventDefault(); $('screen').classList.remove('drop'); openFile(e.dataTransfer.files[0]); });

/* ---------- เล่น ---------- */
const btn = () => { $('play').innerHTML = ico(P.state.playing ? PAUSE : PLAY); $('play').setAttribute('aria-label', P.state.playing ? 'หยุด' : 'เล่น'); };
const toggle = () => { P.play(!P.state.playing); btn(); };
const jump = s => { P.seek(s); worker?.postMessage({ type: 'at', at: s * P.SR }); };
$('play').onclick = toggle; P.whenEnd(btn);
let drag = false; $('seek').oninput = e => { drag = true; $('t0').textContent = mmss(+e.target.value); }; $('seek').onchange = e => { drag = false; jump(+e.target.value); };
addEventListener('keydown', e => {
  if (!song || $('lyr').open || e.target.closest('input,textarea,button,summary,a') || e.ctrlKey || e.metaKey) return;
  if (e.code === 'Space') { e.preventDefault(); tapping ? tap() : toggle(); }
  if (e.code === 'ArrowLeft') jump(Math.max(0, P.at() - 5)); if (e.code === 'ArrowRight') jump(P.at() + 5);
});
document.querySelectorAll('[data-key]').forEach(b => b.onclick = () => { const k = Math.max(-7, Math.min(7, P.state.key + +b.dataset.key)); $('key').textContent = k > 0 ? '+' + k : k; P.tune(k); });
$('rate').oninput = e => { $('rateO').textContent = +e.target.value + 'x'; P.tune(P.state.key, +e.target.value); };

/* ---------- ไมค์และอัดเสียง ---------- */
let micLive = false, rec = null;
$('mic').onclick = async () => {
  if (micLive) { if (rec) await stopRec(); P.micOff(); micLive = false; }
  else try { err(''); await P.micOn(+$('micV').value, +$('micE').value); micLive = true; } catch (e) { return err(e.name === 'NotAllowedError' ? 'ยังไม่ได้อนุญาตให้ใช้ไมค์ กดไอคอนข้างช่องที่อยู่เว็บแล้วเปิดไมโครโฟน' : 'เปิดไมค์ไม่ได้ ตรวจว่าเสียบไมค์แล้ว'); }
  $('mic').setAttribute('aria-pressed', micLive); $('mic').textContent = micLive ? 'ปิดไมค์' : 'เปิดไมค์'; $('micset').hidden = !micLive; $('rec').hidden = !micLive || !window.MediaRecorder;
  if (micLive) err('ใส่หูฟังด้วย ไม่งั้นไมค์จะหอน');
};
$('micV').oninput = $('micE').oninput = () => P.micSet(+$('micV').value, +$('micE').value);
async function stopRec() { const r = await rec.stop(); rec = null; $('rec').textContent = 'อัดเสียงที่ร้อง'; const a = document.createElement('a'); a.href = URL.createObjectURL(r.blob); a.download = `${(song?.title || 'ร้องเพลง').replace(/[\\/:*?"<>|]/g, ' ')}.${r.ext}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
$('rec').onclick = () => { if (rec) stopRec(); else { rec = P.record(); $('rec').textContent = 'หยุดอัดและบันทึกไฟล์'; } };

/* ---------- เนื้อเพลง ---------- */
let shown = '', tapping = null, noLyrics = '';
const say = t => { shown = ''; $('words').className = 'words'; $('words').innerHTML = `<p class="msg">${esc(t)}</p>`; };
const under = h => `<div class="under">${h}</div>`, EDIT = '<button class="btn small" data-a="edit">เปลี่ยนเนื้อ</button>';
function setLyrics(text) {
  lyr = parse(text); shown = ''; tapping = null;
  const w = $('words');
  if (!lyr.lines.length) { w.className = 'words'; w.innerHTML = `<p class="msg">${noLyrics || 'กำลังหาเนื้อเพลง'}</p>` + under('<button class="btn small" data-a="edit">หาหรือใส่เนื้อเอง</button>'); return; }
  if (!lyr.synced) { w.className = 'words plain'; w.innerHTML = under('<button class="btn small" data-a="tap">จับเวลาเนื้อเอง</button>' + EDIT) + lyr.lines.map(l => `<p>${esc(l.words)}</p>`).join(''); w.scrollTop = 0; return; }
  w.className = 'words'; w.innerHTML = '<div id="lines"></div>' + under('<button class="btn small" data-a="late" aria-label="เลื่อนเนื้อให้ช้าลง">เนื้อช้าลง</button><button class="btn small" data-a="soon" aria-label="เลื่อนเนื้อให้เร็วขึ้น">เนื้อเร็วขึ้น</button>' + EDIT);
}
function drawLyrics() {
  if (!lyr.synced || !lyr.lines.length || !$('lines')) return;
  const t = P.at() - (song.offset || 0), a = lyr.lines; let i = -1; while (i + 1 < a.length && a[i + 1].t <= t) i++;
  const next = a[i + 1], gap = !next ? 0 : next.t - (i < 0 ? 0 : a[i].end), idle = next && t > (i < 0 ? -1 : a[i].end + .6) && gap > 4;
  const key = idle ? 'w' + i : 'l' + i;
  if (key !== shown) {
    shown = key; const L = a[idle || i < 0 ? i + 1 : i], N = a[idle || i < 0 ? i + 2 : i + 1];
    $('lines').innerHTML = `<div class="wait"${idle ? '' : ' hidden'}><i></i><i></i><i></i></div><div class="ln"><span>${esc(L.words)}</span></div><div class="next">${esc(N?.words || '')}</div>`;
  }
  if (idle) $('lines').querySelectorAll('.wait i').forEach((d, n) => d.classList.toggle('off', next.t - t < 3 - n));
  $('lines').querySelector('.ln').style.setProperty('--p', idle || i < 0 ? 0 : Math.min(1, (t - a[i].t) / (a[i].end - a[i].t)).toFixed(3));
}
function keepLyrics(text) { if (!song) return; song.lyrics = text; song.offset = 0; DB.save(song).catch(() => {}); setLyrics(text); }
/* ความยาวเท่ากันอย่างเดียวไม่พอ ชื่อต้องเป็นเพลงเดียวกันด้วย */
const bare = t => String(t).toLowerCase().normalize('NFC').replace(/[(\[].*?[)\]]|\b(feat|ft)\b.*$/g, '').replace(/[^\p{L}\p{M}\p{N}]/gu, '');
const sameTitle = (a, b) => { a = bare(a); b = bare(b); return !!a && !!b && (a === b || (Math.min(a.length, b.length) >= 5 && (a.includes(b) || b.includes(a)))); };
async function autoLyrics(id) {
  noLyrics = 'กำลังหาเนื้อเพลง'; setLyrics('');
  try {
    let r = await S.lyrics(`${song.title} ${song.artist}`.trim()); if (!r.length && song.artist) r = await S.lyrics(song.title);
    if (id !== turn || song.lyrics) return;
    const near = r.filter(x => Math.abs(x.sec - song.sec) < 6 && sameTitle(x.title, song.title)).sort((a, b) => b.synced - a.synced || Math.abs(a.sec - song.sec) - Math.abs(b.sec - song.sec))[0];
    if (near) return keepLyrics(near.text);
    noLyrics = r.length ? 'ไม่แน่ใจว่าเนื้อไหนตรงกับเพลงนี้ เลือกเองได้' : 'ยังไม่มีเนื้อเพลงนี้';
  } catch { noLyrics = 'ค้นเนื้อเพลงไม่ได้ตอนนี้'; }
  if (id === turn && !song.lyrics) setLyrics('');
}
/* จับเวลา: กดหนึ่งครั้งตอนเริ่มร้องแต่ละบรรทัด */
function startTap() {
  tapping = { i: 0, lines: lyr.lines.map(l => ({ ...l })) }; jump(0); P.play(true); btn();
  $('words').querySelector('.under').innerHTML = '<button class="btn small" data-a="hit">กดเมื่อเริ่มร้องบรรทัดนี้</button><button class="btn small" data-a="quit">เลิก</button>'; markTap();
}
function markTap() { [...$('words').querySelectorAll('p')].forEach((p, n) => { p.classList.toggle('on', n === tapping.i); if (n === tapping.i) $('words').scrollTo({ top: p.offsetTop - $('words').offsetTop - 90, behavior: 'smooth' }); }); }
function tap() { tapping.lines[tapping.i].t = Math.max(0, P.at() - .1); if (++tapping.i >= tapping.lines.length) return keepLyrics(toLrc(tapping.lines)); markTap(); }
$('words').onclick = e => {
  const a = e.target.closest('[data-a]')?.dataset.a; if (!a || !song) return;
  if (a === 'edit') editLyrics(); if (a === 'tap') startTap(); if (a === 'hit') tap(); if (a === 'quit') setLyrics(song.lyrics);
  if (a === 'late' || a === 'soon') { song.offset = (song.offset || 0) + (a === 'late' ? .25 : -.25); DB.save(song).catch(() => {}); }
};
function editLyrics() { $('lyrQ').value = `${song.title} ${song.artist}`.trim(); $('lyrT').value = song.lyrics || ''; $('lyrR').textContent = ''; $('lyr').showModal(); findLyrics(); }
let lyrTurn = 0;
async function findLyrics() {
  const n = ++lyrTurn, box = $('lyrR'); box.textContent = 'กำลังค้นหา';
  try {
    const r = (await S.lyrics($('lyrQ').value)).sort((a, b) => Math.abs(a.sec - song.sec) - Math.abs(b.sec - song.sec)).slice(0, 15); if (n !== lyrTurn) return;
    box.innerHTML = r.length ? r.map((x, i) => `<button class="it" data-i="${i}"><div><b>${esc(x.title)}</b><small>${esc(x.artist)} · ${mmss(x.sec || 0)} · ${x.synced ? 'มีเวลา' : 'ไม่มีเวลา'}</small></div></button>`).join('') : 'ไม่เจอเนื้อเพลงนี้ ลองพิมพ์แค่ชื่อเพลง';
    box.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { keepLyrics(r[b.dataset.i].text); $('lyr').close(); } };
  } catch { if (n === lyrTurn) box.textContent = 'ค้นเนื้อเพลงไม่ได้ตอนนี้ ลองใหม่อีกครั้ง'; }
}
$('lyrF').onsubmit = e => { e.preventDefault(); findLyrics(); }; $('lyrX').onclick = () => $('lyr').close(); $('lyrS').onclick = () => { noLyrics = 'ยังไม่มีเนื้อเพลงนี้'; keepLyrics($('lyrT').value.trim()); $('lyr').close(); };

/* ---------- ค้นหา ---------- */
let findTurn = 0;
const row = (t, i, k) => `<div class="it"><button class="play" data-k="${k}" data-i="${i}" aria-label="${k === 'need' ? 'เลือกไฟล์' : 'ร้อง'} ${esc(t.title)}">${ico(PLAY)}</button><div><b>${esc(t.title)}</b><small>${esc(t.artist)}${t.sec ? ' · ' + mmss(t.sec) : ''}${t.from ? ' · ' + (t.page ? `<a href="${esc(t.page)}" target="_blank" rel="noopener">${t.from}</a>` : t.from) : ''}</small></div></div>`;
$('find').onsubmit = e => { e.preventDefault(); const t = $('q').value.trim(); if (t) search(t); };
async function search(text) {
  const n = ++findTurn, box = $('found'), yt = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(text + ' คาราโอเกะ'); err('');
  box.hidden = false; box.innerHTML = `<h2>ผลค้นหา “${esc(text)}”</h2><h3>ร้องได้เลย</h3><div id="fA"><p class="dim">กำลังค้นหา</p></div><h3>มีเนื้อให้ ใช้ไฟล์เพลงของคุณ</h3><div id="fN"><p class="dim">กำลังค้นหา</p></div><h3>ร้องกับ YouTube</h3><p><a href="${esc(yt)}" target="_blank" rel="noopener">หา “${esc(text)}” แบบคาราโอเกะใน YouTube</a> แล้วเอาลิงก์มาวางด้านล่าง</p>`;
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const full = [], fails = []; let left = 2;
  const draw = () => {
    if (n !== findTurn) return;
    $('fA').innerHTML = full.map((t, i) => t.album ? `<div class="it"><button class="btn small" data-k="album" data-i="${i}">ดูเพลง</button><div><b>${esc(t.title)}</b><small>${esc(t.artist)} · อัลบั้มจาก <a href="${esc(t.page)}" target="_blank" rel="noopener">${t.from}</a></small></div></div>` : row(t, i, 'full')).join('') + (left ? '<p class="dim">กำลังค้นหา</p>' : fails.length ? `<p class="dim">ค้นจาก ${fails.join(' และ ')} ไม่ได้ตอนนี้</p>` : full.length ? '' : '<p class="dim">ไม่มีเพลงนี้ในคลังเพลงเปิด ใช้ไฟล์ของคุณได้ด้านล่าง</p>');
  };
  for (const [name, f] of [['Audius', S.audius], ['Internet Archive', S.archive]]) f(text).then(r => full.push(...r), () => fails.push(name)).then(() => { left--; draw(); });
  let need = [];
  S.lyrics(text).then(r => {
    const seen = new Set(); need = r.sort((a, b) => b.synced - a.synced).filter(x => { const k = (x.title + '|' + x.artist).toLowerCase(); return !seen.has(k) && seen.add(k); }).slice(0, 12);
    if (n === findTurn) $('fN').innerHTML = need.length ? need.map((t, i) => `<div class="it"><button class="btn small" data-k="need" data-i="${i}">เลือกไฟล์</button><div><b>${esc(t.title)}</b><small>${esc(t.artist)} · ${mmss(t.sec || 0)}${t.synced ? ' · เนื้อวิ่งตามเพลง' : ''}</small></div></div>`).join('') : '<p class="dim">ไม่เจอเนื้อเพลงนี้ แต่ยังเปิดไฟล์แล้วร้องได้</p>';
  }, () => { if (n === findTurn) $('fN').innerHTML = '<p class="dim">ค้นเนื้อเพลงไม่ได้ตอนนี้ แต่ยังเปิดไฟล์แล้วร้องได้</p>'; });
  box.onclick = async e => {
    const b = e.target.closest('[data-k]'); if (!b) return; const i = +b.dataset.i;
    if (b.dataset.k === 'full') openTrack(full[i]);
    if (b.dataset.k === 'need') { extra = { title: need[i].title, artist: need[i].artist, lyrics: need[i].text }; $('file').click(); }
    if (b.dataset.k === 'album') { b.disabled = true; try { const t = await S.archiveTracks(full[i]); full.splice(i, 1, ...t); if (!t.length) err('อัลบั้มนี้ไม่มีไฟล์ที่เล่นได้'); } catch { err('เปิดอัลบั้มนี้ไม่ได้ตอนนี้'); } draw(); }
  };
}

/* ---------- YouTube ---------- */
$('yt').onsubmit = e => {
  e.preventDefault(); const v = S.youtubeId($('ytq').value); if (!v) return err('ลิงก์นี้ไม่ใช่คลิป YouTube');
  if (crossOriginIsolated && !('credentialless' in HTMLIFrameElement.prototype)) return void open('https://www.youtube.com/watch?v=' + v, '_blank', 'noopener');
  fresh(); screen('tube'); head({ title: 'YouTube' }); $('words').hidden = true; $('tube').hidden = false;
  const f = document.createElement('iframe'); if (crossOriginIsolated) f.credentialless = true; f.allow = 'autoplay; encrypted-media; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = 'วิดีโอ YouTube'; f.src = `https://www.youtube-nocookie.com/embed/${v}?autoplay=1`; $('tube').append(f); scrollTo({ top: 0, behavior: 'smooth' });
};

/* ---------- เพลงในเครื่อง ---------- */
async function library() {
  let a = []; try { a = (await DB.songs()).sort((x, y) => y.added - x.added); } catch {}
  $('mine').hidden = !a.length;
  $('songs').innerHTML = (await Promise.all(a.map(async s => { const k = (await DB.partKeys(s.id)).length, all = P.partCount(Math.round(s.sec * P.SR)); return `<div class="it" data-id="${esc(s.id)}"><button class="play" data-do="open" aria-label="ร้อง ${esc(s.title)}">${ico(PLAY)}</button><div><b>${esc(s.title)}</b><small>${s.artist ? esc(s.artist) + ' · ' : ''}${mmss(s.sec)} · ${k >= all ? 'แยกครบแล้ว' : `แยกแล้ว ${Math.round(k / all * 100)}%`} · ${Math.round(s.sec * P.SR * 24 * k / all / 1e6)} MB</small></div><button class="btn small" data-do="del" aria-label="ลบ ${esc(s.title)}">ลบ</button></div>`; }))).join('');
}
$('songs').onclick = async e => {
  const d = e.target.closest('[data-do]'); if (!d) return; const id = d.closest('[data-id]').dataset.id;
  if (d.dataset.do === 'open') return openSaved(id);
  if (d.textContent === 'ลบ') { d.textContent = 'ยืนยันลบ'; setTimeout(() => { if (d.isConnected) d.textContent = 'ลบ'; }, 4000); return; }
  if (song?.id === id) { fresh(); screen('idle'); } await DB.remove(id); library();
};

/* ---------- วนวาด ---------- */
const still = matchMedia('(prefers-reduced-motion:reduce)'), v = BAND.map(() => 0); let lastAt = 0;
(function loop() {
  requestAnimationFrame(loop); const st = P.state, voice = P.micLevel();
  if (!still.matches) whos.forEach((w, i) => { let p = st.playing ? st.peak[BAND[i].s] : 0; if (!i) p = Math.max(p, voice); v[i] += (Math.min(1, p * 2.6) - v[i]) * .35; const x = v[i] < .01 ? 0 : v[i].toFixed(2); if (w.x !== x) { w.x = x; w.style.setProperty('--v', x); } });
  if (!song) return; const t = P.at();
  if (!drag) { $('seek').value = t; const s = mmss(t); if ($('t0').textContent !== s) $('t0').textContent = s; }
  if (performance.now() - lastAt > 2000) { lastAt = performance.now(); worker?.postMessage({ type: 'at', at: t * P.SR }); }
  drawLyrics();
})();

btn(); on[0] = false; band(); library();

/* เครื่องที่ไม่มี WebGPU: เปิดโหมดหลายคอร์ด้วย service worker แล้วโหลดหน้าใหม่ครั้งเดียว */
(async () => {
  if (crossOriginIsolated || !navigator.serviceWorker) return;
  try { if (await navigator.gpu?.requestAdapter()) return; } catch {}
  if (sessionStorage.coi) return; sessionStorage.coi = 1;
  await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; if (!turn && !picking && !$('q').value) location.reload();
})().catch(() => {});
