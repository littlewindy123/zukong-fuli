from alcove import *
from neighbors import *
from scipy.interpolate import interp1d
from math import ceil
import sys

def check():
 a=load('poise-tracks')
 marks=[]
 for i in range(5):
    m=double(i)
    path=np.array(a['poise']['takes'][i][1])
    if 'install' in sys.argv:
       fixed=np.load('poise-corrected-%d.npy'%i).round(4)
       assert path.shape==fixed.shape and np.max(np.abs(path[:,:10]-fixed[:,:10]))<.00021
       assert np.allclose(fixed[0],fixed[-1])
       path=fixed
       a['poise']['takes'][i][1]=fixed.tolist()
    t=np.linspace(0,T,len(path))
    fn=interp1d(t,path,axis=0)
    step=round(T*60)
    samples=fn(np.arange(step)*T/step)
    d,n,_=evaluate(m,samples)
    full=patches(m,True)
    # Validate every point, no convex reduction or blurring, with the same normals.
    B=m.world_mesh(samples,full[0])
    d1=[]
    ix=[]
    for k in range(4):
       A,B=B,m.world_mesh(samples,full[k+1])
       D=dot(B,n[:,k,None]).min(1)-dot(A,n[:,k,None]).max(1)
       d1.append(np.min(D))
       ix.append(int(np.argmin(D)))
    errors=[]
    for time,key in zip([1.93,2.58,3.98,4.79],poses):
       pt=visible(m,fn(time),poses[key][3])[0]
       errors.append(np.linalg.norm(pt-np.asarray(poses[key][0]).reshape(-1,2),axis=-1))
    errors=np.asarray(errors)
    heel=m.predict(samples)[:,15]+shift
    print(i,'min seam',np.round(d1,3),'frames',ix,'projection mean,max',round(errors.mean(),2),round(errors.max(),2),'heel range',np.ptp(heel,axis=0).round(1),flush=True)
    marks.append(dict(profile=i,frames=step,minGaps=np.round(d1,4).tolist(),at=ix,errors=errors.round(3).tolist(),heelRange=np.ptp(heel,axis=0).round(3).tolist()))
    assert min(d1)>0.03
 save('poise-metrics',marks)
 if 'install' in sys.argv:save('poise-tracks',a)
if __name__=='__main__':check()
