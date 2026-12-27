import cv2,numpy as np,subprocess,sys,wave,math
from PIL import Image,ImageDraw,ImageFont,features
W,H,F=1920,1080,24; SR=48000; rng=np.random.default_rng(7); cv2.setNumThreads(4)
BAR=int((H-W/2.39)/2)
font=lambda s,b=1:ImageFont.truetype('/usr/share/fonts/opentype/tlwg/Loma'+('-Bold' if b else '')+'.otf',s)
def vo(n):
    w=wave.open(f'vo/{n}.raw'); a=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768
    x=np.arange(int(len(a)*SR/w.getframerate()))*w.getframerate()/SR; return np.interp(x,np.arange(len(a)),a)
# img, วินาที, (x,y,zoom) เริ่ม, จบ, ฟิลเตอร์, [(เวลา, ไฟล์เสียง, ซับ)]
exec(open('shots.py').read())
T=sum(s[1] for s in S); n=int(T*SR); mix=np.zeros((n+SR*6,)); 
def add(a,t,g=1):
    i=int(t*SR); e=min(len(mix),i+len(a)); mix[i:e]+=a[:e-i]*g
def tone(f,d,dec,h=((1,1),)):
    t=np.arange(int(d*SR))/SR; return sum(g*np.sin(2*np.pi*f*r*t)*np.exp(-t*dec*(r**.6)) for r,g in h)
bell=lambda:tone(98,5,.8,((1,1),(2.0,.6),(2.4,.5),(3.01,.35),(4.5,.2),(5.33,.12)))*.5
piano=lambda f:tone(f,3,1.7,((1,1),(2,.45),(3,.2),(4,.1)))*.3
def heart():
    a=tone(52,.5,14)*1.6; b=np.zeros(int(.8*SR)); b[:len(a)]+=a; k=int(.22*SR); b[k:k+len(a)]+=a*.7; return b
def boom(): 
    t=np.arange(int(3*SR))/SR; return np.sin(2*np.pi*(34*t+18*(1-np.exp(-t*9))))*np.exp(-t*1.5)*1.3+rng.normal(size=len(t))*np.exp(-t*7)*.25
t=np.arange(n)/SR
dr=sum(np.sin(2*np.pi*f*t+p+1.5*np.sin(2*np.pi*.07*t+p))/(k+1) for k,(f,p) in enumerate([(41.2,0),(61.7,1),(82.6,2),(98.1,3)]))
rise=np.interp(t,DR[0],DR[1]); mix[:n]+=dr*.13*rise
ns=rng.normal(size=n); ns=np.convolve(ns,np.ones(5)/5,'same'); mix[:n]+=ns*.05*np.interp(t,RN[0],RN[1])
st=0;subs=[];duck=np.ones(len(mix))
for s in S:
    for (at,f,tx) in s[5]:
        a=vo(f); a=a/np.abs(a).max()*.75
        if f=='mourner':
            b=np.interp(np.arange(0,len(a)*1.12)/1.12,np.arange(len(a)),a); b=b[:len(a)]; e=np.zeros(len(a)+SR); 
            for d,g in((0,.8),(.09,.45),(.21,.3),(.4,.2)): k=int(d*SR); e[k:k+len(b)]+=b*g
            a=e
        elif f in('mom1','kai_done'):
            e=np.zeros(len(a)+SR); 
            for d,g in((0,1),(.13,.22),(.29,.13)): k=int(d*SR); e[k:k+len(a)]+=a*g
            a=e
        i=int((st+at)*SR); duck[max(0,i-4800):i+len(a)]=.5; subs.append((st+at,st+at+len(a)/SR+.25,tx)); s_=(st+at,a); VOQ=globals().setdefault('VOQ',[]); VOQ.append(s_)
    st+=s[1]
for at,k in FX: add({'bell':bell,'heart':heart,'boom':boom,'p1':lambda:piano(220),'p2':lambda:piano(261.6),'p3':lambda:piano(329.6)}[k](),at,.8)
if CUT:
    for a,b in CUT: mix[int(a*SR):int(b*SR)]*=.02
mix*=np.convolve(duck,np.ones(4800)/4800,'same')
for at,a in VOQ: add(a,at)
mix=np.tanh(mix[:n]*1.05); mix[-SR:]*=np.linspace(1,0,SR)
with wave.open('a.wav','wb') as w: w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((mix*30000).astype(np.int16).tobytes())
def text(lines):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    for tx,y,sz,col,*xx in lines: d.text((xx[0] if xx else W/2,y),tx,font=font(sz),fill=col,anchor='mm',stroke_width=3 if sz<60 else 0,stroke_fill=(0,0,0,220))
    a=np.asarray(im).astype(np.float32); return a[...,2::-1],a[...,3:]/255
def over(fr,tx,o): fr[:]=fr*(1-tx[1]*o)+tx[0]*tx[1]*o
subt=[(a,b,text([(x,H-BAR+BAR/2-4 if 0 else H-BAR-58,46,(255,250,240,255))])) for a,b,x in subs]
gy,gx=np.mgrid[0:H,0:W].astype(np.float32)
vig=(1-.42*np.clip(((gx/W-.5)**2*1.7+(gy/H-.5)**2*2.2)*2,0,1))[...,None]
grain=[rng.normal(0,4.5,(H//2,W//2)).astype(np.float32) for _ in range(6)]; grain=[cv2.resize(g,(W,H))[...,None] for g in grain]
drops=rng.random((260,4)); dust=rng.random((90,4))
def rain(fr,t):
    l=np.zeros((H,W),np.uint8)
    for x,y,z,_ in drops:
        sp=1.6+z*1.6; yy=((y+t*sp)%1.2-.1)*H; xx=((x-t*.18*sp)%1.1-.05)*W; L=26+z*60
        cv2.line(l,(int(xx),int(yy)),(int(xx-L*.12),int(yy+L)),int(60+z*110),1+int(z>.75),cv2.LINE_AA)
    fr+=cv2.GaussianBlur(l,(0,0),.8)[...,None].astype(np.float32)*np.array([1,.93,.85],np.float32)*.55
def dusts(fr,t,col):
    l=np.zeros((H//2,W//2),np.float32)
    for x,y,z,p in dust:
        xx=(x+.02*math.sin(t*.8+p*9)+t*.012*(z-.3))%1*W/2; yy=(y-t*.035*(.4+z))%1*H/2
        cv2.circle(l,(int(xx),int(yy)),1+int(z*2.4),float((.35+.65*z)*(0.6+.4*math.sin(t*3+p*20))),-1,cv2.LINE_AA)
    fr+=cv2.resize(cv2.GaussianBlur(l,(0,0),1.6),(W,H))[...,None]*np.array(col,np.float32)*.8
sky=np.full((704,1216),255,np.uint8)
for P_ in ([(536,0),(512,704),(782,704),(735,0)],[(0,0),(95,0),(95,704),(0,704)],[(258,160),(222,300),(205,704),(275,704),(272,280)],[(985,0),(1125,704),(1216,704),(1216,0)]): cv2.fillPoly(sky,[np.array(P_,np.int32)],0)
sky=cv2.resize(cv2.GaussianBlur(sky,(0,0),1),None,fx=1.6,fy=1.6)/255.*np.clip((620-np.arange(1126))/200,0,1)[:,None]
def crack(k):
    r=np.random.default_rng(11); m=np.zeros((1126,1946),np.uint8); bl=m.copy()
    def go(x,y,a,L,w,d):
        while L>0 and d<k:
            q=r.uniform(50,120); a+=r.normal(0,.28); nx,ny=x+math.cos(a)*q,y+math.sin(a)*q; f=min(1,(k-d)/.12)
            cv2.line(m,(int(x),int(y)),(int(x+(nx-x)*f),int(y+(ny-y)*f)),255,max(1,round(w)),cv2.LINE_AA)
            if w>2 and r.random()<.5 and f==1:
                p=np.array([(x,y),(nx,ny),(x+math.cos(a+.55)*q*.75,y+math.sin(a+.55)*q*.75)],np.int32); cv2.fillPoly(bl,[p],255,cv2.LINE_AA); cv2.polylines(m,[p],True,255,1,cv2.LINE_AA)
            x,y=nx,ny; L-=q; d+=.1
            if r.random()<.45 and w>1.2: go(x,y,a+r.choice([-1,1])*r.uniform(.4,.9),L*.6,w*.6,d)
    for x,y,a in ((800,170,3.0),(800,230,2.5),(790,90,3.5),(1200,90,-.25),(1210,170,.25),(1220,260,.75)): go(x,y,a,850,4,0)
    return m,bl
def ease(u): return u*u*(3-2*u)
sk=cv2.imread('img/s12_shadow.png'); pol=np.array([(603,3),(560,8),(527,24),(486,73),(478,130),(494,178),(502,207),(454,235),(446,405),(454,535),(381,575),(365,704),(859,704),(851,600),(745,535),(764,405),(764,243),(705,203),(727,146),(715,81),(664,24)],np.int32)
kai=np.zeros(sk.shape[:2],np.uint8); cv2.fillPoly(kai,[pol],1)
wall=cv2.GaussianBlur(1-kai.astype(np.float32),(0,0),1.2)
def shade(t,t0):
    k=ease(min(1,max(0,t-t0)/1.9)); sc=1.05+.33*k; hx,hy=618+277*k,128+62*k
    M=np.array([[sc,0,hx-600*sc],[0,sc,hy-110*sc]],np.float32)
    m=cv2.warpAffine(kai.astype(np.float32),M,(1216,704)); m[-160:]=np.maximum(m[-160:],m[-161]*np.ones((160,1),np.float32)*0); m=cv2.GaussianBlur(m,(0,0),4)*(.4+.55*k)*wall
    o=ease(min(1,max(0,t-t0-1.9)/.4)); r=np.zeros((704,1216),np.float32); c=(int(hx-22*sc),int(hy+18*sc))
    if o>0: cv2.ellipse(r,c,(19,max(1,int(19*o))),0,0,360,1.,3,cv2.LINE_AA); 
    r=(r+cv2.GaussianBlur(r,(0,0),9)*2.6)*wall
    return m,r
ff=None if len(sys.argv)>1 else subprocess.Popen(f'ffmpeg -y -loglevel error -f rawvideo -pix_fmt bgr24 -s {W}x{H} -r {F} -i - -i a.wav -c:v libx264 -preset medium -crf 22 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest teaser.mp4'.split(),stdin=subprocess.PIPE)
probe=[float(x) for x in sys.argv[1:]]; pf=[]
st=0;fi=0
for im,D,A,B,fx,_ in S:
    src=cv2.imread(im) if im else np.zeros((704,1216,3),np.uint8); sh,sw=src.shape[:2]; base=W/sw
    src=cv2.resize(src,None,fx=1.6,fy=1.6,interpolation=cv2.INTER_LANCZOS4); src=cv2.addWeighted(src,1.35,cv2.GaussianBlur(src,(0,0),2.2),-.35,0); base/=1.6
    title=[(a,b,text(l)) for a,b,l in fx.get('text',[])]
    while fi<round((st+D)*F):
        t=max(0,fi/F-st); fi+=1
        if probe and not any(abs(fi/F-p)<.5/F for p in probe): continue
        u=t/D; u=1-(1-u)**2 if fx.get('out') else (u*.6+ease(u)*.4); x,y,z=(a+(b-a)*u for a,b in zip(A,B)); s=base*z
        if 'shake' in fx: 
            k=fx['shake']*(math.exp(-max(0,t-fx.get('at',0))*3) if t>=fx.get('at',0) else 0)+fx.get('hand',0); x+=k*math.sin(t*41)*.004; y+=k*math.cos(t*53)*.005
        mx=(gx-W/2)/s+x*src.shape[1]; my=(gy-H/2)/s+y*src.shape[0]
        if 'wave' in fx:
            w=fx['wave']; mx=mx+w*np.sin(my*.012+t*1.7)*np.sin(mx*.004+t*.6); my=my+w*.7*np.sin(mx*.010-t*1.3)
        fr=cv2.remap(src,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
        if 'crack' in fx:
            if t>fx['crackt']:
                m,bl=crack((t-fx['crackt'])*1.0); g=cv2.GaussianBlur(m,(0,0),5)
                q=[cv2.remap((i/255.*sky).astype(np.float32),mx.astype(np.float32),my.astype(np.float32),cv2.INTER_LINEAR)[...,None] for i in (m,bl,g)]
                fr=fr*(1-q[1]*.96); fr=fr*(1-q[0])+q[0]*np.array([175,225,255],np.float32)+q[2]*np.array([70,150,230],np.float32)
        if 'shadow' in fx:
            m,r=shade(t,fx['shadow']); q=[cv2.remap(a,(mx/1.6).astype(np.float32),(my/1.6).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)[...,None] for a in (m,r)]
            fr=fr*(1-q[0]*.93)+q[1]*np.array([70,185,255],np.float32)
        if 'glow' in fx: # จุดแสงเต้นเป็นจังหวะ
            cx,cy,r,p=fx['glow']; px=(cx*src.shape[1]-x*src.shape[1])*s+W/2; py=(cy*src.shape[0]-y*src.shape[0])*s+H/2
            fr+=(np.exp(-((gx-px)**2+(gy-py)**2)/(2*(r*s)**2))*70*(.5+.5*math.sin(t*p)))[...,None]*np.array([.35,.72,1],np.float32)
        if 'red' in fx: fr*=np.array([.75,.75,1.0],np.float32)*(.72+.42*max(0,math.sin(t*5.2)))
        if 'flick' in fx: fr*=1-.13*(math.sin(t*23)*math.sin(t*7.3)>.45)
        if 'rain' in fx: rain(fr,t+st)
        if 'dust' in fx: dusts(fr,t,fx['dust'])
        fr*=vig; fr+=grain[fi%6]
        if t<fx.get('in',0): fr*=t/fx['in']
        if D-t<fx.get('fade',0): fr*=max(0,(D-t)/fx['fade'])
        if fx.get('flash') and t<.22: fr+=255*(1-t/.22)*fx['flash']
        if im: fr[:BAR]=0; fr[H-BAR:]=0
        T0=fi/F
        for a,b,tx in subt:
            if a-.1<=T0<b: over(fr,tx,min(1,(T0-a+.1)/.15,(b-T0)/.15))
        for a,b,tx in title:
            if a<=t<b: over(fr,tx,min(1,(t-a)/.6,(b-t)/.4))
        o=np.clip(fr,0,255).astype(np.uint8)
        if ff: ff.stdin.write(o.tobytes())
        else: pf.append(cv2.resize(o,(640,360)))
    st+=D
if ff: ff.stdin.close(); ff.wait()
else:
    while len(pf)%3: pf.append(np.zeros_like(pf[0]))
    cv2.imwrite('probe.png',np.vstack([np.hstack(pf[i:i+3]) for i in range(0,len(pf),3)]))
print('T',T,'raqm',features.check('raqm'))
