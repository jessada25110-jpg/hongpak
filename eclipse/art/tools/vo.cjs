const {chromium}=require('playwright'),fs=require('fs'),{spawn}=require('child_process');
// [ไฟล์, เสียง, ความเร็ว, ข้อความ]  0=ส้ม 4=เข้ม 6=ต้น
const L=[['mom1',0,.85,'กลัวเมื่อไหร่ ให้นับถึงสาม แล้วหายใจนะ ไค'],['kai_who',6,.8,'เสียงผู้หญิงคนนี้ ใครเหรอ'],['noah_q',4,.85,'แล้ว คนที่อยู่ข้างหลังนายล่ะ'],['kai1',6,.9,'หนึ่ง'],['kai2',6,.9,'สอง'],['kai3',6,.9,'สาม'],['luna_no',1,.9,'นี่ไม่ใช่ประตูระดับ ดี'],['kai_done',6,.8,'แม่ ผมนับเสร็จแล้วนะ'],['mourner',0,.7,'แม่จะกลับมา ก่อนไคนับเสร็จ'],['ryu',5,1,'ส่งมือมา ไค']];
(async()=>{const s=spawn('python3',['-m','http.server','8765','-d','/home/user/hongpak'],{stdio:'ignore'});await new Promise(r=>setTimeout(r,1000));
const b=await chromium.launch(),p=await b.newPage();p.on('console',m=>console.log(m.text()));
await p.goto('http://localhost:8765/README.md');
const r=await p.evaluate(L=>new Promise((ok,no)=>{const o={},log=[],w=new Worker('/worker.js',{type:'module'});w.onerror=e=>no(e.message);
w.onmessage=async e=>{const m=e.data;if(m.type==='load')return;if(m.type==='error'){log.push(JSON.stringify(m).slice(0,200));o[m.id]=null}
else if(m.wav||m.blob||m.url){const x=m.wav||m.blob;const a=x.arrayBuffer?new Uint8Array(await x.arrayBuffer()):new Uint8Array(x.buffer||x);let t='';for(let i=0;i<a.length;i+=8192)t+=String.fromCharCode(...a.subarray(i,i+8192));o[m.id]=btoa(t);log.push(m.id+' '+(x.constructor.name)+' '+Object.keys(m))}else log.push(Object.keys(m)+':'+m.type);
if(Object.keys(o).length>=L.length)ok({o,log})};
L.forEach(l=>w.postMessage({type:'say',id:l[0],run:0,text:l[3],voice:l[1],speed:l[2],fix:[]}));setTimeout(()=>ok({o,log}),200000)}),L);
console.log(r.log.join('\n'));for(const k in r.o)r.o[k]&&fs.writeFileSync('vo/'+k+'.raw',Buffer.from(r.o[k],'base64'));await b.close();s.kill()})();
