ภาพวาดด้วย Animagine XL 4.0 (สัญญาอนุญาต openrail++) ใช้ prompt และ seed ใน `prompts.json`: `python art.py prompts.json` (ต้องมีโมเดลในโฟลเดอร์ `ax/`)
เสียงพากย์: `node vo.cjs` ใช้เสียงแบบเบาของห้องพากย์ แล้วตัดต่อด้วย `python cut.py`
ภาพริวและภาพตาทองกลับด้านซ้ายขวา เพื่อให้แผลและตาอยู่ข้างที่ถูกตาม BIBLE

ฉากต่อสู้ (ขยับจริง): `python wan2.py motion.json 832 480 33` ทำคลิปจากภาพ `m_*.png` ด้วย FastWan2.2-TI2V-5B (Apache 2.0) แล้วตัดต่อด้วย `python fight.py` ตามลำดับใน `edl.py`
ค่า `t`: 960 หน้าคงที่ขยับปานกลาง, 1000 ขยับแรงแต่หน้าเพี้ยนได้

ฉากไคปกป้องเด็ก: ตัดต่อด้วย `python story.py` ตามลำดับใน `edl2.py` เสียงพากย์จาก `node vo2.cjs`
