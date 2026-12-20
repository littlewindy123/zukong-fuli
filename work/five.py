from pathlib import Path
import base64,re,subprocess
def read(p):return Path(p).read_text(encoding='utf-8-sig')
def icons(s):
 return re.sub(r'@([-a-z0-9]+)@',lambda m:read('tabler/icons/outline/'+m[1]+'.svg').strip(),s)
a=read('entry.js')
c=read('collection.js')
c=read('profiles.js')+'\n'+c[c.index('const defaults='):]
c=c.replace('forma.variants.v1','forma.five.20').replace("designs[i].basis+' '+designs[i].fit", "designs[i].basis+designs[i].fit+' 尺寸为设计值。'").replace('资料 ↗','@${d.source} ↗').replace('<br>${d.fit}','').replace('<small>${edits','<em>${d.likes} 万赞</em><small>${edits').replace("finish();stop();keep()","finish();stop();keep();clearTimeout(fineTimer);document.querySelector('main').inert=true;document.querySelector('header').inert=true").replace(' finish();stop()\n current',' finish();stop();document.querySelector("main").inert=false;document.querySelector("header").inert=false\n current')
c=c.replace('panel();sync()','panel();sync();if([2,3,5].includes(view))setView(view)').replace('.47,.97,110,44,5,1.68','.45,.96,103,44,5,1.55').replace('1.5707,92,0,0,1.83','1.5707,89,0,0,1.68').replace('1.57,.10,158,64,0,.81','1.57,.10,154,66,0,.84')
c=c.replace('const bank=new Map()', '''const baked='''+(read('pre5.json') if Path('pre5.json').exists() else '{}')+''' 
const bank=new Map()
for(let i=0;i<5;i++)for(let j=0;j<8;j++){
 const data=baked[j]?.[i]
 if(data)bank.set(JSON.stringify([j%4,{...defaults[i],side:1,...(j>=4?{skin:1,nail:0,finish:46,texture:78}:{})}]),data)
}''')
c=c.replace(" renderer.setPixelRatio(1);renderer.setSize(410,Math.round(410*aspect),false)"," let rendering=false").replace(" grid.visible=false;shadow.visible=true;shadow.material.opacity=.78;underside.intensity=0","").replace("  if(!bank.has(key)){",'''  if(!bank.has(key)){
   if(!rendering){rendering=true;renderer.setPixelRatio(1);renderer.setSize(410,Math.round(410*aspect),false)
   grid.visible=false;shadow.visible=true;shadow.material.opacity=.78;underside.intensity=0}''').replace("state=saved;lines.visible=oldWire;deform();resize()","state=saved;lines.visible=oldWire;if(rendering){deform();resize()}")
c=c.replace('target="_blank"','target="_blank" title="在抖音打开原作，可能播放声音"')
a=a.replace('function thumbnails(){','function thumbnails(){if(baked.p){previews.push(...baked.p);return}')
a=a.replace('let state={...initial},past=[],future=[],mode=0,tab=0,dragStart,spin=false',c).replace("digits[id+'NailCorners']=18","digits[id+'NailCorners']=c.rounding??18").replace('基础脚型','趾长排列')
a=a.replace(" historyUI()\n}\nfunction finish"," historyUI();keep()\n}\nfunction finish").replace('state=a.pop();sync()','state=a.pop();keep();sync()').replace('change(()=>state={...initial})','change(()=>state={...defaults[current]})').replace('state[key]=initial[key]','state[key]=defaults[current][key]').replace('if(tab===0){applyShape(0);state.skin=initial.skin}','if(tab===0){for(let id of names)state[id+"Length"]=defaults[current][id+"Length"];state.skin=defaults[current].skin}').replace('state.nail=0;state.skin=initial.skin','state.nail=defaults[current].nail;state.skin=defaults[current].skin')
a=a.replace('window.onkeydown=e=>{',"window.onkeydown=e=>{if(!$('#gallery').hidden)return;").replace('thumbnails();panel();deform();resize();historyUI();sync();new ResizeObserver(()=>{','setup5();thumbnails();deform();resize();openStudy(0);new ResizeObserver(()=>{if(boardBusy)return;').replace('$("#busy").remove()}','await compare();$("#busy").remove()}')
a=a.replace("'#f2dfcb','#e7baa9','#d69576'","'#f7d8ca','#eac1af','#dca98b'").replace("'#f1e6df','#ce8790','#a03142','#63253b','#323546'","'#e4a0a4','#ec7394','#c091c5','#127481','#141828','#a03142','#f9e6df'")
plate='upstream/src/extremities/toe-plates.js'
plate2=plate.replace('toe-plates','forma-toe-plates')
Path(plate2).write_text(read(plate).replace("new T.Color(look.nailColor??'#edc5b7')","new T.Color(look.nailColor==='#e4a0a4' && (id==='indextoe'||id==='ringtoe')?'#c3cddd':(look.nailColor??'#edc5b7'))"),encoding='utf8')
a=a.replace(plate,plate2)
Path('five.js').write_text(a,encoding='utf8')
v=read('v2.py');tail=v[v.index("subprocess.check_call("):].replace("'entry.js'","'five.js'").replace("forma-studio.html","forma-five.html")
exec(tail[:tail.index("licenses=")])
doc=doc.replace('足型工作室 · Studio','足型工作室 · 五款对照',1).replace('</style>',read('five.css')+'</style>').replace('<script>',icons(read('gallery.in'))+'<script>',1)
doc=doc.replace('<button class="icon" id="undo"',icons('<button id="compare" title="五款对照">@layout-grid@<span>五款对照</span></button><button class="icon" id="undo"')).replace('重置全部','重置当前款').replace('<aside><div class="head"><h1>足型调整</h1>','<aside><div id="choose"></div><div class="head"><h1 id="studyName"></h1>').replace('<div class="tabs">','<div id="sourceNote"></div><div class="tabs">')
exec(tail[tail.index("licenses="):])
