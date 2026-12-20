from cross_check import *
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d
from time import perf_counter
def mix(a,b,t):return a+(b-a)*t
def variation(a,x=0.,y=0.,pz=0.,yaw=0.,flex=0.,twist=0.,fan=0.,curl=0.,lift=0.,toe=0.,late=0.,roll=0.):
 q=a.copy()
 q[[0,1,3,4,6,7,9]]+=[x,y,pz,yaw,flex,twist,roll]
 q[10:15]+=fan*np.array([-9.,-3.2,.4,6.1,14.])
 q[15:20]+=lift*np.array([11.,12.,11.,7.8,5.1])-curl*np.array([8.,17.,18.,17.,15.])
 q[20:25]+=curl*np.array([8.,21.,23.,22.,19.])-lift*np.array([3.4,4.1,3.1,2.,1.8])
 q[15]+=toe;q[20]-=toe*.32;q[16]+=late
 q[25:30]+=fan*np.array([-1.7,-.8,.7,1.,2.])
 return q
def score(k,p):
 a,b,c,d,e,f,g,h,i=(np.array(p[l]) for l in 'abcdefghi')
 if k==0:
    enter=variation(c,-7.,-3.,-1.9,2.8,-1.2,1.2,-.08, .29,0.,2.2,3.7)
    reach=variation(mix(c,a,.32),-3.,.21,-.2,.76,-.68,.18,.12,.16,.12,-1.8,2.4)
    tap=variation(a,1.,-1.,.38,.21,.15,.72,.107,-.06,.08,-1.7,3.6)
    tilt=variation(mix(a,b,.39),1.5,1.06,.06,.43,.48,-.37,-.07,.133,-.07,.8,-2.3)
    rest=variation(b,-1.62,-.26,.37,1.6,-.51,.8,-.06,.087,.11,4.1,-2.)
    peel=variation(d,2.73,-.72,-.2,.82,-1.27,.47,-.033,.18,.04,3.8,-2.1)
    return [(0.,enter,16.,.2),(.36,reach,6.83,.38),(.74,tap,.63,.69),(.96,tilt,.09,.97),
     (1.35,rest,.48,.86),(1.74,tap,.13,.87),(2.,a,.12,.92),(2.32,tilt,.09,.98),(2.65,b,.09,1.),
     (2.87,mix(b,c,.48),.316,.87),(3.10,c,.48,.76),(3.34,variation(c,2.,.69,twist=.72,toe=3.,late=-1.),.33,.81),
     (3.70,d,.19,.93),(3.91,peel,3.87,.43)]
 if k==1:
    enter=variation(e,-3.8,-5.,-.6,-.83,-1.,.9,-.063,.18,.08,1.6,2.1)
    exit=variation(f,4.2,.89,-.6,-1.77,1.71,-1.23,-.1,.21,.1,-1.63,1.1)
    return [(3.91,enter,5.82,.43),(4.082,mix(enter,e,.73),.72,.7),(4.20,e,.07,1.),
     (4.34,variation(mix(e,f,.41),fan=.057,lift=-.048,toe=-.37,late=1.04),.08,.92),
     (4.50,f,.12,.93),(4.642,mix(f,exit,.25),.46,.72),(4.83,exit,8.5,.21)]
 if k==2:
    enter=variation(g,4.5,-4.4,-1.2,-2.1,1.5,1.04,.115,-.061,.09,1.48,-1.56)
    middle=variation(mix(g,h,.52),-2.,.88,-.21,1.4,-1.37,1.06,-.063,.12,.087,-2.53,2.25)
    hold=variation(h,.45,-1.24,.32,.68,-1.37,.326,-.04,.136,.02,1.75,-1.32)
    exit=variation(g,7.,-5.,2.45,-2.07,-1.6,-1.65,.19,-.09,.23,2.41,1.72)
    return [(4.83,enter,41.,0.),(5.10,g,48.,0.),(5.47,middle,51.,0.),(5.72,mix(middle,h,.77),55.,0.),
     (6.,h,57.,0.),(6.21,hold,60.,0.),(6.49,mix(hold,exit,.36),53.,0.),(6.89,exit,34.,0.)]
 enter=variation(i,-5.9,3.9,-2.1,-3.,.7,-1.8,-.12,.17,.05,-1.14,2.37)
 pulse=variation(i,-2.3,4.5,.63,-1.49,.68,-1.05,.127,-.06,.13,4.2,1.6)
 curl=variation(i,1.4,-2.,-1.71,.84,-2.53,1.23,-.084,.38,.07,-4.1,1.1)
 exit=variation(i,6.,-6.5,-3.,2.54,-3.1,1.21,.024,.19,-.13,2.1,-1.63)
 return [(6.89,enter,48.,0.),(7.12,mix(enter,pulse,.45),42.,.0),(7.46,pulse,32.,0.),(7.68,mix(i,pulse,.6),34.,0.),
  (8.0,i,39.,0.),(8.34,curl,43.,0.),(8.56,mix(curl,i,.32),45.,0.),(8.8,variation(i,x=2.,toe=-1.4,late=2.),42.,0.),(T,exit,52.,0.)]

def entrance(k,p,fps):
 g=score(k,p)
 A=np.array([t[0] for t in g])
 B=np.stack([np.r_[q,d,w] for _,q,d,w in g])
 B[:,30]=np.maximum(.111,B[:,30])
 lo,hi,names=edits[k]
 f=np.linspace(lo,hi,max(6,round((hi-lo)*fps))+1)
 spline=PchipInterpolator(A,B)
 X=spline(f)
 # Limited, staggered articulation on interpolated samples only. Keep the
 # observed key poses fixed, and avoid moving all five tips at once.
 snap=np.minimum(1.,np.min(np.abs(f[None]-A[:,None]),axis=0)/.127)
 snap=snap*snap*(3.-2.*snap)
 for j,delay in enumerate([.006,0.,.013,.034,.053]):
    J=np.arange(10+j,30,5)
    X[:,J]=spline(np.maximum(lo,f-delay*snap))[:,J]
 return f,X[:,:30],X[:,30],X[:,31]
def transitions(m,n,a,b,k,guard=16.):
 # Use a common shank correction for the cut. The heel-to-pad pose is
 # unchanged, and there is no residual stiffness or flicker from IK.
 A=a[::max(1,len(a)//13)]
 def cost(d):
    best=1e6
    for q in A:
       x,y=adjust(m,n,q,b,k,d)
       s,t=separation(parts(m,x),parts(n,y),threshold=guard,quick=True)
       if s<guard:return False
    return True
 d=0.
 if not cost(0.):
    for d in np.arange(.55,16.,.55):
       if cost(d):break
    else:raise ValueError('Could not find clearance for shot '+str(k))
 return np.array([adjust(m,n,q,b,k,d)[0] for q in a]),adjust(m,n,a[0],b,k,d)[1],float(d)
def sheet(i,k,row,m,n,fps=40,debug=False):
 t,q,gap,w=entrance(k,row['near'],fps)
 rear=np.array(row['far'][k])
 q,rear,dist=transitions(m,n,q,rear,k)
 # Floor correction for the resting partner. Toe extension is independent
 # of the camera system and does not change as the other foot rolls inward.
 rear=protect(n,rear[None],loop=False,rounds=5,clearance=.23)[0][0]
 rear=n.fix(rear,.071)
 q,orig=protect(m,q,loop=False,rounds=5,clearance=.205)
 # The glass limits where the most protruding section of a toe can be.
 # Preserve the approach and withdrawal recorded in the video. A soft
 # displacement in the material shapes the last 2 mm of pad contact.
 rawGap=m.gap(q)
 q[:,2]+=rawGap-gap
 assert m.gap(q).min()>.06 and n.field(rear).min()>26
 # Weight shift is achieved by rotating the calf over the planted ankle.
 # Keep the support points still to avoid a sliding floor contact.
 v=(t-t[0])/(t[-1]-t[0])
 bias=np.cos(v*2.4+1.31*k)-np.cos(1.31*k)
 swing=1.12*np.sin(v*2.97+.91*k)
 far=np.stack([jointChange(n,rear,.38*db,-.52*db,da) for db,da in zip(bias,swing)])
 values={'a':np.c_[q,w].round(5).tolist(),'b':far.round(5).tolist()}
 if debug:
    print(i,k,len(t),'d',round(dist,1),'z',np.round([min(gap),max(gap)],2),'min gap',orig.min(0).round(1),'support',n.base(rear)[0,4:].round(2),flush=True)
 return values
def build(items=None,fps=40,debug=False,output='dew-tracks'):
 data=load('dew-landmarks')
 tracks=[];start=perf_counter()
 for i in (range(5) if items is None else items):
    row=data[i]
    face=[Pane(i,j) for j in range(2)]
    lower=[Pane(i,j,False) for j in range(2)]
    shots=[sheet(i,k,row,face[k%2],lower[1-k%2],fps,debug) for k in range(4)]
    tracks.append(shots)
    print('shot',i,'elapsed',round(perf_counter()-start,1),'s',flush=True)
 save(output,dict(mist=dict(duration=T,F=F,Z=Z,H=H,slices=[[a,b] for a,b,_ in edits],takes=tracks)))
if __name__=='__main__':
 if 'trial' in sys.argv:build([3],36,True,'dew-sample')
 else:build(debug=True)
