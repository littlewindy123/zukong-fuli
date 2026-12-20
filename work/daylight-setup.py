from pathlib import Path
import shutil
def r(n):return Path(n).read_text('utf-8-sig')
def w(n,txt):Path(n).write_text(txt,encoding='utf8')
b=Path('before-softlight')
b.mkdir(exist_ok=True)
for x in ('camera.js','runway.js','shop.in','shop.js','shop.css','softstudio.js','catalog.json','bake-hook.js'):
 if not (b/x).exists():shutil.copy2(x,b/x)
u=r(b/'runway.js')
a=u.index('const sun=')
v=u.index('const probe=',a)
u=u[:a]+"""const sun=new T.DirectionalLight(), back=new T.DirectionalLight(0xe7f0ff)
const sideLight=new T.DirectionalLight(0xfff3ef)
const domeLight=new T.HemisphereLight(0xfffcff,0xffeee6)
const beautyFill=new T.DirectionalLight(0xfffaf7)
scene.add(sun,back,sideLight,domeLight,beautyFill)
back.position.set(6,2,-4);sideLight.position.set(1,4,-8)
const moods=[
 // name, key xyz, intensity, key color, rim, bounce, shadow, camera fill, edge
 ['顶部柔光',-285,1976,514,1.54,0xfff9f4,.61,1.17,.46,.85,.24],
 ['窗边日光',-987,1510,696,2.08,0xfff8f1,.93,.84,.59,.45,.3],
 ['柔和阴天',610,1210,1530,1.31,0xf2f4ff,.74,1.24,.38,.48,.28],
 ['暖色夕阳',-1450,1023,689,2.37,0xffe4ca,.91,.9,.74,.48,.31]
]
let lighting=0, fillPercent=100
function setLights(i){
 lighting=i
 const [label,x,y,z,p,c,rim,ambient,shade,fill,edge]=moods[i]
 sun.position.set(x,y,z);sun.intensity=p;sun.color.setHex(c)
 sun.shadow.intensity=shade;back.intensity=rim;sideLight.intensity=edge
 domeLight.intensity=ambient;beautyFill.intensity=fill*fillPercent*.01
 renderer.shadowMap.needsUpdate=true
}
""" + u[v:]
u=u.replace('sun.position.set(-987,1510,696);','setLights(0);')
w('runway.js',u)
w('camera.js',r(b/'camera.js').replace(' cam.focus=clamp',' beautyFill.position.set(Math.sin(a+.18),.18+.16*Math.sin(e),Math.cos(a+.18))\n cam.focus=clamp'))
w('shop.in',r(b/'shop.in').replace('窗边日光','顶部柔光').replace('切换光线','切换光线，在肤色与甲色中可调整补光'))
w('softstudio.js',r(b/'softstudio.js').replace('1.033-.24*dot(r,r)','1.027-.129*dot(r,r)').replace('vec3(1.055))*1.031','vec3(1.025))*1.024'))
j=r(b/'shop.js')
j=j[:j.index('let lighting=0')]+"""const fillKey='forma.softlight.fill.v1'
try{
 const saved=localStorage.getItem(fillKey)
 if(saved!==null&&Number.isFinite(Number(saved)))fillPercent=clamp(Number(saved),0,200)
}catch{}
setLights(0)
$('#light').onclick=()=>{
 setLights((lighting+1)%moods.length)
 $('#light span').textContent=moods[lighting][0]
 render()
}
function exposureControl(){
 return '<div class="row"><label for="fillPower">镜头补光</label><output for="fillPower">'+fillPercent+'%</output></div><input type="range" id="fillPower" min="0" max="200" step="5" value="'+fillPercent+'"><div class="fillTips"><span>所有穿搭共用</span><button type="button" id="restoreFill">恢复 100%</button></div>'
}
function setFill(x,preview){
 fillPercent=x
 beautyFill.intensity=moods[lighting][9]*x*.01
 $('#fillPower').value=x
 $('output[for="fillPower"]').value=x+'%'
 if(preview){drawMotion();settleSoon()}else{
  try{localStorage.setItem(fillKey,String(x))}catch{}
  render()
 }
}
box.addEventListener('click',e=>{if(e.target.id==='restoreFill')setFill(100,false)})
box.addEventListener('change',e=>{if(e.target.id==='fillPower')setFill(e.target.valueAsNumber,false)})
""" +j[j.index('function toast('):]
j=j.replace(" chips('skin',colors,'肤色')", " exposureControl()+chips('skin',colors,'肤色')").replace(' const r=e.target;if(!ranges[r.id])return',""" const r=e.target;if(r.id==='fillPower'){setFill(r.valueAsNumber,true);return}
 if(!ranges[r.id])return""")
w('shop.js',j)
w('shop.css',r(b/'shop.css')+"""
.fillTips{display:flex;justify-content:space-between;align-items:center;color:var(--muted);font-size:12px}
.fillTips button{font-size:12px;color:var(--accent);min-height:24px;padding:0 5px}
""")
