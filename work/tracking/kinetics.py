from anchors import *
from scipy.spatial.transform import Rotation as Rot
from scipy.ndimage import gaussian_filter1d,median_filter
from time import perf_counter
# Vectors in millimetres, optical -Z. All angles in degrees in the exported library.
def mat(a):return np.asarray(a,dtype=float).reshape(-1,4,4).transpose(0,2,1)
def transform(M,pt):return (M@np.r_[pt,1])[:3]
def fyxz(a,b,c):
    # local axis X, Y, Z with YXZ intrinsic order
    ca,sa=np.cos(np.deg2rad(a)),np.sin(np.deg2rad(a))
    cb,sb=np.cos(np.deg2rad(b)),np.sin(np.deg2rad(b))
    cc,sc=np.cos(np.deg2rad(c)),np.sin(np.deg2rad(c))
    return np.stack([cb*cc+sa*sb*sc,sa*sb*cc-cb*sc,ca*sb,ca*sc,ca*cc,-sa,sb*-cc+sa*cb*sc,sb*sc+sa*cb*cc,ca*cb],axis=-1).reshape((*a.shape,3,3))
def rx(a):
    c=np.cos(np.deg2rad(a));s=np.sin(np.deg2rad(a))
    z=np.zeros_like(a);o=np.ones_like(a)
    return np.stack([o,z,z,z,c,-s,z,s,c],axis=-1).reshape((*a.shape,3,3))
def zyx(a,b,c):
    a,b,c=np.broadcast_arrays(a,b,c)
    ca,sa=np.cos(a),np.sin(a)
    cb,sb=np.cos(b),np.sin(b)
    cc,sc=np.cos(c),np.sin(c)
    return np.stack([cb*cc,sa*sb*cc-ca*sc,ca*sb*cc+sa*sc,cb*sc,sa*sb*sc+ca*cc,ca*sb*sc-sa*cc,-sb,sa*cb,ca*cb],axis=-1).reshape((*c.shape,3,3))
def batch(M,p):return np.einsum('...ij,...j->...i',M,p)
def rot_axis(angle,axis):
    s=np.sin(np.deg2rad(angle))[:,None,None];c=np.cos(np.deg2rad(angle))[:,None,None]
    a,b,d=axis
    return c*np.eye(3)+s*np.array([[0,-d,b],[d,0,-a],[-b,a,0]])+(1-c)*np.outer(axis,axis)
def getrot(M):
    return Rot.from_matrix(M[:3,:3]).as_euler('xyz')
class CameraRig:
 def __init__(self,i,row):
    g=load('rig'+str(i))
    self.camera=np.array([g['w']/2,g['h']/2])
    self.f=g['F'];p=g['profiles'][row]
    self.t=np.array(p['tibia']);self.ball=np.array(p['ball'])
    self.rest=p['rest'];self.side=p['side'];self.i=i
    self.view=mat(g['view'])[0]
    self.root=mat(p['root'])[0]
    self.pivot=transform(self.root,self.t)
    self.origSkin=mat(p['skin'])
    self.orientation=self.root[:3,:3]
    self.spinAxis=self.orientation@self.origSkin[2,:3,2]
    self.spinAxis/=np.linalg.norm(self.spinAxis)
    self.row=row
    self.ray=np.zeros((5,3));self.tip=np.zeros((5,3))
    self.midpt=np.zeros((5,3));self.endpt=np.zeros((5,3));self.plates=np.array(p['anchors'])
    self.axis=np.zeros((5,3,3));self.endaxis=np.zeros((5,3,3))
    for n in range(5):
      for j in [3+2*n,4+2*n]:
        b=mat(p['joints'][j])[0]
        parent=2 if j%2 else j-1
        q=np.linalg.inv(b)@np.linalg.inv(self.origSkin[parent])@self.origSkin[j]@b
        (self.ray if j%2 else self.tip)[n]=getrot(q)
        (self.midpt if j%2 else self.endpt)[n]=b[:3,3]
        (self.axis if j%2 else self.endaxis)[n]=b[:3,:3]/np.linalg.norm(b[:3,0])
    self.invA=np.linalg.inv(self.axis);self.invE=np.linalg.inv(self.endaxis)
    self.P=np.array(p['probes'])
    aux=np.array(takes[i]['marks'][row][5:])
    self.extra=[]
    self.ix=[]
    for j,xy in enumerate(aux):
        # Nearest visible skinned points, selected from the front half of
        # the surface rather than the hidden heel wall.
        dist=np.linalg.norm(self.P[:,:2]-xy,axis=1)
        ids=np.argsort(dist)[:8]
        score=dist[ids]-.31*self.P[ids,2]
        idx=ids[score.argmin()]
        pt=self.P[idx,3:6]
        branch=0 if pt[1]>89 else (2 if pt[2]>41 else 1)
        if i==3 and row==0 and j in (7,8): branch=0
        if i==0 and j==0:branch=3
        if i==0 and j==1 and row==0:branch=4
        jx=branch if branch<=2 else 3+(branch-3)*2
        local=transform(np.linalg.inv(self.origSkin[jx]),pt)
        self.extra.append(local);self.ix.append(branch)
    self.extra=np.array(self.extra);self.ix=np.array(self.ix)
    self.offset=(self.endpt-self.midpt)
    self.rel=self.plates-self.endpt
    self.normals=np.array([0.,1.,0.])
    self.default=self.forward(np.zeros((1,26)))[0]
    self.plate3D=np.array([transform(self.root,transform(self.origSkin[4+2*j],self.plates[j])) for j in range(5)])
    self.preroll=np.array([self.rest.get(k,0) for k in ['flex','twist','bank','ballPitch']])
    baseError=np.abs(self.default[:5]-self.image(self.plate3D)).max()
    if baseError>.001:raise ValueError((i,row,baseError,self.default[:5],self.image(self.plate3D)))
 def image(self,p):
    return self.camera + p[...,:2]*np.array([-self.f,self.f])/p[...,2:3]
 def forward(self,x,full=False):
    root=fyxz(x[:,9],x[:,8],x[:,7])@rot_axis(x[:,25],self.spinAxis)@self.orientation
    trans=x[:,:3]+self.pivot
    base=self.rest
    foot=fyxz(x[:,3]+base['flex'],x[:,4]+base['twist'],x[:,5]+base['bank'])
    ball=rx(x[:,6]+base['ballPitch'])
    rf=root@foot
    rb=rf@ball
    vBall=trans+batch(rf,self.ball-self.t)
    r=self.ray;t=self.tip
    ar=r[:,0] if x.shape[1]<27 else r[:,0]+np.deg2rad(x[:,26:27])*[1,0,0,0,0]
    first=self.axis@zyx(ar,r[:,1]+np.deg2rad(x[:,10:15]),r[:,2]+np.deg2rad(x[:,15:20]))@self.invA
    second=self.endaxis@zyx(t[:,0],t[:,1],t[:,2]-np.deg2rad(x[:,20:25]))@self.invE
    entry=self.midpt-self.ball+batch(first,self.offset+batch(second,self.rel))
    nailPos=batch(rb[:,None],entry)+vBall[:,None]
    if self.i in (0,2) and not self.row:
        self.normalZ=(rb[:,None]@first@second)[:,:,:,1]
        self.normalZ=self.normalZ[:,:,2]/np.linalg.norm(self.normalZ,axis=2)
    ex=self.extra
    extra=np.empty((len(x),len(ex),3))
    for k in np.unique(self.ix):
        dst=self.ix==k
        loc=ex[dst]
        if k==0:extra[:,dst]=trans[:,None]+batch(root[:,None],loc-self.t)
        elif k==1:extra[:,dst]=trans[:,None]+batch(rf[:,None],loc-self.t)
        else:
            if k>=3:
                m=k-3
                loc=self.midpt[m]+batch(first[:,m,None],loc-self.midpt[m])
            extra[:,dst]=vBall[:,None]+batch(rb[:,None],loc-self.ball)
    result=np.concatenate([nailPos,extra],axis=1)
    if full:return result,trans,rf,rb,vBall,root
    return self.image(result)
def targets(i,row,model):
    f,data,w,cam,cut,src=observations(i)
    ix=slice(None,cut) if row==0 else slice(cut,None)
    p=data[:,ix,:].copy();wt=w[:,ix].copy()
    pin=takes[i]['pin']-f[0]
    # The extra reference positions are only velocities; toe measurements
    # set the absolute positions in the source-camera coordinate system.
    p[:,5:]+=model.default[5:]-p[pin,5:]
    w0=wt.copy()
    if i==0:
        if row:
            wt[f<58,6:]=.035
            wt[:,9]=.05
        else:
            wt[:,5]=.32
            wt[f<50,5]=.17
            wt[f<55,6:]=.008
    if i==3 and not row:
        wt[:,10:12]*=.61
        wt[:,12:14]*=.8
        wt[:,5:8]*=.69
        wt[:,14]*=.36
    wt[:,5:]*=.64
    for j in range(5):
        if wt[:,j].max()<.09:
            wt[:,j]*=.01
    return f,p,wt,cam,src[:,ix,:],w0
def prior(i,row,f):
    x=np.zeros((len(f),26))
    limits=np.array([95,108,100,25,22,17,21,29,20,20]+[9,5,5,7,12]+[31,28,25,24,21]+[16,22,22,22,20]+[6.],float)
    sigma=np.array([15,16,14,4.1,3.8,3.7,3.9,3.7,2.8,2.7]+[2.6,1.7,1.5,2,2.9]+[5.3,4.1,3.7,3.5,3.3]+[5.6,5.9,6,6,6]+[.016])
    if i==0:
        sigma[:10]=[32,34,24,6,5,5.2,4.1,6.,5,4]
        sigma[10:15]*=1.65
        sigma[15:25]*=1.45
        if not row:
            # Long-axis turn of the entire leg for the brief inversion.
            # It is not an axial twist of the ankle joint.
            x[:,25]=interpolate({0:23,8:26,12:38,16:55,20:62,24:65,30:65,33:64,37:60,40:47,44:33,51:19,58:0},f)
            x[:,3]=interpolate({0:5,9:3,16:-3,23:-7,30:-8,36:-5,43:3,49:4,57:-1,63:0},f)
            x[:,7]=interpolate({0:-4,10:-4,17:-10,22:-10,30:-7,35:-8,41:-6,50:-3,60:0},f)
            x[:,10:15]=interpolate({0:.63,8:.74,15:.53,21:.96,26:.58,31:.39,37:.63,43:.25,51:.44,59:0},f)[:,None]*np.array([-9,-3,1,5,11])[None]
            x[:,15:20]=interpolate({0:-.74,7:-.63,13:-.4,20:-.1,24:.5,28:.68,33:.4,39:-.67,42:-.8,47:-.6,55:-.19,59:0},f)[:,None]*np.array([9,11,11,9,8])[None]
            x[:,20:25]=interpolate({0:.9,7:.81,14:.27,22:.15,31:.08,37:.35,42:.72,49:.61,55:.1,63:0},f)[:,None]*np.array([9,13,12,11,10])[None]
            between=interpolate({0:0,10:0,14:.12,17:.35,20:.78,24:.94,30:1,34:.99,37:.57,40:.06,42:0},f)[:,None]
            x[:,15:20]+=between*[32,-33,-28,-21,-14]
            x[:,20:25]+=between*[1,11,9,7,6]
            x[:,10:15]+=between*[-6,5,4,2,0]
            limits[15:20]=[48,44,39,34,31]
            sigma[25]=2.2
            limits[:3]=[198,221,163];limits[25]=143
    if i==1:
        sigma[:10]=[5,4,5,2,2.2,1.83,1.8,1.8,1.4,1.4]
    if i==2:
        if not row:
            # The virtual reflection separates from the real toes when the
            # distal phalanges rise, providing a qualitative depth cue.
            power=interpolate({0:-.4,12:0,23:.03,32:0,48:-.17,65:0,84:.16,99:.32,119:.42,130:.16,137:-.74,143:-.69,153:.68,163:1,172:.81,181:-.64,185:-.67,193:.64,201:.98,210:-.64,214:-.76,226:-.54,235:.69,241:.84},f)
            x[:,15:20]=-power[:,None]*np.array([13.2,7.2,5.6,3.8,2.9])
            x[:,20:25]=np.maximum(0,power)[:,None]*np.array([4.7,7.9,8.2,7.6,6.7])
            sigma[15:25]*=.68
            sigma[3:10]*=.85
        else:sigma*=.59
    if i==3:
        if not row:
            sigma[:10]=[28,18,18,7.1,6,4.3,6.7,3,3,3.9]
            roll=interpolate({105:0,110:.08,119:0,125:0,129:.15,132:0,146:0,150:.1,153:.1,160:0,162:.27,165:.77,168:1,170:.69,172:.04,176:0,224:0,226:.05,228:.36,230:.72,231:.72,233:.19,235:0},f)
            heel=interpolate({105:0,124:0,129:.38,134:0,146:0,149:.81,151:1,153:.69,156:0,193:0,196:.19,201:1,204:.79,207:0,214:0,218:.87,220:.89,223:0,235:0,238:.65},f)
            x[:,3]=-10*roll+7*heel
            x[:,6]=-4.3*roll-5.1*heel
            x[:,15:20]=roll[:,None]*np.array([-1,6,7,9,9])+heel[:,None]*np.array([2,2,2,2,2])
            x[:,20:25]=roll[:,None]*np.array([7.,6.,6.,5.,6.])
            sigma[15:20]*=1.48
        else:sigma*=.69
    if i==4:
        if row:
            up=interpolate({0:0,5:-.3,13:-.45,30:-.3,44:-.46,50:.01,56:1,60:1,62:.89,67:.24},f)
            x[:,15:20]=up[:,None]*np.array([14.,5,3,2,1])
            x[:,20:25]=up[:,None]*np.array([-4.,2,1,1,2])
            sigma[15]=7
            sigma[12:15]*=.35;sigma[17:20]*=.4
        else:sigma*=.57
    if i==0 and not row:
        axial=interpolate({0:1,8:2,12:9,16:18,21:23,26:23,32:21,36:23,39:14,42:7,49:2,57:0},f)
        x=np.c_[x,axial];sigma=np.r_[sigma,4.6];limits=np.r_[limits,26]
    return x,sigma,limits
if __name__=='__main__':
 for i in range(5):
    for r in (0,1):
        m=CameraRig(i,r);print(i,r,np.round(m.default[0],3),np.round(m.spinAxis,3),m.ix)
