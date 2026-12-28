import torch,time,json,sys,os,numpy as np,gc,cv2
from PIL import Image
torch.set_num_threads(4); torch.set_grad_enabled(False)
from diffusers import AutoencoderKLWan,WanTransformer3DModel
B=torch.bfloat16
jobs=json.load(open(sys.argv[1])); W,H,N=[int(x) for x in sys.argv[2:5]]; TSA=[1000,757,522]
os.makedirs('clip',exist_ok=True); os.makedirs('emb',exist_ok=True)
jobs=[j for j in jobs if not os.path.exists(f"clip/{j['n']}.mp4")]
import hashlib; ek=lambda p:'emb/'+hashlib.md5(p.encode()).hexdigest()+'.pt'
STY=" 2D anime, hand-drawn animation, cel shading, high quality sakuga fight animation."
need=[j for j in jobs if not os.path.exists(ek(j['p']))]
if need:
    from transformers import UMT5EncoderModel,AutoTokenizer
    tk=AutoTokenizer.from_pretrained('wan/tokenizer'); te=UMT5EncoderModel.from_pretrained('wan/text_encoder',dtype=B,low_cpu_mem_usage=True)
    for j in need:
        t=tk([j['p']+STY],padding='max_length',max_length=512,truncation=True,return_tensors='pt'); L=int(t.attention_mask.sum())
        e=te(t.input_ids[:,:L],t.attention_mask[:,:L]).last_hidden_state[0]; o=torch.zeros(512,4096,dtype=B); o[:L]=e; torch.save(o[None],ek(j['p']))
    del te; gc.collect(); print('text ok',flush=True)
vae=AutoencoderKLWan.from_pretrained('wan/vae',torch_dtype=B); c=vae.config
mu=torch.tensor(c.latents_mean).view(1,-1,1,1,1); sd=torch.tensor(c.latents_std).view(1,-1,1,1,1)
tr=WanTransformer3DModel.from_pretrained('wan/transformer',torch_dtype=B,low_cpu_mem_usage=True)
T=(N-1)//4+1; h,w=H//16,W//16
sig=torch.linspace(1,0,1001)[:-1]; sig=5*sig/(1+4*sig)
def s_of(t): return float(sig[(sig*1000-t).abs().argmin()])
for j in jobs:
    t0=time.time(); im=cv2.imread(j['i'])[...,::-1]; 
    if j.get('flip'): im=im[:,::-1]
    x,y,z=j.get('c',(.5,.5,1)); ih,iw=im.shape[:2]; r=max(W/iw,H/ih)*z; M=np.float32([[r,0,W/2-x*iw*r],[0,r,H/2-y*ih*r]])
    M[0,2]=min(0,max(W-iw*r,M[0,2])); M[1,2]=min(0,max(H-ih*r,M[1,2])); im=cv2.warpAffine(im.copy(),M,(W,H),flags=cv2.INTER_AREA if r<1 else cv2.INTER_CUBIC)
    px=torch.from_numpy(im.copy()).permute(2,0,1).float()/127.5-1
    z0=(vae.encode(px[None,:,None].to(B)).latent_dist.mode().float()-mu)/sd
    g=torch.Generator().manual_seed(j.get('s',1)); lat=torch.randn(1,48,T,h,w,generator=g); m=torch.ones(1,1,T,h,w); m[:,:,0]=0
    e=torch.load(ek(j['p'])); t1=j.get('t',930); TS=[t1]+[q for q in (757,522) if q<t1]
    if t1<1000:
        A,Z=j.get('cam',[[0,0,1],[0,0,1.15]]); fr=[]
        for q in range(N):
            u=q/(N-1); u=u*u*(3-2*u); dx,dy,zz=[a+(b-a)*u for a,b in zip(A,Z)]; k=j.get('shake',0)
            MM=np.float32([[zz,0,W/2*(1-zz)+dx*W+k*np.sin(q*2.1)],[0,zz,H/2*(1-zz)+dy*H+k*np.cos(q*2.7)]]); fr.append(cv2.warpAffine(im,MM,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT))
        vv=torch.from_numpy(np.stack(fr)).permute(3,0,1,2).float()/127.5-1
        zv=(vae.encode(vv[None].to(B)).latent_dist.mode().float()-mu)/sd; print('enc',round(time.time()-t0),flush=True)
        s1=s_of(t1); lat=s1*lat+(1-s1)*zv
    for k,ts in enumerate(TS):
        s=s_of(ts); xi=m*lat+(1-m)*z0; tt=(m[0,0,:,::2,::2]*ts).flatten()[None]
        v=tr(xi.to(B),tt,e,return_dict=False)[0].float(); x0=xi-s*v
        if k+1<len(TS): s2=s_of(TS[k+1]); lat=(1-s2)*x0+s2*torch.randn(x0.shape,generator=g)
        print('step',k,round(time.time()-t0),flush=True)
    x0=m*x0+(1-m)*z0; torch.save(x0,f"clip/{j['n']}.pt")
    f=vae.decode((x0*sd+mu).to(B),return_dict=False)[0][0].float().permute(1,2,3,0); f=((f.clamp(-1,1)+1)*127.5).byte().numpy()
    import subprocess; p=subprocess.Popen(f"ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s {W}x{H} -r 24 -i - -c:v libx264 -crf 12 -pix_fmt yuv420p clip/{j['n']}.mp4".split(),stdin=subprocess.PIPE); p.communicate(f.tobytes())
    print(j['n'],len(f),round(time.time()-t0),flush=True)
