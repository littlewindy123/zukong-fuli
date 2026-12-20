"""Find an unoccluded ray path between the front shin and the camera.
The toe and ankle trajectories stay unchanged. Counterrotate at the ankle."""
from mirror_legs import *

def modify(a,new,side=1):
    sign=np.diag([1.-2*side,1,1.])
    foot=fyxz(*a[3:6])@sign@fyxz(*a[6:9])@sign
    upper=fyxz(*np.asarray(new,float))
    updated=R.from_matrix(sign@upper.T@foot@sign).as_euler('YXZ',degrees=True)
    u=a.copy();u[3:6]=new;u[[7,6,8]]=updated
    return u
def aim(a,amt=-52,yaw=9,roll=5):
    c=max(0.,(-a[3]+amt)/(amt+20.7)) if a[3]>amt else 0.
    if c==0:return a
    return modify(a,[min(a[3],amt),a[4]+yaw*c,a[5]+roll*c])
def assess(A,dest):
   model=EnPointe(1,1,room0)
   second=EnPointe(1,0,room0)
   ids=np.r_[np.where(model.positions[:,1]<135)[0][::37],np.where((model.positions[:,1]>=135)&(model.positions[:,1]<400))[0]]
   cloud=position(model,A,ids)
   other=position(second,dest,ids)
   above=model.positions[ids,1]>150
   D=-((cloud[:,above]-room0.eye)@room0.rot)[:,:,2]
   V=room0.project(cloud[:,above])
   x,y=V.transpose(2,0,1)
   dist=np.linalg.norm(cloud-room0.eye,axis=2).min(1)
   zone=np.where((np.abs(x-249)<256)&(D>0),y,1000.).min(1)
   sep=np.array([separation(a,b,35.) for a,b in zip(cloud,other)])
   return np.column_stack([dist,zone,sep,A[:,6:9]])
if __name__=='__main__':
    q=np.array(load('mirror-tracks')['velvet']['takes'][1]);ids=[65,80,87,93,103,109,114,119,124,136,140,147,152,159,166,172,178,182]
    for p in [(-50,8,5),(-52,2,9),(-55,10,2),(-52,17,6),(-57,18,9)]:
       T=np.stack([aim(a,*p) for a in q[0,ids]])
       v=assess(T,q[1,ids]);print(p,'min',v.min(0).round(1),'max',v.max(0).round(1))
       if p==(-52,17,6):print(np.round(np.column_stack([ids,v]),1))
