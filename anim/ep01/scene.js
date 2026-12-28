// ตอน "พัสดุของใคร"
import { INK, SKIN, clamp, mix, ease, back, G, person, box, bubble } from '../rig.js';

export default TL => {
  const L = Object.fromEntries(TL.lines.map(l => [l.id, l])), S = i => L[i].start, E = i => L[i].end;
  const says = (who, t) => { const l = TL.lines.find(l => l.who === who && t >= l.start && t < l.end); if (!l) return 0; const f = (t - l.start) * TL.fps, i = f | 0; return clamp(((l.env[i] ?? 0) * .6 + (l.env[i + 1] ?? 0) * .4) * 1.15 - .08); };
  const blink = (t, o) => (t + o) % 2.9 < .12;
  // ตัวละครหายใจ เด้งตอนเริ่มพูด กะพริบตา และขยับปากตามเสียง
  const act = (who, t, x, y, s, p = {}, flip = 1) => {
    const o = who.charCodeAt(0) * .37, l = TL.lines.findLast(l => l.who === who && t >= l.start), a = l ? t - l.start : 9, pop = a < .6 ? .055 * Math.exp(-7 * a) * Math.sin(22 * a) * 2 : 0, br = Math.sin(t * 3 + o) * .006, m = p.mute ? 0 : says(who, t);
    return G(x, y, [s * (1 - pop) * flip, s * (1 + pop + br)], person(who, { ...p, mouth: p.mouth ?? m, tilt: (p.tilt || 0) + (m ? Math.sin(t * 9) * 2 : 0), eyes: blink(t, o) && (!p.eyes || p.eyes === 'dot') ? 'shut' : p.eyes }));
  };
  const cam = (x, y, z, body) => `<g transform="translate(540 960) scale(${z}) translate(${-x} ${-y})">${body}</g>`;
  const shadow = (x, y, w) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w * .16}" fill="#7a4317" opacity=".35"/>`;

  /* ฉาก */
  const room = `<rect x="-400" y="-300" width="1900" height="1720" fill="#ffd65c"/>${Array.from({ length: 12 }, (_, i) => `<rect x="${-380 + i * 160}" y="-300" width="80" height="1720" fill="#ffcc3d"/>`).join('')}
    <rect x="-400" y="1400" width="1900" height="1000" fill="#c98148"/><path d="M-400 1520H1500M-400 1680H1500M-400 1860H1500M120 1400v120M620 1520v160M250 1680v180M880 1400v120" stroke="#ab6732" stroke-width="7"/><rect x="-400" y="1368" width="1900" height="38" fill="#fff4d6" stroke="${INK}" stroke-width="8"/>
    <g stroke="${INK}" stroke-width="10"><rect x="60" y="600" width="330" height="390" rx="10" fill="#9fdcf2"/><path d="M225 600v390M60 795h330" stroke="#fff4d6" stroke-width="16"/><rect x="60" y="600" width="330" height="390" rx="10" fill="none"/></g><path d="M36 580h378v90q-31 40-63 0-31 40-63 0-31 40-63 0-31 40-63 0-31 40-63 0-31 40-63 0z" fill="#e8593f" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <g stroke="${INK}" stroke-width="9"><rect x="760" y="610" width="200" height="240" rx="8" fill="#fff4d6"/><rect x="792" y="642" width="136" height="176" fill="#7fc8a9"/></g><circle cx="860" cy="715" r="30" fill="#fffdf6" stroke="${INK}" stroke-width="7"/><path d="M806 814q54-90 108 0z" fill="#e8593f" stroke="${INK}" stroke-width="7"/>`;
  const night = `<rect x="-600" y="-300" width="2600" height="1720" fill="#8fc7b5"/><rect x="-600" y="1060" width="2600" height="360" fill="#e9dcb8"/><rect x="-600" y="1040" width="2600" height="26" fill="#fff4d6" stroke="${INK}" stroke-width="7"/><rect x="-600" y="1400" width="2600" height="1000" fill="#b87a4b"/><path d="M-600 1540H2000M-600 1720H2000" stroke="#99602f" stroke-width="7"/><rect x="-600" y="1372" width="2600" height="34" fill="#fff4d6" stroke="${INK}" stroke-width="8"/>`;
  const table = G(0, 0, 1, `<g stroke="${INK}" stroke-width="9" stroke-linejoin="round"><path d="M-110 -190v190h30v-190M80 -190v190h30v-190" fill="#8b5128"/><rect x="-140" y="-220" width="280" height="42" rx="8" fill="#a9683a"/><path d="M-46 -330l12 110h68l12-110z" fill="#e8593f"/><path d="M0 -330q-100-20-90-130 80 20 90 130zM0 -330q100-20 90-130-80 20-90 130zM0 -330q-34-90 0-170 34 80 0 170z" fill="#3f9d6b"/></g>`);
  const fridge = `<g stroke="${INK}" stroke-width="10"><rect x="-190" y="-760" width="380" height="750" rx="26" fill="#e8f1f2"/><path d="M-190 -500h380"/><path d="M-150 -690v130M-150 -440v170" stroke-width="18" stroke-linecap="round"/></g><rect x="20" y="-690" width="90" height="70" fill="#ffcf2e" stroke="${INK}" stroke-width="6" transform="rotate(6 60 -650)"/><circle cx="60" cy="-420" r="22" fill="#e8593f" stroke="${INK}" stroke-width="6"/>`;
  const lamp = on => `<rect x="-62" y="-26" width="124" height="52" rx="26" fill="#fff" stroke="${INK}" stroke-width="8"/><rect x="-44" y="-11" width="66" height="22" rx="11" fill="${on ? '#ffe27a' : '#cfd6d8'}"/><circle cx="40" cy="0" r="9" fill="${on ? '#3fbf6f' : '#39424a'}"/>`;
  const cake = '<path d="M-14 0h28l-4-16h-20z" fill="#fff0c9" stroke="#241a10" stroke-width="2"/><path d="M-12 -15q12-12 24 0z" fill="#ff8fa3" stroke="#241a10" stroke-width="2"/><circle cy="-23" r="4" fill="#e8423a" stroke="#241a10" stroke-width="1.500"/>';

  // กองพัสดุ 9 กล่อง [x, y, กว้าง, สูง, สี]
  const PILE = [[850, 1440, 250, 170, '#d9a05b'], [1040, 1450, 190, 200, '#c98d49'], [830, 1270, 200, 140, '#e3b06e'], [1010, 1250, 210, 150, '#d9a05b'], [850, 1130, 160, 130, '#c98d49'], [1000, 1100, 180, 120, '#e3b06e'], [880, 1000, 170, 110, '#d9a05b'], [1010, 980, 130, 100, '#c98d49']];
  const pile = (n, t = 9) => PILE.slice(0, n).map(([x, y, w, h, c], i) => { const k = clamp((t - i * .06 + (i < 5 ? 9 : 0)) / .22), q = k < 1 ? 0 : .1 * (i < 5 ? 0 : 1) * Math.exp(-9 * (t - i * .06 - .22)) * Math.cos(25 * (t - i * .06 - .22)); return G(x, y - (1 - k * k) * 1300, [1 + q, 1 - q], box(w, h, c).replaceAll('stroke-width="2.500"', 'stroke-width="9"').replaceAll('stroke-width="1.500"', 'stroke-width="6"')); }).join('');
  const parcel = G(0, -34, 1, box(56, 40)), HUG = { L: [-25, -48], R: [25, -48] };

  /* แสงในทางเดินมืด: วงสว่างรอบโคมไฟ */
  const dark = (x, y, on, k = 1) => `<defs><radialGradient id="lg" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="1250"><stop offset="0" stop-color="#0a1230" stop-opacity="0"/><stop offset=".45" stop-color="#0a1230" stop-opacity=".12"/><stop offset="1" stop-color="#0a1230" stop-opacity=".72"/></radialGradient><radialGradient id="gl" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="620"><stop offset="0" stop-color="#fff3b0" stop-opacity=".7"/><stop offset=".22" stop-color="#ffe27a" stop-opacity=".3"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/></radialGradient></defs>`
    + `<rect x="-600" y="-300" width="2600" height="2700" fill="${on ? 'url(#lg)' : '#0a1230'}" opacity="${on ? 1 : .86 * k}"/>` + (on ? `<circle cx="${x}" cy="${y}" r="620" fill="url(#gl)" opacity="${on}"/>` : '');
  const glowEyes = (x, y, s, shut) => [-11, 11].map(d => shut ? `<path d="M${x + (d - 5) * s} ${y}h${10 * s}" stroke="#fff" stroke-width="${2.6 * s}"/>` : `<circle cx="${x + d * s}" cy="${y}" r="${7.6 * s}" fill="#fff"/><circle cx="${x + d * s + s * 2}" cy="${y}" r="${2.8 * s}" fill="${INK}"/>`).join('');
  const star = (x, y, r, a) => `<path transform="translate(${x} ${y}) rotate(${a}) scale(${r})" d="M0-10L3-3 10 0 3 3 0 10-3 3-10 0-3-3z" fill="#ffcf2e" stroke="${INK}" stroke-width="1.600" stroke-linejoin="round"/>`;

  const cut = { a2: S('a2') - .08, a3: S('a3') - .08, a5: S('a5') - .08, b1: S('b1') - .35, stare: E('b1') + .12, c1: S('c1') - .1, c2: S('c2') - .1, d: S('d1') - .4, d2: S('d2') - .42, e1: S('e1') - .5, f: S('f1') - .3, g: S('g1') - .7 };
  const ON = mix(S('e1'), E('e1'), .76), PAN = E('e1') + .2;
  TL.cues = { thud: [.42], bang: [cut.d2], click: [ON], cut, pan: PAN };

  const living = (t, z, pim, chai, fah, n = 8, extra = '', drop = 9) => cam(z[0], z[1], z[2], room + pile(n, drop) + shadow(230, 1505, 130) + shadow(550, 1525, 150) + fah + chai + pim + extra);

  const shot = t => {
    if (t < cut.a2) {   // พิมหอบกล่องเดินเข้ามา
      const k = ease((t - .15) / .85), x = mix(-160, 250, k), w = k < 1 && k > 0 ? t * 16 : undefined;
      return living(t, [540, 960, 1 + .02 * t], act('pim', t, x, 1500, 4.5, { ...HUG, hold: parcel, walk: w, brow: 'up' }),
        act('chai', t, 580, 1520, 5.1, { look: -4, eyes: t > .8 ? 'wide' : 'dot', brow: t > .8 ? 'angry' : 'none', mood: 'flat', L: [-24, -50], R: [24, -50] }), '', 8, '', t + .1);
    }
    if (t < cut.a3) { const a = t - S('a2'), sh = Math.sin(a * 13) * 5;   // ตาบ่น
      return living(t, [600, 1010, 1.42 + .03 * a], '', act('chai', t, 580, 1520, 5.1, { eyes: 'dot', brow: 'angry', mood: 'sad', look: a > 1.2 ? 4 : -3, L: [-34, -62 + sh], R: a > 1.2 ? [44, -96 + sh] : [35, -62 - sh] }), ''); }
    if (t < cut.a5) { const pi = t > S('a4') - .05;   // แม่กับพิมปฏิเสธ
      return cam(540, 1010, 1.22, room + G(-330, 0, 1, pile(8)) .replace('<g', '<g opacity="1"') + act('fah', t, 330, 1500, 5, { look: 3, brow: 'up', mood: 'smile', L: pi ? [-30, -44] : [-38, -92], R: pi ? [30, -44] : [38, -92] }) + act('pim', t, 790, 1520, 4.4, { look: -3, brow: 'up', L: pi ? [-38, -90] : [-28, -44], R: pi ? [38, -90] : [28, -44] })); }
    if (t < cut.b1) { const a = t - S('a5');
      return living(t, [560, 1000, 1.25], '', act('chai', t, 540, 1520, 5.1, { eyes: 'half', brow: 'angry', mood: 'flat', look: 0, L: [-25, -50], R: [25, -50], hold: G(0, mix(60, 0, back(a / .3)), 1, parcel) }), ''); }
    if (t < cut.stare) { const k = ease((t - cut.b1) / 2.4), T = (s, i) => t > S('b1') + i ? s : '';   // จ่าหน้ากล่อง
      const sc = i => .6 + .4 * back((t - S('b1') - i) / .18);
      return `<rect width="1080" height="1920" fill="#c98148"/>` + cam(540, 1000, 1 + .1 * k, `<rect x="-60" y="560" width="1200" height="1000" rx="24" fill="#d9a05b" stroke="${INK}" stroke-width="16"/><rect x="-60" y="1330" width="1200" height="110" fill="#f1d9a6"/><g transform="rotate(-3 540 940)"><rect x="150" y="660" width="780" height="560" rx="16" fill="#fff" stroke="${INK}" stroke-width="12"/><text x="205" y="775" font-family="Mitr" font-weight="600" font-size="68" fill="#7a6f5c">ผู้รับ</text>${T(G(540, 950, sc(.55), `<text text-anchor="middle" font-family="Mitr" font-weight="600" font-size="150" fill="#d42f1c">คุณตาชัย</text>`), .55)}<g fill="${INK}">${Array.from({ length: 34 }, (_, i) => `<rect x="${215 + i * 19}" y="1050" width="${[5, 11, 7, 4, 13][i * 7 % 5]}" height="110"/>`).join('')}</g></g>`)
        + G(mix(1000, 760, ease((t - cut.b1) / .4)), 1500, 9, `<path d="M40 30L4 -22" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="M40 30L4 -22" stroke="#f4f1e6" stroke-width="17" stroke-linecap="round"/><circle cx="2" cy="-26" r="11" fill="${SKIN}" stroke="${INK}" stroke-width="2.500"/><path d="M-4 -34l-9 -13" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M-4 -34l-9 -13" stroke="${SKIN}" stroke-width="5" stroke-linecap="round"/>`); }
    if (t < cut.c1) { const a = t - cut.stare;   // เงียบ
      return living(t, [545, 860, 1.7 + a * .35], '', act('chai', t, 540, 1520, 5.1, { eyes: 'wide', mood: 'flat', look: a > .7 ? 7 : 0, sweat: clamp(a / 1.2) + .01, ...HUG, hold: parcel }), ''); }
    if (t < cut.c2) return cam(540, 1010, 1.2, room + G(-330, 0, 1, pile(8)) + act('fah', t, 330, 1500, 5, { eyes: 'half', look: 4, mood: 'flat', L: [-22, -56], R: [22, -56] }) + act('pim', t, 790, 1520, 4.4, { eyes: 'half', look: 0, mood: 'flat', R: [40, -96], L: [-28, -44] }));
    if (t < cut.d) { const a = t - S('c2');
      return living(t, [560, 990, 1.35], '', act('chai', t, 540 + Math.sin(t * 40) * 2, 1520, 5.1, { eyes: 'wide', brow: 'worry', mood: 'sad', look: Math.sin(a * 5) * 4, sweat: .3 + (a * .8) % .7, ...HUG, hold: parcel }), ''); }
    if (t < cut.d2) { const k = clamp((t - cut.d) / (cut.d2 - cut.d)), x = mix(80, 600, k), y = 1500, b = -Math.abs(Math.cos(t * 7)) * 3 * 5;   // เดินคลำในความมืด
      return cam(mix(500, 560, k), 1000, 1.1, night + G(850, 1480, 1, table) + act('chai', t, x, y, 5, { mute: 1, eyes: 'wide', walk: t * 7, look: 3, mood: 'flat', L: [30, -84], R: [44, -78 + Math.sin(t * 6) * 5] }) + dark(0, 0, 0) + glowEyes(x + 15, y - 117 * 5 + b, 5, blink(t, 1))); }
    if (t < cut.e1) { const a = t - cut.d2, hop = Math.abs(Math.sin(a * 9)) * 46 * clamp(2.4 - a), q = Math.exp(-6 * a) * 34;   // เตะขาโต๊ะ
      return cam(600 + Math.sin(a * 60) * q, 1000 + Math.cos(a * 53) * q, 1.25, night + G(850, 1480, 1, table, Math.sin(a * 30) * Math.exp(-4 * a) * 6) + act('chai', t, 580, 1500 - hop, 5, { eyes: 'hurt', brow: 'worry', mood: 'sad', mouth: Math.max(.55, says('chai', t)), foot: 22, L: [-22, -34], R: [2, -30], tilt: -6 }) + dark(0, 0, 0, .55) + [0, 1, 2, 3].map(i => star(690 + Math.cos(i * 1.6 + a * 2) * (60 + 170 * ease(a * 2)), 1400 + Math.sin(i * 1.6 + a * 2) * (40 + 90 * ease(a * 2)), 5, a * 120 + i * 30)).join('')) + (a < .1 ? '<rect width="1080" height="1920" fill="#fff" opacity=".8"/>' : ''); }
    if (t < cut.f) { const on = t >= ON ? .8 + .2 * back((t - ON) / .25) : 0, k = clamp((t - cut.e1) / (ON - cut.e1)), pan = ease((t - PAN) / .4), x = mix(-60, 470, k), seen = t > S('e2') - .1, y = 1500;   // ไฟติด เจอพิม
      const pim = act('pim', t, 1160, 1520, 4.4, { eyes: pan > .3 ? 'wide' : 'happy', brow: pan > .3 ? 'worry' : 'none', look: -5, mood: 'flat', crumbs: 1, blush: 1, sweat: t > S('e3') - .3 ? .5 : 0, L: [-22, -58], R: [24, -56], hold: G(0, -58, 1, cake) });
      return cam(mix(435, 805, pan), 1000, mix(1.1, 1.06, pan), night + G(1430, 1480, 1, fridge) + G(770, 880, 1.15, lamp(on)) + act('chai', t, x, y, 5, { mute: !seen, eyes: on ? (seen ? 'wide' : 'happy') : 'wide', brow: on && !seen ? 'none' : 'up', walk: k < 1 ? t * 7 : undefined, look: 4, mood: 'smile', R: seen ? [50, -84] : [34, -52], L: seen ? [-30, -48] : [-30, -50] }) + pim + dark(770, 880, on) + (on ? '' : glowEyes(x + 20, y - 585, 5, false))); }
    if (t < cut.g) { const a = t - cut.f, pul = 1 + Math.sin(t * 4) * .012, ar = Math.abs(Math.sin(t * 5)) * 26;   // ชวนกดตะกร้า
      const item = TL.image ? `<image href="${TL.image}" x="-290" y="-290" width="580" height="580" preserveAspectRatio="xMidYMid meet"/>` : `<circle r="330" fill="url(#pg)"/>` + G(0, 0, 3.1, lamp(1));
      return `<defs><radialGradient id="pg"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></radialGradient></defs><rect width="1080" height="1920" fill="#38a3a5"/><g transform="translate(700 900) rotate(${t * 9})">${Array.from({ length: 12 }, (_, i) => `<path d="M0 0L-190 -1700H190z" fill="#4db6b5" transform="rotate(${i * 30})"/>`).join('')}</g><rect y="1470" width="1080" height="450" fill="#ffcf2e"/><path d="M0 1470H1080" stroke="${INK}" stroke-width="10"/>`
        + G(765, 800, .5 + .5 * back(a / .3) * pul, item) + (TL.product ? G(790, TL.image ? 1165 : 1010, back((a - .3) / .25) * (a > .3), `<text text-anchor="middle" font-family="Mitr" font-weight="600" font-size="52" fill="#fff" stroke="${INK}" stroke-width="14" stroke-linejoin="round" paint-order="stroke">${TL.product}</text>`) : '') + act('fah', t, 300, 1600, 5.4, { look: 4, eyes: 'dot', blush: 1, R: [42, -100], L: a > 1.6 ? [-36, -34] : [-28, -46] })
        + (a > 1.5 ? G(620, 1440 + ar, back((a - 1.5) / .25), `<path d="M60 -150Q60 -20 -70 -10" fill="none" stroke="${INK}" stroke-width="50" stroke-linecap="round"/><path d="M-60 -84L-150 -8L-56 66Z" fill="#d42f1c" stroke="${INK}" stroke-width="11" stroke-linejoin="round"/><path d="M60 -150Q60 -20 -70 -10" fill="none" stroke="#d42f1c" stroke-width="29" stroke-linecap="round"/>`) : ''); }
    const hide = t > S('g2') - .15, a = t - S('g2') + .15;   // พัสดุมาอีก วนกลับต้นเรื่อง
    return living(t, [540, 960, 1.04], act('ton', t, mix(-200, 240, ease((t - cut.g) / .6)), 1500, 5, { ...HUG, hold: parcel, walk: t < cut.g + .6 ? t * 16 : undefined, eyes: 'happy' }),
      act('chai', t, 610 , 1520, 5.1, { eyes: 'wide', look: hide ? 6 : -5, brow: 'worry', mood: 'flat', sweat: hide ? clamp(a) * .7 + .1 : 0, L: hide ? [-40, -90 + Math.sin(t * 18) * 5] : [-29, -46], R: hide ? [40, -90 - Math.sin(t * 18) * 5] : [29, -46] }), '');
  };

  // ตำแหน่งหัวคนพูดบนจอ ให้หางบอลลูนชี้ถูกคน
  const AT = { a1: 260, a2: 520, a3: 290, a4: 830, a5: 520, c1: 830, c2: 520, d2: 560, e2: 200, e3: 900, f1: 300, g1: 240, g2: 620 };
  return t => {
    const l = TL.lines.find((l, i) => t >= l.start - .04 && t < Math.min(l.end + .3, (TL.lines[i + 1]?.start ?? 1e9) - .06, ...[cut.b1, cut.stare, cut.d, cut.d2, cut.e1, cut.f, cut.g].filter(c => c > l.start)));
    return shot(t) + (l ? bubble(l.show, AT[l.id] ?? 540, t - l.start + .06, l.id in AT, 290) : '');
  };
};
