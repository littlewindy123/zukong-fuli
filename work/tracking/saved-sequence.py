from compose import *
from scipy.interpolate import CubicHermiteSpline
from scipy.spatial import cKDTree
def mix(t,p,q):return (1-t)*p+t*q
def edit(x,*updates):
 y=x.copy()
 for col,delta in updates:y[col]+=delta
 return y
def series(which,keys,fps=24):
 duration=keys[-1][0]
 axis=np.array([r[0] for r in keys])
 x=np.stack([row[which+1] for row in keys])
 assert np.allclose(x[0],x[-1])
 samples=np.linspace(0,duration,int(round(fps*duration))+1)
 # Periodic Hermite tracks. Vanishing derivatives at holds and extrema
 # prevent joint-limit overshoots in the rapid changes of ankle angle.
 deriv=PchipInterpolator(np.r_[-duration+axis[-2],axis,duration+axis[1]],np.vstack([x[-2:],x[1:],x[1]]),axis=0).derivative()(axis)
 func=CubicHermiteSpline(axis,x,deriv)
 result=func(samples)
 for j in range(5):
    delay=[-.018,0,.029,.059,.093][j]+(.055 if which else 0)
    indices=np.array([j+10,j+15,j+20,j+25])
    result[:,indices]=func((samples-delay)%duration)[:,indices]
 return result

def actions(bones):
 fold,outside,hang,horizon,reach,edge,apart,broad,splay,rear,turn,toe=[bones[k] for k in stops]
 soft=mix(.31,fold,horizon)
 coast=edit(mix(.26,horizon,fold),(3,-3),(8,3),(5,-5),(15,-7),(16,3))
 quiet=edit(rear,(0,-6),(4,-6),(6,-2))
 wait=edit(rear,(0,10),(1,6),(4,1),(6,-2.3))
 off=edit(rear,(0,-7),(1,2),(7,-4),(6,-1))
 inv=edit(hang,(0,-34),(1,9),(4,-16),(7,-8),(6,-5),(14,3))
 side=edit(outside,(0,-14),(4,-2.5),(5,-3),(6,-3),(8,-3))
 hangR=edit(hang,(0,4),(3,1),(6,-1),(1,7),(10,-2),(14,3))
 softb=edit(broad,(1,10),(4,2),(7,1.6),(5,-5),(3,-.4),(10,3),(14,-5.6),(15,-7),(20,6))
 lower=edit(apart,(1,6),(6,7),(8,-3),(14,-3),(15,-4),(16,4))
 # The observation is a single continuous pass. The transitions at the
 # ends are authored so each of the three excerpts can loop on its own.
 yield 'sweep',[
  [0,fold,quiet],[.61,edit(fold,(5,1),(2,4),(10,-1),(21,2.8),(22,2.1)),quiet],
  [1.39,soft,off],[2.22,edit(horizon,(0,9),(5,2),(1,-7)),rear],[2.84,coast,rear],
  [3.75,mix(.61,coast,side),off],[4.81,outside,off],[5.23,side,rear],[6.02,hang,rear],
  [6.43,hangR,rear],[7.23,horizon,quiet],[8.05,fold,quiet],[8.29,fold,quiet]]
 yield 'flare',[
  [0,hang,off],[.74,inv,rear],[1.59,horizon,rear],[1.97,edit(horizon,(14,2),(15,-2),(16,1),(6,-1)),wait],
  [2.64,reach,wait],[3.02,edit(reach,(4,1.4),(13,-.5),(14,-3.2),(15,-4),(16,-1)),wait],
  [3.66,lower,rear],[4.14,edge,rear],[4.84,coast,rear],[5.16,soft,rear],[6.13,edge,wait],
  [6.72,apart,wait],[7.21,edit(apart,(5,4),(4,1.8),(10,1.8),(14,-4),(20,4)),rear],
  [7.97,horizon,off],[8.75,hang,off],[8.96,hang,off]]
 yield 'answer',[
  [0,lower,wait],[.56,apart,wait],[1.29,softb,mix(.21,wait,turn)],[2.18,broad,mix(.72,wait,turn)],
  [2.88,edit(broad,(0,-1),(7,1),(8,-.5),(20,2)),turn],[3.93,splay,toe],
  [4.44,edit(splay,(5,-1.6),(7,2),(14,-2),(15,-4)),edit(toe,(0,5),(5,2),(20,5),(15,-3))],
  [5.14,softb,turn],[5.68,edit(broad,(7,-1),(6,1.2),(15,2)),mix(.43,turn,toe)],
  [6.52,apart,mix(.27,wait,turn)],[7.1,lower,wait],[7.36,lower,wait]]
def make():
 library={};calibration=[]
 for profile in range(5):
    models=[Palm(profile,s,F) for s in [0,1]]
    bones={key:solve(models[v['other']],key) for key,v in stops.items()}
    calibration.append({k:np.round(v,5).tolist() for k,v in bones.items()})
    for key,keys in actions(bones):
       records=[]
       for row,m in enumerate(models):
          pos=series(row,keys)
          if profile==3:
             pts=m.predict(pos)[...,0:5,:]
             print(key,row,'inner range',np.round(pts.min((0,1)),0),np.round(pts.max((0,1)),0),'delta',np.max(np.abs(np.diff(pos,axis=0)),0)[:10].round(1))
          records.append(pos.round(4).tolist())
       spec=library.setdefault(key,dict(f=F,duration=keys[-1][0],takes=[]))
       spec['takes'].append(records)
 save('saved-poses',calibration)
 save('saved-tracks',library)
if __name__=='__main__':make()
