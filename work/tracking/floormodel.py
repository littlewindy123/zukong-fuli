from floorfit import *
from time import perf_counter
from functools import lru_cache
eye=Lens(547,445,53,.124)
# Baked switchable poses on Humanoit's 13-link FK per side. We apply the
# actual blend weights in the least-squares objective, including silhouettes.
class Support(Ground):
 def __init__(self,i,side=1):
    super().__init__(i,side,eye)
    a=self.active
    self.cat=np.where(a<=2,a,np.where(a%2,3,(a-4)//2+4))
    # category 0 calf, 1 rearfoot, 2 ball, 3 roots, 4..8 toe end pads
    basis=np.zeros((len(a),13*4),np.float32)
    for k in range(4):
       w=self.wt[:,k]
       j=4*self.ix[:,k]
       for axis in range(4):basis[np.arange(len(a)),j+axis]+=w*(1 if axis==3 else self.positions[:,axis])
    self.basis=basis
    self.full=self.envelope(np.arange(len(a)))
 def envelope(self,ids):
    cats=self.cat[ids]
    rows=np.argsort(cats)
    index=ids[rows]
    bounds=np.r_[0,np.bincount(cats).cumsum()]
    assert len(bounds)==10
    return index,bounds,self.basis[index]
 def local(self,q,margin=.9):
    # Include all current and near-active vertices. A fresh active set
    # is collected for a second pass after the main solve.
    long=self.planes(q)[0]
    heights=self.basis@long
    ids=[]
    for g in range(9):
       members=np.flatnonzero(self.cat==g)
       z=heights[members]
       possible=members[z<z.min()+margin]
       choose=np.argsort(z)[:16]
       if len(possible)>98:possible=possible[::max(1,len(possible)//75)]
       ids.extend(possible.tolist());ids.extend(members[choose].tolist())
    return self.envelope(np.unique(ids))
 def planes(self,a,coord=1):
    a=np.atleast_2d(a)
    info=self.predict(a,True);_,mover,root,foot,ball,A,B=info
    n=len(mover)
    mats=np.empty((n,13,4))
    mats[:,0,:3]=root[:,coord];mats[:,1,:3]=foot[:,coord];mats[:,2,:3]=ball[:,coord];mats[:,3::2,:3]=A[:,:,coord]; mats[:,4::2,:3]=B[:,:,coord]
    mats[:,0,3]=mover[:,coord]-mats[:,0,:3]@self.t
    mats[:,1,3]=mover[:,coord]-mats[:,1,:3]@self.t
    mats[:,2,3]=mats[:,1,3]+(mats[:,1,:3]-mats[:,2,:3])@self.ball
    mats[:,3::2,3]=mats[:,2,None,3]+np.einsum('nti,ti->nt',mats[:,2,None,:3]-mats[:,3::2,:3],self.m)
    mats[:,4::2,3]=mats[:,3::2,3]+np.einsum('nti,ti->nt',mats[:,3::2,:3]-mats[:,4::2,:3],self.d)
    return mats.reshape(n,52)
 def base(self,q,env=None):
    ids,bounds,basis=env or self.full
    h=self.planes(q)@basis.T
    return np.minimum.reduceat(h,bounds[:-1],axis=1)
 def all_base(self,q):
    return np.concatenate([self.base(q[n:n+32]) for n in range(0,len(q),32)],axis=0)
 def fix(self,q,contact=.109):
    q=q.copy()
    q[1]+=contact-self.base(q)[0].min()
    return q
fronts={}
rears={}
def setFront(key,model,nails,heel,ankle,spread,tip=None):
 q=lead(**model);q[15:20]-=[5.,7.,11.,16.,22.]
 q[20:25]+=[2.,1.,0.,1.,1.]
 fronts[key]=dict(seed=q,nails=np.asarray(nails,dtype=float).reshape(5,2),heel=np.array(heel),ankle=np.array(ankle),contacts=np.array(spread),tips=tip)
def setRear(key,model,pads,anchor=None):
 a=other(**model)
 rears[key]=dict(seed=a,pads=np.array(pads,float).reshape(5,2),ankle=None if anchor is None else np.array(anchor))
setFront('start',dict(x=-19,z=-39,yaw=-29,tilt=66,roll=0,fl=50,arch=-33,open=.22),
 [166,252,175,258,189,262,210,263,244,267],[292,141],[237,106],[0,0,0,.7,.5])
setFront('rock',dict(x=-13,z=-35,yaw=-30,tilt=68,roll=-1,fl=50,arch=-31,open=.36),
 [168,251,183,259,197,261,217,263,254,268],[302,139],[239,103],[1.2,0,0,0,0])
setFront('lean',dict(x=-23,z=-36,yaw=-28,tilt=64,roll=3,fl=49,arch=-31,open=.31),
 [168,252,181,257,194,262,214,263,252,267],[284,131],[228,103],[.4,0,0,0,.08])
setFront('turn',dict(x=-33,z=-60,yaw=-49,tilt=56,roll=0,fl=46,arch=-27,open=.18),
 [130,247,145,256,154,258,174,263,204,264],[302,156],[245,117],[1.35,0,0,.5,.1])
setFront('inside',dict(x=-32,z=-61,yaw=-49,tilt=59,roll=-1,fl=48,arch=-28,open=.12),
 [128,248,136,257,145,262,160,263,187,268],[288,151],[238,109],[1.35,0,0,.2,0])
setFront('switch',dict(x=33,z=44,yaw=6,tilt=49,roll=-6,fl=44,arch=-23,open=.94),
 [269,262,303,276,340,277,376,279,411,266],[373,136],[289,96],[6.5,.1,0,.3,8.4])
setFront('point',dict(x=82,z=-30,yaw=2,tilt=69,roll=1,fl=54,arch=-14,open=.4),
 [326,245,360,257,379,254,397,249,420,230],[425,127],[379,85],[4.,0,1.2,9.,17.])
fronts['point']['seed'][15:20]=[-5,-7,-4,7,16]
fronts['point']['seed'][20:25]=[3,4,6,10,10]
setRear('start',dict(x=95,z=-179,pitch=0,yaw=-47,roll=82,flex=23,spread=.23,curl=.3),
 [378,212,377,244,389,256,402,266,419,261],[326,221])
setRear('rock',dict(x=90,z=-184,pitch=1,yaw=-46,roll=82,flex=21,spread=.18,curl=.21),
 [355,216,359,245,381,258,391,266,409,261],[318,216])
setRear('rise',dict(x=72,z=-184,pitch=0,yaw=-48,roll=79,flex=19,spread=.36,curl=.035),
 [346,164,357,194,370,211,382,232,397,237],[304,214])
setRear('turn',dict(x=49,z=-213,pitch=1,yaw=-59,roll=81,flex=22,spread=.12,curl=.26),
 [309,191,295,219,294,238,302,251,320,255],[290,199])
setRear('inside',dict(x=42,z=-194,pitch=0,yaw=-58,roll=81,flex=22,spread=.2,curl=.3),
 [328,201,303,224,299,242,305,255,322,261],[286,196])
setRear('switch',dict(x=-47,z=-196,pitch=0,yaw=-60,roll=79,flex=24,spread=.39,curl=.18),
 [220,185,202,216,210,233,213,251,239,256],[207,204])
def fit(m,key,show=False):
 first=m.side==1
 alt=(fronts if first else rears)[key]
 raw=alt['seed'].copy()
 raw[2]+=14*(m.length-230)/30
 weight=np.array([28.,23.,50.,7.,8.,6.,6.,5.,4.,7.]+[3.5,3,2.8,3.6,4.2]+[8.,9.,10.,11.,13.]+[4.,6.,6.,7.,7.]+[3.,2.,2.,3.,2.5])
 if first:
    lo=np.array([-126,105,-155,-17,-68,-17,22,-13,-12,-43]+[-19,-9,-7,-3,-4]+[-18,-24,-25,-26,-26]+[-8,-9,-9,-10,-9]+[-9,-7,-7,-7,-7])
    hi=np.array([146,228,124,37,34,21,56,14,15,8]+[8,9,9,15,27]+[52,55,53,52,51]+[16,33,35,34,32]+[9,7,7,7,7])
 else:
    lo=np.array([-180,38,-315,-13,-78,54,-4,-17,-16,-20]+[-18,-9,-6,-4,-4]+[-33]*5+[-6]*5+[-9]*5)
    hi=np.array([156,140,-67,28,-24,91,52,17,22,18]+[7,11,10,13,25]+[30]*5+[18,35,36,36,33]+[9]*5)
    weight[:10]=[26.,21.,52.,8.,8.,7.,9.,7.,6.,7.]
 raw=m.fix(raw)
 raw=np.clip(raw,lo+.01,hi-.01)
 def residual(u):
    A=raw+np.atleast_2d(u)*weight;N=len(A)
    anchors=m.predict(A,True)[0]
    px=m.view(anchors)
    h=m.base(A,env)
    size=np.linalg.norm(np.diff(anchors[:,:5],axis=1),axis=-1)
    clear=np.minimum(0,size-[21.6,15.3,13.9,13.1])*.8
    leg=np.minimum(0.,h[:,0]-10.)*.49
    safe=np.minimum(0.,h[:,1:]+.12)*2.3
    if first:
       tail=h[:,4:]
       touch=tail-alt['contacts'][None,:]
       force=np.array([1.,1.25,1.21,1.,.88])/(1.+.12*alt['contacts'][None])
       load=touch*force
       contact=(np.min(h[:,1:4],axis=1)-.7)
       if key=='point':contact=np.minimum(contact,0.)
       else:contact*=.48
       toe=(px[:,10:15]-alt['nails'])/5.6
       anchor=(px[:,19]-alt['ankle'])/[11.,17.]
       # Heel marker was read along its posterior outline, rather than
       # at the center of the calcaneus.
       heel=(px[:,15]-alt['heel']+[17.,9.])/[12.,15.]
       rest=np.column_stack([load,contact,heel,anchor])
    else:
       toe=(px[:,:5]-alt['pads'])/6.1
       contact=h[:,1:].min(1)
       anchor=(px[:,19]-alt['ankle'])/[17.,19.]
       outside=(h[:,8]-[21. if key=='rise' else 0.])*.41
       if key=='rise':contact=np.minimum(0.,contact)
       rest=np.column_stack([contact*2,anchor,outside])
    return np.column_stack([toe.reshape(N,-1),rest,clear,safe,leg,np.atleast_2d(u),np.diff(np.atleast_2d(u)[:,16:20],axis=1)*.43,np.diff(np.atleast_2d(u)[:,21:25],axis=1)*.51])
 def fun(u):return residual(u)[0]
 def jac(u):
    d=2.e-5
    return ((residual(u+np.eye(30)*d)-residual(u))/d).T
 u=np.zeros_like(raw)
 for step in range(3):
    env=m.local(raw+u*weight,6 if step==0 else 2.)
    result=least_squares(fun,u,jac=jac,max_nfev=24,ftol=2.e-5,bounds=((lo-raw)/weight,(hi-raw)/weight))
    u=result.x
    q=raw+u*weight
    if np.max(np.abs(m.base(q)-m.base(q,env)))<.08:break
 if first or key!='rise':q=m.fix(q)
 else:q[1]+=max(.109-m.base(q).min(),0)
 if show:
    p=m.predict(q)[0];px=p[10:15] if first else p[:5]
    err=np.linalg.norm(px-alt['nails' if first else 'pads'],axis=1)
    print(('F' if first else 'R'),key,'error %.1f px'%err.mean(),'q',q[:10].round(1).tolist(),'base',m.base(q)[0].round(1),'nails',px.round().astype(int).tolist())
 return q
if __name__=='__main__':
 t=perf_counter();markers=[]
 for i in ([int(item) for item in sys.argv[1:]] or range(5)):
    models=[Support(i,j) for j in [1,0]]
    poses=[{k:fit(m,k,i==1).round(6).tolist() for k in (fronts if m.side==1 else rears)} for m in models]
    markers.append(poses)
    print('fitted',i,round(perf_counter()-t,2),'s',flush=True)
 if len(markers)==5:save('floor-landmarks',markers)
