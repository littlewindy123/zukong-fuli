from solekin import *
from scipy.spatial import cKDTree
def inspect(select=range(5)):
 library=load('saved-tracks')
 for i in select:
    pair=[Palm(i,row) for row in [0,1]]
    for key,spec in library.items():
       near=9999.;jj=None;gap=9999;speed=[]
       for n in [0,1]:
          records=np.array(spec['takes'][i][n])
          track=pair[n].predict(records,True)[0]
          gap=min(gap,float(np.linalg.norm(np.diff(track[:,:5],axis=1),axis=2).min()))
          speed.append((np.linalg.norm(np.diff(track[:,:5],axis=0),axis=2)*len(records)/spec['duration']).max())
       for k in range(0,len(records),20):
          clouds=[]
          for row,m in enumerate(pair):
             take=np.r_[np.where((m.positions[:,1]<145))[0][::18],np.where((m.positions[:,1]>=145)&(m.positions[:,1]<330))[0][::3]]
             a=np.asarray(spec['takes'][i][row][k:k+20:3])
             clouds.append(m.world_mesh(a,take))
          for t,(p,q) in enumerate(zip(*clouds)):
            distance=cKDTree(p).query(q,k=1)[0].min()
            if distance<near:near=distance;jj=t*3+k
       print(i,key,'leg gap %.1f @%s, pad gap %.1f, peak %.0f mm/s'%(near,jj,gap,max(speed)),flush=True)
if __name__=='__main__':inspect([int(a) for a in sys.argv[1:]] or range(5))
