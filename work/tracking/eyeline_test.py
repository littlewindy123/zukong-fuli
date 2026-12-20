from eyeline import *
def newpath(T,off=30,lower=-47,roll=-2,yaw=2,behind=19,delay=0.):
  Q=T.copy()
  H=Q.shape[1]
  t=np.linspace(0,8.26,H)
  # Smooth restriction on the inclination of the calf, without shifting the toes.
  for q in Q[0]:
     d=q[3]-lower
     blend=.5*(d+np.sqrt(d*d+3.5**2))
     f=blend/(-20.7-lower)
     q[:]=modify(q,[q[3]-blend,q[4]+yaw*f,q[5]+roll*f])
  sl=pulse(t,3.045,3.57,5.71,6.19)
  pass1=pulse(t,3.68+delay,4.018+delay,4.555-delay,4.887-delay)
  ext=pulse(t,3.81+delay,4.237+delay,4.39-delay,4.75-delay)
  tr=pulse(t,2.94,3.53,5.84,6.32)
  # A step toward the left must clear the other ankle before the crossover.
  Q[1,:,0]-=off*sl*(1.-.92*ext)
  Q[1,:,2]+=behind*pass1
  for q,k,s in zip(Q[1],tr,sl*(1.-.92*ext)):
     q[4]-=off*.353*s
     q[:]=modify(q,[q[3]-13.45*k,q[4]-3.83*k,q[5]-4.25*k],0)
  return Q
def measures(m,n,Q,h=410):
   ids=np.r_[np.where(m.positions[:,1]<135)[0][::20],np.where((m.positions[:,1]>=135)&(m.positions[:,1]<h))[0]]
   X,Y=[position(u,v,ids) for u,v in zip([m,n],Q)]
   sep=np.array([separation(a,b,35.) for a,b in zip(X,Y)])
   above=m.positions[ids,1]>150
   D=-((X[:,above]-room0.eye)@room0.rot)[:,:,2]
   V=room0.project(X[:,above])
   x,y=V.transpose(2,0,1)
   zone=np.where((np.abs(x-249)<260)&(D>0),y,1000.).min(1)
   return sep,zone
if __name__=='__main__':
   m,n=[EnPointe(1,k,room0) for k in [1,0]]
   q=np.asarray(load('mirror-tracks')['velvet']['takes'][1])
   for off in [24,41,57]:
    for yaw,roll in [(0,-6),(3,-5),(3,-1)]:
       Q=newpath(q,off,-48,roll,yaw,67)
       s,zone=measures(m,n,Q[:,76:185:3],455)
       print(off,yaw,roll,s.round().astype(int).tolist(),'min',s.min().round(1),s.argmin()*3+76,zone.min().round(1),Q[0,:,6:9].max(0).round(1),flush=True)
