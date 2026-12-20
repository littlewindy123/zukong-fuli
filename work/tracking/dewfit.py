"""Near glass in an uncalibrated 284 x 503 view. The plane is z=0,
the floor y=0, and the viewer looks along -z from (0,H,Z).
We register only the visible extremities of two adult digital doubles.
"""
from floormodel import *
from neighbors import patches, evaluate
from protect import protect
from alcove import weighted
from scipy.interpolate import CubicHermiteSpline
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d

F=402.
Z=269.
H=191.5*Z/F
T=9.013
C=np.array([142.,251.5])
def lens(point):
 return C+(point[...,:2]-[0.,H])*[F,-F]/(Z-point[...,2:3])
def target(x,y,z=0):
 return np.array([(x-C[0])*(Z-z)/F,H-(y-C[1])*(Z-z)/F,z])
class Pane(Support):
 def __init__(self,i,side,free=True):
    super().__init__(i,side)
    self.free=free
    if free:
       self.positions=np.fromfile('free%d.bin'%i,np.float32).reshape(-1,3).astype(float)
       self.basis[:,np.arange(52)%4!=3]=0.
       for j in range(4):
          for k in range(3):
             self.basis[np.arange(len(self.positions)),self.ix[:,j]*4+k]+=self.wt[:,j]*self.positions[:,k]
       self.full=self.envelope(np.arange(len(self.positions)))
    self.marks=[]
    # Estimate the visual centre of the distal pads on the relaxed surface.
    for j,(x,z,w,r) in enumerate(self.markers):
       ids=np.flatnonzero(self.active==4+2*j)
       points=self.positions[ids];home=points[np.argmin(points[:,1])]
       self.marks.append(.63*self.pads[j]+.37*home+[0,-1.1,0.])
    self.pads=np.array(self.marks)
 def view(self,p):return lens(p)
 def field(self,q,env=None):
    ids,bounds,basis=env or self.full
    gaps=-self.planes(q,2)@basis.T
    return np.minimum.reduceat(gaps,bounds[:-1],axis=1)
 def perimeter(self,q,margin=3.1):
    axis=(-self.planes(q,2) if self.free else self.planes(q,1))[0]
    g=self.basis@axis
    best=np.array([g[self.cat==j].min() for j in range(9)])
    ids=np.flatnonzero(g<best[self.cat]+margin)
    if len(ids)>3000:
       ids=np.unique(np.r_[ids[::3],np.where(g<best[self.cat]+.32)[0]])
    return self.envelope(ids)
 def gap(self,q):
    return np.concatenate([self.field(q[a:a+36]).min(1) for a in range(0,len(q),36)])
 def see(self,q,side=.27):
    res=self.predict(q,True)
    xyz=res[0]
    pads=xyz[:,:5]*(1-side)+xyz[:,5:10]*side
    local=np.array([0.,-3.8,5.])
    ball=xyz[:,16:18].mean(1)+np.einsum('bij,j->bi',res[4],local)
    return lens(pads),lens(ball),res
 def show(self,q):
    pads,ball,r=self.see(q)
    px=lens(r[0])
    print('skin',self.field(q)[0].round(1),'q',q[:10].round(1))
    print('pads',pads[0].round().astype(int).tolist(),'ball',ball[0].round(1),'ankle',px[0,19].round(1),'gap',round(self.field(q).min(),2))

# side, source time, centre of each toe pad, metatarsal reference,
# forefoot-to-glass clearance in mm and visually inferred flexion.
anchors={
 'a':(0,2.00,[120,198,156,219,183,198,207,181,220,156],[164,133],.12,.1),
 'b':(0,2.65,[117,192,150,209,177,201,204,178,218,155],[163,133],.09,.18),
 'c':(0,3.10,[123,214,157,229,181,214,205,197,217,174],[163,144],.48,.42),
 'd':(0,3.70,[137,215,174,230,194,216,213,195,231,174],[170,145],.19,.24),
 'e':(1,4.20,[154,175,119,190,100,169,76,157,60,139],[105,109],.07,.22),
 'f':(1,4.50,[153,177,115,187,96,169,74,148,58,128],[114,105],.12,.12),
 'g':(0,5.10,[69,199,106,209,127,194,136,179,143,156],[96,140],48.,.23),
 'h':(0,6.00,[67,186,95,192,112,183,125,163,139,146],[96,132],57.,.64),
 'i':(1,8.00,[177,212,145,215,128,212,109,201,95,184],[138,164],39.,.24)
}
edits=[(0.,3.91,'abcd'),(3.91,4.83,'ef'),(4.83,6.89,'gh'),(6.89,T,'i')]
def reference(key):
 side,t,d,ball,g,curl=anchors[key]
 return (side,t,np.array(d,float).reshape(5,2),np.array(ball,float),g,curl)

def front(m,key,previous=None,verbose=False):
 side,t,want,ball,gap,curl=reference(key)
 sign=1-2*side
 long=gap>25
 guess=target(*ball,-gap)
 guess[1]+=114*m.length/230.
 slope=6. if long else 1.65
 opening=.19 if long else .51 if key in 'abd' else .37
 q=form(guess[0]-sign*7,guess[1],-86.-gap,46.,180.,sign*slope,44,0,0,-1.,opening,curl,.16)
 q[15:20]+=np.array([-.68,1.4,.74,0.,-1.6]);q[21]-=1.5
 if long:
    q[3]-=12.;q[4]+=sign*14;q[6]+=1.;q[9]-=1.7;q[19]-=4.7
 if previous is not None:
    x=previous.copy();x[:2]+=(want.mean(0)-m.see(x)[0][0].mean(0))*np.array([1.,-1.])*(Z+gap+7.)/F
    x[2]+=m.field(x).min()-gap
    q[:6]=x[:6];q[6:10]=x[6:10]*.66+q[6:10]*.34
    q[10:]=q[10:]*.69+x[10:]*.31
 scales=([22.,21.,25.,6.9,11.,10.5,6.6,6.8,6.2,7.3] if previous is None else [7.9,6.9,6.2,3.5,4.9,3.6,4.6,4.1,4.,4.7])
 if long:scales[:10]=(np.array(scales[:10])*[1.,1.,1.25,1.74,1.53,1.42,1.19,1.33,1.44,1.54]).tolist()
 scales+=[4.4,3.,3.3,4.4,5.3,10.9,11.,9.9,10.,10.,6.,7.,8.,9.,7.,4.,3.,3.,4.,4.]
 lo=[-136.,240.,-248.,16.,136.,-31.,14.,-17.,-17.,-24.]+[-18.,-10.,-6.,-7.,-8.]+[-31.]*5+[-9.]*5+[-9.]*5
 hi=[136.,425.,-27.,75.,224.,31.,56.,17.,16.,23.]+[8.,8.,10.,15.,23.]+[34.]*5+[23.,37.,38.,38.,34.]+[9.]*5
 def loss(a,u):
    k=len(a)
    pads,b,r=m.see(a,.265+.154*curl)
    points=r[0]
    zones=m.field(a,env)
    skin=zones[:,4:]
    contact=zones.min(1)
    prior=np.array([1.,.69,1.2,1.,.86])
    pad=(pads-want)/np.array([2.51,2.37,2.55,2.62,2.19])[:,None]
    toeSpan=np.linalg.norm(np.diff(points[:,:5],axis=1),axis=2)
    clearance=np.minimum(0.,toeSpan-[23.,16.,14.3,12.4])*.93
    distal=np.linalg.norm(np.diff(points[:,5:10],axis=1),axis=2)
    end=np.minimum(0.,distal-[21.,14.7,13.4,12.4])*.41
    if long:
       zoneWeights=np.zeros((k,5))
       ballGap=np.minimum(0.,zones[:,0]-gap-8.)*.66
    else:
       zoneWeights=(skin-gap-[1.6,1.56,.74,.3,1.8])*[.53,.38,.48,.53,.36]
       ballGap=(zones[:,2]-gap-2.)*.34
    # The contact patch is not a second fixed point on the floor.
    outside=np.minimum(zones[:,1:]-gap,0.)*.74
    # Preserve the visible dorsal contour of the ankle as the toes pivot.
    base=(b-ball)/[6.1,6.8]
    behind=np.minimum(zones[:,0]-34.,0.)*.46
    return np.column_stack([u,pad.reshape(k,10),base,clearance,end,zoneWeights,ballGap,behind,
             (contact-gap)*(1.43 if long else 2.93),outside,
             .27*np.diff(u[:,16:20],axis=1),.23*np.diff(u[:,21:25],axis=1)])
 orig=q.copy()
 for step in range(3):
    env=m.perimeter(q,4.5 if step==0 else 1.83)
    q=weighted(m,loss,orig,scales,[lo,hi],n=37)
    dif=(m.field(q)-m.field(q,env))
    if np.max(np.abs(dif))<.045:break
 q[2]+=m.field(q).min()-gap
 if verbose:
    points,ball_,_=m.see(q,.265+.154*curl)
    err=np.linalg.norm(points[0]-want,axis=1)
    print(key,'err',err.round(1),'avg',round(err.mean(),2),'ball',ball_[0].round(1),'gap',m.field(q)[0,4:].round(1),'controls',q[3:10].round(1))
 return q
def solveNear(i,verbose=False):
 pair=[Pane(i,side) for side in [0,1]]
 allq={}
 for _,_,keys in edits:
    q=None
    for name in keys:
       m=pair[anchors[name][0]]
       q=front(m,name,q,verbose)
       allq[name]=q
 return pair,allq
if __name__=='__main__':
 pair,v=solveNear(3,True)
 save('dew-first',{k:q.round(5).tolist() for k,q in v.items()})
rearGuides=[
 # heel, centre of toes on ground, approximate line of rear ankle, slope
 ([104.,254.],[103.,369.],[99.,178.],45.,-4.),
 ([167.,295.],[180.,367.],[190.,178.],22.,-9.),
 ([105.,261.],[95.,382.],[157.,187.],39.,-21.),
 ([167.,287.],[175.,362.],[190.,182.],26.,-12.)
]
def standing(m,k,verbose=False):
 heel,toes,shin,pitch,roll=rearGuides[k]
 side=m.side
 x0=target(toes[0],toes[1],-170.)[0]
 q=lead([3.,-4.,-6.,-3.][k],pitch,roll=roll,fl=pitch-[.1,-3.,-.5,2.][k],arch=-pitch*.61,x=x0,z=[-252.,-289.,-239.,-308.][k],open=.21)
 q[8]=[4.,-4.,-17.,-9.][k]
 q[15:20]-=[5.,8.,11.,14.,20.];q[20:25]=[2.,5.,6.,7.,10.]
 q=m.fix(q)
 lo=np.array([-175.,70.,-382.,-23.,-42.,-33.,3.,-22.,-22.,-47.]+[-15,-9,-6,-4,-4]+[-24.]*5+[-7.]*5+[-7.]*5)
 hi=np.array([173.,205.,-188.,16.,42.,31.,56.,23.,21.,5.]+[7.,8.,8.,13.,22.]+[50.]*5+[22.,28.,26.,27.,28.]+[7.]*5)
 scale=np.array([23.,20.,34.,6.,8.,5.,6.,8.,7.,6.]+[4.,3.,3.,4.,4.]+[9.,10.,12.,12.,15.]+[4.,6.,7.,7.,7.]+[2.,2.,2.,2.,2.])
 def residual(a,u):
    pts=m.predict(a,True)[0]
    G=lens(pts)
    heelPt=G[:,15]
    mean=G[:,:4].mean(1)
    shinPt=G[:,20]
    pads=m.base(a,env)
    height=pads[:,4:];load=height-[.23,.14,.28,.48,1.6]
    active=np.array([1.01,1.26,1.,1.,.83])
    # Stay near the floor with the forefoot while the heel rises.
    grounded=np.minimum(pads[:,1:4]-.24,0.)*2.
    met=(pads[:,2]-.5)*.73
    span=np.minimum(0,np.linalg.norm(np.diff(pts[:,:5],axis=1),axis=2)-[22.,16.2,14.4,13.3])
    heelDelta=(heelPt-heel)/[5.8,5.]
    toeDelta=(mean-toes)/[2.95,2.94]
    # During the third shot the near shank passes over the support leg.
    long=m.predict(a,True)[2][:,:,1]
    kx=a[:,0]+long[:,0]*275.
    limb=np.minimum(0,np.array([-1.,1.,1.,1.])[k]*kx-[64.,61.,69.,69.][k])*.16
    return np.column_stack([u,heelDelta,toeDelta,(shinPt-shin)/[12.,18.],limb,
       load*active,met,grounded,span,.34*np.diff(u[:,16:20],axis=1),.27*np.diff(u[:,21:25],axis=1)])
 orig=q.copy()
 for it in range(4):
    env=m.perimeter(q,4.4 if it==0 else 1.9)
    q=weighted(m,residual,orig,scale,[lo,hi],n=32)
    if np.max(np.abs(m.base(q)-m.base(q,env)))<.055:break
 q=m.fix(q,.074)
 if verbose:
    xyz=m.predict(q,True)[0][0]
    px=lens(xyz)
    print(k,'q',q[:10].round(1),'heel',px[15].round(1),'toes',px[:4].mean(0).round(1),'shin',px[20].round(1),'base',m.base(q)[0,4:].round(1),'Z',round(m.field(q).min(),1))
 return q
def solveDew(i,verbose=False):
 lead,q=solveNear(i,verbose)
 rear=[Pane(i,side,False) for side in range(2)]
 other=[standing(rear[1-j%2],j,verbose) for j in range(4)]
 return lead,rear,q,other
def clearance(m,q,n,b,step=2):
 # Approximate minimum skin-to-skin distance and closest pair in each shot.
 ids=lambda model:np.unique(np.r_[np.arange(0,len(model.active),16),np.where(model.active==0)[0][::step]])
 qa=m.world_mesh(q[None],ids(m))[0]
 qb=n.world_mesh(b[None],ids(n))[0]
 d,k=cKDTree(qb).query(qa)
 j=np.argmin(d)
 return d[j],qa[j],qb[k[j]]
