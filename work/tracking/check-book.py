import os,sys,subprocess as sp, numpy as np,cv2
from pathlib import Path
import json
p=Path('tracking')
def review_movie(src,prefix,keys,total):
    result=sp.run([os.environ['FFMPEG'],'-hide_banner','-i',str(src)],capture_output=True,encoding='utf8',errors='ignore')
    tag=result.stderr
    print('\n'.join(t for t in tag.splitlines() if 'Duration' in t or 'Stream' in t))
    assert 'Audio:' not in tag and 'Video:' in tag
    cap=cv2.VideoCapture(str(src))
    dims=[round(cap.get(j)) for j in [3,4,5,7]]
    assert dims==[1080,1350,60,total],(dims,total)
    meta=json.loads(Path('motion-list.json').read_text(encoding='utf-8-sig'))
    t={r[0]:r[2] for r in meta}
    seen=0;prev=None;frozen=0;low=999;biggest=0
    for k in keys:
        n=round(60*t[k]);diff=[];hold=0;wide=0;seq=0
        for j in range(n):
            ok,mat=cap.read()
            assert ok,(j,seen)
            small=cv2.resize(mat,(160,200),interpolation=cv2.INTER_AREA).astype(float)
            low=min(low,np.std(small))
            if prev is not None:
              gap=np.mean(np.abs(small[5:183]-prev[5:183]))
              diff.append(gap)
              if gap<.016:seq+=1
              else:seq=0
              hold=max(hold,seq)
              if gap>biggest:biggest=gap;wide=seen
            prev=small
            if j in [round(n*f) for f in [.09,.26,.51,.81,.97]]:
              cv2.imwrite(str(p/(prefix+'-'+k+'-'+str(j)+'.jpg')),cv2.resize(mat,(400,500),interpolation=cv2.INTER_AREA))
            seen+=1
        print(k,n,'frames peak',round(max(diff),2),'diff avg',round(np.mean(diff),3),'hold',hold,'frames')
        assert np.mean(diff)>.045 and max(diff)<42
        frozen=max(hold,frozen)
    assert not cap.read()[0] and seen==total and low>7
    print('verified',seen,'minimum std %.1f'%low,'max hold',frozen)
if __name__=='__main__':
 review_movie(p/'saved-book.mp4','six',['sweep','flare','answer','roll','cross','near'],2992)
