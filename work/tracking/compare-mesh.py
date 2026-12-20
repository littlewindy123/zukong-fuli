"""Per-pixel consistency at fixed camera, pose and light; no image writes."""
from pathlib import Path
import sys,cv2,numpy as np
a,b=sys.argv[1:3];root=Path('tracking')
mag=[];avg=[];frac=[];ps=[]
chosen=[] if len(sys.argv)<4 else sys.argv[3].split(',')
for f in sorted(root.glob(a+'*.webp')):
   postfix=f.name[len(a):]
   if chosen and not any(postfix.startswith(q) for q in chosen):continue
   g=root/(b+postfix)
   if not g.is_file():continue
   x=cv2.imread(str(f));y=cv2.imread(str(g))
   assert x.shape==y.shape
   d=np.abs(x.astype(np.float32)-y.astype(np.float32))
   avg.append(d.mean())
   mag.append(np.quantile(d,.999))
   frac.append((np.max(d,axis=2)>9).mean())
   ps.append(cv2.PSNR(x,y))
   print(postfix, 'mean %.5f peak %s psnr %.2f >9: %.4f%%'%(d.mean(),d.max(),ps[-1],100*frac[-1]))
assert len(mag)>0
print('n',len(mag),'mean',np.mean(avg),'worst P99.9',np.max(mag),'worst PSNR',min(ps),'worst diff fraction',max(frac))
