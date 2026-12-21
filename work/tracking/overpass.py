"""Low camera, last passage of the 38 s reference. Approximate key poses.
Only the endpoints observed in the notes are constraints. The crossing, weight
transfer and return are interpolated in joint space for each of the five rigs.
"""
from floor_sequence import *
from floor_check import separation
from scipy.spatial import cKDTree

def pad_pose(m,wide=False):
    # The foot on its outer edge is nearer the lens. Keep the calf extending
    # sideways above the floor, and fit the toe arc using the actual rig.
    start=form(94,83,38,3,-28,80,-22,-8,12,-7,.71,.18,.2)
    goal=np.array([[301,124],[332,186],[370,224],[414,252],[479,269]],float)
    norm=np.array([[6,8],[19,15],[21,18],[21,15],[11,9]],float)
    if not wide:
        start[:10]=[59,73,44,3,-23,81,-23,-6,13,-4]
        goal=np.array([[178,138],[183,185],[195,226],[221,252],[258,267]],float)
        norm=np.array([[16,13],[19,18],[19,18],[18,15],[6,6]],float)
    start=m.fix(start)
    scale=np.r_[[52,16,33,7,11,4,6,6,6,9],[4,3,3,4,5],[6,6,5,5,6],[4,5,5,5,5],[2]*5]
    lo=np.r_[[-38,32,-90,-11,-51,64,-30,-17,-1,-21],[-17,-9,-6,-4,-2],[-18]*5,[-8]*5,[-6]*5]
    hi=np.r_[[186,117,90,16,-1,84,-1,12,20,10],[5,4,7,15,22],[20]*5,[22]*5,[6]*5]
    q=start.copy()
    for _ in range(3):
        env=m.local(q,2.25)
        def res(u):
            u=np.atleast_2d(u);x=start+u*scale
            a=m.predict(x,True)[0]
            pad=m.view(a)[:,:5]
            h=m.base(x,env)
            dist=np.linalg.norm(np.diff(a[:,:5],axis=1),axis=-1)
            return np.column_stack([((pad-goal)/norm).reshape(len(x),-1),u*.70,np.minimum(0.,h[:,0]-8.)*.48,np.minimum(0.,h[:,1:])*2,
                  (np.min(h[:,1:],axis=1)-.12)*1.9,np.minimum(0.,dist-[22,15.4,14.3,13.6])*.9,
                  (h[:,8]-.38)*.29])
        def jac(u):
            delta=.0001
            return ((res(u[None]+np.eye(len(start))*delta)-res(u))/delta).T
        r=least_squares(lambda u:res(u)[0],np.clip((q-start)/scale,(lo-start)/scale,(hi-start)/scale),jac=jac,bounds=((lo-start)/scale,(hi-start)/scale),max_nfev=25,ftol=2e-6)
        q=start+r.x*scale
    return m.fix(q,.12)

def modify(v, x=0,z=0,tilt=0,yaw=0,roll=0,flex=0,tw=0,bank=0,arch=0,spread=0,curl=0,lift=0,ind=0,big=0):
    return v+form(x,0,z,tilt,yaw,roll,flex,tw,bank,arch,spread,curl,lift,ind,big)

def animate(m,keys,raises,second=False):
    times=np.array([k[0] for k in keys],float)
    end=times[-1]
    u=np.linspace(0,end,round(end*40)+1)
    curve=spline(times,np.stack([k[1] for k in keys]),u,end)
    q=curve(u)
    for k in range(5):
        cols=[10+k,15+k,20+k,25+k]
        q[:,cols]=curve((u-(k-1)*.021-.012*second)%end)[:,cols]
    height=np.zeros(len(u))
    for a,b,c,d,h in raises:height+=h*pulse(u,a,b,c,d)
    low=m.all_base(q)
    q[:,1]+=np.maximum(.105+height-np.min(low[:,1:],axis=1),.44-low[:,0])
    assert np.allclose(q[0],q[-1])
    return q

from scipy.spatial.transform import Rotation as R
def changed(a,b):
    # Keep the observed foot matrix, rotate the calf behind the near foot.
    base=R.from_euler('YXZ',b[:,[4,3,5]],degrees=True)
    ankle=R.from_euler('YXZ',b[:,[7,6,8]],degrees=True)
    b[:,4]=-74.+(b[:,4]+30)*.36
    b[:,3]=b[:,3]*.5
    b[:,5]=74.+.23*(b[:,5]-80)
    root=R.from_euler('YXZ',b[:,[4,3,5]],degrees=True)
    b[:,[7,6,8]]=(root.inv()*base*ankle).as_euler('YXZ',degrees=True)
    return a,b

def duet(k):
    n,m=[Support(k,j) for j in (1,0)]
    hero=pad_pose(m,True);stack=pad_pose(m)
    # Heel rise on the far foot, weight on the forefoot. The ankle then
    # pulls back and travels over the leading toes before touching down.
    f=load('floor-landmarks')[k][0]
    start=np.array(f['switch'])
    start[0]=-64;start[2]=-113
    cur=modify(start,tilt=5,flex=2,arch=-3,curl=.43,lift=.36,spread=-.06)
    high=modify(start,x=63,z=-26,tilt=-6,yaw=5,flex=-4,arch=2,curl=.11,lift=.23,spread=.32)
    back=modify(start,x=160,z=1,tilt=1.5,yaw=7,roll=-1,flex=3,curl=.24,spread=.16)
    over=modify(start,x=171,z=43,tilt=6,yaw=5,flex=1.7,arch=-2,spread=.35,lift=.44)
    middle=modify(stack,x=39,z=-15,yaw=2,flex=3,spread=.07,curl=.27)
    closed=modify(hero,yaw=-2,bank=-1,arch=3,spread=-.52,curl=.54,lift=-.16)
    ripple=modify(hero,x=-5,z=6,tw=3,spread=.17,lift=.49,big=3.1)
    point=modify(stack,x=6,z=9,yaw=1,roll=-2,tw=-2,arch=3,spread=-.17,curl=.51)
    T=7.40
    right=[
      (0,closed),(.49,hero),(.94,ripple),(1.46,modify(hero,spread=.09,big=-2,ind=4)),
      (2.34,middle),(3.17,modify(stack,x=14,yaw=-1,lift=.14,spread=.15)),
      (3.97,stack),(4.45,point),(4.97,modify(stack,spread=.19,lift=.38)),
      (5.73,middle),(6.58,modify(hero,z=-7,spread=-.08,lift=.24)),(7.08,modify(closed,curl=.11)),(T,closed)]
    left=[
      (0,cur),(.51,modify(cur,curl=.07,big=2.6)),(1.28,start),
      (1.93,modify(start,x=17,z=-11,flex=-3,spread=.11)),(2.72,high),
      (3.37,modify(back,x=-28,tilt=-3,flex=-3,spread=.16)),(4.16,back),
      (4.8,modify(back,curl=.31,tilt=3.4,arch=-2)),(5.49,over),
      (5.94,modify(over,x=-7,spread=-.19,curl=.32)),(6.54,high),(7.19,start),(T,cur)]
    front=animate(m,right,[(1.36,2.15,2.34,3.85,15),(5.,5.84,5.99,6.82,23)],True)
    rear=animate(n,left,[(1.06,2.18,3.54,4.17,178),(4.97,5.35,5.49,5.86,13),(5.70,6.21,6.77,7.22,165)])
    t=np.linspace(0,T,len(front))
    rear,front=changed(rear,front)
    front[:,1]+=.105-np.minimum(.105,m.all_base(front).min(axis=1))
    rear[:,2]+=40.-50*pulse(t,1.2,2.2,3.44,4.3)-48*pulse(t,5.6,6.1,6.84,7.35)
    rear[:,0]+=73*pulse(t,2.96,3.77,5.33,6.20)-18*pulse(t,.08,.51,1.42,2.27)
    rear[:,0]*=1.19
    rear[:,0]-=44*(1-pulse(t,2.06,2.58,6.52,6.82))
    rear[:,2]-=252.*pulse(t,2.97,3.85,5.94,6.83)
    rear[:,1]+=89.*pulse(t,5.05,5.55,6.01,6.42)
    rear[:,0]+=6.*pulse(t,3.34,3.89,5.80,6.1)
    rear[:,0]+=38.*(1-pulse(t,1.55,2.2,6.27,7.06))
    rear[:,2]-=38.*(1-pulse(t,1.48,2.35,5.81,7.18))
    # Carry the returning heel clear of the opposite calf before it
    # moves towards the camera. Lower the far foot only after crossing.
    rear[:,1]+=73*pulse(t,5.04,5.68,5.99,6.28)
    rear[:,0]+=35*pulse(t,4.91,5.46,5.89,6.30)
    rear[:,2]+=114*pulse(t,1.67,2.18,3.05,3.76)+92*pulse(t,5.56,6.04,6.67,7.14)
    rear[:,1]-=23*pulse(t,1.95,2.39,2.95,3.35)
    front[:,1]-=13.5*pulse(t,1.36,2.15,2.34,3.85)+19.6*pulse(t,5.,5.84,5.99,6.82)
    front[:,1]+=.105-np.minimum(.105,m.all_base(front).min(axis=1))
    # Resolve the return through one continuous arc. Unload each toe in
    # sequence while the ankle is in flight instead of holding a posed fan.
    lift1=pulse(t,1.16,2.21,3.25,4.15)
    lift2=pulse(t,5.08,5.86,6.66,7.19)
    rear[:,1]-=36.*pulse(t,1.86,2.26,3.05,3.48)+10.*pulse(t,5.94,6.1,6.42,6.89)
    rear[:,0]-=18.*pulse(t,3.62,4.09,5.35,5.71)
    rear[:,0]+=18.*pulse(t,1.28,1.85,2.41,2.87)
    rear[:,2]-=24.*pulse(t,2.25,2.81,3.42,3.87)
    baseFront=m.all_base(front).min(axis=1)
    baseRear=n.all_base(rear).min(axis=1)
    for j in range(5):
        shift=.038*j
        flutter=pulse(t,1.54+shift,2.1+shift,2.35+shift,2.94+shift)+pulse(t,5.75+shift,6.08+shift,6.20+shift,6.8+shift)
        release=pulse(t,2.18+shift,2.68+shift,3.01+shift,3.74+shift)+pulse(t,6.22+shift,6.57+shift,6.71+shift,7.13+shift)
        rear[:,10+j]+=np.array([3.6,1.,-.62,-2.3,-4.1])[j]*(lift1+lift2)+np.array([-5.,-1.9,.6,2.8,5.2])[j]*release
        rear[:,15+j]+=np.array([-12.1,-4.2,-2.,1.6,2.6])[j]*(lift1+lift2)-np.array([3.2,4.3,6.,7.3,6.1])[j]*flutter
        rear[:,20+j]+=np.array([2.5,9.,10.,11.,11.2])[j]*flutter-np.array([2.,2.,3.,2.,1.1])[j]*release
        front[:,15+j]=np.clip(front[:,15+j],-19.,16.)
        front[:,10+j]*=.86
    front[:,1]+=baseFront-m.all_base(front).min(axis=1)
    rear[:,1]+=baseRear-n.all_base(rear).min(axis=1)
    rigs=[n,m]
    clips=[rear,front]
    # A dense clearance sweep catches near crossings of the legs as well as toes.
    clouds=[position(md,q,np.arange(len(md.positions))[::14]) for md,q in zip(rigs,clips)]
    gap=np.array([separation(a,b,70.) for a,b in zip(*clouds)])
    centers=min(np.min(np.linalg.norm(np.diff(md.predict(q,True)[0][:,:5],axis=1),axis=2)) for md,q in zip(rigs,clips))
    print(k,'clearance',round(gap.min(),2),'at',round(gap.argmin()/40,2),'close',int((gap<4).sum()),'toes',round(centers,2),flush=True)
    if k==3:
        print('wide',hero[:10].round(1),m.predict(hero)[0,:5].round().astype(int).tolist())
        print('stack',stack[:10].round(1),m.predict(stack)[0,:5].round().astype(int).tolist())
        for s in [0,1,2,3,4,5.5,6.5]:
            print(s,*[md.predict(seq[round(s*40)])[0,sl].mean(axis=0).round().tolist() for md,seq,sl in zip(rigs,clips,[slice(10,15),slice(5)])])
    assert all(np.allclose(s[0],s[-1]) for s in clips)
    assert min(m.all_base(front).min(),n.all_base(rear).min())>.08
    return [q.round(5).tolist() for q in clips]

if __name__=='__main__':
    profiles=list(map(int,sys.argv[1:])) or range(5)
    data=load('floor-tracks')
    out=data.get('overpass',dict(duration=7.4,takes=[None]*5))
    for i in profiles:out['takes'][i]=duet(i)
    data['overpass']=out
    if all(out['takes']):save('floor-tracks',data)
    else: save('trial-arc',out)
