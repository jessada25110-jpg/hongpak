import torch,time,os,json,sys
from diffusers import StableDiffusionXLPipeline as P, DPMSolverMultistepScheduler as D
torch.set_num_threads(4); torch.set_grad_enabled(False); os.makedirs('img',exist_ok=True)
p=P.from_pretrained('ax',torch_dtype=torch.bfloat16); p.vae.to(torch.float32); p.set_progress_bar_config(disable=True)
f=p.unet.forward
def fw(s,*a,**k):
    r=f(s.to(torch.bfloat16),*a,**k); return tuple(x.float() if torch.is_tensor(x) else x for x in r)
p.unet.forward=fw
p.scheduler=D.from_config(p.scheduler.config,algorithm_type='dpmsolver++',use_karras_sigmas=True)
Q=", safe, masterpiece, high score, great score, absurdres"
NG="nsfw, lowres, bad anatomy, bad hands, text, error, extra digits, cropped, worst quality, low quality, low score, bad score, signature, watermark, username, blurry"
for j in json.load(open(sys.argv[1])):
    n,W,H,pr,sd=j[:5]; o=f'img/{n}.png'
    if os.path.exists(o): continue
    k=len(p.tokenizer(pr+Q).input_ids)
    if k>77: print('LONG',n,k,flush=True)
    t=time.time(); lat=torch.randn(1,4,H//8,W//8,generator=torch.Generator().manual_seed(sd))
    l=p(prompt=pr+Q,negative_prompt=NG+(', '+j[5] if len(j)>5 else ''),num_inference_steps=14,guidance_scale=5,width=W,height=H,latents=lat,output_type='latent').images
    im=p.vae.decode(l.float()/p.vae.config.scaling_factor).sample
    p.image_processor.postprocess(im)[0].save(o); print(o,round(time.time()-t),flush=True)
print('ALLDONE',flush=True)
