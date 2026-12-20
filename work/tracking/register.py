from pathlib import Path
import sys,os
import cv2 as cv
import numpy as np
import json
os.chdir(Path(__file__).parent)
cv.setNumThreads(3)
def register(i):
    photo=cv.imread('../dy-study/ref%d.jpeg'%([11,0,4,5,18][i]),cv.IMREAD_GRAYSCALE)
    h,w=photo.shape
    d=f'd{i}'
    times=json.loads(Path(d+'-times.json').read_text())
    W,H=times['width'],times['height']
    k=min(W/w,H/h)
    A=np.array([[k,0,(W-k*w)/2],[0,k,(H-k*h)/2]])
    stream=cv.VideoCapture(d+'.mp4')
    best=[]
    s=cv.SIFT_create(nfeatures=1400,contrastThreshold=0.021)
    a,b=s.detectAndCompute(photo,None)
    matcher=cv.BFMatcher()
    estimates=[]
    for n in range(times['frames']):
        ret,frame=stream.read()
        if not ret:break
        raw=cv.cvtColor(frame,cv.COLOR_BGR2GRAY)
        preview=cv.warpAffine(raw,A,(w,h),flags=cv.INTER_LINEAR | cv.WARP_INVERSE_MAP)
        err=cv.absdiff(photo,preview)
        score=float(err.mean())
        best.append((round(score,2),n))
        if n%8!=0:continue
        c,q=s.detectAndCompute(preview,None)
        if q is None or len(q)<10:continue
        pairs=[u for u,v in matcher.knnMatch(b,q,k=2) if u.distance<.76*v.distance]
        if len(pairs)<5:continue
        f=np.array([a[u.queryIdx].pt for u in pairs])
        g=np.array([c[u.trainIdx].pt for u in pairs])
        T,mask=cv.estimateAffinePartial2D(f,g,ransacReprojThreshold=2)
        if T is None:continue
        nvalid=int(mask.sum())
        if nvalid<5:continue
        M=(A@np.vstack([T,[0,0,1]]))
        err=cv.absdiff(photo,cv.warpAffine(raw,M,(w,h),flags=cv.INTER_LINEAR | cv.WARP_INVERSE_MAP))
        estimates.append([n,nvalid,round(float(err.mean()),2),M.round(6).tolist()])
    stream.release()
    out={'id':i,'crop':A.tolist(),'close':sorted(best)[:25],'estimate':estimates}
    print('d',i,'min',out['close'][:4],'best inliers',sorted(estimates,key=lambda l:-l[1])[:2],flush=True)
    Path(d+'-reg.json').write_text(json.dumps(out))
for t in sys.argv[1:]: register(int(t))
