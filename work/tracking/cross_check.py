"""Model-space separation. The tibia has no lateral animation controller
in the study rig, so change the parent axis and compensate the three ankle
angles. This leaves every position from the rearfoot down unchanged."""
from dewfit import *
from scipy.spatial.transform import Rotation
from functools import lru_cache
@lru_cache(None)
def fetch(i):
 p=np.fromfile('shin%d.bin'%i,np.float32).reshape(-1,4)[:,:3].astype(float)
 return [p[(p[:,1]>=level-5.)&(p[:,1]<=level+42.)] for level in range(127,760,38)]
def basis(m,q):
 return fyxz(*q[3:6])@m.sign
def jointChange(m,q,yaw=0.,roll=0.,pitch=0.):
 c=q.copy()
 goal=basis(m,c)@fyxz(*q[6:9])
 c[[3,4,5]]+=[pitch,yaw,roll]
 rel=basis(m,c).T@goal
 c[[7,6,8]]=Rotation.from_matrix(rel).as_euler('YXZ',degrees=True)
 assert np.max(np.abs(basis(m,c)@fyxz(*c[6:9])-goal))<1.e-8
 return c
def parts(m,q):
 a=basis(m,q)
 return [(p-m.t)@a.T+q[:3] for p in fetch(m.profile) if len(p)>2]
def cluster(s):
 centres=np.array([(p.max(0)+p.min(0))*.5 for p in s])
 rad=np.array([np.linalg.norm(p-c,axis=1).max() for p,c in zip(s,centres)])
 return centres,rad
def separation(a,b,threshold=7.,quick=False):
 ca,ra=cluster(a);cb,rb=cluster(b)
 diff=ca[:,None]-cb[None]
 upper=np.linalg.norm(diff,axis=2)
 low=upper-(ra[:,None]+rb[None])
 gap=1e6;info=None
 for x in np.argsort(low,axis=None):
    i,j=divmod(x,len(b))
    if low[i,j]>gap or (quick and low[i,j]>threshold and gap>threshold):break
    A=a[i];B=b[j];n=diff[i,j]/upper[i,j]
    d=(A@n).min()-(B@n).max()
    if d<min(55.,gap):
       r=.45
       while r>.008:
          s=np.eye(3)[np.abs(n).argmin()]
          u=np.cross(s,n);u/=np.linalg.norm(u);v=np.cross(n,u)
          alt=n+r*np.array([u,v,-u,-v,.707*(u+v),.707*(u-v),-.707*(u+v),-.707*(u-v)])
          alt/=np.linalg.norm(alt,axis=1,keepdims=True)
          z=(A@alt.T).min(0)-(B@alt.T).max(0)
          k=z.argmax()
          if z[k]>d:n=alt[k];d=z[k]
          r*=.49
    if d<gap:
       gap=d;info=(i,j,A[(A@n).argmin()],B[(B@n).argmax()],n)
       if quick and gap<threshold:return gap,info
 return gap,info

def adjust(m,n,q,b,k,d):
 # keep the already calibrated hindfoot transforms by counter-rotating
 # the ankle after each adjustment to the shank axis
 a=jointChange(m,q,[-.67,.42,0,.71][k]*d,[.55,-.58,.0,-.53][k]*d)
 c=jointChange(n,b,0.,[.52,-.41,.0,-.392][k]*d)
 return a,c
if __name__=='__main__':
 for i,group in enumerate(load('dew-landmarks')):
    pair=[Pane(i,j) for j in range(2)]
    for k,s in enumerate('aegi'):
       m,n=pair[k%2],pair[1-k%2]
       a=np.array(group['near'][s]);b=np.array(group['far'][k])
       gaps=[]
       for d in [0.,4.,8.,12.]:
          q,c=adjust(m,n,a,b,k,d)
          gap,info=separation(parts(m,q),parts(n,c))
          gaps.append(round(gap,1))
       print(i,k,gaps,'limit',q[6:9].round(1),c[6:9].round(1))
