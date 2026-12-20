from pathlib import Path
import sys, subprocess, imageio_ffmpeg, csv
sys.path.insert(0,'pylib')
import numpy as np
src=Path(sys.argv[1])
ff=imageio_ffmpeg.get_ffmpeg_exe()
w,h=480,270
p=subprocess.Popen([ff,'-v','error','-i',str(src),'-an','-vf','scale=480:270:flags=area','-pix_fmt','rgb24','-f','rawvideo','-'],stdout=subprocess.PIPE)
rows=[];prev=None
while True:
 b=p.stdout.read(w*h*3)
 if not b:break
 im=np.frombuffer(b,dtype=np.uint8).reshape(h,w,3).astype(np.float32)
 r,g,bl=im.transpose(2,0,1)
 skin=(r>105)&(bl+.01>g*.95)&(bl>75)&(r>g*1.025)
 if prev is None:prev=im
 y,x=np.where(skin)
 step=np.abs(im-prev).mean()
 if len(x)<500:continue
 xx,yy=np.percentile(x,.4),np.percentile(y,99.6)
 center=np.median(x)
 y0,x0=np.where(skin&(np.indices(skin.shape)[1]<xx+24)&(np.indices(skin.shape)[0]>115))
 yaw=(y0.mean() if len(y0) else 0.)
 lo,mid,hi=np.percentile(im[skin],(10,50,95),axis=0)
 rows.append([len(rows),round(len(rows)/48,4),round(float(step),2),int(x.min()),int(x.max()),int(yy),round(yaw,1),int(skin.sum()),*lo.astype(int),*mid.astype(int),*hi.astype(int)])
 prev=im
p.wait()
with open('timings.csv','w',newline='') as f:
 c=csv.writer(f);c.writerow(['frame','t','diff','L','R','bottom','left_tip_mean_y','pixels']+[str(i) for i in range(9)]);c.writerows(rows)
print('frames',len(rows),'cuts',[(r[0],r[1],r[2]) for r in sorted(rows,key=lambda v:v[2],reverse=True)[:7]])
for r in rows[::24]:print(*r[:8],*(r[8:] if r[0]%96==0 else []))
