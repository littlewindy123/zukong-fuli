"""Estimate mirrored foot kinematics from corresponding real and virtual
landmarks. Millimetres. The support plane is y=0 and the mirror is z=0."""
from floor_sequence import *
from scipy.spatial.transform import Rotation as R
# Camera inclination adjusted to keep a fixed floor–glass intersection.
class Parlor:
 def __init__(self,F=538,H=293,Z=299,Phi=.035,seam=251):
    self.F=F;self.H=H;self.Z=Z;self.Phi=Phi;self.seam=seam
    self.pitch=np.arctan2(H,Z)-np.arctan((seam-144.5)/F)
    self.rot=fyxz(*np.atleast_1d(np.rad2deg([-self.pitch,Phi,0.])))
    self.eye=np.array([np.sin(Phi)*Z,H,np.cos(Phi)*Z])
    self.K=np.array([256.5,144.5])
 def project(self,P,reflection=False):
    Q=P*[1.,1.,-1. if reflection else 1.]
    delta=Q-self.eye
    R=delta@self.rot
    return self.K+R[...,:2]*np.array([-self.F,self.F])/np.minimum(R[...,2:3],-1.)
 def unproject(self,x,y,z):
    e=np.array([(x-self.K[0])/self.F,(self.K[1]-y)/self.F,-1.])@self.rot.T
    return self.eye+e*((z-self.eye[2])/e[2])
 def mirror(self,P):return self.project(P,True)
class EnPointe(Support):
 def __init__(self,i,side,lens=None):
    super().__init__(i,side)
    self.room=lens or Parlor()
    # Each side of the open stocking is a point on the skin at the level
    # of the MTP joints, independent of the orientation of the ankle.
    self.extra=[]
    for toe in [4,0,2]:
       x=self.m[toe,0]+[4.9,0,0,0,-3.8][toe]
       z=self.m[toe,2]+[.5,1,4,1,3][toe]
       p=self.positions
       score=np.linalg.norm(p[:,[0,2]]-[x,z],axis=1)+np.maximum(0,15-p[:,1])
       ids=np.argsort(score)[:18];self.extra.append(ids[p[ids,1].argmax()])
    self.sock=self.basis[self.extra]
 def border(self,q):
    return np.stack([self.planes(q,d)@self.sock.T for d in range(3)],axis=-1)
 def axis_min(self,q,d=2,env=None):
    ids,bounds,basis=env or self.full
    return np.min(self.planes(q,d)@basis.T,axis=1)
 def cuts(self,q,r=7.):
    p=self.planes(q,1)[0]@self.basis.T;z=self.planes(q,2)[0]@self.basis.T
    best=np.array([p[self.cat==j].min() for j in range(9)])
    ok=np.where((p<best[self.cat]+r)|(z<z.min()+r))[0]
    if len(ok)>1900:ok=np.unique(np.r_[self.local(q,1.4)[0],ok[::3],np.argsort(z)[:120]])
    return self.envelope(ok)
 def zones(self,q):
    D=self.predict(q,True)[0]
    return np.concatenate([D[:,10:15],self.border(q),D[:,19:21],D[:,15:16]],axis=1)
 def show(self,q):
    pos=self.zones(q)
    print('pose',q[:10].round(1),'bottom',self.base(q)[0].round(2),'mirror gap',round(self.axis_min(q)[0],1))
    for cam in [self.room.project,self.room.mirror]:
       px=cam(pos)[0].round().astype(int).tolist()
       print('  ',*px[:5], 'edge',*px[5:7], 'ank',px[8], 'shin',px[9])
def startPose(x,y,z,pitch=-50,yaw=163,roll=0,flex=41,tw=0,bk=0,bp=0,s=.27,curl=.06):
 return form(x,y,z,pitch,yaw,roll,flex,tw,bk,bp,s,curl)
def touch(m,q,depth=1.48):
 q=q.copy()
 q[2]+=depth-m.axis_min(q)[0]
 return q
if __name__=='__main__':
 for i in [3]:
    m=EnPointe(i,1)
    for q in [startPose(36,159,176,-68,161,-9,43),startPose(14,159,176,-50,153,0,38),startPose(-37,82,215,-32,143,0,32)]:
       a=touch(m,q)
       if q[1]<110:a=m.fix(touch(m,q,21.))
       m.show(a)
