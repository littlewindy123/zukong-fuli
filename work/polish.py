from pathlib import Path
p=Path("five.py")
s=p.read_text(encoding='utf8')
s=s.replace("a=a.replace('function thumbnails()", """c=c.replace(" renderer.setPixelRatio(1);renderer.setSize(410,Math.round(410*aspect),false)"," let rendering=false").replace(" grid.visible=false;shadow.visible=true;shadow.material.opacity=.78;underside.intensity=0","").replace("  if(!bank.has(key)){",'''  if(!bank.has(key)){
   if(!rendering){rendering=true;renderer.setPixelRatio(1);renderer.setSize(410,Math.round(410*aspect),false)
   grid.visible=false;shadow.visible=true;shadow.material.opacity=.78;underside.intensity=0}''').replace("state=saved;lines.visible=oldWire;deform();resize()","state=saved;lines.visible=oldWire;if(rendering){deform();resize()}")
c=c.replace('target="_blank"','target="_blank" title="在抖音打开原作，可能播放声音"')
a=a.replace('function thumbnails()""")
s=s.replace("足型工作室 · 五款对照').replace('</style>", "足型工作室 · 五款对照',1).replace('</style>")
p.write_text(s,encoding='utf8')
p=Path('gallery.in')
s=p.read_text(encoding='utf-8-sig').replace('赞数为筛选时的作品数据，点击账号可查看原作。','赞数取自筛选时的抖音页面。点击账号会打开原作，可能有声音。')
p.write_text(s,encoding='utf8')
