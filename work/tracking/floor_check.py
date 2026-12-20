from floor_sequence import *
from scipy.spatial import cKDTree
import json
def separation(x,y,acc=15):
 # Sweep over bounding boxes before performing actual surface queries.
 lo=x.min(0);hi=x.max(0)
 s=np.maximum(np.maximum(lo-y,y-hi),0)
 use=np.max(s,axis=-1)<acc
 if use.sum()==0:return acc
 y=y[use]
 lo=y.min(0);hi=y.max(0)
 x=x[np.max(np.maximum(lo-x,x-hi),axis=-1)<acc]
 if len(x)==0:return acc
 return min(acc,cKDTree(x).query(y,k=1,distance_upper_bound=acc)[0].min())
def check(which=[]):
 data=load('floor-tracks')
 out=[]
 for i in (list(map(int,which)) if which else range(5)):
    rigs=[Support(i,j) for j in [1,0]]
    for key,item in data.items():
       q=np.array(item['takes'][i])
       clouds=[];dists=[]
       for m,seq in zip(rigs,q):
          take=np.r_[np.where(m.positions[:,1]<142)[0][::21],np.where(m.positions[:,1]>=142)[0][::3]]
          clouds.append(position(m,seq,take))
          dists.append(np.linalg.norm(np.diff(m.predict(seq,True)[0][:,:5],axis=1),axis=2).min(0))
       sample=np.array([separation(a,b,20.) for a,b in zip(*clouds)])
       low=sample.argmin()
       if sample.min()<13:
           ids=np.where(sample<min(10.,sample.min()+1.5))[0]
           order=ids[np.linspace(0,len(ids)-1,min(10,len(ids)),dtype=int)] if len(ids)>0 else [low]
           bounds=[]
           for t in order:
              X,Y=[position(m,row[t:t+1],np.arange(len(m.positions)))[0] for m,row in zip(rigs,q)]
              bounds.append(separation(X,Y,14))
           best=order[np.argmin(bounds)]
           exact=min(bounds)
       else:best=low;exact=sample.min()
       print(i,key,'distance %.2f mm'%exact,'at %.3f'%(best/(q.shape[1]-1)), 'sample below 5mm',int((sample<5).sum()),'toe centres',np.round(np.min(dists,axis=0),1),flush=True)
       out.append(dict(i=i,key=key,min=float(exact),at=float(best/(q.shape[1]-1)),below5=int((sample<5).sum()),centres=np.min(dists,axis=0).round(2).tolist()))
 if not which:save('floor-check',out)
if __name__=='__main__':check(sys.argv[1:])
