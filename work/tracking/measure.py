from video_tools import *
from scipy.ndimage import gaussian_filter1d
from scipy.signal import savgol_filter
# Source-space annotations. First five positions always refer to the toes,
# followed by visible anatomical or accessory features on the same segment.
takes=[
 dict(start=0,end=305,pin=264,
  background=[(229,0,322,420),(2,360,224,429),(4,0,68,45),(173,1,221,87)],
  marks=[
   [[146,115],[161,160],[151,187],[131,206],[111,221],[109,114],[117,175],[60,144],[34,202],[61,232]],
   [[200,322],[213,292],[204,273],[193,259],[178,247],[168,310],[129,278],[102,254],[75,240],[46,87]]],
  weights=[[1,1,.96,.7,.18,.85,.7,.24,.63,.42],[1,.89,.71,.53,.29,.62,.28,.56,.56,.15]]),
 dict(start=178,end=246,pin=240,
  background=[(2,122,130,375),(33,165,158,262),(149,4,200,75),(8,388,123,425)],
  marks=[
   [[204,339],[241,353],[267,349],[292,338],[310,318],[260,112],[225,141],[229,63],[281,93],[218,212],[284,202]],
   [[142,84],[113,97],[88,96],[66,91],[46,85],[85,52],[47,39],[133,32]]],
  weights=[[1,1,1,1,.85,.63,.54,.58,.65,.31,.39],[1,1,1,.95,.7,.32,.3,.21]]),
 dict(start=0,end=241,pin=32,
  background=[(0,232,212,329),(3,77,56,130),(379,15,439,328),(146,116,206,277)],
  marks=[
   [[348,96],[316,87],[285,98],[266,110],[240,135],[287,183],[253,181],[331,190],[289,229],[271,296],[305,166]],
   [[14,194],[27,209],[44,215],[61,217],[81,215],[95,192],[113,151],[118,96]]],
  weights=[[1,1,1,1,.96,.63,.62,.6,.65,.64,.75],[.91,.9,.91,.91,.82,.71,.67,.58]]),
 dict(start=105,end=238,pin=106,
  background=[(1,124,87,270),(245,99,311,217),(56,124,81,230)],
  marks=[
   [[49,378],[59,393],[72,399],[90,403],[110,405],[148,349],[186,353],[234,361],[268,349],[274,318],[223,279],[198,267],[185,180],[246,154],[117,332]],
   [[38,344],[22,347],[17,345],[15,343],[20,335],[78,310],[137,311],[143,267],[124,210]]],
  weights=[[1,.95,1,1,.96,.48,.5,.52,.84,.88,.76,.58,.34,.25,.24],[1,.14,.02,.01,.01,.58,.71,.62,.34]]),
 dict(start=0,end=67,pin=0,
  background=[(2,1,96,108),(4,240,84,334),(136,381,267,417),(44,207,148,232)],
  marks=[
   [[111,241],[105,261],[106,277],[116,293],[130,311],[166,291],[205,273],[233,249],[259,291],[303,235]],
   [[55,154],[42,156],[47,151],[45,148],[56,147],[81,138],[118,150],[148,125],[179,120],[208,110],[211,81],[143,64],[196,50],[235,30]]],
  weights=[[1,1,1,1,.97,.6,.63,.58,.59,.38],[.98,.68,.02,.01,.01,.65,.56,.62,.62,.75,.76,.51,.2,.27]])]
def lk(a,b,pts,window=29):
    pts=np.ascontiguousarray(pts,dtype=np.float32).reshape(-1,1,2)
    params=dict(winSize=(window,window),maxLevel=3,criteria=(cv.TERM_CRITERIA_EPS|cv.TERM_CRITERIA_COUNT,26,.008),minEigThreshold=.000015)
    end,ok,err=cv.calcOpticalFlowPyrLK(a,b,pts,None,**params)
    back,ok2,err2=cv.calcOpticalFlowPyrLK(b,a,end,None,**params)
    bad=np.linalg.norm(pts-back,axis=2).ravel()
    valid=ok.ravel()*ok2.ravel()
    return end.reshape(-1,2),np.where(valid,np.exp(-bad*.73-err.ravel()*.024),0)
def robust(points,conf):
    med=np.median(points,axis=1)
    d=np.linalg.norm(points-med[:,None,:],axis=-1)
    w=conf*np.exp(-np.minimum(15,d*.32))
    offset=(points*w[:,:,None]).sum(1)/(np.maximum(1e-5,w.sum(1))[:,None])
    return np.where((w.sum(1)<1e-3)[:,None],med,offset),np.quantile(conf,.65,axis=1)
def camera_motion(images,spec,i):
    start,end,pin=spec['start'],spec['end'],spec['pin']
    middle=images[pin-start]
    mask=np.zeros_like(middle)
    for x,y,x2,y2 in spec['background']:mask[2*y:2*y2,2*x:2*x2]=255
    ref=cv.goodFeaturesToTrack(middle,maxCorners=164,qualityLevel=.002,minDistance=11,blockSize=9,mask=mask)
    ident=np.eye(3)
    results=[]
    if i==3 or ref is None:return np.tile(ident,(len(images),1,1))
    for frame in images:
        kp,score=lk(middle,frame,ref,37)
        good=score>.45
        if good.sum()>=5:
            M,valid=cv.estimateAffinePartial2D(ref.reshape(-1,2)[good]/2,kp[good]/2,ransacReprojThreshold=1.8,maxIters=1500)
            if M is not None and valid.sum()>=4 and .91<np.linalg.norm(M[0,:2])<1.085:
                results.append(np.vstack((M,[0,0,1])));continue
        results.append(ident*np.nan)
    results=np.asarray(results)
    ok=np.isfinite(results[:,0,0])
    if not ok.any():return np.tile(ident,(len(images),1,1))
    for k in range(3):
        for j in range(3):results[:,k,j]=np.interp(np.arange(len(ok)),np.where(ok)[0],results[ok,k,j])
    scale=np.linalg.norm(results[:,0,:2],axis=1)
    # For very plain walls, use the measured background displacement alone.
    if i==0:
        r=np.array([160,215,1])
        shift=(results@r-r)
        results[:,:2,:2]=np.eye(2);results[:,:2,2]=shift[:,:2]
    return gaussian_filter1d(results,1.17,axis=0,mode='nearest')
def track(i):
    f=takes[i];a,b,pin=f['start'],f['end'],f['pin']
    raw=[pic for n,pic in frames(i,a,b,color=False)]
    n=len(raw)
    pts=np.array(f['marks'][0]+f['marks'][1],np.float32)*2
    cam=camera_motion(raw,f,i)
    traj=np.zeros((n,len(pts),2));confidence=np.ones((n,len(pts)))
    h,w=raw[0].shape
    offsets=np.array([[0,0],[5,0],[-5,0],[0,5],[0,-5],[-7,-6],[-7,6],[7,-6],[7,6]],np.float32)
    traj[pin-a]=pts
    for side in [1,-1]:
        first=pin-a
        for j in range(first+side,n if side==1 else -1,side):
            last=traj[j-side]
            valid=last[:,0]>-15
            data=[];scores=[]
            for width in [25,45]:
                kp,cs=lk(raw[j-side],raw[j],last[:,None,:]+offsets,width)
                steps=kp.reshape(len(pts),-1,2)-offsets[None,:,:]
                data.append(steps);scores.append(cs.reshape(len(pts),-1))
            loc,score=robust(np.concatenate(data,axis=1),np.concatenate(scores,axis=1))
            traj[j]=np.where((score>.025)[:,None],loc,last)
            confidence[j]=score
    traj/=2
    info=np.concatenate([traj,np.ones_like(traj[:,:,:1])],axis=-1)
    stable=np.einsum('nij,nkj->nki',np.linalg.inv(cam),info)[:,:,:2]
    length=len(f['marks'][0])
    np.savez(f'd{i}-flow.npz',raw=traj,steady=stable,quality=confidence,camera=cam,count=length,frame=np.arange(a,b+1))
    print('flow',i,'from',a,'to',b,'median FB quality',round(float(np.median(confidence)),2),'camera',np.ptp(cam[:,:2,2],axis=0).round(1),'big toe',np.ptp(stable[:,0,:],axis=0).round(1),'back big',np.ptp(stable[:,length,:],axis=0).round(1),flush=True)
def preview(i,overlay=True):
    f=takes[i]
    idx=[[0,8,16,23,32,41,52,67,85,112,150,173,209,259,285,305],
      [178,196,229,246],[0,43,75,98,125,137,159,169,180,196,217,241],
      [105,121,132,141,153,159,163,167,172,179,194,201,210,221,230,238],
      [0,20,35,46,55,59,63,67]][i]
    x,y,w,h=[(0,0,263,362),(0,0,323,391),(208,46,174,194),(0,178,323,244),(0,24,323,317)][i]
    sc=[.82,.89,1.57,1.01,.91][i]
    q=np.load(f'd{i}-flow.npz')
    m=int(q['count'])
    cells=[]
    for n,pic in frames(i,min(idx),max(idx)):
        if n not in idx:continue
        if overlay:
            for k,p in enumerate(q['raw'][n-f['start']]):
                color=(0,38,255) if k<m else (244,250,20)
                r=4 if k<5 or m<=k<m+5 else 6
                cv.circle(pic,tuple(np.rint(p*2).astype(int)),r,(0,0,0),3,cv.LINE_AA)
                cv.circle(pic,tuple(np.rint(p*2).astype(int)),r,color,2,cv.LINE_AA)
        pic=pic[2*y:2*(y+h),2*x:2*(x+w)]
        cell=cv.resize(pic,(round(w*sc),round(h*sc)),interpolation=cv.INTER_AREA)
        cv.rectangle(cell,(0,0),(39,16),(0,0,0),-1)
        cv.putText(cell,str(n),(3,13),cv.FONT_HERSHEY_SIMPLEX,.42,(255,255,255),1,cv.LINE_AA)
        cells.append(cell)
    cv.imwrite(f'flow{i}.jpg',np.vstack([np.hstack(cells[j:j+4]) for j in range(0,len(cells),4)]),[cv.IMWRITE_JPEG_QUALITY,94])
if __name__=='__main__':
 for num in sys.argv[1:]:
    i=int(num)
    track(i)
    preview(i)
