from constraints import *
import warnings
from scipy.sparse import diags,eye,kron,block_diag,csr_matrix
from scipy.sparse.linalg import spsolve
from scipy.linalg import solve_banded
def regularizer(nv):
    L=[]
    def diff(i,j,s=.8):
        z=np.zeros(nv);z[i]=s;z[j]=-s;L.append(z)
    for i in range(1,4):
        diff(15+i,16+i,.72)
        diff(20+i,21+i,.66)
        diff(10+i,11+i,.35)
    for i in range(5):
        z=np.zeros(nv);z[15+i]=.55;z[20+i]=.55;L.append(z)
    L=np.array(L)
    return (L.T @ L)+np.eye(nv)
def fit(i,row,diagnostic=True):
    begin=perf_counter()
    model=CameraRig(i,row);f,p,wt,cam,ref,w0=targets(i,row,model)
    seed,sigma,limits=prior(i,row,f)
    n,d=seed.shape
    focus=np.clip(wt,0,1)
    tol=1.9 if i==0 and not row else 1.3 if i==3 and not row else .99
    scale=focus/tol
    scale[:,5:]*=.74
    if i==0 and not row:
        scale[f<56,0]*=1.72
        limits[10:15]=[17.,9.,7.,9.,13.]
        sigma[10:12]*=1.32
        scale[(f>=16)&(f<=40),1:5]*=.68
        scale[(f>=13)&(f<=22),3:5]*=1.29
        scale[(f>=35)&(f<=38),3:5]*=1.33
        limits[15]=49
    if i==3 and not row:
        sigma[2]=10
        limits[2]=69
        # heel edge and lower ankle move together under the strap
        scale[:,8:10]*=1.66
        scale[(f>=211)&(f<=223),8]*=1.54
    x=seed.copy();R=regularizer(d)
    init=model.forward(x)
    delta=np.sum((p[:,:5]-init[:,:5])*focus[:,:5,None],axis=1)/np.maximum(1e-4,focus[:,:5].sum(1,keepdims=True))
    zmodel=-model.plate3D[:,2].mean()/model.f
    x[:,0:2]+=zmodel*delta*np.array([1,-1])
    if i==0 and row==0:
        # For this turn the heel is off-frame. Keep unobserved depth in a
        # modest range and avoid changing the size of the mesh to fit it.
        seed[:,:2]=np.clip(x[:,:2],-148,148)*.73
    if i==3 and not row:
        seed[:,0]=x[:,0]*.53
        seed[:,1]=x[:,1]*.23
    lower,upper=-limits.copy(),limits.copy()
    if i==0 and not row:
        lower[25]=-12
    # Trust the measured cue at unambiguous instants, but prefer plausible
    # acceleration through an occlusion to instant optical-flow corrections.
    regAlpha=np.array([.28,.28,.37,.58,.56,.67,.63,.49,.51,.51]+[1.24]*5+[.94]*5+[1.18]*5+[.26])
    if d==27:regAlpha=np.r_[regAlpha,.42]
    if i==3 and not row:regAlpha*=.68
    if i==1:regAlpha*=2.5
    if i==0 and not row:regAlpha[:3]*=.4
    D=diags([np.ones(n-2),-2*np.ones(n-2),np.ones(n-2)],[0,1,2],shape=(n-2,n),format='csr')
    v=diags([-np.ones(n-1),np.ones(n-1)],[0,1],shape=(n-1,n),format='csr')
    P=kron(D.T@D*7.1+v.T@v*.32,diags(regAlpha),format='csr')
    ts=np.arange(n*d).reshape(n,d)
    ids=np.repeat(ts, d, axis=1).ravel()
    tid=np.tile(ts,(1,d)).ravel()
    out=0
    predict=soft_cost(i,row,model,f,cam)
    K=p.shape[1]
    E=predict(x).shape[1]-K
    target=np.pad(p,((0,0),(0,E),(0,0)))
    scale=np.pad(scale,((0,0),(0,E)),constant_values=1)
    for idx in range(11):
        val=predict(x)
        residual=target-val
        s=np.sqrt(np.sum(residual**2,axis=-1))
        huber=np.minimum(1.,(33 if idx<=1 else 16 if idx<=4 else 7)/np.maximum(s,.001))
        huber[:,K:]=1
        weight=(huber*scale**2).reshape(n,-1)
        band=np.repeat(weight,2,axis=-1)
        J=np.empty((n,val.shape[1]*2,d))
        for k in range(d):
            dx=.001*sigma[k]
            probe=x.copy();probe[:,k]+=dx
            J[:,:,k]=((predict(probe)-val)/.001).reshape(n,-1)
        u=(x-seed)/sigma
        JT=J.transpose(0,2,1)*band[:,None,:]
        curve=np.array([.91,.53,.26,.14,.08,.054,.03,.02,.015,.01,.007])[idx]
        Q=JT@J+R[None]+curve*np.eye(d)
        # Solve all frames at once. A block five-diagonal normal matrix
        # penalizes high acceleration without losing the original timing.
        H=csr_matrix((Q.ravel(),(ids,tid)),shape=(n*d,n*d))+P
        b=(batch(JT,residual.reshape(n,-1))-u@R).ravel()-P@u.ravel()
        step=spsolve(H,b,permc_spec='NATURAL').reshape(n,d)
        snap=step*sigma
        cap=np.array([23,23,14,10,10,8,7,7,6,6]+[5]*5+[9]*5+[8]*5+[5])
        if d==27:cap=np.r_[cap,6]
        fraction=np.maximum(1.,np.max(abs(snap/cap),axis=1))
        x=np.clip(x+snap/fraction[:,None],lower,upper)
        if not np.all(np.isfinite(x)):raise ValueError('non finite')
        out=idx
        if idx>=6 and np.max(abs(step))<.002:break
    # Preserve fast two-frame lifts. Suppress only changes above the motion band.
    smooth=.55 if i==3 and row==0 else .73 if i==0 else .90 if i in [2,4] else 1.36
    x=gaussian_filter1d(x,smooth,axis=0,mode='nearest')
    if i==0 and row==0:
        x[f>62,25]*=.67
    val=model.forward(x)
    err=np.linalg.norm(p[:,:5]-val[:,:5],axis=-1)
    accepted=wt[:,:5]>.5
    y=model.forward(x,True)
    positions,trans,rf,rb,ball,root=y
    # Compare source and model in the registered frame, including the
    # original handheld lens displacement for the split-screen view.
    renderPos=np.einsum('nij,nkj->nki',cam,np.concatenate([val,np.ones((*val.shape[:2],1))],axis=-1))[:,:,:2]
    points=positions[:,:5]
    tipSep=np.linalg.norm(np.diff(points,axis=1),axis=2)
    np.savez(f'solve{i}-{row}.npz',values=x,frames=f,pred=renderPos,ref=ref,weight=w0,confidence=wt,src=p,cam=cam,pts=points,root=root,ankle=trans,ball=ball,err=err,spin=model.spinAxis)
    if diagnostic:print(i,row,'frames',n,'median,p90,max',np.round(np.percentile(err[accepted],[50,90,100]),2),'mm sep',round(float(tipSep.min()),1),'angle max',np.max(np.abs(x[:,3:10]),axis=0).round(1),'max errors',f[np.argsort((err*accepted).max(1))[-4:]],'s',round(perf_counter()-begin,2),flush=True)
    return x
if __name__=='__main__':
 for num in sys.argv[1:]:
    if '-' in num:
        i,s=[int(j) for j in num.split('-')]
        fit(i,s)
    else:
        for s in [0,1]:fit(int(num),s)
