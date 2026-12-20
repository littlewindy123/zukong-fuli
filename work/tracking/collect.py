import os,sys,subprocess,json
import cv2 as cv
import numpy as np
from pathlib import Path
os.chdir(Path(__file__).parent)
cv.setNumThreads(3)
def collect(i):
    name=f'd{i}'
    src=name+'-full.mp4'
    out=name+'.mp4'
    if not Path(out).exists():
        flt="scale=if(gt(iw\\,ih)\\,-2\\,720):if(gt(iw\\,ih)\\,720\\,-2):flags=lanczos,setsar=1"
        subprocess.run([os.environ['FFMPEG'],'-hide_banner','-v','error','-threads','5','-i',src,'-map','0:v:0','-an','-vf',flt,'-pix_fmt','yuv420p','-c:v','libx264','-crf','16','-preset','fast','-threads','6','-movflags','+faststart','-fps_mode','passthrough',out],check=True)
    stream=cv.VideoCapture(out)
    fps=stream.get(cv.CAP_PROP_FPS)
    count=int(stream.get(cv.CAP_PROP_FRAME_COUNT))
    ticks=np.linspace(0,count-1,16).round().astype(int)
    tiles=[];prev=None;step=[];times=[]
    n=0
    while True:
        ok,frame=stream.read()
        if not ok:break
        times.append(round(stream.get(cv.CAP_PROP_POS_MSEC)/1000,6))
        H,W=frame.shape[:2]
        small=cv.resize(frame,(160,160),interpolation=cv.INTER_AREA)
        step.append(round(cv.absdiff(prev,small).mean(),3) if prev is not None else 0.)
        prev=small
        if n in ticks:
            w,h=(252,142) if H<W else (162,288)
            img=cv.resize(frame,(w,h),interpolation=cv.INTER_AREA)
            cv.rectangle(img,(0,0),(58,19),(0,0,0),-1)
            cv.putText(img,str(n),(5,15),cv.FONT_HERSHEY_SIMPLEX,.49,(255,255,255),1,cv.LINE_AA)
            tiles.append(img)
        n+=1
    stream.release()
    print(name,n,'frames',fps,'fps',W,H,'highest changes',[(int(j),float(step[j])) for j in np.argsort(step)[:-7:-1]],flush=True)
    cols=4 if H<W else 8
    cv.imwrite(name+'sheet.jpg',np.vstack([np.hstack(tiles[j:j+cols]) for j in range(0,len(tiles),cols)]),[cv.IMWRITE_JPEG_QUALITY,94])
    Path(name+'-times.json').write_text(json.dumps(dict(frameTimes=times,delta=step,fps=fps,frames=n,width=W,height=H)))
for i in sys.argv[1:]:collect(i)
