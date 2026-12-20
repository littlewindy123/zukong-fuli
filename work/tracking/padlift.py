from kinetics import *
from scipy.ndimage import maximum_filter1d
def padlift(m,q,tag):
    i=m.i;row=m.row
    if i==0 or i==2 and row:return q
    samples=load(f'{tag}{i}-contact')
    points=q['pts'][:,:5]
    anchor=points.mean(axis=1)
    normal=np.array(load('../photos-final')[2]['mirror']['normal']) if i==2 else np.linalg.inv(m.view)[1,:3]
    dist=np.array([pair[row][int(i==2)] for pair in samples])
    # Bring the skin envelope just outside a solid support. A small upward
    # move on the ray through the toe cluster preserves the image fit.
    lift=np.maximum(0,.035-dist)
    lift=np.maximum(lift,gaussian_filter1d(maximum_filter1d(lift,3),.87))
    eye=-anchor/np.linalg.norm(anchor,axis=1)[:,None]
    ray=eye@normal
    if np.any(ray<.105):raise ValueError('invalid contact ray')
    correction=eye*(lift/ray)[:,None]
    values=q['values'].copy()
    values[:,:3]+=correction
    pred=m.forward(values)
    pxy=np.einsum('nij,nkj->nki',q['cam'],np.concatenate([pred,np.ones((*pred.shape[:2],1))],axis=-1))[:,:,:2]
    print('skin',i,row,'lift mm',np.round([lift.min(),lift.mean(),lift.max()],3),'max shift px',np.round(abs(pxy[:,:5]-q['pred'][:,:5]).max(),3))
    return dict(values=values,frames=q['frames'],spin=q['spin'],pred=pxy,confidence=q['confidence'],ref=q['ref'],cam=q['cam'])
