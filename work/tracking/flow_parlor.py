"""Refine the small crossover. Use the shin silhouette and the floor state
as the reference for the depth and limits of a smoothed lift."""
from eyeline_test import *
from scipy.ndimage import gaussian_filter1d
def polish(Q,m,n,duration,sigma=2.57):
   first,rear=Q.copy()
   times=np.linspace(0,duration,len(rear))
   hide=pulse(times,3.77,4.15,4.48,4.87)
   t0=round(4.28*30)
   front=m.zones(first[t0])
   # The back row passes behind the nearer ankle briefly.
   X=position(m,first[t0:t0+1],np.where(m.positions[:,1]<420)[0])[0]
   V=room0.mirror(X)
   x,y=V.T
   centre=np.mean([np.mean(np.quantile(x[np.abs(y-y0)<6.],[.015,.985])) for y0 in [17.,24.,36.]])
   p=room0.mirror(n.zones(rear[t0]))[0,:5]
   w=centre+.7-(p[:,0].max()+p[:,0].min())*.5
   rear[:,0]+=np.clip(w*1.43,-51.,21.)*hide
   before=rear.copy()
   sm=pulse(times,3.055,3.679,4.89,5.62)
   shift=gaussian_filter1d(rear,sigma,axis=0,mode='nearest')-rear
   rear[:,[0,2,4]]+=shift[:,[0,2,4]]*sm[:,None]
   for v in [1,3,5,6,7,8,9]:
     rear[:,v]+=shift[:,v]*sm*.6
   return np.stack([first,rear])
def check(Q,m,n):
   t0=round(4.28*30)
   w=Q[1]
   sep,zone=measures(m,n,Q[:,75:185],500)
   speed=np.linalg.norm(np.diff(w[:,:3],axis=0),axis=1)*30
   v=room0.mirror(n.zones(w))[:,:5]
   motion=np.max(np.linalg.norm(np.diff(v,axis=0),axis=2))
   d=np.linalg.norm(np.diff(w[:,:3],axis=0,n=2),axis=1)*900
   return np.round([sep.min(),zone.min(),speed.max(),motion,d.max(),v[t0,:,0].min(),v[t0,:,0].max()],1)
if __name__=='__main__':
 data=load('mirror-tracks')['velvet']
 for i in range(5):
    Q=np.array(data['takes'][i]);m,n=[EnPointe(i,k,room0) for k in [1,0]]
    print(i,'before',check(Q,m,n),'after',check(polish(Q,m,n,8.26,3.44),m,n),flush=True)
