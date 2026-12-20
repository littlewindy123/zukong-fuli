"""Hand-registration of one oblique close view to each fitted double.
Only kinematics. Focal length and out-of-view shank motions are estimates.
"""
from solekin import *
from scipy.interpolate import PchipInterpolator, CubicHermiteSpline
from scipy.spatial import cKDTree
F=363.
T=5.36145
shift=np.array([31.5,0.])
def edit(q,*args):
 a=q.copy()
 for j,v in args:a[j]+=v
 return a

def seed(x,y,z,rx,ry,rz,fx,fy,fz,p,fan,curl,lift):
 q=form(x,y,z,rx,ry,rz,fx,fy,fz,p,fan,curl,lift)
 q[15]+=3.21;q[19]-=3.7;q[24]+=4.7
 return q

# A point means the visual centre of a pad. In a curl the visible portion
# of a digit moves towards its distal end. The underlying joints are fixed.
poses={
'gentle':([255,139,296,153,304,190,306,220,293,265],[218,354,218,194,272,232,228,218],seed(189,280,434,-49,17,-25,-4,3,9,0,.52,.14,.41),.29),
'wide':([275,144,320,160,335,198,334,231,304,270],[216,349,226,194,283,234,227,218],seed(191,283,416,-48,22,-26,-6,0,7,-4,1.25,.05,.68),.29),
'fall':([260,139,307,152,321,189,322,219,298,264],[217,354,217,194,277,233,230,218],seed(189,283,425,-49,21,-26,-5,0,9,-3,1.09,.04,.54),.29),
'clasp':([247,177,282,196,294,224,302,250,302,278],[217,352,226,204,277,242,221,219],seed(190,282,427,-49,18,-26,-6,1,7,5,.07,.94,.02),.65)
}
def visible(m,a,v):
 p=m.predict(a,True)[0]
 return m.view(p[:,:5]*(1-v)+p[:,5:10]*v)+shift

def weighted(model,fun,x,scale,bounds,n=64):
 lo,hi=np.array(bounds)
 base=np.clip(np.asarray(x,float),lo+.25,hi-.25)
 scale=np.asarray(scale)
 def cost(u):return fun(base+np.atleast_2d(u)*scale,np.atleast_2d(u))
 def deriv(u):
    eps=.00016
    return ((cost(u+np.eye(len(base))*eps)-cost(u))/eps).T
 res=least_squares(lambda u:cost(u)[0],np.zeros_like(base),jac=deriv,bounds=((lo-base)/scale,(hi-base)/scale),ftol=1e-8,max_nfev=n)
 return base+res.x*scale

def fit(m,key,previous=None,profile=3):
 dst,prox,q,f=poses[key]
 xy=np.array(dst,float).reshape(5,2)
 guides=np.array(prox,float).reshape(4,2)
 q=q.copy();q[2]*=m.length/231*m.f/410.
 if previous is not None:
    q[:6]=previous[:6]
    q[6:9]=previous[6:9]+np.array([0.,-2 if key=='wide' else .51,0.])
 scale=[19,21,37,9.4,10,10.,10.,9,7,8] if previous is None else [5.8,4.,6.6,2.8,3.1,3.3,7.,8.,7.,7.3]
 scale+=[5.3,3.5,3.6,5.4,6.4,6.3,7.8,7.9,7.,6.5,5.,6.6,7.,7.,7.,4.8,2.9,2.8,2.7,4.2]
 lo=[119.,210.,325.,-75.,-9.,-56.,-26.,-19.,-16.,-14.,-17.,-9.,-7.,-6.,-6.]+[-27.,-31.,-30.,-29.,-28.]+[-8,-9,-8,-8,-7]+[-11,-7,-6,-7,-9]
 hi=[263.,344.,560.,-16.,46.,8.,27.,19.,15.,21.,5.,6.,7.,14.,30.]+[26.,32.,30.,29.,26.]+[19.,37.,39.,39.,35.]+[11,7,6,7,10]
 marks=np.array([15,16,17,20])
 weight=np.array([1.31,13.3,13.3,14.])[:,None]
 nails=np.array([v[0][0][5:] for v in load('coat'+str(profile))])
 def cost(a,u):
    result=m.predict(a,True)
    world=result[0]
    uv=m.view(world)+shift
    obs=m.view(world[:,:5]*(1-f)+world[:,5:10]*f)+shift
    fit=(obs-xy)/np.array([2.52,2.68,2.67,2.52,1.92])[:,None]
    limb=(uv[:,marks]-guides)/weight
    span=np.linalg.norm(np.diff(world[:,:5],axis=1),axis=-1)
    distal=np.linalg.norm(np.diff(world[:,5:10],axis=1),axis=-1)
    safe=np.minimum(0,span-[21.9,15.2,13.3,12.5])*1.16
    end=np.minimum(0,distal-[21.,15.2,13.,11.7])*.54
    dirs=-world[:,10:15]/np.linalg.norm(world[:,10:15],axis=2,keepdims=True)
    normal=np.einsum('btij,tj->bti',result[-1],nails)
    facing=np.sum(normal*dirs,axis=2)
    profile=([-.51,-.388,-.38,-.369,-.35] if key=='clasp' else [-.78,-.76,-.66,-.58,-.44])
    nailLoss=np.maximum(0,facing-profile)*np.array([5.,8.1,8.5,10.3,15.6])
    # Use the rear portion of the metatarsal pads and the visible folded
    # skin to distinguish ankle roll from an implausible pinky rotation.
    long=world[:,16:18]+np.einsum('bij,j->bi',result[4],np.array([0.,-2.,12.]))[:,None]
    limb[:,1:3]=(m.view(long)+shift-guides[1:3])/np.array([10.5,10.8])[:,None]
    # Limit the in-plane angular differences between adjacent digits.
    # Avoid pointing the little toe down while the others extend.
    smoothEdge=np.minimum(0,a[:,19]-.19*a[:,18]-(-11.6 if key=='clasp' else -5.5))*.35
    littleF=np.maximum(0,a[:,24]-(7.5 if key=='clasp' else .4))*.34
    return np.column_stack((u,smoothEdge,littleF,fit.reshape(len(a),-1),limb.reshape(len(a),-1),safe,end,nailLoss,
       .22*np.diff(u[:,16:20],axis=1),.29*np.diff(u[:,21:25],axis=1)))
 lo[2]*=m.f/410.;hi[2]*=m.f/410.
 return weighted(m,cost,q,scale,[lo,hi])

def rear(m):
 q=form(62,405,591*F/410.,17,-62,54,41,1,-4,0,.16,.14,.04)
 guides=np.array([[138.,435],[113,495],[118,514],[91,406],[32,361]],float)
 def cost(a,u):
    p=m.predict(a)[:,[15,16,17,19,20]]+shift
    return np.column_stack([u,((p-guides)/np.array([3.4,10.,13.,4.,5.])[:,None]).reshape(len(a),-1)])
 return weighted(m,cost,q,[12.,13.,55.,19.,19.,13.,12.,9.,10.,5.]+[2.5]*20,[[25.,370.,506.*F/410.,-55.,-115.,19.,-1.,-20.,-20.,-16.]+[-38.]*20,[94.,438.,791.,60.,-15.,96.,54.,21.,21.,17.]+[34.]*20])
def study(i,verbose=False):
 near=Palm(i,1,F);far=Palm(i,0,F)
 poses0={};meta={}
 for key in poses:
    f=fit(near,key,poses0.get('gentle'),i)
    points=visible(near,f,poses[key][3])[0]
    residual=np.linalg.norm(points-np.array(poses[key][0]).reshape(5,2),axis=-1)
    pose0=near.predict(f)[0]+shift
    meta[key]={'padError':residual.round(2).tolist(),'pads':points.round(1).tolist(),'heel':pose0[15].round(2).tolist()}
    if verbose:print(i,key,'dist',residual.round(2),'control',f[:10].round(2),'at',points.round().astype(int).tolist(),pose0[[15,16,17,20]].round().astype(int).tolist())
    poses0[key]=f
 poses0['rear']=rear(far)
 if verbose:print('rear',poses0['rear'][:10].round(2),(far.predict(poses0['rear'])[0]+shift)[[0,4,15,16,17,19,20]].round().astype(int).tolist())
 return near,far,poses0,meta
if __name__=='__main__':study(3,True)
