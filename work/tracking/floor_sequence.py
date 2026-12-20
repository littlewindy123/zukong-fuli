"""Low view, heel rise. Shapes in millimetres, camera in source pixel gate.
Values between observed landmarks and the return paths are interpolated.
Each shoe-free profile has its own bone lengths and support solve.
"""
from floormodel import *
from scipy.interpolate import CubicHermiteSpline
from scipy.ndimage import gaussian_filter1d
def mix(t,p,q):return (1-t)*p+t*q
def edit(p,*deltas):
 x=p.copy()
 for j,d in deltas:x[j]+=d
 return x
def spline(axis,x,t,period):
 deriv=PchipInterpolator(np.r_[-period+axis[-2],axis,period+axis[1]],np.vstack([x[-2:],x[1:],x[1]]),axis=0).derivative()(axis)
 return CubicHermiteSpline(axis,x,deriv)
def pulse(t,a,b,c,d):
 def ease(u):
    k=np.clip(u,0.,1.)
    return k**3*(10+k*(-15+6*k))
 return ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)))
def make_keys(P):
 f,r=[{k:np.array(v) for k,v in row.items()} for row in P]
 start,rock,lean,turn,inside,switch,point=[f[k] for k in fronts]
 soft=mix(.43,start,rock);reach=mix(.71,rock,lean)
 r0,r1,up,rt,ri,rs=[r[k] for k in rears]
 # Single lens fitting the two ankles independently can briefly place
 # the rear hallux inside the nearer heel. Keep the rear sole farther back.
 rt=edit(rt,(2,-25),(0,4));ri=edit(ri,(2,-26),(0,4))
 lift=edit(mix(.79,r1,up),(15,5),(10,-3),(20,-2),(24,3))
 tilt=edit(mix(.46,start,lean),(3,1.5),(9,-1.3),(8,-.35),(14,2))
 spread=edit(rock,(10,-4.8),(11,-1.5),(13,2.2),(14,5.9),(25,-1.3),(29,1.8),(15,5.6),(20,-2))
 unwind=edit(lean,(15,1.5),(16,1.3),(14,-.8),(23,2),(24,2))
 relax=edit(r0,(3,-2.2),(6,1.3),(15,3.0),(21,-3))
 # Times near 0.4, 2.5 and 4.5 correspond to 5.2, 7.3 and 9.3 s.
 yield 'brace',[
  [0,start,r0],[.40,start,r0],[1.08,soft,relax],[1.71,spread,mix(.53,r0,r1)],[2.47,rock,r1],
  [2.93,edit(rock,(15,-1.0),(21,1.6),(22,2.3)),r1],[3.59,reach,lift],[4.49,lean,up],
  [4.89,unwind,edit(up,(15,3),(16,2),(24,2))],[5.68,tilt,mix(.45,r0,up)],[6.49,start,relax],[6.92,start,r0]],[
  [],[(2.92,4.44,4.79,6.25,21.55)]]
 # Turn in with a small release of the foot, then settle onto the same
 # two pads. The turned stance narrows as the camera sees the medial edge.
 before=edit(mix(.59,lean,turn),(15,5),(20,-2),(14,4),(13,1.6))
 rb=edit(mix(.35,rt,ri),(3,-1.6),(10,-2),(6,-1.25),(24,3))
 tuck=edit(inside,(9,-1.1),(3,.82),(15,2.2),(22,2),(23,3.4),(24,3.7))
 side=edit(ri,(3,1.64),(7,1.1),(10,-3.2),(14,3.2),(20,-1.6),(15,4))
 yield 'swivel',[
  [0,before,rb],[.29,before,rb],[.88,edit(before,(4,-3.2),(3,1.4),(15,2),(24,3)),mix(.68,rb,rt)],[1.74,turn,rt],
  [2.19,edit(turn,(15,2.7),(20,-1)),edit(rt,(15,-3.8),(21,2.3))],[2.91,mix(.61,turn,inside),side],
  [3.56,inside,ri],[3.99,tuck,ri],[4.56,inside,edit(ri,(15,5.1),(16,2.1),(10,-2.1))],
  [5.34,turn,rb],[5.94,edit(mix(.42,turn,before),(8,2),(15,3),(14,3)),rt],[6.62,before,rb],[6.89,before,rb]],[
  [(.36,.92,1.,1.59,9.65),(5.39,5.93,6.02,6.55,10.6)],[(2.18,2.83,2.97,3.56,6.8),(4.79,5.13,5.19,5.69,4.)]]
 # A full transfer. Toes first unload, glide clear, touch and roll. On
 # return the forefoot opens before the middle pads reach the ground.
 s0=edit(switch,(15,4.6),(20,-1.8),(16,1.1),(14,-3.5),(10,1.3),(23,2))
 st=edit(switch,(10,2.8),(11,1.2),(13,-1.2),(14,-5.1),(15,-3),(19,1.8))
 travel=edit(mix(.43,switch,point),(4,8.9),(6,2.6),(9,1.1),(10,2.3),(20,5),(21,6.8),(22,6),(23,5),(24,4))
 step=edit(mix(.8,switch,point),(6,2.3),(5,-2.9),(22,5.5),(23,4.7),(24,4))
 peak=edit(point,(14,3.1),(21,3.4),(20,1.7),(15,4.4),(18,3),(19,4),(10,-1.1))
 fan=edit(mix(.6,switch,point),(4,-2.1),(10,-3),(13,2),(14,7.1),(15,8),(16,6),(17,5),(18,3.1),(20,-2))
 rs1=edit(rs,(3,-2),(4,-1.6),(6,1),(15,6.2),(10,-2.8),(20,-1.8))
 rs2=edit(rs,(3,2),(6,-2.4),(11,-1),(14,4),(21,2),(22,3.1))
 yield 'tiptoe',[
  [0,s0,rs],[.47,switch,rs1],[1.0,st,rs1],[1.46,edit(switch,(15,2.1),(14,-2)),rs],
  [2.06,travel,rs2],[2.64,step,rs2],[3.13,point,mix(.67,rs2,rs1)],[3.62,peak,rs1],[4.11,point,rs1],
  [4.58,edit(point,(15,2),(17,1),(14,-3.9)),rs],[5.29,fan,rs2],[6.05,switch,rs],[6.66,s0,rs]],[
   [(1.51,2.11,2.32,3.05,28.4),(4.61,5.25,5.36,6.02,22.9)],[]]

def contact_basis(m,pose,g):
 ids=np.flatnonzero(m.cat==g)
 h=m.planes(pose)[0]@m.basis[ids].T
 w=np.exp((h.min()-h)/.55)
 return (w/w.sum())@m.basis[ids]
def untuck(q):
 # The frontal camera does not measure depth along the calf. Move the
 # rear knee out to the side instead of letting the thigh end project
 # behind the ankle. Preserve the exact 3D world frame of the foot.
 from scipy.spatial.transform import Rotation as R
 base=R.from_euler('YXZ',q[:,[4,3,5]],degrees=True)
 ankle=R.from_euler('YXZ',q[:,[7,6,8]],degrees=True)
 q[:,4]=-20.5+.25*(q[:,4]+50.)
 q[:,3]=q[:,3]*.69
 q[:,5]=80.1+.14*(q[:,5]-81.0)
 new=R.from_euler('YXZ',q[:,[4,3,5]],degrees=True)
 q[:,[7,6,8]]=(new.inv()*base*ankle).as_euler('YXZ',degrees=True)
 return q

def track(m,n,keys,hops,fps=30):
 axis=np.array([x[0] for x in keys]);T=axis[-1];t=np.linspace(0,T,round(T*fps)+1)
 x=np.stack([x[1+n] for x in keys]);func=spline(axis,x,t,T)
 q=func(t)
 if n:q=untuck(q)
 for j in range(5):
    lag=[-.021,.004,.023,.041,.074][j]+.025*n
    indices=[k+j for k in [10,15,20,25]]
    q[:,indices]=func((t-lag)%T)[:,indices]
 # Clear the floor in transit. Contact areas use the real skin weights.
 lift=np.zeros(len(t))
 for a,b,c,d,h in hops:lift+=h*pulse(t,a,b,c,d)
 if not n:
    # Keep the middle pair loaded, allowing the outer and great toe
    # to separate. Preserve the independent pressure pattern of each key.
    target=m.base(x)[:,4:]
    target=np.clip(target-target.min(1)[:,None],0.,27)
    goal=spline(axis,target,t,T)(t)
    for rep in range(3):
       floor=m.all_base(q)
       toes=floor[:,4:]
       # Root only follows a contact vertex if the front of the
       # metatarsals are above it.
       support=np.minimum(floor[:,1:4].min(1)-.15,np.mean((toes-goal)[:,1:3],axis=1))
       anchor=toes-support[:,None]
       corr=(goal-anchor)/[.665,.61,.54,.46,.37]
       strength=np.minimum(1.,1-lift[:,None]/12).clip(0.,1.)
       q[:,15:20]+=np.clip(corr,-1.55,1.55)*[.35,.95,.75,.44,.36]*strength
 # Use fixed skin vertices on each planted interval. A different local
 # anchor can be selected during a step. Blend the translations in flight.
 planes=np.stack([m.planes(q,axis) for axis in (0,2)],axis=1)
 group=[(5,.72),(6,.28)] if n==0 else [(8,1.)]
 windows=[(0,0.,0.)]+[(i+1,a,d) for i,(a,b,c,d,h) in enumerate(hops)]
 by=[]
 for j,a,b in windows:
    rr=(t>=b)&(t<=(hops[j][0] if j<len(hops) else T))
    if j==0 and hops:rr|=t>=hops[-1][3]
    mid=np.where(rr)[0][len(t[rr])//2]
    basis=sum([w*contact_basis(m,q[mid],g) for g,w in group])
    raw=planes@basis
    centre=raw[rr].mean(0)
    by.append((centre-raw,basis))
 if hops:by[-1]=by[0]
 correction=by[0][0].copy()
 for v,(a,b,c,d,h) in enumerate(hops):
    weight=pulse(t,a+.12*(d-a),d-.12*(d-a),T+1,T+2)
    correction+=weight[:,None]*(by[v+1][0]-by[v][0])
 q[:,[0,2]]+=correction
 base=m.all_base(q)
 q[:,1]+=np.maximum(.12+lift-base[:,1:].min(1),.38-base[:,0])
 if np.max(abs(q[0]-q[-1]))>1e-5:raise ValueError('not periodic')
 return q,lift
def position(m,q,ids):return np.stack([m.planes(q,d)@m.basis[ids].T for d in range(3)],axis=-1)
def make(which=None):
 data=load('floor-landmarks')
 library={}
 for i in ([int(k) for k in which] if which else range(5)):
    models=[Support(i,j) for j in [1,0]]
    for key,keys,hops in make_keys(data[i]):
        start=perf_counter()
        takes=[]
        for n,m in enumerate(models):
           q,lift=track(m,n,keys,hops[n])
           takes.append(q.round(5).tolist())
           if i==1:
             pts=m.predict(q)[:,10:15] if n==0 else m.predict(q)[:,:5]
             ground=m.all_base(q)[:,1:].min(1)
             err=np.max(np.abs(ground-.12-lift))
             print(key,n,'px',pts.min((0,1)).round(),pts.max((0,1)).round(),'max y err %.3f'%err,'base mm',ground.max().round(2),'peak movement',np.abs(np.diff(q,axis=0)).max(0)[:7].round(1))
        spec=library.setdefault(key,dict(duration=keys[-1][0],takes=[]))
        spec['takes'].append(takes)
        print(i,key,round(perf_counter()-start,2),'s',flush=True)
 if not which:save('floor-tracks',library)
 return library
if __name__=='__main__':make(sys.argv[1:])
