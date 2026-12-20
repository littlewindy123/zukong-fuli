from dew_sequence import *
from scipy.interpolate import interp1d
def trace(notes,fps=60):
 tracks=load('dew-tracks')['mist']
 diagnostics=[]
 for i,shots in enumerate(tracks['takes']):
    near=[Pane(i,a) for a in range(2)]
    far=[Pane(i,a,False) for a in range(2)]
    result=[]
    for k,a in enumerate(shots):
       s=k%2;m=near[s];n=far[1-s]
       lo,hi,names=edits[k]
       times=np.arange(np.ceil(lo*fps),np.ceil(hi*fps))/fps
       raw=np.array(a['a']);other=np.array(a['b'])
       fn=lambda v:interp1d(np.linspace(lo,hi,len(v)),v,axis=0)
       q=fn(raw)(times)[:,:30];b=fn(other)(times)
       z=m.gap(q);y=n.all_base(b)
       z2=n.gap(b);y2=m.all_base(q)
       front,norm,_=evaluate(m,q)
       rear=evaluate(n,b[:1])[0][0]
       bdiff=np.abs(b[:,10:]-b[0,10:]).max()
       # Regional GJK-style support test using stitched 38mm leg bands.
       leg=1000.
       for x,r in zip(q[::5],b[::5]):
          u,v=separation(parts(m,x),parts(n,r),threshold=.01)
          leg=min(leg,u)
       err=[]
       for key in names:
          _,t,want,target,gap,curl=reference(key)
          p=fn(raw)(t)[:30]
          pads,ball,R=m.see(p,.265+.154*curl)
          err.extend(np.linalg.norm(pads[0]-want,axis=1))
       summary=[len(times),float(z.min()),float(y.min()),float(z2.min()),float(y2.min()),float(front.min()),float(rear.min()),float(leg),float(np.mean(err)),float(np.max(err)),float(bdiff)]
       result.append(summary)
       if notes:print(i,k,'frames',summary[0],'z,y,gaps(2),calf mean,max',np.round([summary[j] for j in [1,2,5,6,7,8,9]],3),flush=True)
       save('dew-metrics-live',diagnostics+[result])
    diagnostics.append(result)
 save('dew-metrics',diagnostics)
 d=np.array(diagnostics)
 print('Frames',d[:,:,0].sum(),'MIN',d.min(axis=(0,1)),'maxError',d[:,:,9].max(),flush=True)
 assert d[:,:,1:8].min()>0.
if __name__=='__main__':trace(True)
