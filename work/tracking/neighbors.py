"""Estimate a separating plane per adjacent pair of distal toe patches.
For final validation the support function sees all vertices of each patch.
Coordinates are model millimetres, independent of camera and handedness.
"""
from solekin import *
from scipy.spatial import ConvexHull
from scipy.ndimage import gaussian_filter1d,maximum_filter1d

def double(i,side=1,F=363.,free=True):
 m=Palm(i,side,F)
 if free:
    m.positions=np.fromfile('free%d.bin'%i,np.float32).reshape(-1,3).astype(float)
 assert len(m.positions)==len(m.ix)
 return m
def normal(a):
 return a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-14)
def dot(a,b):
 return np.einsum('...i,...i->...',a,b)

def patches(m,absolute=False,delta=-1.55):
 groups=[]
 for j in range(5):
    ids=np.where((m.ix[:,0]==4+2*j)&(m.positions[:,2]>m.d[j,2]+delta))[0]
    if not absolute:
       # Interior points moved by just the tip joint cannot be extremal.
       fixed,other=ids[m.wt[ids,0]>.999997],ids[m.wt[ids,0]<=.999997]
       p=m.positions[fixed]
       hull=ConvexHull(p)
       fixed=fixed[hull.vertices]
       ids=np.r_[fixed,other]
    groups.append(ids)
 return groups

def evaluate(m,q,groups=None,init=None,saveRows=False,tol=.00034):
 # Coordinate descent rotates the separating plane in two principal
 # directions. A positive result is conservative. Negative means possible
 # overlap. A refining 8-ray search on the unit sphere follows.
 if groups is None:groups=patches(m)
 info=m.predict(q,True);ball=info[4];base=info[1][:,None]
 tri=np.arange(len(q));axis=normal(np.diff(info[0][:,:5],axis=1))
 def project(ids):return m.world_mesh(q,ids)-base
 norms=[];dist=[];rows=[]
 b=project(groups[0])
 for j in range(4):
    a,b=b,project(groups[j+1])
    def separation(n):
       w=dot(b,n[:,None]).min(1)-dot(a,n[:,None]).max(1)
       return w
    n=axis[:,j] if init is None else init[:,j]
    score=separation(n)
    if init is None:
       for strength in [.42,.73,1.]:
          cand=normal(n*(1.-strength)-ball[:,:,0]*strength)
          s=separation(cand)
          pick=s>score
          score[pick],n[pick]=s[pick],cand[pick]
    radius=.48 if init is None else .031
    while radius>tol:
       first=normal(np.cross(n,ball[:,:,1]))
       other=normal(np.cross(n,first))
       prev=n.copy()
       for dx,dy in [(1,0),(-1,0),(0,1),(0,-1),(.707,.707),(-.707,.707),(.707,-.707),(-.707,-.707)]:
          u=(prev+radius*(dx*first+dy*other))/np.sqrt(1.+radius*radius*(dx*dx+dy*dy))
          s=separation(u)
          pick=s>score
          n[pick],score[pick]=u[pick],s[pick]
       radius*=.48
    norms.append(n);dist.append(score)
    if saveRows:
       ji=groups[j][dot(a,n[:,None]).argmax(1)]
       jk=groups[j+1][dot(b,n[:,None]).argmin(1)]
       rows.append(np.stack([ji,jk],axis=-1))
 return np.stack(dist,axis=1),np.stack(norms,axis=1),np.stack(rows,axis=1) if saveRows else None
if __name__=='__main__':
 import time
 q=np.asarray(load('poise-tracks')['poise']['takes'])
 for i in [3,0,1,2,4]:
    t=time.time()
    m=double(i)
    groups=patches(m)
    a=q[i,1,::7]
    d,n,ids=evaluate(m,a,groups,saveRows=True)
    print(i,[len(q) for q in groups],np.percentile(d,[0,50,100],axis=0).round(2),time.time()-t)
    print('witness',[(j,m.positions[ids[d[:,j].argmin(),j]].round(1).tolist()) for j in range(4) if d[:,j].min()<.1])
