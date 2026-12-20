from moire_fit import *
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
from collections import OrderedDict
room0=Parlor(544,335,361,.026,252)
def points(v):return np.array(v,float).reshape(-1,2)
poses=OrderedDict()
def landmark(key,side,param,virtual,real=None,edge=None,realedge=None,ankle=None,shin=None,dist=2,ground=False,contact='flat'):
 poses[key]=dict(side=side,rest=startPose(**param),virtual=points(virtual),real=None if real is None else points(real),edge=None if edge is None else points(edge),realedge=None if realedge is None else points(realedge),ankle=ankle,shin=shin,dist=dist,land=ground,contact=contact)
landmark('peak',1,dict(x=13,y=136,z=176,pitch=-72,yaw=167,roll=-2,flex=44,s=.38),
 [364,67,335,64,312,75,292,85,271,98],
 [368,91,341,81,309,92,294,104,270,123],[249,101,319,55],[260,172,363,172],[246,-14],dist=2.)
landmark('pause',1,dict(x=21,y=130,z=178,pitch=-65,yaw=166,roll=0,flex=44,s=.47),
 [363,96,344,101,319,107,302,116,278,123],
 [373,129,347,119,321,126,306,136,279,154],[257,123,330,80],[260,200,372,209],[243,8],dist=3.2)
landmark('lower',1,dict(x=19,y=109,z=163,pitch=-53,yaw=162,roll=2,flex=42,s=.33),
 [353,152,336,164,314,162,299,165,272,162],
 [360,185,339,174,315,178,301,187,276,203],[251,147,326,114],[252,244,361,249],[239,47],dist=3.6)
landmark('stay',1,dict(x=-37,y=83,z=164,pitch=-13,yaw=149,roll=1,flex=13,s=.12),
 [326,207,318,220,303,224,290,225,265,218],None,[243,204,301,168],None,[225,94],[220,-32],dist=27,ground=True)
landmark('wide',0,dict(x=-77,y=81,z=209,pitch=-13,yaw=207,roll=1,flex=13,s=.2),
 [81,173,91,188,103,195,117,196,140,195],None,[156,183,98,154],None,[172,68],[185,-51],dist=64,ground=True)
landmark('return',0,dict(x=-51,y=105,z=259,pitch=-19,yaw=210,roll=-3,flex=19,s=.22),
 [119,124,129,136,140,146,151,151,167,155],None,[182,130,134,105],None,[204,32],[237,-79],dist=118,ground=False)
# Two independent feet in the final front-facing shot. Directly placed in
# front of the eye as the view of the virtual pair in a plane.
landmark('pairL',1,dict(x=-50,y=88,z=188,pitch=-12,yaw=181,roll=-1,flex=11,s=.09),
 [233,212,205,209,194,210,174,208,159,201],None,[154,183,246,178],None,[210,85],[212,-36],dist=25,ground=True)
landmark('pairR',0,dict(x=55,y=84,z=170,pitch=-11,yaw=177,roll=1,flex=11,s=.18),
 [273,234,307,232,316,232,336,224,353,217],None,[352,194,244,188],None,[299,87],[308,-32],dist=3.,ground=True)
def constraints(m,q,env,key,detail=False):
  v=poses[key];room=m.room
  n=len(q)
  # One skin under two projective cameras for the real and virtual views.
  Z=m.zones(q)
  pix=room.mirror(Z)
  actual=room.project(Z)
  h=m.base(q,env)
  z=m.axis_min(q,2,env)
  pin=[]
  def add(a):pin.append(a.reshape(n,-1))
  l=v['land'];pair=key.startswith('pair')
  onGlass=key in ['peak','pause','lower']
  add((pix[:,:5]-v['virtual'])/[4.6,4.9] * (.72 if onGlass else 1.))
  if v['real'] is not None:add((actual[:,:5]-v['real'])/[4.9,4.4])
  if v['edge'] is not None:add((pix[:,5:7]-v['edge'])/[12.8,12.6])
  if v['realedge'] is not None:add((actual[:,5:7]-v['realedge'])/[13.4,12.1])
  add((pix[:,8]-v['ankle'])/[19 if onGlass else 13,25 if onGlass else 16])
  if v['shin']:add((pix[:,9]-v['shin'])/[15,28])
  if key=='stay':
    add((actual[:,1:4,1]-281)/6.)
    add((actual[:,1,0]-317)/9.)
  if key=='wide':add(np.maximum(0.,294-actual[:,:5,1])/3.7)
  if onGlass:
    add((z-v['dist'])/1.72)
    add(np.minimum(0.,17-h.min(1))/2.6)
    add(np.maximum(0.,238.-actual[:,8,1])/4.0)
  elif l:
    add((z-v['dist'])/13.6)
    add((h[:,1]-.65)/1.94)
    add((h[:,2]-.33)/.82)
    add((h[:,4:]-.45)/[1.4,1.6,1.9,2.4,3.1])
    add(np.minimum(h[:,1:],0.)*1.85)
    add((h[:,1:].min(1)-.1)*1.29)
  else:
    add((z-v['dist'])/36.)
    add((h.min(1)-21.)/11.)
  add(np.minimum(0,z-.52)*3.1)
  add(np.minimum(0,h-.1)*2.69)
  # If obscured in the near picture the leg must also stay out of view
  # in the actual projection. Penalise the first 170 mm of the shaft.
  if not onGlass and not pair:
    add(np.maximum(0.,304.-actual[:,8:10,1])/9.)
  contact=m.predict(q,True)[0][:,:5]
  widths=np.linalg.norm(np.diff(contact,axis=1),axis=-1)
  add(np.minimum(widths-[21.5,15.9,14.2,13.4],0.))
  if detail:return pix[0],actual[0],h[0],z[0]
  return np.column_stack(pin)
def fit_pose(m,key,progress=False):
 v=poses[key]
 s=v['rest'].copy()
 land=v['land'];onGlass=v['real'] is not None
 if land:s=m.fix(s)
 s=touch(m,s,v['dist'])
 scale=np.array([24,24,25,8,9.6,6,8.5,6.5,4.6,6.4]+[3.8,2.7,2.6,3.1,3.8]+[6.4,7,7.3,7.6,7.3]+[4.,5.2,6.7,6.8,6.4]+[2.8]*5)
 lo=np.array([-174,53,76,-83,119,-26,-9,-14,-14,-19]+[-14,-10,-4,-3,-2]+[-18]*5+[-8]*5+[-8]*5)
 hi=np.array([167,228,391,6,241,22,51,14,17,13]+[7,9,7,14,21]+[24]*5+[18,25,26,26,26]+[7]*5)
 if key=='pairL':hi[0]=-39
 if key=='pairR':lo[0]=43
 if not onGlass:lo[3]=-44
 s=np.clip(s,lo+.1,hi-.1)
 def resid(w):
    w=np.atleast_2d(w)
    T=s+w*scale
    return np.column_stack([constraints(m,T,env,key),w,.26*np.diff(w[:,15:20],axis=1),.39*np.diff(w[:,20:25],axis=1)])
 def fun(w):return resid(w)[0]
 def jac(w):
    h=1.e-5
    return ((resid(w+np.eye(30)*h)-resid(w))/h).T
 w=np.zeros(30)
 for k in range(3):
    env=m.cuts(s+w*scale,7.5 if k==0 else 2.5)
    opt=least_squares(fun,w,jac=jac,bounds=((lo-s)/scale,(hi-s)/scale),max_nfev=31,ftol=2.e-6)
    w=opt.x
    q=s+w*scale
    if max(np.abs(m.axis_min(q)-m.axis_min(q,2,env)).max(),np.max(np.abs(m.base(q)-m.base(q,env))))<.10:break
 if land:q=m.fix(q,.27)
 q[2]+=max(.5-m.axis_min(q)[0],0.)
 if progress:
    pix,actual,h,z=constraints(m,q[None],m.full,key,True)
    err=np.mean(np.linalg.norm(pix[:5]-v['virtual'],axis=1));rr=np.mean(np.linalg.norm(actual[:5]-v['real'],axis=1)) if onGlass else 0.
    print(key,'E %.1f %.1f'%(err,rr),'distance %.2f'%z,'H',h[1:].round(1),'rot',q[:10].round(1))
    print('  V',pix[:7].round().astype(int).tolist(),'A',pix[8:].round().astype(int).tolist())
    if onGlass or key=='stay':print('  R',actual[:7].round().astype(int).tolist(),actual[8].round())
 return q
def solve_all(idx=None,room=room0):
 t=perf_counter()
 results=[]
 for i in (idx or range(5)):
    M=[EnPointe(i,k,room) for k in (0,1)]
    poses0={k:fit_pose(M[v['side']],k,i==1).round(6).tolist() for k,v in poses.items()}
    results.append(poses0)
    print('solved',i,round(perf_counter()-t,2),flush=True)
 if not idx:save('mirror-landmarks',results)
 return results
if __name__=='__main__':solve_all([int(a) for a in sys.argv[1:]])
