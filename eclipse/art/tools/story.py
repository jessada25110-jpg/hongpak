import cv2,numpy as np,subprocess,wave,math,sys
from PIL import Image,ImageDraw,ImageFont
W,H,F,SR=1920,1080,24,48000; rng=np.random.default_rng(3); cv2.setNumThreads(4)
BAR=0; BPM=150; B=60/BPM  # 0.4 วิ ต่อจังหวะ ทุกคัตลงจังหวะ
def clip(n):
    c=cv2.VideoCapture(f'clip/{n}.mp4'); o=[]
    while True:
        r,f=c.read()
        if not r: break
        o.append(f)
    return o
C={}
# คลิป, เฟรมเริ่ม, เฟรมจบ, จำนวนจังหวะ, เอฟเฟกต์
exec(open('edl2.py').read())
gy,gx=np.mgrid[0:H,0:W].astype(np.float32); ang=np.arctan2(gy-H/2,gx-W/2); rad=np.hypot((gx-W/2)/W,(gy-H/2)/H)
vig=(1-.5*np.clip(rad*1.35,0,1)**2.2)[...,None]
def lines(seed):
    r=np.random.default_rng(seed); n=r.random(720); n=np.where(n>.72,(n-.72)/.28,0).astype(np.float32); a=n[((ang+np.pi)/(2*np.pi)*719).astype(int)]
    return cv2.GaussianBlur(a*np.clip((rad-.30)*4,0,1),(0,0),1.2)[...,None]
LN=[lines(i) for i in range(5)]
font=lambda s:ImageFont.truetype('/usr/share/fonts/opentype/tlwg/Loma-Bold.otf',s)
def text(ls):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    for tx,y,s,c in ls: d.text((W/2,y),tx,font=font(s),fill=c,anchor='mm',stroke_width=3 if s<80 else 0,stroke_fill=(0,0,0,220))
    a=np.asarray(im).astype(np.float32); return a[...,2::-1],a[...,3:]/255
probe=len(sys.argv)>1; pf=[]
ff=None if probe else subprocess.Popen(f'ffmpeg -y -loglevel error -f rawvideo -pix_fmt bgr24 -s {W}x{H} -r {F} -i - -i f2.wav -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest story.mp4'.split(),stdin=subprocess.PIPE)
BAR=0; 
def render():
    t0=0; k=0
    for i,(n,a,b,beats,fx) in enumerate(E):
        D=beats*B; end=round((t0+D)*F); st=k; cnt=end-st; fr=None
        if n and n not in C: C[n]=clip(n)
        tx=text(fx['text']) if 'text' in fx else None
        for q in range(cnt):
            k+=1
            if probe and q not in(cnt//4,cnt*3//4): continue
            u=q/max(1,cnt-1); t=q/F
            if n:
                v=fx.get('ramp',1); u2=u**v; p=a+(b-a)*u2; j=int(p); w=p-j; L=C[n]; f=L[min(j,len(L)-1)]
                z=W/f.shape[1]*fx.get('z',1.03)*(1+fx.get('push',.05)*u); s=fx.get('hit',0)*math.exp(-t*7); dx=s*30*math.sin(q*2.4); dy=s*24*math.cos(q*3.1)
                M=np.float32([[z,0,W/2-f.shape[1]*z*fx.get('x',.5)+dx],[0,z,H/2-f.shape[0]*z*fx.get('y',.5)+dy]])
                if fx.get('nob'):
                    f=f.astype(np.float32); d=np.clip((f[...,0]-f[...,2]-18)/30,0,1)[...,None]; f=(f*(1-d)+f.min(2,keepdims=True)*.9*d).astype(np.uint8)
                if fx.get('flip'): f=f[:,::-1]
                o=cv2.warpAffine(f,M,(W,H),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REFLECT)
                o=cv2.addWeighted(o,1.5,cv2.GaussianBlur(o,(0,0),2.4),-.5,0).astype(np.float32)
                o=(o-128)*1.08+122
                if fx.get('imp') and q<3:   # เฟรมปะทะขาวดำแบบอนิเมะ
                    g=o.mean(2,keepdims=True); g=np.where(g>np.percentile(g,55),245,8); g=255-g if q==1 else g; o=np.repeat(g,3,2).astype(np.float32)
                else:
                    if fx.get('sp'): o+=LN[q%5]*230*fx['sp']
                    if fx.get('flash') and q<5: o+=255*fx['flash']*(1-q/5)
                    o*=vig
            else: o=np.zeros((H,W,3),np.float32)
            pass
            if fx.get('fin') and t<.5: o*=t/.5
            if fx.get('cut'):   # เส้นฟันทอง แล้วร่างแยกสองซีก สลายเป็นเถ้า
                nx,ny=1080/1287,700/1287; side=(gx-1650)*nx+gy*ny; T1=.95   # เส้นฟันจากขวาบนลงซ้ายล่าง ผ่านคอหมาเปลือก
                kc=min(1,t/.1)
                if t<T1:
                    vis=(gy<H*kc); ln=np.exp(-(side/(4+9*math.exp(-t*5)))**2)*vis; gl=np.exp(-(side/60)**2)*vis*.7
                    o=o*(.4 if t>.05 else 1); o+=(ln[...,None]*np.array([200,245,255])*1.3+gl[...,None]*np.array([40,150,255])).astype(np.float32)
                else:
                    v=t-T1; d=34*min(1,v*9)+14*v; M2=np.float32([[1,0,d*nx],[0,1,d*ny]]); r=cv2.warpAffine(o,M2,(W,H),borderMode=cv2.BORDER_REPLICATE)
                    o=np.where((side>0)[...,None],r,o); jj=6*math.exp(-v*3)*math.sin(q*2.6)
                    wv=d*.5+4+900*max(0,v-.35)**2.4; c0=side-d*.5+jj+7*np.sin(gy*.05+q)+5*np.sin(gy*.13-q*1.7)
                    core=np.exp(-(c0/wv)**4); halo=np.exp(-(np.abs(c0)/(wv*2.2+50))**1.6)
                    o=o*(1-.45*min(1,v*2)); o=o*(1-core[...,None])+core[...,None]*np.array([225,250,255],np.float32); o+=(halo[...,None]*np.array([50,150,255])*.95).astype(np.float32)
                    rr=np.random.default_rng(5); l=np.zeros((H,W,3),np.float32)
                    for px,py,pz,pv in rr.random((260,4)):   # เศษแสงพุ่งออกจากรอยฟัน
                        yy=py*1080; xx=1650-yy*ny/nx; sg=1 if pv>.5 else -1; q_=v*(300+pz*1300); X=xx+sg*nx*q_; Yy=yy+sg*ny*q_-v*120; L_=10+pz*60
                        cv2.line(l,(int(X),int(Yy)),(int(X-sg*nx*L_),int(Yy-sg*ny*L_)),(120,205,255),1+int(pz*4),cv2.LINE_AA)
                    o+=l*max(0,1-v*.4)
            if tx: al=min(1,t/fx.get('tin',.08),max(0,(D-t)/.12)); o=o*(1-tx[1]*al)+tx[0]*tx[1]*al
            o=np.clip(o,0,255).astype(np.uint8)
            if ff: ff.stdin.write(o.tobytes())
            else: pf.append(cv2.resize(o,(480,270)))
        t0+=D
    return t0
# เสียง
T=sum(e[3] for e in E)*B; N=int(T*SR); mix=np.zeros(N+SR*4)
def add(a,t,g=1):
    i=int(t*SR); e=min(len(mix),i+len(a)); 
    if e>i: mix[i:e]+=a[:e-i]*g
tt=lambda d:np.arange(int(d*SR))/SR
def lp(x,k): return np.convolve(x,np.ones(k)/k,'same')
def kick(): t=tt(.5); return np.sin(2*np.pi*(48*t+9*(1-np.exp(-t*28))))*np.exp(-t*8)
def taiko(): t=tt(.7); return np.sin(2*np.pi*(72*t+5*(1-np.exp(-t*20))))*np.exp(-t*6)+lp(rng.normal(size=len(t)),6)*np.exp(-t*30)*.8
def snare(): t=tt(.25); return rng.normal(size=len(t))*np.exp(-t*20)*.35+np.sin(2*np.pi*185*t)*np.exp(-t*22)*.4
def hit(): t=tt(2); return np.sin(2*np.pi*(33*t+16*(1-np.exp(-t*12))))*np.exp(-t*2.6)*1.4+rng.normal(size=len(t))*np.exp(-t*13)*.55+lp(rng.normal(size=len(t)),30)*np.exp(-t*3)*1.6
def whoosh(): t=tt(.45); x=rng.normal(size=len(t)); return (lp(x,4)-lp(x,24))*np.sin(np.pi*t/.45)**3*1.1
def slash(): t=tt(.6); x=rng.normal(size=len(t)); return (x-lp(x,5))*np.exp(-t*13)*.5+sum(np.sin(2*np.pi*f*t)*np.exp(-t*11) for f in(2350,3170,4210))*.13
def bell(): t=tt(4); return sum(g*np.sin(2*np.pi*98*r*t)*np.exp(-t*.9*r**.6) for r,g in((1,1),(2,.6),(2.4,.5),(3.01,.35),(4.5,.2),(5.33,.12)))*.55
def growl(): t=tt(1.1); s=np.sign(np.sin(2*np.pi*(52*t+3*np.sin(2*np.pi*23*t)/6))); return lp(s*(1+.8*rng.normal(size=len(t))),14)*np.sin(np.pi*t/1.1)*.7
def heart(): t=tt(.4); return np.sin(2*np.pi*50*t)*np.exp(-t*14)*1.7
piano=lambda f:sum(g*np.sin(2*np.pi*f*r*tt(3))*np.exp(-tt(3)*1.6*r**.6) for r,g in((1,1),(2,.45),(3,.2),(4,.1)))*.35
SFX=dict(p1=lambda:piano(220),p2=lambda:piano(261.6),p3=lambda:piano(329.6),hit=hit,whoosh=whoosh,slash=slash,bell=bell,growl=growl,heart=heart,taiko=taiko)
def brass(f,d):
    t=tt(d); a=sum(((f*m*t*(1+c))%1-.5)*g for m,g in((1,.5),(2,.25),(.5,.5)) for c in(-.004,.004)); return lp(a,14)*np.minimum(1,t/.02)*np.exp(-t*1.6)
t0=0; loud=np.zeros(int(sum(e[3] for e in E))+1); bi=0
for (n,a,b,beats,fx) in E:
    for s,o in fx.get('snd',[]): add(SFX[s](),t0+o*B,.75)
    if fx.get('mus',1):
        for q in range(int(beats*2)):
            tb=t0+q*B/2; g=bi+q
            if g%4==0: add(kick(),tb,.7)
            if g%8==4: add(snare(),tb,.7)
            if g%8 in(0,3,6): add(taiko(),tb,.5)
            m=(110,110,130.8,110,146.8,110,130.8,123.5)[g%8]*(1 if (g//16)%2==0 else .8909); add(brass(m,.3),tb,.17)
            if g%16==0: add(brass(m/2,1.4),tb,.35); add(brass(m/2*1.5,1.4),tb,.22)
            x=rng.normal(size=int(.04*SR)); add((x-lp(x,6))*np.linspace(1,0,len(x))**2,tb,.09)
        bi+=int(beats*2)
    if 'vo' in fx:
        w=wave.open(f"vo/{fx['vo'][0]}.raw"); v=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768; v=np.interp(np.arange(len(v)*2)/2,np.arange(len(v)),v); add(v/np.abs(v).max(),t0+fx['vo'][1]*B,1.0)
    t0+=beats*B
tq=np.arange(N)/SR; mix[:N]+=sum(np.sin(2*np.pi*f*tq+1.5*np.sin(2*np.pi*.07*tq+p))/(k+1) for k,(f,p) in enumerate([(41.2,0),(61.7,1),(82.4,2)]))*.07; mix=np.tanh(mix[:N]*.85)*.9; mix[-SR//2:]*=np.linspace(1,0,SR//2)
with wave.open('f2.wav','wb') as w: w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((mix*31000).astype(np.int16).tobytes())
render()
if ff: ff.stdin.close(); ff.wait()
else:
    while len(pf)%4: pf.append(np.zeros_like(pf[0]))
    cv2.imwrite('probe.png',np.vstack([np.hstack(pf[i:i+4]) for i in range(0,len(pf),4)]))
print('T',T)
