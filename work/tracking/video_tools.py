from pathlib import Path
import numpy as np,cv2 as cv,json,os,sys
cv.setNumThreads(3)
os.chdir(Path(__file__).parent)
load=lambda s:json.loads(Path(s+'.json').read_text('utf-8-sig'))
save=lambda s,x:Path(s+'.json').write_text(json.dumps(x,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
def getcam(i):
    regs=load(f'd{i}-reg')
    n=[264,240,32,0,0][i]
    mat=next((M for j,c,err,M in regs['estimate'] if j==n),None)
    if mat is None:
        _,_,_,mat=min(regs['estimate'],key=lambda l:l[2])
    return np.asarray(mat)
def bounds(i):
    return (440,330) if i==2 else (323,430)
def frames(i,fst,last,size=2,color=True,raw=False):
    v=cv.VideoCapture(f'd{i}.mp4')
    if fst:v.set(cv.CAP_PROP_POS_FRAMES,fst)
    w,h=bounds(i)
    A=getcam(i)
    A[:,:2]/=size
    for n in range(fst,last+1):
        ok,frame=v.read()
        if not ok:break
        if not color:frame=cv.cvtColor(frame,cv.COLOR_BGR2GRAY)
        if not raw:frame=cv.warpAffine(frame,A,(int(w*size),int(h*size)),flags=cv.INTER_LINEAR|cv.WARP_INVERSE_MAP)
        yield n,frame
    v.release()
def sheet(i,idx,rect,cols,scale=1,prefix='inspect',raw=False):
    x,y,w,h=rect
    each=[]
    for n,img in frames(i,min(idx),max(idx),2,raw=raw):
        if n not in idx:continue
        a=img[2*y:2*(y+h),2*x:2*(x+w)]
        a=cv.resize(a,(int(w*scale),int(h*scale)),interpolation=cv.INTER_AREA)
        cv.rectangle(a,(0,0),(39,15),(15,15,20),-1)
        cv.putText(a,str(n),(3,12),cv.FONT_HERSHEY_SIMPLEX,.39,(255,255,255),1,cv.LINE_AA)
        each.append(a)
    mat=np.vstack([np.hstack(each[j:j+cols]) for j in range(0,len(each),cols)])
    cv.imwrite(prefix+str(i)+'.jpg',mat,[cv.IMWRITE_JPEG_QUALITY,95])
if __name__=='__main__':
 for s in sys.argv[1:]:
    i=int(s)
    if i==0:sheet(i,[0,8,16,20,24,30,38,43,50,58,70,90,130,155,230,264],[0,20,261,370],4,.88)
    if i==1:sheet(i,[180,190,200,210,220,230,240,246],[0,0,322,390],4,.9)
    if i==2:sheet(i,[0,32,86,102,145,166,182,195,201,211,224,241],[204,45,178,180],4,1.42)
    if i==3:sheet(i,[105,116,134,142,148,164,176,190,202,217,225,239],[0,166,320,260],4,1.04)
