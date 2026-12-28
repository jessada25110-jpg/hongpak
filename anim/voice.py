# พากย์ด้วย VoxCPM2 หลายเทคต่อบรรทัด:  pip install voxcpm soundfile;  python anim/voice.py ep01 [id,id] [seed,seed]
import json, os, sys, torch, soundfile as sf
if not hasattr(torch.jit, 'script'): torch.jit.script = lambda f, *a, **k: f   # torch รุ่นใหม่ตัดคำสั่งนี้ออก
from voxcpm import VoxCPM
here = os.path.dirname(os.path.abspath(__file__)); ep = os.path.join(here, sys.argv[1]); arg = lambda i, d: sys.argv[i].split(',') if len(sys.argv) > i else d
lines = json.load(open(ep + '/script.json', encoding='utf-8'))['lines']; os.makedirs(ep + '/takes', exist_ok=True)
gpu = torch.cuda.is_available(); m = VoxCPM.from_pretrained('openbmb/VoxCPM2', load_denoiser=False, optimize=gpu, device='cuda' if gpu else 'cpu')
for seed in map(int, arg(3, ['1', '2', '3'])):
    for l in lines:
        if l['id'] not in arg(2, [l['id']]): continue
        torch.manual_seed(seed)
        w = m.generate(text=f"({l.get('style', 'natural, conversational')}){l['say']}", reference_wav_path=f"{here}/../samples/n-{l['who']}.mp3", cfg_value=2.0, inference_timesteps=10, retry_badcase=True, retry_badcase_max_times=2)
        sf.write(f"{ep}/takes/{l['id']}_{seed}.wav", w, m.tts_model.sample_rate); print(l['id'], seed, flush=True)
