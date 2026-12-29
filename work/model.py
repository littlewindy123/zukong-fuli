import sys
sys.path.insert(0,'pylib')
import numpy as np
from scipy.interpolate import PchipInterpolator as curve
from scipy.ndimage import gaussian_filter,map_coordinates
from skimage.measure import marching_cubes
import fast_simplification as fs
import json
s=1.1
grid=[np.arange(a,b,s,dtype=np.float32) for a,b in [(-60,57),(-8,154),(-8,253)]]
x,y,z=np.ix_(*grid)
def blend(a,b,r):
 return np.minimum(a,b)-np.maximum(r-np.abs(a-b),0)**2/(4*r)
def g(t):return np.exp(-t*t)
def prof(t,arr):
 a=np.array(arr);return curve(a[:,0],a[:,1:],extrapolate=False)(np.clip(t,a[0,0],a[-1,0])).astype('f').transpose(3,0,1,2)
# Heel, midfoot, metatarsals. Inner longitudinal arch and cuneiforms.
cx,w,base,top=prof(z,[
 [-5,-1,25,10,50],[0,-1,26,8,55],[8,-1,27,3,62],[20,-1,27,1,69],[35,-1,29,0,76],[57,-2,29,1,78],[80,-6,30,3,72],[98,-8,32,4,64],[122,-8,37,3,54],[145,-6,43,1,44],[165,-4,47,0,38],[178,-3,47.6,0,36],[190,-2,46,1,32],[210,2,39,7,26],[220,3,37,8,24]])
u=(x-cx)/w
base=base+16*g((z-96)/46)*np.clip((u+.68)/1.46,0,1)**1.6
top=top+6*g((z-102)/47)*u-6*g((z-158)/55)*np.maximum(-u,0)
for i,t in enumerate([29,6,-12,-28,-43]):
 top+=1.28*g((x-t)/8)*g((z-177+max(0,-t)*.34)/12)
 top+=.68*g((x-(t*(.39+.61*(z-84)/100)+5*(1-(z-84)/100)))/3.5)*g((z-135)/50)
# Shape the two contact areas, keeping the unloaded arch between them.
# The metatarsal heads sweep back towards the outside of the foot.
sweep=174+.18*x-.0047*x*x
base=base+1.65*g((z-sweep-15)/9)
base=base-1.56*g((z-sweep)/16)*(.42+.58*g((x-25)/15)+.48*g((x+31)/15))
base=base+.97*g((z-62)/13)-.86*g((z-29)/14)
p=2.25
h=np.maximum(6,(top-base)/2)
v=(y-base-h)/h
front=199+.18*x-.0047*x*x
body=((abs(u)**p+abs(v)**p+(np.maximum(z-front+23,0)/23)**2+(np.maximum(23-z,0)/23)**2)**(1/p)-1)*h
# Tibia, Achilles and two malleoli
ax,az,aw,ad=prof(y,[[0,0,43,21,28],[32,0,41,24,34],[58,1,40,25,34],[76,2,41,24,33],[99,2,42,23,31],[116,1,41,24,32],[146,-1,36,28,36],[158,-2,35,30,39]])
az=az-3*g((x+1)/7)*g((y-67)/36)
ankle=(np.sqrt(((x-ax)/aw)**2+((z-az)/ad)**2+(np.maximum(42-y,0)/31)**2)-1)*26
for side in [-1,1]:
 ankle=blend(ankle,(np.sqrt(((x-22*side-1)/8)**2+((z-43-5*side)/12)**2+((y-65-6*side)/13)**2)-1)*9,6)
body=blend(body,ankle,12+11*np.clip(z/65,0,1))
body=-blend(-body,144-y,2.6)
# base x, tip center x, toe end, radius x,y, web, nail length
toes=[[29.4,29.6,245,13.1,12.1,202,14.5],[6.4,5.35,241,8.78,9.4,202,10.5],[-11.6,-12.7,233,8.05,8.6,199,9.2],[-28.2,-29.25,223,7.4,7.9,194,8.3],[-43.1,-44.7,210,6.6,7.2,186,6.5]]
def profile(i,X,Z):
 a,b,e,w,r,j,l=toes[i]
 q=np.clip((Z-j)/(e-j),0,1)
 center=a+(b-a)*q
 joint=g((q-.42)/.135)
 pad=g((q-.77)/.187)
 neck=g((q-.595)/.122)
 # Separate proximal knuckles from the wider distal pads. A short plantar
 # crease follows each toe's own axis, never a single line across the foot.
 crease=g((q-.36-.04*(X-center)/w)/.068)
 width=w*(.918+.049*joint+.082*pad-.052*neck+.102*g(q/.18))
 depth=r*(.914+.098*joint+.119*pad-.046*neck+.188*g(q/.24))-.46*crease
 level=r+1.18+1.13*joint-.52*pad+1.19*g(q/.29)+.36*crease
 tip=np.maximum((Z-e+w*.72)/(w*.72),0)
 return ((abs((X-center)/width)**2.06+tip**2.16)),depth,level
d=999
for i,(a,b,e,w,r,j,l) in enumerate(toes):
 off,depth,level=profile(i,x,z)
 dist=((off+abs((y-level)/depth)**2.12+(np.maximum((j-z)/21,0))**2)**(1/2.12)-1)*r
 d=np.minimum(d,dist)
field=blend(body,d,7.5)
field=np.maximum(field,-y)
verts,faces,_,_=marching_cubes(field,0,allow_degenerate=False)
verts,faces=fs.simplify(verts,faces,target_count=50300)
faces=faces.astype('i')
verts=verts.astype('f')
for _ in range(3):
 a,b=faces[:,[0,1,2]].ravel(),faces[:,[1,2,0]].ravel()
 av=np.stack([np.bincount(a,verts[b,i])/np.bincount(a) for i in range(3)],axis=1)
 verts+=.48*(av-verts)
ao=0
for radius in [3,10]:
 occ=gaussian_filter((field<0).astype('f'),radius/s)
 ao+=np.clip(map_coordinates(occ,verts.T,order=1)-.425,-.04,.46)
verts=verts*s+np.array([a[0] for a in grid])
if (np.cross(verts[faces[:,1]],verts[faces[:,2]])*verts[faces[:,0]]).sum()<0: faces=faces[:,::-1]
ids=np.full(len(verts),-1)
best=np.full(len(verts),999.)
for i,(a,b,e,w,r,j,l) in enumerate(toes):
 X,Y,Z=verts.T
 c=a+(b-a)*np.clip((Z-j)/(e-j),0,1)
 score=abs(X-c)/(w+.1)
 use=(score<best)&(Z>j-14)
 best[use]=score[use];ids[use]=i
n=len(verts)
for i,(a,b,e,w,r,j,l) in enumerate(toes):
 # Curved nail plate with rounded cuticle and softly bevelled rim
 points=[];tris=[];nx=20;nz=20
 for row in range(nz+1):
  v=row/nz
  for col in range(nx+1):
   u=2*col/nx-1
   zz=e-3.1-l*(1-v)+l*(.152*(1-v)-.085*v)*u**2
   xx=a+(b-a)*(zz-j)/(e-j)+u*w*(.63+.06*v)*(.98-.17*(2*v-1)**6)
   off,depth,level=profile(i,xx,zz)
   yy=level+depth*max(.001,1-off)**(1/2.12)+.62-1.6*(abs(u)**10+(2*v-1)**12)
   points.append([xx,yy,zz])
   if row and col:
    k=len(verts)+len(points)-1
    tris.extend([[k-nx-2,k-1,k],[k-nx-2,k,k-nx-1]])
 verts=np.vstack([verts,points]);faces=np.vstack([faces,tris]);ids=np.r_[ids,np.full(len(points),i)]
 ao=np.r_[ao,np.zeros(len(points))]
print(verts.min(0),verts.max(0),len(verts),len(faces))
with open('mesh.bin','wb') as f:
 f.write(np.array([len(verts),n,len(faces)],'<u4').tobytes())
 f.write(np.round(verts*100).astype('<i2').tobytes())
 f.write(np.stack([ids,np.clip(ao*130,-10,125)],axis=1).astype('i1').tobytes())
 f.write(faces.astype('<u2').tobytes())
json.dump(toes,open('toes.json','w'))
