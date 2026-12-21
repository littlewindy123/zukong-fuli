"""An original six-bar electric piano cue for Forma 夜色. No outside samples."""
import math, wave, os, subprocess as sp, json, re
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
Path('proof').mkdir(exist_ok=True)
Path('film').mkdir(exist_ok=True)
S=48000; N=18*S; beat=.75; w=2*np.pi
rng=np.random.default_rng(120506)
mix=np.zeros((N,2));bus=np.zeros_like(mix)
def tm(n):return np.arange(int(n*S))/S
def filt(a,f,b='low'):return sosfilt(butter(2,f,btype=b,fs=S,output='sos'),a)
def hz(p):return 440*2**((p-69)/12)
def add(pos,a,pan=0,wet=.16):
 i=int(round(pos*S*beat))%N
 z=a[:,None]*[np.sqrt(1-pan),np.sqrt(1+pan)]
 k=min(len(a),N-i)
 for b,amt in [(mix,1),(bus,wet)]:
  b[i:i+k]+=amt*z[:k]
  if k<len(a):b[:len(a)-k]+=amt*z[k:]
def key(pos,p,vol=.1,pan=0,sustain=1.3):
 t=tm(3.9*sustain);f=hz(p)
 a=(1-np.exp(-t*102))*np.exp(-1.88*t/sustain)
 bell=np.exp(-7*t)
 y=w*f*t+.006*np.sin(w*4*t)+.29*np.sin(2*w*f*t)*np.exp(-5*t)
 tone=np.sin(y)+.31*np.sin(2.001*y)*np.exp(-1.45*t)+.092*np.sin(3.002*y)*bell+.097*np.sin(6.98*y)*bell
 tone+=.18*np.sin(1.0035*y)
 add(pos,vol*tone*a,pan,.39)
def bass(pos,p,vol=.21,d=2.35):
 t=tm(d);y=w*hz(p)*t
 a=(1-np.exp(-t*22))*np.minimum(1,(d-t)*3)**2*np.exp(-1.04*t)
 add(pos,vol*a*(np.sin(y)+.23*np.sin(2*y)+.08*np.sin(3*y)),0,.024)
def kick(pos,vol):
 t=tm(.65);x=(1-np.exp(-520*t))*np.exp(-9*t)
 y=np.sin(w*(52*t+1.94*(1-np.exp(-43*t))))
 add(pos,vol*(y+.088*np.sin(2*w*95*t)*np.exp(-23*t))*x,0,.04)
def tap(pos,v,pan):
 t=tm(.25);x=np.sin(w*882*t)+.52*np.sin(w*1301*t)+.29*np.sin(w*1780*t)
 a=filt(rng.normal(size=t.shape),[730,4200],'bandpass')
 add(pos,v*(1-np.exp(-t*1570))*(a*np.exp(-25*t)+.22*x*np.exp(-62*t)),pan,.18)
def tick(pos,v,pan,d=55):
 t=tm(.27)
 a=filt(rng.normal(size=t.shape),[4400,11500],'bandpass')
 add(pos,v*(1-np.exp(-t*1247))*np.exp(-t*d)*a,pan,.094)
# F# minor 9 / Dmaj9 / Bm11 / C#m7 / Dmaj9 / C#7b9
chords=[(30,[57,61,64,68]),(26,[54,57,61,64]),(35,[57,62,64,66]),(37,[56,59,64]),(26,[54,61,64,69]),(37,[53,59,62,68])]
for k,(p,c) in enumerate(chords):
 b=k*4
 for i,n in enumerate(c):key(b+.033*i+.033,n,.068-i*.006,-.33+.22*i,1.44)
 bass(b+.025,p,.22,2.5)
 bass(b+2.62,p+12,.113,.7)
 kick(b,.37);kick(b+2.53,.208)
 if k in (0,2,4):kick(b+3.54,.115)
 tap(b+2.024,.104,-.085)
 if k in (1,3,5):tap(b+3.79,.033,.31)
 for s in range(8):
  if (s==4 or k==0 and s<3 or k==5 and s>5):continue
  tick(b+.5*s+.052*(s%2)+rng.uniform(0,.019),.021 if s%2 else .012,rng.uniform(-.38,.38),32 if s==3 else 60)
for b,n,v,p in [(1.53,73,.073,.32),(2.36,76,.066,.08),(3.52,73,.049,-.24),(5.52,69,.06,-.33),(6.11,68,.038,-.06),(7.5,64,.036,.24),(9,66,.051,.17),(10.54,73,.085,.25),(11.56,74,.051,-.23),(12.04,73,.046,-.1),(14.11,68,.055,.22),(15.06,71,.041,.29),(16.54,69,.067,.06),(17.6,76,.045,-.19),(18.53,73,.039,-.25),(20.57,68,.05,.12),(21.5,65,.043,-.2),(22.57,61,.04,.15)]:
 key(b,n,v,p,.93)
# Filtered noise crescendos follow two focus changes
for b in (9,16):
 t=tm(1.47)
 for pan in (.6,-.6):
  s=filt(rng.normal(size=t.shape),[450,5100],'bandpass')
  add(b-1.29,.024*s*np.exp(-((t-.93)/.39)**2)*np.sin(np.pi*t/1.47),pan,.55)
for s in [0,1]:
 t=tm(2.8);ir=filt(rng.normal(size=t.shape),[300,4500],'bandpass')*np.exp(-3.22*t)*(t>.031)
 ir/=np.linalg.norm(ir)
 r=fftconvolve(bus[:,s],ir)
 mix[:,s]+=.57*(r[:N]+np.pad(r[N:],(0,2*N-len(r))))
 mix[:,s]+=.29*np.roll(bus[:,1-s],int(S*beat*.75))
 mix[:,s]=filt(mix[:,s],28,'highpass')
mix=.94*np.tanh(1.93*mix)
mix=mix*(np.minimum(1,np.minimum(np.arange(N),np.arange(N)[::-1])/600.))[:,None]
def save(f,x):
 with wave.open(f,'wb') as a:a.setparams((2,2,S,N,'NONE','NONE'));a.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes())
save('proof/music.wav',mix)
ff=os.environ.get('FFMPEG','ffmpeg')
report=sp.run([ff,'-hide_banner','-i','proof/music.wav','-af','loudnorm=I=-15.5:TP=-1.7:LRA=7:print_format=json','-f','null','-'],stderr=sp.PIPE,check=True).stderr.decode(errors='replace')
metrics=json.loads(report[report.rfind('{'):report.rfind('}')+1])
adjust=min(-15.5-float(metrics['input_i']),-1.7-float(metrics['input_tp']))
print('input integrated',metrics['input_i'],'peak',metrics['input_tp'],'dB gain',round(adjust,2))
save('film/score.wav',mix*10**(adjust/20))
