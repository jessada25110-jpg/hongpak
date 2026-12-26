// ข้อความไทย -> หน่วยเสียงของ Kokoro
// พจนานุกรมและกฎย่อคำมาจาก FastThaiG2P (Amazon, Apache-2.0)
const D = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
const U = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน'];
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const alt = o => Object.keys(o).sort((a, b) => b.length - a.length).map(esc).join('|');
const spell = s => [...s].map(c => D[c] ?? '').join('');

export function number(s) {
  s = String(s).replace(/^0+(?=\d)/, '');
  if (s.length > 6) return number(s.slice(0, -6)) + 'ล้าน' + (+s.slice(-6) ? group(s.slice(-6), true) : '');
  return +s ? group(s, false) : D[0];
}
function group(s, more) {
  s = s.replace(/^0+/, '');
  return [...s].map((c, i) => {
    const p = s.length - i - 1;
    if (c === '0') return '';
    if (p === 1 && c < 3) return c === '1' ? 'สิบ' : 'ยี่สิบ';
    if (p === 0 && c === '1' && (s.length > 1 || more)) return 'เอ็ด';
    return D[c] + U[p];
  }).join('');
}

/* ---------- คำที่ไม่มีในพจนานุกรม: อ่านตามกฎ ---------- */
const INI = {ก:'k',ข:'kʰ',ฃ:'kʰ',ค:'kʰ',ฅ:'kʰ',ฆ:'kʰ',ง:'ŋ',จ:'ʨ',ฉ:'ʨʰ',ช:'ʨʰ',ซ:'s',ฌ:'ʨʰ',ญ:'j',ฎ:'d',ฏ:'t',ฐ:'tʰ',ฑ:'tʰ',ฒ:'tʰ',ณ:'n',ด:'d',ต:'t',ถ:'tʰ',ท:'tʰ',ธ:'tʰ',น:'n',บ:'b',ป:'p',ผ:'pʰ',ฝ:'f',พ:'pʰ',ฟ:'f',ภ:'pʰ',ม:'m',ย:'j',ร:'r',ล:'l',ว:'w',ศ:'s',ษ:'s',ส:'s',ห:'h',ฬ:'l',อ:'ʔ',ฮ:'h'};
const FIN = {};
for (const [k, v] of Object.entries({k:'กขคฆ',ŋ:'ง',t:'จฉชซฎฏฐฑฒดตถทธศษส',n:'นญณรลฬ',p:'บปพฟภ',m:'ม',j:'ย',w:'ว'})) for (const c of v) FIN[c] = k;
const MID = 'กจฎฏดตบปอ', HIGH = 'ขฃฉฐถผฝศษสห';
const X = '(หฺ?[งญนมยรลว]|ทร|อย|[กขคปพผตบดฟ][รลว]|[จสซ]ร|[ก-ฮ])', T = '([่-๋]?)', F = '([กขคฆงจชซญฎฏฐฑฒณดตถทธนบปพฟภมยรลวศษสฬ])';
// [รูปแบบ, สระ, เสียงยาวไหม, ตัวสะกดคงที่, โทษ]
const SYL = [
  [`เ${X}ี${T}ยะ`, 'ia', 0], [`เ${X}ี${T}ย${F}?`, 'ia', 1], [`เ${X}ื${T}อ${F}?`, 'ɯa', 1], [`${X}ั${T}วะ`, 'ua', 0], [`${X}ั${T}ว`, 'ua', 1],
  [`${X}${T}ว${F}`, 'ua', 1, '', .2], [`เ${X}${T}าะ`, 'ɔ', 0], [`เ${X}${T}า`, 'a', 0, 'w'], [`เ${X}${T}อะ`, 'ɤ', 0], [`เ${X}${T}อ${F}?`, 'ɤː', 1], [`เ${X}ิ${T}${F}`, 'ɤː', 1],
  [`เ${X}${T}ย`, 'ɤː', 1, 'j'], [`แ${X}${T}ะ`, 'ɛ', 0], [`เ${X}${T}ะ`, 'e', 0], [`โ${X}${T}ะ`, 'o', 0], [`แ${X}็()${F}`, 'ɛ', 0], [`เ${X}็()${F}`, 'e', 0],
  [`แ${X}${T}${F}?`, 'ɛː', 1], [`เ${X}${T}${F}?`, 'eː', 1], [`โ${X}${T}${F}?`, 'oː', 1], [`[ไใ]${X}${T}ย?`, 'a', 0, 'j'], [`${X}${T}ำ`, 'a', 0, 'm'],
  [`${X}${T}ะ`, 'a', 0], [`${X}ั${T}${F}`, 'a', 0], [`${X}${T}า${F}?`, 'aː', 1], [`${X}ิ${T}${F}?`, 'i', 0], [`${X}ี${T}${F}?`, 'iː', 1], [`${X}ึ${T}${F}?`, 'ɯ', 0],
  [`${X}ื${T}อ`, 'ɯː', 1], [`${X}ื${T}${F}`, 'ɯː', 1], [`${X}ุ${T}${F}?`, 'u', 0], [`${X}ู${T}${F}?`, 'uː', 1], [`${X}็()อ${F}`, 'ɔ', 0], [`${X}${T}อ${F}?`, 'ɔː', 1],
  [`${X}${T}รร${F}`, 'a', 0], [`${X}${T}รร`, 'a', 0, 'n'], [`${X}${T}${F}`, 'o', 0, '', .3], [`([ก-ฮ])()`, 'a', 0, '', .75],
].map(([p, ...r]) => [new RegExp(p, 'y'), ...r]);

function syllable(ini, tone, v, long, fin) {
  let cls = MID.includes(ini[0]) ? 0 : HIGH.includes(ini[0]) ? 1 : 2, on;
  if (ini.length > 1) {
    const [a, b] = ini;
    if (a === 'ห') on = INI[b]; else if (ini === 'ทร') on = 's'; else if (ini === 'อย') on = 'j';
    else if ('จสซ'.includes(a)) on = INI[a]; else on = INI[a] + INI[b];
  } else on = INI[ini];
  const live = fin ? 'ŋnmjw'.includes(fin) : long;
  const mark = '่้๊๋'.indexOf(tone || '_');
  let t;
  if (mark >= 0) t = [cls === 2 ? '↘' : '↓', cls === 2 ? '↑' : '↘', '↑', '↗'][mark];
  else if (live) t = cls === 1 ? '↗' : '→';
  else t = cls === 2 ? (long ? '↘' : '↑') : '↓';
  return on + v + (fin || (!long && !/^(ia|ua)$/.test(v) ? 'ʔ' : '')) + t;
}
export function readByRule(w) {
  w = w.replace(/[ก-ฮ][ิุ]?์/g, '').replace(/ฤๅ/g, 'รือ').replace(/ฤ/g, 'รึ').replace(/[ฯๆฺํ]/g, '');
  const n = w.length, best = Array(n + 1).fill(null);
  best[n] = [0, []];
  for (let i = n - 1; i >= 0; i--) {
    for (const [re, v, long, fix, pen = 0] of SYL) {
      re.lastIndex = i;
      const m = re.exec(w);
      if (!m) continue;
      // ตัวสะกดอาจเป็นพยัญชนะต้นของพยางค์ถัดไป จึงลองทั้งสองแบบ
      const opts = [[m[0].length, fix || (m[3] ? FIN[m[3]] : '')]];
      if (m[3] && /\?$/.test(re.source)) opts.push([m[0].length - 1, '']);
      for (const [len, fin] of opts) {
        const next = best[i + len];
        if (!next || /^[ะ-ฺ็-๎]/.test(w.slice(i + len))) continue;
        const c = next[0] + 1 + pen;
        if (!best[i] || c < best[i][0]) best[i] = [c, [syllable(m[1], m[2], v, long, fin), ...next[1]]];
      }
    }
    if (!best[i] && best[i + 1]) best[i] = [best[i + 1][0] + 5, best[i + 1][1]];
  }
  return best[0] ? best[0][1].map((s, i, a) => i < a.length - 1 ? s.replace(/(.)ʔ(?=[→↓↘↑↗])/, '$1') : s).join('.') : '';
}

export class Thai {
  constructor(dictText, rules) {
    this.dict = new Map();
    this.maxLen = 0;
    for (const line of dictText.split('\n')) {
      const i = line.indexOf('\t');
      if (i < 1) continue;
      this.dict.set(line.slice(0, i), line.slice(i + 1));
      this.maxLen = Math.max(this.maxLen, i);
    }
    this.r = rules;
    this.re = {
      eng: new RegExp(`(?<![A-Za-z])(${alt(rules.eng)})(?![A-Za-z])`, 'gi'), unit: new RegExp(`(?<=\\d)\\s*(${alt(rules.units)})(?![A-Za-zก-๙])`, 'g'),
      sym: new RegExp(alt(rules.sym), 'g'), abbr: new RegExp(alt(rules.abbr), 'g'),
    };
  }
  // keep = คงคำอังกฤษไว้ให้โมเดลที่อ่านอังกฤษได้เอง
  normalize(t, keep) {
    const { r, re } = this;
    const letters = s => [...s].map(c => D[c] ?? r.letters[c.toUpperCase()] ?? ' ').join('');
    t = t.normalize('NFC').replace(/ํา/g, 'ำ').replace(/เเ/g, 'แ').replace(/[๐-๙]/g, c => c.charCodeAt(0) - 0xe50);
    t = t.replace(re.eng, m => r.eng[m.toLowerCase()]).replace(re.unit, (_, u) => r.units[u]).replace(re.sym, m => r.sym[m]);
    t = t.replace(/(?<!\d)(\d{1,2})[:.](\d{2})\s*(?:นาฬิกา|น\.)|(?<!\d)(\d{1,2}):(\d{2})(?!\d)/g, (_, a, b, c, d) => number(a ?? c) + 'นาฬิกา' + (+(b ?? d) ? number(b ?? d) + 'นาที' : ''));
    t = t.replace(/\d{2,4}[-.]\d{3,4}[-.]\d{3,4}/g, m => m.split(/[-.]/).map(spell).join(' '));
    t = t.replace(/[A-Za-z]+-?\d[\dA-Za-z-]*|\d+-?[A-Za-z][\dA-Za-z-]*/g, letters);
    t = t.replace(/(-(?=\d))?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?/g, (_, neg, a, f, at, all) => {
      a = a.replace(/,/g, '');
      return (neg && !/[\dก-๙]/.test(all[at - 1] || '') ? 'ลบ' : neg ? ' ' : '') + (/^0\d/.test(a) || a.length > 9 ? spell(a) : number(a)) + (f ? 'จุด' + spell(f) : '');
    });
    t = t.replace(re.abbr, m => r.abbr[m]);
    t = t.replace(/(?<![ก-๎])(?:[ก-ฮ]\.){2,}|(?<![ก-๎])[ก-ฮ]{2,4}\./g, m => [...m.replace(/\./g, '')].map(c => c + 'อ').join(' ') + ' ');
    t = t.replace(/(?<![ก-๎])[ก-ฮ](?![ก-๎])/g, '$&อ');
    return t.replace(/[A-Za-z]+/g, m => keep && /[a-z]/.test(m) ? m : letters(m)).replace(/-/g, ' ');
  }
  // แบ่งคำแบบใช้จำนวนคำน้อยที่สุด
  words(s) {
    const n = s.length, cost = new Float64Array(n + 1).fill(1e9), len = new Int32Array(n + 1);
    cost[n] = 0;
    for (let i = n - 1; i >= 0; i--) {
      if (/[ะ-ฺ็-๎ๅ]/.test(s[i])) { cost[i] = cost[i + 1] + 20; len[i] = 1; continue; }
      cost[i] = cost[i + 1] + 3; len[i] = 1;      // ตัวที่ไม่รู้จัก
      for (let l = Math.min(this.maxLen, n - i); l > 0; l--) {
        if (l === 1 && n > 1) continue;            // พยัญชนะเดี่ยวกลางคำไม่ใช่คำ
        if (i + l < n && /[ะ-ฺ็-๎ๅ]/.test(s[i + l])) continue;
        if (cost[i + l] + 1 < cost[i] && this.dict.has(s.slice(i, i + l))) { cost[i] = cost[i + l] + 1; len[i] = l; }
      }
    }
    const out = []; let unk = '';
    for (let i = 0; i < n; i += len[i]) {
      const w = s.slice(i, i + len[i]);
      if (this.dict.has(w) && (w.length > 1 || n === 1)) { if (unk) out.push(unk); unk = ''; out.push(w); } else unk += w;
    }
    if (unk) out.push(unk);
    return out;
  }
  convert(text) {
    let prev = '';
    const out = [];
    for (const tok of this.normalize(text).match(/[ก-ฺเ-๎]+|ๆ/g) || []) {
      const parts = tok.split(/(ๆ)/).filter(Boolean);
      for (const p of parts) {
        if (p === 'ๆ') { if (prev) out.push(prev); continue; }
        for (const w of this.words(p)) { prev = this.dict.get(w) ?? readByRule(w); if (prev) out.push(prev); }
      }
    }
    return out.join(' ');
  }
}
