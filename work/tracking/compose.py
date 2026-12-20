from solekin import *
F=449.
stops={}
def register(key,ctrl,pads=None,heel=None,ball=None,ankle=None,shin=None,nails=None,tips=None,other=False):
    points=np.zeros((21,2));weight=np.zeros(21)
    def mark(j,data,soft):
        if data is None:return
        points[j]=np.asarray(data).reshape(-1,2)
        weight[j]=1./soft
    mark(slice(0,5),pads,5.2)
    mark(slice(5,10),tips,6.3)
    mark(slice(10,15),nails,5.2)
    mark(slice(15,16),heel,8.4)
    mark(slice(16,18),ball,12.)
    mark(slice(19,20),ankle,15.)
    mark(slice(20,21),shin,20.)
    stops[key]=dict(seed=ctrl,marker=points,weight=weight,other=int(other))
# Manually observed highlights in a 286 x 506 presentation window.
# Quantities for the shin and heel are loose guides where either is obscured.
register('fold',form(143,246,365,-43,4,11,-3,1,-4,4,.04,1.,-.12,-1,1),
   tips=[235,184,202,194,170,209,144,219,119,230],heel=[173,341],ball=[200,224,115,244],shin=[115,156])
register('outside',form(127,173,407,-31,16,3,46,13,6,1,.24,.05,0,-1,4),
   nails=[347,305,316,317,296,319,274,318,258,312],heel=[148,234],ankle=[131,174],shin=[97,57])
register('hang',form(117,165,400,-21,14,6,48,9,2,2,.12,.08,.1),
   nails=[235,345,206,347,180,347,158,349,128,351],ankle=[104,156],shin=[84,68])
register('horizon',form(132,212,407,-42,1,7,32,0,1,2,.91,.15,.56,3,-9,5),
   pads=[205,252,146,239,113,258,92,272,55,287],ball=[178,269,89,287],shin=[110,128])
register('reach',form(145,230,356,-43,-2,9,-9,0,1,-9,1.16,.04,.97,2,-1,4),
   pads=[224,62,156,47,123,79,101,112,57,148],heel=[149,261],ball=[198,167,104,187],shin=[93,120])
register('edge',form(127,211,417,-37,2,8,33,0,3,0,.87,.04,.55,9,-15,2),
   pads=[201,282,141,249,109,263,93,277,55,282],ball=[168,299,85,293],shin=[100,125])
register('apart',form(148,242,386,-43,0,14,11,1,1,-5,1.06,.03,.8,6,-7,6),
   pads=[227,193,181,174,143,195,132,218,98,233],heel=[154,295],ball=[206,246,122,260],shin=[117,128])
register('broad',form(160,236,382,-49,1,10,-18,0,1,-1,1.23,.02,1.01,3,0,4),
   pads=[199,58,141,51,114,75,99,101,61,144],heel=[182,309],ball=[182,152,115,174],shin=[135,161])
register('splay',form(157,244,387,-48,-2,13,-20,-1,2,-3,1.32,.01,1.06,4,-2,4.5),
   pads=[173,72,121,56,97,84,79,108,45,148],heel=[174,309],ball=[166,160,96,180],shin=[140,155])
register('restRear',form(40,336,687,-19,-9,-9,49,4,0,1,.02,.04,0),
   nails=[-8,476,14,477,29,476,44,470,60,461],ankle=[48,338],shin=[70,254],other=True)
register('turnRear',form(77,361,595,-35,-7,-2,36,0,-3,0,.49,.16,.24),
   pads=[66,394,91,396,112,403,129,417,150,431],heel=[94,438],shin=[88,254],other=True)
register('toeRear',form(64,359,572,-34,-2,-6,35,0,0,-2,.91,.24,.45,8,-12,4.6),
   pads=[24,443,67,376,87,387,102,399,130,417],heel=[81,448],shin=[115,274],other=True)
def solve(model,key,verbose=False):
    take=stops[key]
    g=take['seed'].copy()
    g[2]*=model.length/231.
    inv=take['weight'][None,:,None]
    points=take['marker'][None]
    scale=np.array([21.,23.,36.,6.3,7,8.,8.5,6.,5.1,6.]+[4.4,2.65,2.55,3.,5.]+[6.8,5.1,4.7,4.4,5.]+[5.4,7.,6.,5.6,5.5]+[4.2,2.2,2.2,2.1,3.2])
    high=np.array([213,395,920,-9.,31.,30.,54.,19.,14.,22.,4.,4.,6.,11.,32.]+[34,32,30,26,25]+[16,36,38,39,35]+[11,7,6,6,9])
    low=np.array([-5,99,315,-64.,-26.,-27.,-26.,-18.,-14.,-23.,-18.,-9.,-6.,-4.,-4.]+[-29,-32,-31,-31,-26]+[-8,-9,-8,-7,-6]+[-11,-7,-6,-6,-9])
    g=np.clip(g,low,high)
    # Compare all visible landmarks, prefer relaxed axial rotation and
    # allow the hallux to move independently of the four lateral toes.
    def residual(u):
        u=np.atleast_2d(u)
        x=g+u*scale
        pts=model.predict(x,True)[0]
        pix=model.view(pts)
        l=((pix-points)*inv).reshape(len(x),-1)
        radii=np.linalg.norm(np.diff(pts[:,:5],axis=1),axis=2)
        safe=(np.minimum(0,radii-[21.,15.5,14.,13.]))*.8
        cost=np.column_stack([l,u,safe,.41*np.diff(u[:,16:20],axis=1),.39*np.diff(u[:,21:25],axis=1)])
        return cost
    def fun(u):return residual(u)[0]
    def jac(u):
        eps=.0002
        return ((residual(u[None]+np.eye(len(g))*eps)-residual(u))/eps).T
    result=least_squares(fun,np.zeros_like(g),jac=jac,max_nfev=32,bounds=((low-g)/scale,(high-g)/scale),ftol=1e-6)
    x=g+result.x*scale
    pts=model.predict(x)[0]
    err=np.linalg.norm(take['marker']-pts,axis=-1)[take['weight']>.13]
    if verbose:
        print(key,'error',round(float(np.mean(err)),2),'ankle/angles',x[:10].round().astype(int).tolist(),'tips',pts[:5].round().astype(int).tolist(),'heel',pts[15].round().tolist())
    return x
if __name__=='__main__':
 for i in (3,):
    models=[Palm(i,s) for s in [0,1]]
    for key,s in stops.items():solve(models[s['other']],key,True)
