"""Support reconstruction for low lens bookmark. No personal data."""
from solekin import *
from scipy.spatial import cKDTree
from scipy.interpolate import PchipInterpolator
np.set_printoptions(precision=2,suppress=True,linewidth=120)
class Lens:
 def __init__(self,f=525,dist=435,height=49,tilt=.104):
    self.f=f;self.pos=np.array([0.,height,dist])
    self.rx=rx(np.asarray(np.rad2deg(-tilt)))
    self.tilt=tilt
    self.center=np.array([259.5,143.5])
 def view(self,P):
    p=(P-self.pos)@self.rx.T
    return self.center+np.array([-self.f,self.f])*p[...,:2]/p[...,2:3]
eye=Lens()
class Ground(Palm):
 def __init__(self,profile,side,cam=eye):
    super().__init__(profile,side)
    self.lens=cam
    self.profile=profile
    self.active=self.ix[:,0]
    self.markers=load('sole-marks')[profile]
 def view(self,pts):return self.lens.view(pts)
 def predict(self,a,full=False):
    a=np.atleast_2d(a);tmp=a.copy()
    tmp[:,:2]=self.c
    tmp[:,2]=0.
    joints,mover,*matrices=super().predict(tmp,True)
    joints+=a[:,None,:3];mover=a[:,:3]
    if full:return (joints,mover,*matrices)
    return self.view(joints)
 def nose(self,q):
    p=self.predict(q,True)[0]
    print('pads',p[0,:5].round(1),'lens nails',self.view(p)[0,10:15].round(),'rear: heel,ball,arch,ankle,shin',self.view(p)[0,15:].round(),'lens pads',self.view(p)[0,:5].round())
 def support(self,q,step=1):
    if q.ndim==1:q=q[None]
    active=self.active
    ids=np.arange(0,len(active),step)
    x=self.world_mesh(q,ids)
    h=x[...,1]
    c=active[ids]
    low=np.stack([h[:,c==k].min(1) for k in range(13)],axis=1)
    return low
 def shell(self,q,verbose=False):
    h=self.support(q)[0]
    q=q.copy();q[1]+=.12-h.min()
    if verbose:
      print('q',q[:10].round(2),'ground',h.round(1)-h.min().round(1))
      self.nose(q)
    return q

def lead(yaw,tilt,roll=0,fl=45,arch=-32,x=0,z=-95,open=.2):
 a=form(x,145,z,tilt-fl,yaw,roll,fl,0,0,arch,open)
 a[15:20]=np.array([1.,1.,.97,.84,.72])*(tilt+arch)
 return a

def other(x=0,z=-146,pitch=1,yaw=-47,roll=78,flex=20,spread=.28,curl=.24):
 a=form(x,60,z,pitch,yaw,roll,flex,0,0,0,spread,curl,0.)
 return a
if __name__=='__main__':
 p=Ground(1,1);r=Ground(1,0)
 for q in [lead(-36,64,fl=51,z=-4),lead(-46,53,fl=47,arch=-25,z=-15),lead(15,67,fl=53,z=42)]:p.shell(q,True)
 for q in [other(x=85,z=-153),other(x=39,yaw=-55,roll=82,flex=25,z=-125)]:r.shell(q,True)
