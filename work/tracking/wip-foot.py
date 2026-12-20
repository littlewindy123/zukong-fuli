from alcove_b import *
from protect import protect,double
from scipy.ndimage import gaussian_filter1d
from scipy.spatial.transform import Rotation
def mix(t,a,b):return (1-t)*a+t*b

def performance(g):
 gentle,wide,fall,clasp,rear=[g[k] for k in ['gentle','wide','fall','clasp','rear']]
 inhale=edit(mix(.08,clasp,gentle),(15,1.6),(16,-4.6),(18,2.2),(21,4.1),(24,-2),(6,-1.7))
 medium=edit(mix(.58,clasp,gentle),(4,1.6),(10,-1.6),(15,3.2),(17,-2.),(21,-.7),(22,1.2),(23,2.4))
 droop=edit(mix(.24,clasp,gentle),(5,1.21),(11,1.75),(15,1.2),(21,2.3),(22,1.68),(13,-2.1))
 partial=edit(mix(.73,gentle,clasp),(5,.89),(6,1.36),(17,-2.81),(20,2.1),(11,-1.6))
 high=edit(wide,(15,1.8),(16,2.2),(17,-1.22),(19,.53),(10,-.71),(14,-1.4),(21,2.51))
 half=edit(fall,(15,-1.69),(16,1.2),(17,-1.4),(18,1.6),(14,.86),(21,1.9))
 lean=edit(rear,(0,.53),(1,.54),(6,-.76),(8,.44),(9,1.38))
 return [
  [0,inhale,rear],[.26,clasp,rear],[.61,partial,lean],[1.17,medium,lean],
  [1.54,droop,lean],[1.93,gentle,rear],[2.25,mix(.42,gentle,wide),rear],
  [2.58,wide,rear],[2.94,high,lean],[3.25,wide,lean],[3.67,half,lean],
  [3.98,fall,rear],[4.21,gentle,rear],[4.57,partial,rear],[4.79,clasp,rear],
  [5.05,edit(clasp,(21,2.68),(23,1.05),(6,.95),(12,-1.2)),rear],[T,inhale,rear]]

def curve(keys,slot,offsets=(.005,0,.016,.041,.068),fps=40):
 t=np.array([k[0] for k in keys]);duration=t[-1];x=np.array([k[slot] for k in keys])
 assert np.allclose(x[0],x[-1])
 tnew=np.linspace(0,duration,round(duration*fps)+1)
 slopes=PchipInterpolator(np.r_[t[-2]-duration,t,t[1]+duration],np.vstack([x[-2],x,x[1]]),axis=0).derivative()(t)
 fn=CubicHermiteSpline(t,x,slopes)
 v=fn(tnew)
 for j,d in enumerate(offsets):
    indices=np.array([j+10,j+15,j+20,j+25])
    v[:,indices]=fn((tnew-d)%duration)[:,indices]
 v[-1]=v[0]
 return tnew,v
def modifyShin(m,q):
 # Change the ankle parent without changing the net orientation of the foot.
 # Keep the lower leg receding into the top left as in the close view.
 new=q.copy()
 prev=fyxz(*q[:,3:6].T)@m.sign@fyxz(*q[:,6:9].T)@m.sign
 new[:,4]+=1.5;new[:,5]-=.3
 A=fyxz(*new[:,3:6].T)
 result=Rotation.from_matrix(m.sign@A.transpose(0,2,1)@prev@m.sign).as_euler('YXZ',degrees=True)
 new[:,[7,6,8]]=result
 return new

def test_gap(m,q):
 # Avoid overlaps between adjacent toes below the webs.
 pos=m.positions;ix=m.ix[:,0];v=m.positions[:,2]
 parts=[np.where((ix==4+2*k)&(v>m.d[k,2]-.61))[0] for k in range(5)]
 points=[m.world_mesh(q[::5],ids[::6]) for ids in parts]
 distances=[]
 for k in range(4):
    pairdist=[cKDTree(a).query(b)[0].min() for a,b in zip(points[k],points[k+1])]
    distances.append(min(pairdist))
 return np.array(distances)
def refocus(lead,f,t):
 # Adjust the angle of the ankle and the distance as a unit. Keep the
 # small heel motion observed on screen. No independent toe translations.
 heel=np.array([217.,352.])
 keys=[(1.93,'gentle'),(2.58,'wide'),(3.98,'fall'),(4.79,'clasp')]
 param=np.array([0,1,2,6,7,8,9])
 limits=np.array([2.4,2.35,3.8,1.94,1.85,1.67,1.51])
 def solve(moment,key):
    a=np.array([np.interp(moment,t,c) for c in f.T])
    raw,prox,_,coef=poses[key]
    dest=np.reshape(raw,(-1,2))
    guide=np.array(prox[:2])*.873+heel*.127
    def cost(d):
       b=a.copy();b[param]+=d*limits
       position=lead.predict(b)[0,15]+shift
       tips=visible(lead,b,coef)[0]
       return np.r_[d*.68,(position-guide)/.475,((tips-dest)/1.28).ravel()]
    return least_squares(cost,np.zeros(len(param)),max_nfev=18).x*limits
 g,w,s,c=[solve(*item) for item in keys]
 correction=np.stack([c,c,.65*c+.35*g,g,g,w,w,s,g,c,c,c])
 intervals=[0,.48,1.32,1.93,2.02,2.58,3.26,3.98,4.21,4.79,5.12,T]
 f[:,param]+=PchipInterpolator(intervals,correction,axis=0)(t)
 return f

def main():
 takes=load('poise-pass1')['poise']['takes'];maps=[];controls=[]
 for i in [3]:
    lead,after,g,meta=study(i)
    keys=performance(g)
    t,f=curve(keys,1)
    f=modifyShin(lead,f)
    _,b=curve(keys,2)
    f=refocus(lead,f,t)
    f[-1]=f[0];b[-1]=b[0]
    f,_=protect(double(i),f)
    full=np.stack([b,f])
    print(i,'heel range',np.ptp(lead.predict(f)[:,15],axis=0).round(2),'gaps',test_gap(lead,f).round(2))
    takes[i]=full.round(4).tolist();maps.append(meta);controls.append({k:a.round(4).tolist() for k,a in g.items()})
 save('poise-tracks',dict(poise=dict(duration=T,f=F,takes=takes)))
 print('pad means', [np.mean(a['padError']).round(2) for a in meta.values()])
if __name__=='__main__':main()
