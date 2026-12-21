"""Make a silent, time-coded index from the actual exported frames."""
from pathlib import Path
import cv2
from PIL import Image, ImageFont, ImageDraw
work = Path(__file__).absolute().parent
out = work.parent.parent/'outputs'
cap = cv2.VideoCapture(str(work/'screen-renders'/'overpass.mp4'))
assert round(cap.get(7)) == 444 and round(cap.get(5)) == 60
shots = [(32,'侧翻'),(177,'掠过'),(249,'点地'),(390,'回摆')]
width, height, margin, gap = 368,460,24,12
total = width*4+2*margin+3*gap
plate=Image.new('RGB',(total,556+60),'#f6efe8')
def font(name,size):return ImageFont.truetype('C:/Windows/Fonts/'+name,size)
d=ImageDraw.Draw(plate)
ink,muted='#35271e','#86604b'
d.text((margin,43),'Forma',font=font('georgiai.ttf',37),fill=ink,anchor='lm')
d.text((margin+147,44),'错步掠过',font=font('msyhbd.ttc',26),fill=ink,anchor='lm')
d.text((total-margin,45),'第 14 段    /    关键姿势重建     ·     7.40 秒     ·     60 帧/秒',font=font('msyh.ttc',19),fill=muted,anchor='rm')
for i,(n,label) in enumerate(shots):
    cap.set(1,n)
    ok,a=cap.read()
    assert ok and a.shape[:2]==(1350,1080)
    tile=Image.fromarray(cv2.resize(a,(width,height),interpolation=cv2.INTER_AREA)[:,:,::-1])
    x=margin+(gap+width)*i
    plate.paste(tile,(x,86))
    d.text((x,577),label,font=font('msyh.ttc',21),fill=ink,anchor='lm')
    d.text((x+width,578),f'{n/60:05.2f} s     /     F {n+1:03d}',font=font('georgiai.ttf',19),fill=muted,anchor='rm')
cap.release()
plate.save(out/'forma-overpass-review.jpg',quality=95,subsampling=0)
