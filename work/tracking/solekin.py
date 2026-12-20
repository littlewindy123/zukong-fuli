from kinetics import *
from scipy.optimize import least_squares
import math
class Palm:
 def __init__(self,profile,side=0,F=449.):
    q=load('sole'+str(profile))
    self.f=F
    self.c=np.array([143.,253.])
    self.t=np.array(q['tibia'])
    self.ball=np.array(q['ball'])
    self.side=side
    self.sign=np.diag((1.-2*side,1.,1.))
    allpts=np.array(q['probes']);p=allpts[:,:3];ix=allpts[:,6]
    self.positions=p
    self.ix=allpts[:,6:10].astype(int)
    self.wt=allpts[:,10:14]
    self.joints=np.array([mat(s)[0] for s in q['joints'][1:]])
    self.pivot=self.joints[:,:3,3]
    basis=self.joints[:,:3,:3]
    self.first=basis[2::2];self.terminal=basis[3::2]
    self.invA=np.linalg.inv(self.first);self.invB=np.linalg.inv(self.terminal)
    self.m=self.pivot[2::2];self.d=self.pivot[3::2]
    self.nail=np.array(q['plates'])
    self.pads=[]
    self.front=[]
    self.heel=np.array([4.,14.,p[ix==1,2].min()+18])
    self.cushion=np.array([[26,4,43],[-27,4,35.]])
    for j in range(5):
        w=p[ix==4+2*j]
        edge0,edge1=w.min(axis=0),w.max(axis=0)
        pad=w[(w[:,1]<edge0[1]+4.0)&(w[:,2]>edge1[2]-[22,14,13,12,12][j])]
        if len(pad)==0:pad=w[w[:,1]<edge0[1]+4.0]
        tip=w[w[:,2]>edge1[2]-1.5]
        self.pads.append((pad.max(0)+pad.min(0))*.5+np.array([0,-1,0]))
        self.front.append((tip.max(0)+tip.min(0))*.5)
    self.pads=np.array(self.pads);self.front=np.array(self.front)
    self.length=p[:,2].max()-p[ix==1,2].min()
    self.rayAxis=self.d-self.m
    self.aux=np.array([self.heel,*self.cushion,[8.,62.,-60.]])
 def view(self,P):return self.c+self.f*P[...,:2]/P[...,2:3]*[-1,1]
 def predict(self,a,full=False):
    # ankle screen coordinates and distance, shank orientation, foot, MTP, IP
    a=np.atleast_2d(a)
    mover=a[:,:3].copy()
    mover[:,:2]=(mover[:,:2]-self.c)*mover[:,2:3]/self.f*[1,-1]
    mover[:,2]*=-1
    root=fyxz(*a[:,3:6].T)@self.sign
    foot=root@fyxz(*a[:,6:9].T)
    ball=foot@rx(a[:,9])
    roll=(a[:,25:30] if a.shape[1]==30 else np.zeros((len(a),5)))
    A=self.first@zyx(*np.deg2rad(np.array([roll,a[:,10:15],a[:,15:20]])))@self.invA
    B=self.terminal@zyx(0.,0.,-np.deg2rad(a[:,20:25]))@self.invB
    ballp=mover+batch(foot,self.ball-self.t)
    A0=ballp[:,None]+batch(ball[:,None],self.m-self.ball)
    A1=ball[:,None]@A
    B0=A0+batch(A1,self.rayAxis)
    B1=A1@B
    def tip(pts):return B0+batch(B1,pts-self.d)
    attr=mover[:,None]+batch(foot[:,None],self.aux-self.t)
    shin=mover+batch(root,np.array([0.,120.,-13.]))
    joins=np.concatenate([tip(self.pads),tip(self.front),tip(self.nail),attr,mover[:,None],shin[:,None]],axis=1)
    if full:return joins,mover,root,foot,ball,A1,B1
    return self.view(joins)
 def world_mesh(self,a,take):
    # Full linear blend skinning for collision checks on the represented limbs.
    n=len(a)
    info=self.predict(a,True);_,mover,root,foot,ball,A,B=info
    rot=np.empty((n,13,3,3));rot[:,0]=root;rot[:,1]=foot;rot[:,2]=ball;rot[:,3::2]=A;rot[:,4::2]=B
    shift=np.empty((n,13,3));shift[:,0]=mover-batch(root,self.t);shift[:,1]=mover-batch(foot,self.t)
    shift[:,2]=mover+batch(foot,self.ball-self.t)-batch(ball,self.ball)
    shift[:,3::2]=shift[:,2,None]+batch(ball[:,None]-A,self.m)
    shift[:,4::2]=shift[:,3::2]+batch(A-B,self.d)
    ids=self.ix[take];p=self.positions[take];weights=self.wt[take]
    ans=np.zeros((n,len(ids),3))
    for j in range(4):
       active=weights[:,j]>0
       key=ids[active,j]
       ans[:,active]+=(batch(rot[:,key],p[active])+shift[:,key])*weights[active,j][None,:,None]
    return ans

def form(x,y,z,rA,rB,rC,fl,tw,bk,bp,spread=0.,curl=0.,lift=0.,ind=0.,big=0.,small=0.):
 g=np.array([x,y,z,rA,rB,rC,fl,tw,bk,bp]+[0.]*20)
 g[10:15]=np.array([-11,-3.8,.5,6.9,17.3])*spread
 g[10]+=big*.34;g[14]+=small
 g[15:20]=np.array([8.,12.3,10,8.4,6.2])*lift-np.array([9.,19.,21.,20.,17.])*curl
 g[15]+=big;g[16]+=ind
 g[20:25]=np.array([11.6,27.,28.,26.,24.])*curl-np.array([3.,5.,4.,2.,1.])*lift
 g[25:30]=np.array([-1.5,-.8,.5,1.,1.8])*spread
 return g
if __name__=='__main__':
 m=Palm(3)
 print('shape',m.length,'pads',np.round(m.pads,1),'heel',m.heel)
 a=np.array([form(127,225,390,-53,5,-4,-22,0,3,1,1,.04,.5),form(127,172,430,-20,11,0,46,0,0,3,0,.1,0),form(130,190,435,-42,4,3,33,0,0,0,.72,.08,.75)])
 p=m.predict(a)
 for w in p:print('pads',w[:5].round().astype(int).tolist(),'nails',w[10:15].round().astype(int).tolist(),'heel etc',w[15:].round().astype(int).tolist())
