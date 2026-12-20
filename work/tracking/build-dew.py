from dewfit import *
from time import time
start=time();allRows=[]
for i in range(5):
    lead,rear,guides,back=solveDew(i,False)
    errors=[];dist=[];lowest=[];joint=[]
    for k,(beg,end,keys) in enumerate(edits):
       j=k%2;m=lead[j];n=rear[1-j]
       for l in keys:
          a=guides[l]
          d,x,y=clearance(m,a,n,back[k],1)
          dist.append(d)
          side,t,want,ball,gap,curl=reference(l)
          pads0,_,_=m.see(a,.265+.154*curl)
          errors.extend(np.linalg.norm(pads0[0]-want,axis=1))
          joint.append(a[3:10])
          lowest.append(evaluate(m,a[None])[0][0])
       lowest.append(evaluate(n,back[k][None])[0][0])
    print(i,'mean,max',np.round([np.mean(errors),max(errors)],2),'leg gaps',np.round(dist,1),'toe',np.min(lowest,axis=0).round(2),'elapsed',round(time()-start,1),flush=True)
    allRows.append(dict(near={key:q.round(6).tolist() for key,q in guides.items()},far=[b.round(6).tolist() for b in back]))
    save('dew-landmarks',allRows)
