"""Check placement of the two sewn ornaments in the second video at frame 211."""
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation
import json,sys
base=Path(__file__).absolute().parent
sample=json.loads((base/((sys.argv[1] if len(sys.argv)>1 else 'plushmat')+'.json')).read_text('utf8'))
for k,row in enumerate(sample['211']['tracks']):
 m=np.reshape(row['shoeCamera'],(4,4)).T
 start,rot=row['ornaments'][0]
 init=np.r_[start,Rotation.from_quat(rot).as_euler('YXZ'),1.07 if k else 1.01,0.,10.4,-23.1,0.,.25]
 anchor=np.array([[0,0,0],[-10,21.61,-1.36],[10,21.61,-1.36],[0,28.1,3.2],[-23.,-.6,-12.6],[23.,-.6,-12.6]])
 def proj(u):
    bow=Rotation.from_euler('XYZ',[u[10],u[11],0]).apply([[-11.4,0,0],[0,0,0],[11.4,0,0]])+u[7:10]
    ws=Rotation.from_euler('YXZ',u[3:6]).apply(np.vstack([anchor,bow])*u[6])+u[:3]
    pts=ws@m[:,:3].T+m[:,3]
    return pts[:,:2]/pts[:,3:]*[323,-430]+[323,430]
 if k==0:
    target=np.array([[486,559],[503,581],[579,541],[573,611],[393,506],[556,471],[471,437],[518,451],[565,467]])
    dev=np.array([9,4,35,4,15,38,8,5,8])
 else:
    target=np.array([[191,85],[177,98],[242,71],[216,97],[117,63],[268,30],[132,26],[167,14],[202,2]])
    dev=np.array([7,4,4,4,15,14,7,7,7])
 def loss(u):
    return np.r_[((proj(u)-target)/dev[:,None]).ravel(),(u-init)/[8,3,7,.76,.59,.68,.081,6,4,3.5,.61,.92]]
 res=least_squares(loss,init,max_nfev=120)
 print(k,'initial',init.round(2),'initial projection',proj(init).round().tolist())
 print('result',res.x.round(3),'offset',(res.x-init).round(2),'projection',proj(res.x).round().tolist())
