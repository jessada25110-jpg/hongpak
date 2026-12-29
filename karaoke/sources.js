/* แหล่งเพลงเต็มที่เปิดให้ฟังได้ถูกต้อง และคลังเนื้อเพลง ทุกแหล่งเรียกตรงจากเบราว์เซอร์ ไม่ต้องใช้คีย์ */
const get = async (url, ms = 15000) => { const r = await fetch(url, { signal: AbortSignal.timeout(ms) }); if (!r.ok) throw Error(r.status); return r.json(); };
const q = encodeURIComponent, AUDIUS = 'https://api.audius.co/v1';

export async function audius(text) {
  const { data = [] } = await get(`${AUDIUS}/tracks/search?query=${q(text)}&app_name=hongrong`);
  return data.filter(t => t.is_streamable !== false && !t.is_stream_gated && t.duration < 720).slice(0, 20).map(t => ({
    key: 'au' + t.id, title: t.title, artist: t.user?.name || '', sec: t.duration, from: 'Audius', page: t.permalink ? 'https://audius.co' + t.permalink : '', url: async () => `${AUDIUS}/tracks/${t.id}/stream?app_name=hongrong` }));
}

export async function archive(text) {
  const words = text.replace(/["\\():\[\]{}^~*?!+\-\/&|]/g, ' ').trim(); if (!words) return [];
  const query = `(title:(${words}) OR creator:(${words})) AND mediatype:audio AND collection:netlabels AND licenseurl:*creativecommons*`;
  const d = await get(`https://archive.org/advancedsearch.php?q=${q(query)}&fl[]=identifier&fl[]=title&fl[]=creator&sort[]=downloads+desc&rows=12&output=json`);
  return (d.response?.docs || []).map(a => ({ key: 'ia' + a.identifier, album: a.identifier, title: [a.title].flat()[0], artist: [a.creator || ''].flat()[0], from: 'Internet Archive', page: 'https://archive.org/details/' + a.identifier }));
}
export async function archiveTracks(a) {
  const d = await get('https://archive.org/metadata/' + a.album);
  const sec = l => String(l || 0).split(':').reduce((s, x) => s * 60 + +x, 0);
  return (d.files || []).filter(f => /\.mp3$/i.test(f.name) && !/_(64kb|sample)\.mp3$/i.test(f.name) && sec(f.length) < 720).slice(0, 60).map(f => ({
    key: a.key + '/' + f.name, title: f.title || f.name.replace(/\.mp3$/i, ''), artist: [f.artist || f.creator || a.artist].flat()[0], sec: sec(f.length), from: a.from, page: a.page,
    url: async () => `https://archive.org/download/${a.album}/${f.name.split('/').map(q).join('/')}` }));
}

export async function lyrics(text) {
  const d = await get('https://lrclib.net/api/search?q=' + q(text));
  return d.filter(x => !x.instrumental && (x.syncedLyrics || x.plainLyrics)).map(x => ({ title: x.trackName, artist: x.artistName, album: x.albumName, sec: x.duration, synced: !!x.syncedLyrics, text: x.syncedLyrics || x.plainLyrics }));
}

export async function download(url, onPart) {
  const r = await fetch(url); if (!r.ok) throw Error('โหลดเพลงไม่ได้ (' + r.status + ')');
  const total = +r.headers.get('content-length') || 0, rd = r.body.getReader(), bits = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; bits.push(value); n += value.length; if (total) onPart(Math.min(1, n / total)); }
  return new Blob(bits, { type: r.headers.get('content-type') || 'audio/mpeg' });
}
export const youtubeId = s => (String(s).match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live)\/)([\w-]{11})/) || [])[1];
