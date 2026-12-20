from pathlib import Path
import base64,re,subprocess
def read(p):return Path(p).read_text(encoding='utf8')
def icons(s):
 return re.sub(r'@([-a-z0-9]+)@',lambda m:read('tabler/icons/outline/'+m[1]+'.svg').strip(),s)
lib=read('upstream/src/skin/library.js')
Path('library.js').write_text(lib[lib.index('export function packSample'):lib.index('async function readMap')]+lib[lib.index('export const libraryGLSL'):],encoding='utf8')
a=read('app.js')+read('events.js')
a=a[:a.index('let data=')]+read('original.js')+a[a.index('scene.add(new T.HemisphereLight'):]
a=a[:a.index('function deform(){')]+'function deform(){studioFit()}\n'+a[a.index('const mask=document'):]
imports=re.findall(r'^import .*$',a,flags=re.M)
a='\n'.join(imports)+'\nasync function start(){\n'+re.sub(r'^import .*$', '',a,flags=re.M)+'\n$("#busy").remove()} start().catch(e=>{console.error(e.stack);document.getElementById("busy").textContent="模型加载失败 · "+e.message})'
a=a.replace('length:245','edge:1,texture:78,nailWidth:0,length:245').replace("['finish','表面光泽',0,100]","['texture','皮肤纹理',0,100],['finish','表面光泽',0,100],['edge','甲缘长度',-5,15,'mm'],['nailWidth','甲面宽度',-15,15]")
a=a.replace("v+'<small>'","(r.id==='edge'?((v+1)/10).toFixed(1):v)+'<small>'")
a=a.replace('dragStart=null}}','dragStart=null;deform();render()}}')
a=a.replace("skin:0};applyShape","skin:1};applyShape").replace('#e6bca7','#e7baa9')
a=a.replace("$('#views button')","$('#views button')")
a=a.replace("model.rotation.y=yaw","model.rotation.y=yaw")
a=a.replace('let width,height','let width,height')
a=a.replace('new T.HemisphereLight(0xfff9f6,0xffede7,1.06)','new T.HemisphereLight(0xfffbfe,0xffefe8,.94)').replace('4,8,4,1.85','3,8,6,1.82').replace('-6,5,-2,1.55','-4,3,-5,1.82')
a=a.replace('function span(){','function span(){')
a=a.replace('thumbnails();resize();panel();sync();','thumbnails();resize();panel();sync();')
a=a.replace('az=.82,el=.625','az=.70,el=.66').replace('[[.82,.625]','[[.70,.66]').replace('[0,-half]]','[0,-half],[.29*state.side,1.07]]').replace('let frameId,last','let frameId,last,focus=0').replace('az,el,dx,dy,zoom]','az,el,dx,dy,zoom,focus]').replace('365*width)):1]', '365*width)):i===5?Math.min(3.75,span()*zoom/146,span()*zoom*height/(147*width)):1,i===5?1:0]').replace('renderer.render(scene,cam);compass()','cam.position.addScaledVector(new T.Vector3(0,14-(51-49*Math.abs(Math.sin(el))**6),state.length*.373),focus);cam.updateMatrixWorld();renderer.render(scene,cam);compass()')
a=a.replace('for(let k=0;k<skinN*3;k+=6)','for(let k=0;k<skinN*3;k+=3)').replace('pos[k]+237-offset,pos[k+2]+237-offset,6,6','pos[k]+236-offset,pos[k+2]+236-offset,8,8')
a=a.replace('if(view===2||view===3)','if(view===2||view===3||view===5)').replace('function setView(i){','function setView(i){')
a=a.replace('skin:1,nail:0,finish:40','skin:1,nail:0,finish:52')
a=a.replace('width:96,arch:0','width:94,arch:0')
a=a.replace('function render(){','''let fineTimer=0,wheeling=0
function render(full=false){
 const low=!full&&(dragStart||anim||spin||touches.size||performance.now()<wheeling)
 const target=low?Math.min(1,695/Math.max(width,height)):Math.min(2,devicePixelRatio*1.35)
 if(renderer.getPixelRatio()!==target)renderer.setPixelRatio(target)
 clearTimeout(fineTimer)
 if(low)fineTimer=setTimeout(()=>{if(!spin&&!anim)render(true)},240)
''').replace('e.preventDefault();zoom=','e.preventDefault();wheeling=performance.now()+160;zoom=').replace("$('#save').onclick=()=>{\n render()","$('#save').onclick=()=>{\n render(true)").replace('deform();render();historyUI()','if(dragStart){cancelAnimationFrame(inputFrame);inputFrame=requestAnimationFrame(()=>{deform();render()})}else{deform();render()}historyUI()').replace('let fineTimer=0','let inputFrame=0,fineTimer=0').replace('function finish(){if(dragStart){','function finish(){if(dragStart){cancelAnimationFrame(inputFrame);')
a=a.replace('thumbnails();resize();panel();sync();','thumbnails();panel();deform();resize();historyUI();sync();').replace('new ResizeObserver(resize)','new ResizeObserver(()=>{if(stage.clientWidth!==width||stage.clientHeight!==height)resize()})')
Path('entry.js').write_text(icons(a),encoding='utf8')
subprocess.check_call(['esbuild/esbuild.exe','entry.js','--bundle','--minify','--alias:three=./three/build/three.module.js','--outfile=out.js'])
s=read('out.js')
for key,file in [('FOOT_BIN','feet.gz'),('MAP_COLOR','porcelain-color.png'),('MAP_GRAY','porcelain-gray.png'),('MAP_NORMAL','porcelain-normal.png')]:
 assert s.count(key)==1
 s=s.replace(key,base64.b64encode(Path(file).read_bytes()).decode())
doc=icons(read('index.in')).replace('足型工作室','足型工作室 · Studio').replace('</style>','#busy{position:absolute;z-index:4;inset:0;display:grid;place-items:center;background:#f3f4f7;font-size:14px;color:#545869} </style>').replace('<section id="stage">','<section id="stage"><div id="busy">正在加载 Humanoit 足模与 2K 皮肤纹理…</div>').replace('/*APP*/',s)
doc=doc.replace('<button>足底</button>','<button>足底</button><button>趾部</button>').replace('padding:0 10px}#tools','padding:0 8px}#tools').replace('</style>','@media(max-width:375px){#views button{padding:0 6px}#views svg{display:none}}</style>')
licenses='\n'.join(read(f+'/LICENSE') for f in ['upstream','three','tabler','node_modules/fflate'])+'\n'+read('upstream/public/licenses/Unreal-Engine.txt')
Path('../outputs/forma-studio.html').write_text(doc+'\n<!--\nLocal use only. Humanoit 29ef3b4 / Three.js / Tabler / fflate. Epic body model subject to Unreal Engine EULA.\n'+licenses.replace('-->','-- >')+'\n-->',encoding='utf8')
