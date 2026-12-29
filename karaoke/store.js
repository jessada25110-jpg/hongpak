/* คลังเพลงในเครื่อง: ไฟล์ต้นฉบับ เนื้อ และแทร็กที่แยกแล้ว อยู่ใน IndexedDB */
const open = new Promise((ok, no) => {
  const r = indexedDB.open('karaoke', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('songs', { keyPath: 'id' }); r.result.createObjectStore('files'); r.result.createObjectStore('parts'); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
open.catch(() => {});
const tx = async (names, mode, fn) => { const db = await open; return new Promise((ok, no) => { const t = db.transaction(names, mode), q = fn(t); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error || Error('เก็บข้อมูลไม่ได้')); }); };
const range = id => IDBKeyRange.bound([id, 0], [id, 1e9]);
export const songs = () => tx(['songs'], 'readonly', t => t.objectStore('songs').getAll());
export const save = s => tx(['songs'], 'readwrite', t => { t.objectStore('songs').put(s); });
export const saveFile = (id, blob) => tx(['files'], 'readwrite', t => { t.objectStore('files').put(blob, id); });
export const file = id => tx(['files'], 'readonly', t => t.objectStore('files').get(id));
export const savePart = (id, k, p) => tx(['parts'], 'readwrite', t => { t.objectStore('parts').put(p, [id, k]); });
export const partKeys = id => tx(['parts'], 'readonly', t => t.objectStore('parts').getAllKeys(range(id))).then(a => a.map(x => x[1]));
export const part = (id, k) => tx(['parts'], 'readonly', t => t.objectStore('parts').get([id, k]));
export const remove = id => tx(['songs', 'files', 'parts'], 'readwrite', t => { t.objectStore('songs').delete(id); t.objectStore('files').delete(id); t.objectStore('parts').delete(range(id)); });
