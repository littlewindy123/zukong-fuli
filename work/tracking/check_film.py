from make_film import *
import re
def stats(file,fps,count,shape):
 text=sp.run([FF,'-hide_banner','-i',file],capture_output=True).stderr.decode('utf8','ignore')
 assert 'Audio:' not in text and 'Video: h264' in text and 'yuv420p' in text
 cap=cv.VideoCapture(file)
 assert (round(cap.get(cv.CAP_PROP_FRAME_WIDTH)),round(cap.get(cv.CAP_PROP_FRAME_HEIGHT)))==shape
 assert abs(cap.get(cv.CAP_PROP_FPS)-fps)<.01 and int(cap.get(cv.CAP_PROP_FRAME_COUNT))==count
 return cap
def verify_sync():
 file='../../outputs/forma-sync.mp4'
 data=load('matched')
 full=stats(file,60,1569,(1440,1080))
 total=0
 for i,m in enumerate(data):
  w,h=[k*2 for k in m['size']]
  clip=stats(f'paired{i}.mp4',m['fps'],m['n'],(w*2,h))
  model=cv.VideoCapture(f'done{i}model.mp4')
  discrepancy=[];master=[]
  samples=[30,200,137,168,58]
  for n,orig in frames(i,m['start'],m['end'],size=2):
    ok,pair=clip.read()
    assert ok
    ok,three=model.read()
    assert ok
    def sample(frame):return cv.resize(frame,(90,120),interpolation=cv.INTER_AREA).astype(float)
    def mae(a,b):return np.mean(abs(sample(a)-sample(b)))
    discrepancy.append([mae(orig,pair[:,:w]),mae(three,pair[:,w:])])
    for tt in range(round(60/m['fps'])):
      ok,proof=full.read(); assert ok
      for side in [0,1]:
        box=pair[:,side*w:(side+1)*w]
        if i==2:box=box[:650,338:826]
        x=edge+(pw+gap)*side
        master.append(mae(box,proof[y:y+ph,x:x+pw]))
      total+=1
      if n==samples[i] and tt==0:cv.imwrite('sync-sample'+str(i)+'.jpg',cv.resize(proof,(864,648),interpolation=cv.INTER_AREA),[cv.IMWRITE_JPEG_QUALITY,97])
  for v in (clip,model):
   assert not v.read()[0]
   v.release()
  print('take',i,'counts',m['n'],'avg pixel change',np.round(np.mean(discrepancy,0),2),'max pair change',round(float(np.max(master)),2),'master to',total,flush=True)
  assert np.max(master)<5.
 assert not full.read()[0]
 full.release()
if __name__=='__main__':verify_sync()
