"""Synchronized plate for evaluating the same moment across versions."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from functools import lru_cache
import numpy as np, cv2, os,subprocess,sys
folder=Path(__file__).absolute().parent
previous=Path(sys.argv[1]) if len(sys.argv)>1 else folder/'pair5-before.mp4'
out=folder.parent.parent/'outputs'
copies=[cv2.VideoCapture(str(x)) for x in (folder/'paired4.mp4',previous,folder/'paired4-clear.mp4')]
for cap in copies:assert int(cap.get(7))==68
@lru_cache(maxsize=12)
def face(kind,size):
    return ImageFont.truetype('C:/Windows/Fonts/'+dict(en='georgiai.ttf',cn='msyh.ttc',bold='msyhbd.ttc')[kind],size)
ink='#332720'
weight='#8a6459'
W=1908
gap=16
left=24
pw=454
ph=604
band=ph+52
titles=['抖音原片','上版模型','新版 · 凉鞋','新版 · 素足']
stills={59:'后脚抬趾'}
def plate(count):
    layout=Image.new('RGB',(W,126+band*count+22),'#f4eee7')
    d=ImageDraw.Draw(layout)
    d.text((left,19),'Forma',font=face('en',36),fill=ink)
    d.text((left+143,25),'海蓝   /   大趾回勾',font=face('bold',25),fill=ink)
    d.text((W-left,32),'05    /    05               30 FPS',font=face('en',20),fill=weight,anchor='rm')
    d.line((left,73,W-left,73),fill='#c8b9ad',width=1)
    for i,title in enumerate(titles):
        d.text((left+i*(pw+gap),96),title,font=face('cn',22),fill=ink,anchor='lm')
    return layout
def put(im,num,f,pix,subtitle):
    y=122+num*band
    d=ImageDraw.Draw(im)
    for i,col in enumerate(pix):
        x=left+i*(pw+gap)
        c=cv2.resize(col[:860],(pw,ph),interpolation=cv2.INTER_AREA)
        im.paste(Image.fromarray(c[:,:,::-1]),(x,y))
    d.text((left,y+ph+21),subtitle,font=face('cn',19),fill=weight,anchor='lm')
    d.text((W-left,y+ph+21),'%05.2f s         F %03d'%((f-1)/30,f),font=face('en',19),fill=weight,anchor='rm')
st=plate(len(stills));loop=plate(1)
writer=subprocess.Popen([os.environ['FFMPEG'],'-loglevel','error','-nostdin','-y','-f','rawvideo','-pix_fmt','rgb24','-video_size',f'{W}x{loop.height}','-framerate','30','-i','-','-an','-vf','format=yuv420p','-c:v','libx264','-crf','15','-preset','fast','-threads','4','-movflags','+faststart',str(out/'forma-onyx-compare.mp4')],stdin=subprocess.PIPE,creationflags=0x08000000)
for f in range(1,69):
    a,b,c=[r.read()[1] for r in copies]
    panes=[a[:,:646],b[:,646:],a[:,646:],c[:,646:]]
    board=loop.copy()
    side='后脚抬趾' if 43<=f<=63 else '轻压' if f<43 else '回落'
    put(board,0,f,panes,side)
    writer.stdin.write(board.tobytes())
    if f in stills:put(st,list(stills).index(f),f,panes,stills[f])
writer.stdin.close();assert writer.wait()==0
st.save(out/'forma-onyx-review.jpg',quality=95,subsampling=0)
for c in copies:c.release()
print('Compared',68,'frames, 30fps.',st.size,loop.size)
