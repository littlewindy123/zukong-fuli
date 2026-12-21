from pathlib import Path
import os,re,json,hashlib,shutil,base64,sys,subprocess as sp
import cv2 as cv
import numpy as np
cv.setNumThreads(1)
read=lambda f:Path(f).read_text(encoding='utf-8-sig')
load=lambda f:json.loads(read(f))
stage=Path('tracking/gallery')
pool=stage/'forma-clips'
pool.mkdir(parents=True,exist_ok=True)
clips=Path('tracking/screen-renders')
meta={r[0]:r for r in load('motion-list.json')}
sources=load('tracking/matched.json')
profiles=load('tracking/first-frames.json')
names=['花影','桃露','银雾','贝光','海蓝']
display=['overpass','mist','poise','velvet','unison','brace','swivel','tiptoe','sweep','flare','answer','roll','cross','near']
poses={'overpass':.397,'mist':.293,'poise':.486,'velvet':.14,'unison':.295,'brace':.58,'swivel':.53,'tiptoe':.125,'sweep':.58,'flare':.294,'answer':.536,'roll':.386,'cross':.536,'near':.179}
refs=[
  [[6,'内收'],[30,'翻转'],[60,'回正']],
  [[178,'起始'],[210,'轻压'],[242,'回落']],
  [[137,'上抬'],[162,'贴近'],[218,'再抬']],
  [[150,'提跟'],[168,'抬掌'],[230,'再抬']],
  [[8,'起始'],[58,'抬趾'],[67,'收回']]
]
tells=['留意抬起时大趾与第二趾的间距。趾间遮挡处按前后帧推算。','黑色厚底与格纹蝴蝶结。按 M 切换素足，观察轻压时的趾尖。','左右两边都保留镜中倒影，便于对照趾尖抬起的高度。','按 M 切换凉鞋和素足，观察脚跟与前掌交替支撑。','黑色坡跟与双坠脚链。按 M 切换素足，观察后脚的大趾回勾。']
full='quick' not in sys.argv
check='verify' in sys.argv
digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def register(src,name,t,fps,n,paired=False):
    assert src.is_file(),src
    dest=pool/(name+'.mp4')
    key=digest(src)
    if not dest.exists() or digest(dest)!=key:
        temp=pool/(name+'.building')
        shutil.copyfile(src,temp);assert digest(temp)==key
        temp.replace(dest)
    v=cv.VideoCapture(str(dest))
    w,h,fr,count=[round(v.get(z)) for z in [3,4,5,7]]
    assert (fr,count)==(fps,n),(name,w,h,fr,count,fps,n)
    assert (w,h)==(1080,1350) if not paired else (w,h) in [(1292,860),(1760,660)]
    hero=int(round(t*(n-1)))
    if check:
        result=sp.run([os.environ['FFMPEG'],'-hide_banner','-i',str(dest)],capture_output=True,encoding='utf8',errors='ignore')
        assert 'Audio:' not in result.stderr and 'Video:' in result.stderr
        frame=None;last=None;marks=0;hold=0;maxhold=0;mx=0
        for j in range(n):
            ok,x=v.read()
            assert ok,(name,j)
            if j==hero:frame=x.copy()
            small=cv.resize(x,(210,263),interpolation=cv.INTER_AREA)
            assert small.std()>5,(name,j)
            if last is not None:
                diff=cv.absdiff(last,small)
                delta=diff.mean()
                mx=max(mx,delta)
                hold=hold+1 if diff.max()<2 else 0
                maxhold=max(maxhold,hold)
                marks+=int(np.count_nonzero(diff>=2)>60)
            last=small
        assert frame is not None and not v.read()[0] and maxhold<=max(5,round(fps*.15)) and marks>n*.65,(name,marks,n)
        print(name,n,'frames','moving',marks,'maxhold',maxhold,'maxDelta',round(mx,1),key[:8],flush=True)
    else:
        v.set(cv.CAP_PROP_POS_FRAMES,hero)
        ok,frame=v.read();assert ok
    v.release()
    # Use each clip's own poster. The list shows the 3D side of a paired video.
    a=frame[:,w//2:] if paired else frame
    thumb=cv.resize(a,(160,round(160*h/a.shape[1])),interpolation=cv.INTER_AREA)
    tile='data:image/webp;base64,'+base64.b64encode(cv.imencode('.webp',thumb,[cv.IMWRITE_WEBP_QUALITY,85])[1]).decode()
    return {'key':name,'width':w,'height':h,'n':n,'fps':fps,'tile':tile,'version':key[:10]}
catalogue={'book':[],'source':[]}
for key in display:
    f=clips/(key+'.mp4')
    if not f.exists() and not full:continue
    _,title,dur,_,summary=meta[key]
    i=profiles[key]['i']
    row=register(f,key,poses[key],60,round(dur*60))
    row.update(title=title,info=summary+'。',look=i+1,profile=names[i],duration=dur)
    if key=='overpass':
        row.update(offset=0,cues=[[32,'侧翻'],[177,'掠过'],[249,'点地']],info='前脚侧翻，后脚从上方掠过。根据收藏片段的关键姿势重建。')
    if key=='mist':
        path=clips/'mist-clear.mp4'
        if path.exists() or full:
            clear=register(path,'mist-clear',poses[key],60,row['n'])
            row['alternate']=clear['version']
    catalogue['book'].append(row)
for i,m in enumerate(sources):
    offset=m['start']
    frame=refs[i][1][0]-offset
    row=register(Path(f'tracking/paired{i}.mp4'),f'pair{i+1}',frame/(m['n']-1),int(m['fps']),m['n'],True)
    row.update(title=m['name'],info=tells[i],look=i+1,profile=names[i],offset=offset,cues=[[f-offset,s] for f,s in refs[i]],duration=m['seconds'])
    if i in (1,3,4):
        alternate=register(Path(f'tracking/paired{i}-clear.mp4'),f'pair{i+1}-clear',frame/(m['n']-1),int(m['fps']),m['n'],True)
        row['alternate']=alternate['version']
    catalogue['source'].append(row)
if full:assert set(display)==set(profiles)
if 'media' in sys.argv: sys.exit(0)
icon=lambda m:read('tabler/icons/outline/'+m[1]+'.svg').strip().replace('<svg','<svg aria-hidden="true"')
template=read('screen.tpl')
data=json.dumps(catalogue,ensure_ascii=False,separators=(',',':'))
doc=re.sub(r'@([-a-z0-9]+)@',icon,template.replace('/*SCREEN_CSS*/',read('screen.css')).replace('/*SCREEN_JS*/',read('screen.js'))).replace('/*SCREEN_DATA*/{}',data)
doc+='\n<!-- Tabler Icons\n'+read('tabler/LICENSE')+'\n-->\n'
target=stage/'forma-review.html'
target.write_text(doc,encoding='utf-8')
print(target,len(catalogue['book']),len(catalogue['source']),'bytes',target.stat().st_size,'media',sum(f.stat().st_size for f in pool.glob('*.mp4')))
