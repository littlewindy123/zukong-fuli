"""Check both exports before posting. FFprobe and ffmpeg must be on PATH."""
from pathlib import Path
import subprocess as sp,cv2 as cv,numpy as np,sys,json,os,hashlib
cv.setNumThreads(2)
out=Path(os.environ.get('FORMA_OUTPUT','../outputs'))
ff=os.environ.get('FFMPEG','ffmpeg')
Path('proof').mkdir(exist_ok=True)
def probe(p):
 return json.loads(sp.check_output(['ffprobe','-v','error','-show_entries','stream=codec_name,width,height,pix_fmt,duration,avg_frame_rate,nb_frames,sample_rate,channels','-of','json',str(p)]))['streams']
hashes=[]
for version,audio in [('',True),('-silent',False)]:
 f=out/('forma-night'+version+'.mp4')
 st=probe(f);print(f.name,st,flush=True)
 v=st[0]
 assert v['codec_name']=='h264' and v['pix_fmt']=='yuv420p' and v['width']==1080 and v['height']==1350 and v['avg_frame_rate']=='60/1' and float(v['duration'])==18 and int(v['nb_frames'])==1080
 assert len(st)==1+int(audio)
 if audio:
  a=st[1];assert a['codec_name']=='aac' and a['channels']==2 and a['sample_rate']=='48000' and abs(float(a['duration'])-18)<.025
  sound=np.frombuffer(sp.check_output([ff,'-v','error','-i',str(f),'-f','f32le','-vn','pipe:1']),np.float32)
  assert np.isfinite(sound).all() and .1<np.max(abs(sound))<1.0 and np.std(sound)>.02
  print('peak dBFS',round(20*np.log10(np.max(abs(sound))),2),'audio length',len(sound)/96000)
 hashes.append(sp.check_output([ff,'-v','error','-i',str(f),'-an','-c','copy','-f','hash','-hash','sha256','pipe:1']))
 start=f.open('rb').read(512000);assert 0<start.find(b'moov')<start.find(b'mdat')
assert hashes[0]==hashes[1]
print('same video',hashes[0].strip())
cap=cv.VideoCapture(str(out/'forma-night.mp4'))
reg=[];contact=[];frames=0
while True:
 ok,img=cap.read()
 if not ok:break
 if frames in [0,54,146,206,313,375,465,560,610,689,750,823,897,959,1035,1079]:contact.append(cv.resize(img,(228,285),interpolation=cv.INTER_AREA))
 reg.append(cv.resize(cv.cvtColor(img,cv.COLOR_BGR2GRAY),(120,150),interpolation=cv.INTER_AREA))
 frames+=1
cap.release()
assert frames==1080
reg=np.asarray(reg,dtype='float32')
lum=reg.mean(axis=(1,2));delta=np.mean(np.abs(reg-np.roll(reg,1,axis=0)),axis=(1,2))
print('frames',frames,'luma',lum.min(),lum.max(),'duplicates',sum(delta==0),'wrap',delta[0],'p90',np.percentile(delta,90),'max change',delta.max(),np.argmax(delta))
assert lum.min()>13 and lum.max()<240 and sum(delta==0)<3 and delta[0]<1.9
cv.imwrite('proof/final.jpg',np.vstack([np.hstack(r) for r in np.array_split(contact,4)]),[1,94])
print('All checks passed')
