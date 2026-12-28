// ตัวละครชุดเดียวกับหน้าเว็บห้องพากย์ เพิ่มตัว แขน ขา และสีหน้า  จุดเริ่ม (0,0) อยู่ที่เท้า
export const INK = '#241a10', SKIN = '#fffdf6';
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k;
export const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
export const back = k => { k = clamp(k) - 1; return 1 + 2.7 * k * k * k + 1.7 * k * k; };
export const G = (x, y, s, body, r = 0) => `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${r.toFixed(2)}) scale(${Array.isArray(s) ? s.map(v => v.toFixed(4)).join(' ') : s.toFixed(4)})">${body}</g>`;

const CAST = {
  fah: { h: '#1f4f8f', shirt: '#ff8f6b', legs: SKIN, skirt: 1, girl: 1, back: '<path d="M14 56C10 20 32 10 50 10s40 10 36 46c0 12-4 18-10 18H24c-6 0-10-6-10-18z"/>', top: '<path d="M20 52V42C22 24 36 17 50 17s28 7 30 25v10L70 40H30z"/>', x: '' },
  pim: { h: '#33241a', shirt: '#38a3a5', legs: SKIN, skirt: 1, girl: 1, back: '<circle cx="18" cy="30" r="13"/><circle cx="82" cy="30" r="13"/>', top: '<path d="M20 50C18 24 36 15 50 15s32 9 30 35C74 40 66 33 50 32 34 33 26 40 20 50z"/>', x: '<circle cx="28" cy="35" r="3.5" fill="#e8423a"/><circle cx="72" cy="35" r="3.5" fill="#e8423a"/>' },
  chai: { h: '#8b847d', shirt: '#f4f1e6', legs: '#4d6fa8', old: 1, back: '', top: '<path d="M19 52c-2-16 4-26 12-31 12-6 28-6 38 0 8 5 14 15 12 31l-6-16c-14-6-36-6-50 0z"/>', x: '' },
  ton: { h: '#8a4a12', shirt: '#d42f1c', legs: '#3a3f4d', back: '', top: '<path d="M19 48C20 22 36 13 50 13s30 9 31 35L74 38H26z"/>', x: '<path d="M18 40C20 18 36 9 50 9s30 9 32 31H18z" fill="#d42f1c" stroke="#241a10" stroke-width="2.5"/><path d="M14 40h50" stroke="#241a10" stroke-width="7" stroke-linecap="round"/><path d="M14 40h50" stroke="#a82012" stroke-width="3" stroke-linecap="round"/>' },
};

// eyes: dot wide happy half shut hurt | brow: none angry worry up | mood ปากตอนหุบ: smile flat sad
function face(c, { eyes = 'dot', brow = 'none', mood = 'smile', mouth = 0, look = 0, lookY = 0, sweat = 0, crumbs, blush }) {
  const one = (x, d) => {
    if (eyes === 'dot') return `<circle cx="${x}" cy="56" r="3.6" fill="${INK}"/>` + (c.girl ? `<path d="M${x + 3 * d} 54.6l5 -1.6" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>` : '');
    if (eyes === 'wide') return `<circle cx="${x}" cy="55" r="7.6" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="${x + look * .25}" cy="${55 + lookY}" r="2.5" fill="${INK}"/>`;
    if (eyes === 'happy') return `<path d="M${x - 5} 57q5-7 10 0" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`;
    if (eyes === 'shut') return `<path d="M${x - 5} 56h10" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`;
    if (eyes === 'hurt') return `<path d="M${x + 4 * d} 51l${-8 * d} 4.5l${8 * d} 4.5" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`;
    return `<path d="M${x - 6} 54h12a6 6 0 0 1-12 0z" fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><circle cx="${x + look * .4}" cy="56.3" r="2.1" fill="${INK}"/>`;
  };
  const b = { angry: [44, 49], worry: [48, 43], up: [42, 42] }[brow], bw = `stroke="${c.old ? '#77706a' : INK}" stroke-width="3.4" stroke-linecap="round"`;
  const my = c.old ? 74 : 69, o = clamp(mouth), w = 6.5 + o * 2.5;
  const lip = o > .08 ? `<path d="M${50 - w} ${my - 1 - o}Q50 ${my - 3 - o} ${50 + w} ${my - 1 - o}Q${50 + w} ${my + 3 + o * 9} 50 ${my + 3 + o * 9}T${50 - w} ${my - 1 - o}z" fill="#7c1d12" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><ellipse cx="50" cy="${my + 1.4 + o * 7}" rx="${w * .55}" ry="${1 + o * 1.8}" fill="#f0776a"/>`
    : `<path d="${{ smile: `M43 ${my - 2}q7 6 14 0`, flat: `M44 ${my}h12`, sad: `M43 ${my + 3}q7-6 14 0` }[mood]}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`;
  return `<g fill="${c.h}">${c.back}</g><circle cx="50" cy="54" r="31" fill="${SKIN}" stroke="${INK}" stroke-width="2.5"/>
  <g transform="translate(${look} ${lookY})">${blush ? '<g fill="#ffb3a0"><ellipse cx="31" cy="65" rx="5" ry="3"/><ellipse cx="69" cy="65" rx="5" ry="3"/></g>' : ''}${one(39, -1)}${one(61, 1)}
  ${c.old ? `<g fill="none" stroke="${INK}" stroke-width="2.4"><circle cx="39" cy="56" r="10"/><circle cx="61" cy="56" r="10"/><path d="M49 55h2"/></g>` : ''}${lip}${c.old ? '<path d="M38 69q12-7 24 0-12 2.500-24 0z" fill="#8b847d" stroke="#241a10" stroke-width="1.300"/>' : ''}
  ${b ? `<path d="M33 ${b[0]}L45 ${b[1]}M67 ${b[0]}L55 ${b[1]}" ${bw}/>` : ''}${crumbs ? '<g fill="#c9803a"><circle cx="41" cy="73" r="1.800"/><circle cx="60" cy="75" r="1.500"/><circle cx="44" cy="77" r="1.300"/><circle cx="58" cy="70" r="1.200"/></g>' : ''}</g>
  <g fill="${c.h}">${c.top}</g>${c.x}${sweat ? `<path d="M84 ${34 + sweat * 14}q-6 9 0 11 6-2 0-11z" fill="#8fd6f5" stroke="${INK}" stroke-width="1.600"/>` : ''}`;
}

// L/R = ตำแหน่งมือ [x,y]  walk = มุมก้าว  hold = ของที่ถือ (วาดหน้าตัว ใต้มือ)
export function person(id, p = {}) {
  const c = CAST[id], { L = [-31, -44], R = [31, -44], walk, hold = '', tilt = 0, foot = 0 } = p;
  const sw = walk === undefined ? 0 : Math.sin(walk), bob = walk === undefined ? 0 : -Math.abs(Math.cos(walk)) * 3;
  const leg = (x, s, up = 0) => { const fx = x + s * 11, fy = -3 - Math.max(0, s) * 5 - up; return `<path d="M${x} -26L${fx} ${fy}" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M${x} -26L${fx} ${fy}" stroke="${c.legs}" stroke-width="8.500" stroke-linecap="round"/><ellipse cx="${fx + 2}" cy="${fy}" rx="9" ry="5" fill="${c.old ? '#b5673a' : INK}" stroke="${INK}" stroke-width="2"/>`; };
  const arm = (sx, [hx, hy], side) => { const sy = -80, dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy), k = Math.max(0, 40 - d) * .7 + 3, ex = (sx + hx) / 2 + side * Math.abs(dy) / (d || 1) * k, ey = (sy + hy) / 2 + Math.abs(dx) / (d || 1) * k;
    const q = `M${sx} ${sy}Q${ex} ${ey} ${hx} ${hy}`; return `<path d="${q}" stroke="${INK}" stroke-width="13" stroke-linecap="round" fill="none"/><path d="${q}" stroke="${c.shirt}" stroke-width="8.300" stroke-linecap="round" fill="none"/><circle cx="${hx}" cy="${hy}" r="6" fill="${SKIN}" stroke="${INK}" stroke-width="2.300"/>`; };
  const body = c.skirt ? 'M-16 -92Q-24 -60 -31 -20Q0 -12 31 -20Q24 -60 16 -92Z' : 'M-18 -92Q-27 -60 -26 -24Q0 -18 26 -24Q27 -60 18 -92Z';
  return `${leg(-11, sw, foot)}${leg(11, -sw)}<g transform="translate(0 ${bob.toFixed(2)})"><path d="${body}" fill="${c.shirt}" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/>
  ${c.old ? `<path d="M0 -88V-22" stroke="${INK}" stroke-width="1.600"/><g fill="${INK}"><circle cx="4" cy="-66" r="1.500"/><circle cx="4" cy="-52" r="1.500"/><circle cx="4" cy="-38" r="1.500"/></g>` : ''}${id === 'fah' ? `<path d="M-15 -72H15L20 -26Q0 -20 -20 -26Z" fill="#fff4d6" stroke="${INK}" stroke-width="1.800"/>` : ''}
  <g transform="rotate(${tilt} 0 -92) translate(-50 -172)">${face(c, p)}</g>${hold}${arm(-17, L, -1)}${arm(17, R, 1)}</g>`;
}

// กล่องพัสดุ จุดเริ่มอยู่กลางขอบล่าง
export const box = (w, h, tone = '#d9a05b') => `<rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="3" fill="${tone}" stroke="${INK}" stroke-width="2.500"/><rect x="${-w * .08}" y="${-h + 1.2}" width="${w * .16}" height="${h - 2.4}" fill="#f1d9a6"/><rect x="${w * .14}" y="${-h * .5}" width="${w * .28}" height="${h * .32}" fill="#fff" stroke="${INK}" stroke-width="1.500"/><path d="M${w * .18} ${-h * .39}h${w * .2}M${w * .18} ${-h * .29}h${w * .13}" stroke="${INK}" stroke-width="1.500"/>`;

const cv = document.createElement('canvas').getContext('2d');
export function bubble(text, x, age, tail = true, y = 300) {
  const L = text.split('\n'), fs = 70, lh = 96; cv.font = `600 ${fs}px Mitr`;
  const w = Math.max(...L.map(l => cv.measureText(l).width)) + 100, h = L.length * lh + 56, s = .7 + .3 * back(age / .16);
  const cx = clamp(x, w / 2 + 40, 1040 - w / 2), l = -w / 2, b = h / 2, tx = clamp(x - cx, l + 80, w / 2 - 80);
  const r = 46, d = `M${l + r} ${-b}H${w / 2 - r}Q${w / 2} ${-b} ${w / 2} ${-b + r}V${b - r}Q${w / 2} ${b} ${w / 2 - r} ${b}` + (tail ? `H${tx + 34}L${tx + 4} ${b + 62}L${tx - 26} ${b}` : '') + `H${l + r}Q${l} ${b} ${l} ${b - r}V${-b + r}Q${l} ${-b} ${l + r} ${-b}Z`;
  return G(cx, y + b - 80, s, `<path d="${d}" fill="#fff" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>` + L.map((t, i) => `<text x="0" y="${-b + 28 + lh * i + 70}" font-family="Mitr" font-weight="600" font-size="${fs}" text-anchor="middle" fill="${INK}">${t}</text>`).join(''));
}
