"""Plantigrade controls. Project side-to-side motion onto smooth bounds
from adjacent distal skin patches. No scaling of the skeleton or nails.
"""
from neighbors import *
import time

def divergence(m,q,planes,ids,fields):
 # Derivative of active support-point distance in angles of each ray.
 # Dominant weights plus any influence from the other bones.
 N=len(q)
 v=np.unique(ids)
 addr=np.searchsorted(v,ids)
 def mapped(a):
    r=m.world_mesh(a,v)
    k=r[np.arange(N)[:,None,None],addr]
    return dot(k[:,:,1]-k[:,:,0],planes)
 base=mapped(q)
 h=.03
 jac=[]
 for j in fields:
    c=q.copy();c[:,j]+=h
    jac.append((mapped(c)-base)/h)
 return np.stack(jac,axis=2)
def correction(d,J,margin,weights,goal):
 # Weighted minimum-displacement correction for the linearized skin constraints
 # including the compensation of the previous projection.
 need=margin-d+np.sum(J*goal[:,None],axis=-1)
 weighted=J*weights[None,None,:]
 diag=np.sum(weighted*J,axis=-1)+1e-10
 delta=np.zeros_like(goal)
 lag=np.zeros_like(need)
 for _ in range(30):
    for j in range(4):
       step=(need[:,j]-np.sum(delta*J[:,j],axis=-1))/diag[:,j]
       step=np.maximum(-lag[:,j],step)
       delta+=weighted[:,j]*step[:,None]
       lag[:,j]+=step
 return delta
def protect(m,seq,verbose=False,clearance=.135,loop=True,rounds=4,interval=1.,budget=None):
 # Smooth even through the wrap point. Decrease the filter scale with
 # iterations so fast local corrections do not move the other poses.
 fields=np.arange(10,25)
 w=np.array([.84,.963,1.,1.35,1.7,.32,.33,.37,.41,.45,.22,.27,.28,.28,.28])**2
 if budget is not None:w*=np.asarray(budget)**2
 r=seq.copy()
 sample=patches(m)
 normals=None
 closed=np.allclose(seq[0],seq[-1])
 whole=len(seq)
 if loop and closed:r=r[:-1]
 n=len(r)
 origin=seq[:n];mode='wrap' if loop and closed else 'nearest'
 start=time.time()
 for it in range(rounds):
    d,normals,marks=evaluate(m,r,sample,normals,saveRows=True,tol=.001 if it==0 else .00062)
    if it==0:orig=d.copy()
    if verbose:print('project',it,'clearance',d.min(0).round(3),'active',(d<0).sum(0),round(time.time()-start,2),flush=True)
    if d.min()>=clearance-.04:break
    J=divergence(m,r,normals,marks,fields)
    delta=correction(d,J,clearance+.063,w,r[:,fields]-origin[:,fields])
    # All corrections have continuous derivatives at the approach to touch.
    # A local linear fit would allow fast jumps at sparse contact points.
    sigma=max(.55,[2.,1.32,1.,.8,.65,.56][min(it,5)]*interval)
    dx=gaussian_filter1d(delta,sigma,axis=0,mode=mode)
    if it>=1:dx=.73*dx+.27*(r[:,fields]-origin[:,fields])
    r[:,fields]=origin[:,fields]+dx
 if n!=whole:r=np.vstack([r,r[:1]])
 return r,orig

def summaries(m,r):
 d,n,marks=evaluate(m,r,saveRows=True)
 return d.min(0).round(4),np.sum(d<0,axis=0)
if __name__=='__main__':
 import sys
 x=load('poise-tracks')['poise']
 q=np.array(x['takes'])
 for i in map(int,sys.argv[1:] or [1,3]):
    m=double(i)
    a=q[i,1]
    b,d=protect(m,a,True)
    print(summaries(m,b))
    dx=b-a
    print('max delta',np.abs(dx).max(0)[10:25].round(1),'dv',np.abs(np.diff(dx,axis=0)).max().round(2))
    dr=np.linalg.norm(m.predict(b)[:,:5]-m.predict(a)[:,:5],axis=2)
    print('at',dr[[0,77,103,158,191]].round(2),'avg',dr.mean().round(2))
    np.save('poise-corrected-%d.npy'%i,b)
