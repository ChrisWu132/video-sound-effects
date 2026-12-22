"""Build public/sounds and src/sounds.js.
usage: python3 build.py <folder with the unzipped Kenney packs>   (needs numpy, ffmpeg)
Whooshes, risers, booms, pops and sub drops are synthesized here; the rest are Kenney's CC0 recordings."""
import sys,os,json,subprocess,glob
import numpy as np
K=sys.argv[1]; ROOT=os.path.dirname(os.path.abspath(__file__)); OUT=ROOT+"/public/sounds"; SR=44100
rng=np.random.default_rng(7); os.makedirs(OUT,exist_ok=True)
def t(s): return np.arange(int(SR*s))/SR
def sweep(sec,f0,f1,peak,q=1.2,rise=2.,fall=2.,bend=None):
    """Noise through a moving band: what a real whoosh is. f0->f1 Hz, loudest at `peak` (0..1)."""
    n=int(SR*sec); x=rng.standard_normal(n+2048); hop=256; w=np.hanning(2049)[:-1]; out=np.zeros(n+4096); f=np.fft.rfftfreq(2048,1/SR)
    for i in range(0,n,hop):
        p=i/n; c=f0*(f1/f0)**(p if bend is None else bend(p))
        band=np.exp(-.5*(np.log2(np.maximum(f,1)/c)*q)**2)
        out[i:i+2048]+=np.fft.irfft(np.fft.rfft(x[i:i+2048]*w)*band)*w
    p=np.arange(n)/n; env=np.where(p<peak,(p/peak)**rise,((1-p)/(1-peak))**fall)
    return out[:n]*env
def hump(p): return np.sin(np.pi*p)
def pop(f0,f1,sec): x=t(sec); f=f0*(f1/f0)**(x/sec); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x*5/sec)*np.minimum(1,x/.002)
def boom(f0,f1,sec): x=t(sec); f=f1+(f0-f1)*np.exp(-x*14); b=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x*3.2/sec*1.6); k=sweep(sec,900,120,.004,q=.7,fall=9); return np.tanh(1.8*(b+.35*k/abs(k).max()))
def load(p):
    r=subprocess.run(["ffmpeg","-v","error","-i",glob.glob(f"{K}/{p}.ogg",recursive=True)[0],"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True)
    a=np.frombuffer(r.stdout,np.float32); on=np.where(abs(a)>abs(a).max()*.02)[0][0]; return a[max(0,on-100):]
def lay(parts,sec):
    o=np.zeros(int(SR*sec))
    for at,a,g in parts: i=int(SR*at); m=min(len(a),len(o)-i); o[i:i+m]+=a[:m]*g
    return o
def typing(hits):
    k=[load(f"ui-audio/Audio/switch{i}") for i in (1,2,3,4,5)]; at=0; P=[]
    for i in range(hits): P.append((at,k[rng.integers(5)],rng.uniform(.6,1))); at+=rng.uniform(.07,.16)
    return lay(P,at+.15)
def stutter(gaps):
    k=[load(f"interface-sounds/Audio/{n}") for n in ("glitch_001","glitch_002","glitch_003","glitch_004","scratch_001")]; at=0; P=[]
    for i,g in enumerate(gaps): P.append((at,k[i%5],1)); at+=g
    return lay(P,at+.12)
S={
 "whoosh":[lambda:sweep(.45,350,2600,.6),lambda:sweep(.6,300,1900,.5,bend=hump),lambda:sweep(.35,500,4200,.7),lambda:sweep(.9,200,1500,.55,bend=hump)],
 "swipe":[lambda:sweep(.22,1200,5200,.45),lambda:sweep(.22,5200,1300,.4)],
 "riser":[lambda:sweep(2.,180,5200,.985,rise=2.4,fall=1),lambda:sweep(1.2,250,6000,.98,rise=2.4,fall=1)],
 "boom":[lambda:boom(150,42,1.4),lambda:boom(110,34,2.)],
 "pop":[lambda:pop(380,980,.09),lambda:pop(520,1300,.07),lambda:pop(900,360,.09)],
 "ding":["impact-sounds/Audio/impactBell_heavy_000","impact-sounds/Audio/impactBell_heavy_002","interface-sounds/Audio/bong_001"],
 "success":["music-jingles/**/jingles_PIZZI02","interface-sounds/Audio/confirmation_002","interface-sounds/Audio/confirmation_001"],
 "fail":["music-jingles/**/jingles_PIZZI01","interface-sounds/Audio/error_006"],
 "click":["ui-audio/Audio/mouseclick1","interface-sounds/Audio/click_002"],
 "typing":[lambda:typing(9),lambda:typing(18)],
 "cash":[lambda:lay([(0,load("rpg-audio/Audio/metalLatch"),.7),(.12,load("rpg-audio/Audio/handleCoins"),1),(.16,load("impact-sounds/Audio/impactBell_heavy_001"),.45)],1.2)],
 "coins":["rpg-audio/Audio/handleCoins","rpg-audio/Audio/handleCoins2"],
 "page_turn":["rpg-audio/Audio/bookFlip1","rpg-audio/Audio/bookFlip2","rpg-audio/Audio/bookFlip3"],
 "punch":["impact-sounds/Audio/impactPunch_heavy_000","impact-sounds/Audio/impactPunch_medium_001"],
 "glass_hit":["impact-sounds/Audio/impactGlass_heavy_000","impact-sounds/Audio/impactGlass_heavy_002"],
 "glitch":[lambda:stutter([.07,.05,.05,.09,.04,.12]),lambda:stutter([.04,.04,.09,.05])],
 "scratch":["interface-sounds/Audio/scratch_001","interface-sounds/Audio/scratch_003"],
 "shutter":[lambda:lay([(0,load("rpg-audio/Audio/metalClick"),1),(.075,load("ui-audio/Audio/switch2"),.9)],.3)],
 "tick":["interface-sounds/Audio/tick_001","interface-sounds/Audio/tick_002"],
 "footsteps":["impact-sounds/Audio/footstep_concrete_000","impact-sounds/Audio/footstep_wood_001"],
 "door_close":["rpg-audio/Audio/doorClose_1","rpg-audio/Audio/doorClose_4"],
}
if __name__=="__main__":
    R={}
    for name,takes in S.items():
        R[name]=[]
        for i,x in enumerate(takes,1):
            a=np.asarray(x() if callable(x) else load(x),float); a=a-a.mean()
            n=min(int(SR*.05),len(a)); rms=np.sqrt(np.convolve(a*a,np.ones(n)/n,"same").max())
            a=a*min(.2/rms,.84/abs(a).max()); f=min(200,len(a)//4); a[-f:]*=np.linspace(1,0,f)
            subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(SR),"-ac","1","-i","-","-c:a","libmp3lame","-q:a","2",f"{OUT}/{name}-{i}.mp3"],input=a.astype(np.float32).tobytes(),check=True)
            hit=int(np.convolve(a*a,np.ones(n)/n,"same").argmax())/SR
            R[name].append({"file":f"{name}-{i}.mp3","seconds":round(len(a)/SR,2),"hit":round(hit,2),"made":"synthesized" if callable(x) and name in("whoosh","swipe","riser","boom","pop") else "recorded, Kenney" if not callable(x) else "assembled from Kenney recordings"})
    open(ROOT+"/src/sounds.js","w").write("export default "+json.dumps(R,indent=1)+";\n"); print(sum(map(len,R.values())),"sounds",[(k,v[0]["seconds"],v[0]["hit"]) for k,v in R.items()])
