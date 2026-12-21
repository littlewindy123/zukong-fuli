from video_tools import *
import subprocess as sp
from time import perf_counter
from PIL import Image, ImageDraw, ImageFont
from functools import lru_cache
FF=os.environ['FFMPEG']
def start_ff(args,**kwargs):
 return sp.Popen([FF,'-nostdin','-hide_banner','-v','error','-y']+args,**kwargs,creationflags=0x08000000)
def video(file,w,h,fps,gop=12,crf=16):
 return start_ff(['-f','rawvideo','-pixel_format','bgr24','-video_size',f'{w}x{h}','-framerate',str(fps),'-i','pipe:0','-an','-vf','scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-threads','5','-crf',str(crf),'-preset','fast','-profile:v','high','-g',str(gop),'-movflags','+faststart','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',str(file)],stdin=sp.PIPE)
def capture(file,w,h):
 return start_ff(['-threads','3','-i',str(file),'-vf',f'scale={w}:{h}:flags=lanczos:in_color_matrix=bt709:out_range=full,format=bgr24','-f','rawvideo','-threads','3','pipe:1'],stdout=sp.PIPE)
def frame_of(player,w,h):
 raw=player.stdout.read(w*h*3)
 if len(raw)!=w*h*3:raise EOFError(f'expected {w*h*3}, read {len(raw)}')
 return np.frombuffer(raw,dtype=np.uint8).reshape((h,w,3))
def verify(player):
 code=player.wait()
 if code!=0:raise ValueError('video failure '+str(code))
def split(i,m,prefix,suffix=""):
 src=Path(f'{prefix}{i}model.mp4')
 w,h=[s*2 for s in m['size']]
 player=capture(src,w,h)
 dest=Path(f'paired{i}{suffix}.mp4')
 temp=dest.with_suffix('.new.mp4')
 out=video(temp,w*2,h,m['fps'],gop=12,crf=16)
 try:
  count=0
  for n,ref in frames(i,m['start'],m['end'],size=2):
    model=frame_of(player,w,h)
    out.stdin.write(np.hstack([ref,model]).tobytes())
    count+=1
  assert count==m['n']
  assert len(player.stdout.read())==0
 finally:
  player.stdout.close()
  out.stdin.close()
 verify(player);verify(out)
 temp.replace(dest)
 print('pair',i,count,dest.stat().st_size,flush=True)
@lru_cache(maxsize=32)
def face(font,sz):return ImageFont.truetype('C:/Windows/Fonts/'+font,sz)
ink='#fbf6f1'
muted='#c9bab1'
oat='#ebb995'
bg='#221d1b'
W,H=1440,1080
edge=60;gap=28
pw,ph=646,860
y=102
def layout(i,src,base,new):
 im=Image.new('RGB',(W,H),bg)
 d=ImageDraw.Draw(im)
 def label(x,y,a,font,size,color=ink,anchor='lm'):
    d.text((x,y),a,font=face(font,size),fill=color,anchor=anchor)
 name=['花影','桃露','银雾','贝光','海蓝'][i]
 label(edge,48,'Forma','georgiai.ttf',38)
 label(edge+154,50,'抖音原片' if i!=2 else '抖音原片  ·  局部','msyh.ttc',24)
 label(edge+pw,52,f"{src['fps']:.0f} FPS",'georgia.ttf',20,muted,'rm')
 label(edge+pw+gap,50,'三维复现' if i!=2 else '三维复现  ·  局部','msyh.ttc',24)
 label(W-edge,51,'0'+str(i+1)+'    /    05','georgia.ttf',23,muted,'rm')
 for x in [edge,edge+pw+gap]:
    d.line((x,86,x+pw,86),fill='#655650',width=1)
 label(edge,1014,name,'msyhbd.ttc',28)
 label(edge+93,1014,src['name'],'msyh.ttc',23,muted)
 note=['部分脚趾互相遮挡，按前后帧推算','毛绒装饰随鞋带和脚背移动','结合镜中倒影估算脚趾高度','鞋底随脚掌倾斜，鞋带随脚背移动','后脚大趾抬起，前脚基本静止'][i]
 label(edge+276,1014,note,'msyh.ttc',20,muted)
 out=cv.cvtColor(np.asarray(im),cv.COLOR_RGB2BGR)
 for edge0 in range(5):
    x0=edge+int((W-edge*2)*base[edge0]/base[-1]);x1=edge+int((W-edge*2)*base[edge0+1]/base[-1])-5
    cv.line(out,(x0,1054),(x1,1054),(69,73,84) if edge0>=i else (130,159,185),3)
 return out
def assemble(data):
 counts=[round(m['n']*60/m['fps']) for m in data]
 base=np.cumsum([0]+counts)
 temp=Path('forma-sync.new.mp4')
 out=video(temp,W,H,60,gop=30,crf=16)
 count=0
 try:
  for i,source in enumerate(data):
    w,h=[s*2 for s in source['size']]
    player=capture(f'paired{i}.mp4',w*2,h)
    box=layout(i,source,base,None)
    start=source['start']
    fps=source['fps']
    for j in range(source['n']):
       n=j+start
       frame=frame_of(player,w*2,h)
       mat=box.copy()
       for side in range(2):
        pane=frame[:,side*w:(side+1)*w]
        if i==2:
            # Matched cut-in including the full hallux, tip cluster and mirror.
            pane=cv.resize(pane[0:650,338:826],(pw,ph),interpolation=cv.INTER_LANCZOS4)
        x=edge+(pw+gap)*side
        mat[y:y+ph,x:x+pw]=pane
       x0=edge+int((W-edge*2)*base[i]/base[-1])
       x1=edge+int((W-edge*2)*base[i+1]/base[-1])-5
       cv.line(mat,(x0,1054),(int(x0+(x1-x0)*(j+1)/source['n']),1054),(147,183,235),3)
       time=f"{n/fps:05.2f} s     /     F {n+1:03d}"
       cv.putText(mat,time,(W-edge-279,1023),cv.FONT_HERSHEY_SIMPLEX,.81,(222,229,236),1,cv.LINE_AA)
       for c in range(round((j+1)*60/fps)-round(j*60/fps)):
         out.stdin.write(mat.tobytes());count+=1
    player.stdout.close();verify(player)
    print('joined',i,'count',count,flush=True)
 finally:out.stdin.close()
 verify(out)
 assert count==sum(counts)
 temp.replace(Path('../../outputs/forma-sync.mp4'))
if __name__=='__main__':
 data=load('matched');cmd=sys.argv[1:];prefix=next((a.split('=')[1] for a in cmd if a.startswith('tag=')),'done')
 if 'master' not in cmd:
    ks=[int(a) for a in cmd if a.isdecimal()] or list(range(5))
    for i in ks:split(i,data[i],prefix,'-clear' if 'bare' in cmd else '')
 if 'pairs' not in cmd:assemble(data)
