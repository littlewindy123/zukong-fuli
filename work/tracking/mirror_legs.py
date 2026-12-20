from parlor import *
from floor_check import separation
def align(q,side,angle,roll):
 base=fyxz(*q[3:6]);sign=np.diag([1.-2*side,1,1.])
 foot=base@sign@fyxz(*q[6:9])@sign
 a=fyxz(q[3],q[4]+angle,q[5]+roll)
 updated=R.from_matrix(sign@a.T@foot@sign).as_euler('YXZ',degrees=True)
 u=q.copy();u[4]+=angle;u[5]+=roll;u[[7,6,8]]=updated
 return u
def arrange(i):
 p={k:np.asarray(v) for k,v in load('mirror-landmarks')[i].items()}
 for k in ['peak','pause','lower']:
   p[k]=align(p[k],1,4.1,5.6)
 p['stay']=align(edit(p['stay'],(0,8),(4,2.9)),1,1.3,7.85)
 p['wide']=edit(p['wide'],(0,-44.5),(2,14),(4,-15.9),(5,-8.5),(8,8.5))
 p['return']=edit(p['return'],(0,-52),(2,31),(4,-17.3),(5,-10.6),(8,10.6))
 p['hide']=edit(p['return'],(0,78),(2,171),(4,-8.6),(5,5.8),(8,-5),(1,19),(6,6))
 return p
def draw_distances(i):
 marks=arrange(i)
 m=[EnPointe(i,k,room0) for k in [0,1]]
 lookup={}
 for k,q in marks.items():
    side=poses[k]['side'] if k in poses else 0
    model=m[side]
    if k!='hide' and poses[k]['land']:q=model.fix(q,.25)
    pos=position(model,q[None,:],np.arange(len(model.positions)))[0]
    lookup[k]=pos
    if i==1:
       z=model.zones(q)
       print(k,'R-V',model.room.mirror(z)[0,:5].round().astype(int).tolist(), 'shin',model.room.mirror(z)[0,9].round(),'angles',q[4:9].round(1))
 for a,b in [('peak','wide'),('lower','wide'),('stay','wide'),('stay','return'),('stay','hide'),('pairL','pairR')]:
    x=lookup[a];y=lookup[b];filtered=m[0].positions[:,1]<335
    dist=separation(x[filtered],y[filtered],28.)
    cloud=separation(x[::11],y[::11],30.)
    k=cKDTree(x);d,j=k.query(y[::3],distance_upper_bound=18.);t=d.argmin()
    print(i,a,b,'%.1f %.1f'%(dist,cloud), 'near',y[t*3].round() if d[t]<18 else '')
if __name__=='__main__':draw_distances(1)
