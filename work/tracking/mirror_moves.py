"""Reconstruct two distinct shots. All times are estimated from the player
clock, and transitions at the ends are newly authored for a looping player."""
from mirror_legs import *
from eyeline_test import newpath
from flow_parlor import polish
from scipy.ndimage import gaussian_filter1d

def motion(i,M):
 p=arrange(i)
 a,b,c,d,e,f,g,h,z=[p[k] for k in ('peak','pause','lower','stay','wide','return','pairL','pairR','hide')]
 for K in [d,g,h]:K[:]=M[0].fix(K,.24)
 e=M[1].fix(e,.24)
 # More space between feet at the ankles and room for the dark cuffs.
 e[0]-=7.1;f[0]-=8.4
 # The last shot is a separate front view. The mirror is out of frame.
 h[0]+=5.1;g[0]-=2.9
 g[2]+=21;h[2]+=28
 higher=edit(a,(15,4.1),(10,-1.4),(14,3.2),(18,-.8),(22,3.4))
 fold=edit(b,(16,-4.3),(21,8.3),(22,8.7),(23,8.4),(24,6.1),(15,-2.3),(20,3.5))
 tail=edit(c,(6,5.6),(8,-1.2),(15,1.1),(21,2.3),(23,4))
 heel=edit(d,(6,-5.5),(9,2.9),(15,4.1),(16,3.6))
 soft=edit(d,(9,.99),(6,.4),(22,2),(20,-1))
 spread=edit(e,(10,-3.9),(14,3.4),(15,5),(16,2.4),(17,1.7),(19,1))
 back=edit(f,(4,7.3),(0,-8),(2,14),(7,2.3),(15,3.1),(14,4.3))
 # A, B, C denote visible phases in the reflection, with a separate pass
 # for each foot. The image in the mirror uses no separate animation.
 yield 'velvet',[
 [0,a,e],[.49,higher,edit(e,(10,-.7),(14,1.7),(15,1.1))],[1.02,b,e],[1.52,fold,spread],[2.15,c,e],
 [2.58,tail,e],[3.07,heel,edit(e,(15,1.4))],[3.42,d,mix(.62,f,e)],[3.75,d,back],
 [4.21,soft,z],[4.43,soft,z],[5.03,d,f],[5.46,heel,back],[5.83,heel,mix(.62,f,e)],[6.28,tail,e],
 [6.67,edit(c,(20,-2.1),(10,-1.5),(14,2.7)),e],[7.21,b,mix(.39,e,spread)],
 [7.82,edit(a,(15,3.1),(17,2.4),(22,-1.1)),e],[8.26,a,e]],[
 [(-5,2.19,3.23),(5.71,6.75,14.)],[(3.07,3.92,5.31,6.21,27.)]]
 liftL=edit(g,(6,-8),(7,1.8),(9,3.8),(15,8.2),(16,3),(14,4.2),(10,-4.2))
 liftR=edit(h,(6,-11),(8,-2),(9,2.9),(15,6.1),(16,4.3),(17,3.5),(14,4.8),(10,-3.4))
 gatherL=edit(g,(15,-2.9),(20,4),(21,5.5),(22,5.5),(23,4.7),(24,4.1))
 gatherR=edit(h,(15,-2.2),(20,3),(21,4.8),(22,4.7),(23,4.5),(24,3.6))
 riseR=edit(h,(6,-7.9),(9,1),(4,1.6),(15,7.8),(17,5.8),(14,5),(13,2.2))
 # The reference shows the two feet meeting on the carpet. Keep the
 # right big toe lower while the adjacent four come down separately.
 openL=edit(g,(6,-3.5),(15,5),(16,4.7),(17,3.9),(18,3.7),(13,3.1),(14,6.5),(10,-3.6))
 tiny=edit(h,(6,-1.3),(21,1.6),(22,1.5),(15,-1.5),(16,4),(17,3.3),(19,1.2))
 yield 'unison',[
 [0,liftL,h],[.56,g,tiny],[.98,g,h],[1.29,gatherL,gatherR],[1.87,g,liftR],[2.21,openL,riseR],[2.89,liftL,tiny],
 [3.32,openL,h],[3.73,g,gatherR],[4.12,edit(g,(15,3.9)),h],[4.83,openL,riseR],[5.22,g,liftR],[5.87,gatherL,h],[6.38,g,h],[7.12,liftL,h]], [[],[]]

def curve(m,key,n,keys,hops):
 tks=np.array([x[0] for x in keys]);T=tks[-1];t=np.linspace(0,T,round(T*30)+1)
 x=np.stack([x[1+n] for x in keys]);func=spline(tks,x,t,T)
 q=func(t)
 for j in range(5):
    indices=[j+r for r in [10,15,20,25]]
    q[:,indices]=func((t-[-.018,0,.026,.058,.088][j]-.028*n)%T)[:,indices]
 limits=m.all_base(q).min(1)
 nearest=np.concatenate([m.axis_min(q[s:s+32]) for s in range(0,len(q),32)])
 dxz=np.stack([m.planes(q,k) for k in [0,2]],axis=1)
 if key=='unison':
    # Constant heel support, rocking from flat to dorsiflexion.
    anchor=contact_basis(m,x[2],1)
    contact=dxz@anchor
    move=contact[round(.98*30)]-contact
    q[:,[0,2]]+=move
    q[:,1]+=.24-limits
 elif not n:
    # At the glass the plane of the highly loaded tip changes. Absolutely
    # no penetration is permitted, including the outer side of the heel.
    transition=pulse(t,2.21,3.29,5.68,6.42)
    base=np.stack([m.base(a)[0] for a in x])
    release=base.min(1)-.24
    release[tks>=3.07]=np.where(tks[tks>=3.07]<=5.83,0.,release[tks>=3.07])
    z=np.array([m.axis_min(a)[0] for a in x])
    z[tks<=2.58]=np.minimum(z[tks<=2.58],5.)
    z[tks>=6.28]=np.minimum(z[tks>=6.28],5.)
    gap=spline(tks,z[:,None],t,T)(t)[:,0]
    space=spline(tks,release[:,None],t,T)(t)[:,0]
    # Counter-rotate at the ankle as the heel lowers, so the upper calves
    # separate without translating any of the registered forefoot contacts.
    for j,delta in enumerate(4.81*(pulse(t,2.36,2.78,3.26,3.74)+pulse(t,5.32,5.61,6.09,6.48))):
       if delta>0.:q[j]=align(q[j],1,.27*delta,delta)
    anchored=dxz@contact_basis(m,x[7],1)
    fixed=anchored[round(3.43*30)]-anchored
    q[:,1]+=.24+np.maximum(0.,space)-limits
    q[:,0]+=fixed[:,0]*transition
    q[:,2]+=(1.-transition)*(gap-nearest)+transition*fixed[:,1]
    q[:,2]+=np.maximum(0.,.87-nearest-(q[:,2]-func(t)[:,2]))
 else:
    lift=pulse(t,*hops[0][:4])*hops[0][-1]
    lift+=5.5*pulse(t,3.68,4.1,4.49,5.32)
    grounded=1.-pulse(t,3.06,3.37,5.94,6.23)
    q[:,1]+=.24+lift-limits
    q[:,0]-=35.7*pulse(t,4.44,4.78,4.845,5.14)+21.4*pulse(t,3.71,3.81,3.99,4.19)
    fixed=dxz@contact_basis(m,x[0],1)
    q[:,[0,2]]+=(fixed[0]-fixed)*grounded[:,None]
 assert np.allclose(q[0],q[-1])
 return q
def make(which=None,inspect=True):
 library={}
 for i in (which or range(5)):
   M=[EnPointe(i,k,room0) for k in [1,0]]
   for key,keys,hops in motion(i,M):
      tracks=[curve(m,key,n,keys,hops[n]) for n,m in enumerate(M)]
      if key=='velvet':
         tracks=newpath(np.asarray(tracks),66,-47,-4,1.6,97,-.02)
         tracks=polish(tracks,*M,keys[-1][0],3.44)
         for q,m in zip(tracks,M):
            q[:,1]+=np.maximum(0.,.238-m.all_base(q).min(1))
            q[:,2]+=np.maximum(0.,1.5-np.concatenate([m.axis_min(q[s:s+32]) for s in range(0,len(q),32)]))
      spec=library.setdefault(key,dict(duration=keys[-1][0],takes=[]))
      spec['takes'].append([a.round(5).tolist() for a in tracks])
      if inspect:
         ids=np.r_[np.where(M[0].positions[:,1]<140)[0][::23],np.where((M[0].positions[:,1]>=140)&(M[0].positions[:,1]<495))[0]]
         clouds=[position(m,q,ids) for m,q in zip(M,tracks)]
         sample=np.array([separation(a,b,16.) for a,b in zip(*clouds)])
         depth=[np.min(m.planes(q,2)@m.basis[ids].T) for m,q in zip(M,tracks)]
         bad=np.where(sample<5)[0];ranges=np.array_split(bad,np.flatnonzero(np.diff(bad)>1)+1)
         low=sample.argmin()
         print(i,key,'z',np.round(depth,1),'d %.2f'%sample.min(),'at %.2f s'%(low/30),'gaps',[(round(r[0]/30,2),round(r[-1]/30,2)) for r in ranges if len(r)],flush=True)
         for t in [low] if len(bad) else []:
            other=np.where(M[0].positions[:,1]<396)[0]
            X,Y=[position(m,q[t:t+1],other)[0] for m,q in zip(M,tracks)]
            d,k=cKDTree(X).query(Y[::8],distance_upper_bound=18.)
            if d.min()<18:print('near',Y[d.argmin()*8].round(1),'samples below 3 mm',int((d<3).sum()),flush=True)
 if not which:save('mirror-tracks',library)
 return library
if __name__=='__main__':make(list(map(int,sys.argv[1:])))
