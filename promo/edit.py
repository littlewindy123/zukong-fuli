"""Conform the WebGL recordings at 60 fps. Run in promo/."""
from pathlib import Path
import math,os,subprocess as sp,sys,cv2 as cv,numpy as np
cv.setNumThreads(3)
W,H=1080,1350
work=Path(os.environ.get('FORMA_WORK','../work'))
ff=os.environ.get('FFMPEG','ffmpeg')
Path('proof').mkdir(exist_ok=True)
Path('film').mkdir(exist_ok=True)
# time, shot, source in/out including focus pulls, crop, focus, shadow multiplier
cuts=[
(0,'unison',101,246,1.155,1.077,.5,.59,.99),
(135,'glint',1,142,1.007,1.043,.49,.65,.86),
(270,'mirror',0,143,1.023,1.001,.52,.49,.79),
(405,'petal',0,143,1.003,1.041,.55,.50,.865),
(585,'roll',244,420,1.19,1.042,.48,.43,1.04),
(720,'swivel',61,210,1.025,1.142,.47,.62,.96),
(855,'velvet',352,494,1.035,1.106,.48,.50,1.02),
(990,'unison',3,100,1.185,1.155,.5,.59,.99),
(1080,None)]
dips=[0,7,6,9,10,7,6,7,0]
x,y=np.meshgrid(np.linspace(-1,1,W,dtype='float32'),np.linspace(-1,1,H,dtype='float32'))
radius=np.clip(.84*x*x+.70*y*y,0,2)
vignette=np.repeat((1-.147*radius**1.33)[:,:,None],3,axis=2)
glare=np.exp(-((x-.87)**2/.75+(y+.68)**2/.87))[:,:,None]
light=(glare*np.array([10,25,45],np.float32)).astype(np.uint8)
del x,y,radius,glare
def smooth(t):
 t=max(0,min(1,t))
 return t*t*(3-2*t)
def resize(a,w,h):return cv.resize(a,(w,h),interpolation=cv.INTER_LINEAR)
def grade(e):
 # Delicate split tone, toe of the curve deliberately lifted to keep sheer blacks.
 i=np.arange(256,dtype=np.float32)/255
 v=np.clip(i*e,0,1)
 v=v+.15*v*(1-v)*(2*v-1)
 return np.round(np.array([np.interp(v,[0,.13,.35,.66,.92,1],q) for q in
 [[15,34,82,147,216,240],[9,26,78,153,224,248],[13,35,98,176,242,255]]]).T).astype('uint8').reshape(256,1,3)
class Clip:
 def __init__(self,k):
  t,n,inn,out,z0,z1,ax,ay,e=cuts[k]
  self.first=t-dips[k]
  self.last=cuts[k+1][0]+dips[k+1]-1
  self.attr=(inn,out,z0,z1,ax,ay)
  dest=Path('shots',n+'.mp4')
  if not dest.exists():dest=work/'tracking'/'screen-renders'/(n+'.mp4')
  self.v=cv.VideoCapture(str(dest))
  assert self.v.isOpened() and self.v.get(7)>out,dest
  self.v.set(cv.CAP_PROP_POS_FRAMES,inn)
  self.prev=None
  self.next=None
  self.frame=inn-1
  self.lut=grade(e)
  self.smooth=n in ('roll','swivel','petal','mirror')
  print(k,n,self.first,self.last,flush=True)
 def sample(self,j):
  a,b,z0,z1,ax,ay=self.attr
  t=(j-self.first)/(self.last-self.first)
  u=.65*t+.35*smooth(t) if self.smooth else t
  p=a+(b-a)*u
  while self.frame<math.ceil(p):
   self.prev=self.next
   ok,self.next=self.v.read()
   assert ok and self.next.shape==(H,W,3)
   self.frame+=1
  q=self.frame-p
  f=self.next if q<.016 else cv.addWeighted(self.next,1-q,self.prev,q,0)
  z=z0+(z1-z0)*(.56*t+.44*smooth(t))
  trans=np.array([[z,0,W*(1-z)*ax],[0,z,H*(1-z)*ay]],np.float32)
  f=cv.warpAffine(f,trans,(W,H),flags=cv.INTER_LINEAR,borderMode=cv.BORDER_REPLICATE)
  return cv.LUT(f,self.lut)
def finish(a,f,flare):
 if f>.015:
  scale=max(3,int(34-28*f))
  b=resize(a,8*scale,10*scale)
  b=resize(cv.GaussianBlur(b,(0,0),.55+.97*f),W,H)
  a=cv.addWeighted(a,1-f**.8,b,f**.8,0)
 # diffuse warm highlights
 glow=cv.GaussianBlur(resize(a,90,112),(0,0),2.4)
 glow=cv.subtract(glow,(85,85,85,0))
 a=cv.addWeighted(a,.992,resize(glow,W,H),.085,0)
 a=cv.multiply(a,vignette,dtype=cv.CV_8U)
 if flare>.004:a=cv.addWeighted(a,1,light,flare,0)
 return a
def compose(proof=False):
 if not proof:
  cmd=[ff,'-nostdin','-loglevel','error','-y','-f','rawvideo','-pixel_format','bgr24','-video_size','1080x1350','-framerate','60','-i','pipe:0','-an','-vf','scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-threads','5','-preset','veryfast','-crf','14','-g','60','-movflags','+faststart','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','film/picture.mp4']
  proc=sp.Popen(cmd,stdin=sp.PIPE)
 board=[];src={}
 for j in range(1080):
  required=[k for k in range(len(cuts)-1) if cuts[k][0]-dips[k]<=j<cuts[k+1][0]+dips[k+1]]
  if proof and j not in (0,57,98,171,220,278,340,388,427,471,540,569,623,691,733,803,884,929,975,1055):continue
  for k in list(src):
   if k not in required:src.pop(k).v.release()
  for k in required:
   if k not in src:src[k]=Clip(k)
  a=src[required[0]].sample(j)
  blur=0
  if len(required)>1:
   k=required[-1];b=src[k].sample(j)
   t=(j-cuts[k][0]+dips[k]+.5)/(2*dips[k])
   w=smooth((t-.23)/.54)
   a=cv.addWeighted(a,1-w,b,w,0)
   blur=math.sin(t*math.pi)**2*.98
  flare=.78*math.exp(-((j-402)/19)**2)+.46*math.exp(-((j-722)/16)**2)
  a=finish(a,blur,flare)
  if not proof:proc.stdin.write(a.data)
  if proof or j%45==22:board.append(resize(a,192,240))
 for c in src.values():c.v.release()
 if not proof:
  proc.stdin.close()
  assert proc.wait()==0
 cv.imwrite('proof/color'+str(int(proof))+'.jpg',np.vstack([np.hstack(k) for k in np.array_split(board,4)]),[1,94])
if __name__=='__main__':compose('proof' in sys.argv)
