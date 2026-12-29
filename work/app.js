import * as T from './three/build/three.module.js'
import {footPadding,footProportions} from './upstream/src/extremities/foot-shape.js'
import {addFootShapeControls,gapFactor} from './upstream/src/extremities/foot-shape-controls.js'
import {smooth,clamp,normals} from './upstream/src/math/mesh.js'
import toes from './toes.json'
import {makeNailFinish} from './nail-finish.js'
import {setupLanguage,translate,t} from './labels.js'
import {makeToeRig,duration} from './toe-rig.js'
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const canvas=$('#viewport'),stage=$('#stage')
if(!canvas.getContext("webgl2",{alpha:true,antialias:true,preserveDrawingBuffer:true})){
 stage.innerHTML='<p class="webgl-error" data-text="webgl"></p>'
 setupLanguage()
 throw Error('No WebGL 2')
}
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,3200)
let data=Uint8Array.from(atob('MESH_DATA'),c=>c.charCodeAt(0)).buffer
const [n,skinN,faces]=new Uint32Array(data,0,3), rest=new Int16Array(data,12,3*n),meta=new Int8Array(data,12+6*n,2*n)
const indices=new Uint16Array(data,12+n*8,3*faces)
const pos=new Float32Array(n*3),nor=new Float32Array(n*3),rgb=new Float32Array(n*3)
const geom=new T.BufferGeometry()
for(let [name,a] of Object.entries({position:pos,normal:nor,color:rgb}))geom.setAttribute(name,new T.BufferAttribute(a,3))
geom.setIndex(new T.BufferAttribute(indices,1))
const nailStart=indices.findIndex(i=>i>=skinN)
geom.addGroup(0,nailStart,0);geom.addGroup(nailStart,indices.length-nailStart,1)
const skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.71}),plate=new T.MeshPhysicalMaterial({roughness:.27,clearcoat:.45,clearcoatRoughness:.2})
const paint=makeNailFinish(geom,plate,skinN,toes.length)
const foot=new T.Mesh(geom,[skin,plate]);foot.frustumCulled=false
scene.add(foot)
const rig=makeToeRig(foot,toes,rest,meta,skinN,pos)
let time=0,playing=false,showJoints=false,detail=false,focus=0
for(const key of ['position','normal'])geom.attributes[key].setUsage(T.DynamicDrawUsage)
const lines=new T.Mesh(geom,new T.MeshBasicMaterial({wireframe:true,color:0x22345c,transparent:true,opacity:.29,depthWrite:false}))
lines.frustumCulled=false;lines.visible=false;foot.add(lines)
const sky=new T.HemisphereLight(0xfff9f6,0xffede7,1.06)
scene.add(sky)
function light(x,y,z,p,col){let l=new T.DirectionalLight(col,p);l.position.set(x,y,z);scene.add(l);return l}
const keyLight=light(4,8,4,1.85,0xfffbf7)
const fillLight=light(-6,5,-2,1.55,0xfffafa)
const rimLight=light(2,1,-7,.45,0xeaf1ff)
const underside=new T.DirectionalLight(0xfff4ee,0);underside.position.set(5,-4,3);scene.add(underside)
const plane=new T.PlaneGeometry(480,480)
plane.rotateX(-Math.PI/2)
const shadows=document.createElement('canvas');shadows.width=shadows.height=480
const tex=new T.CanvasTexture(shadows)
const shadow=new T.Mesh(plane,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,color:0x402921}))
shadow.position.set(0,-.5,0);scene.add(shadow)
const grid=new T.GridHelper(1200,60,0x8d939e,0x8d939e)
grid.material.transparent=true;grid.material.depthWrite=false
grid.material.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 vGrid;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGrid=position;')
 s.fragmentShader='varying vec3 vGrid;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=smoothstep(0.,1.,max(0.,1.-length(vGrid.xz)/405.));')
}
grid.position.y=-1;scene.add(grid)
const names=['bigtoe','indextoe','middletoe','ringtoe','littletoe'],native={}
addFootShapeControls((_,group,id,label,min,max)=>native[id]=[min,max])
// Share the backdrop stops between the CSS stage and PNG export.
const backdrops=[
 ['#fffdf9','#edf1f0','#e1e8e8'],
 ['#304357','#152235','#081323'],
 ['#eef3f6','#dfe6eb','#ced8df']
]
function lightScene(){
 const dusk=state.scene===1,clay=state.scene===2
 const colors=backdrops[state.scene]
 stage.style.background='radial-gradient(ellipse at 48% 42%,'+colors[0]+','+colors[1]+' 67%,'+colors[2]+')'
 stage.classList.toggle('night',dusk)
 sky.intensity=dusk?.65:1.06
 keyLight.intensity=dusk?2.05:1.85
 fillLight.color.set(dusk?0x9cceff:0xfffafa)
 fillLight.intensity=dusk?1.1:1.55
 rimLight.color.set(dusk?0x9ae1ff:0xeaf1ff)
 rimLight.intensity=dusk?2.1:.45
 paint(clay?0:state.pattern,clay?'#b9c6ce':nails[state.nail])
 plate.roughness=clay?.78:.55-.0046*state.finish
 plate.clearcoat=clay?0:state.finish/100
 skin.roughness=clay?.86:.87-.0028*state.finish
 shadow.material.color.set(dusk?0x01040b:0x402921)
}
const initial={scene:0,pattern:0,length:245,width:96,arch:0,rise:0,anklePadding:0,heelPadding:0,side:1,footFat:0,ballPadding:0,skin:1,nail:0,finish:40,toesLength:0,toesFullness:0,toesPulp:0,toeGapScale:0,toeGap12:0,toeGap23:0,toeGap34:0,toeGap45:0}
for(let toe of names)for(let id of ['Length','Width','Depth','PulpWidth','Pad'])initial[toe+id]=0
const shapes=[[0,0,0,0,0],[-8,22,8,3,0],[-5,4,23,17,7]]
const colors=['#f2dfcb','#e9bead','#d69576','#b67653','#885139','#593a32']
const nails=['#d5918c','#f1e6df','#ce8790','#a03142','#63253b','#323546']
let state={...initial},past=[],future=[],mode=0,tab=0,dragStart,spin=false
let width,height,az=.82,el=.625,zoom=1,dx=0,dy=0,view=0,anim=null
const U=new T.Vector3(1,0,0),F=new T.Vector3(0,0,1),delta=new T.Vector3()
const gauss=x=>Math.exp(-x*x)
function deform(){
 let c=footProportions(state,names),padding=footPadding(c,U,F,137)
 // Reserve space for the shortest tip when neighbouring rays close.
 const shortest=Math.min(...names.map(id=>c[id+'Length']))
 const close=.15+.27*smooth(-21,-9,shortest)
 const clay=state.scene===2
 let rgbBase=new T.Color(clay?0xc3cdd2:colors[c.skin])
 let minZ=1e3,maxZ=-1e3
 for(let k=0;k<n;k++){
  let j=3*k,x=rest[j]/100,y=rest[j+1]/100,z=rest[j+2]/100,i=meta[2*k]
  let t=(z-42)/137,h=y/62,u=x+4
  delta.set(0,0,0);if(padding)padding(delta,h,t,u)
  let X=x+delta.x,Y=y+delta.y,Z=z+delta.z
  const arch=Math.exp(-(((z-96)/42)**2))*smooth(-22,20,x)*smooth(58,10,y)
  Y+=arch*c.arch*.135+c.rise*.135*Math.exp(-(((z-109)/47)**2))*smooth(13,54,y)*smooth(100,71,y)
  X+=(x+3)*.14*c.anklePadding*.01*smooth(33,79,y)*smooth(106,74,z)
  if(i>=0){
   const [a,b,e,w,r,joint]=toes[i],id=names[i],q=clamp((z-joint)/(e-joint),0,1),center=a+(b-a)*q
   let effect=smooth(joint-1,joint+17,z)
   let gap=gapFactor(c,Math.min(3,i))-1
   // Preserve the shared web near the outer three roots when closing gaps.
   if(gap<0)gap*=close*(i>=2?smooth(.08,.38,q):1)
   const dilation=c[id+'Width']*.01
   Z+=Math.max(0,z-joint)*c[id+'Length']*.01*smooth(0,.31,q)
   // Widen across the entire ball first. Independent horizontal translations
   // can fold a shared web, especially between the fourth and fifth digits.
   const sweep=202+.2*x-.004*x*x
   // On thin shapes, narrow neighbouring toes at the same resized depth.
   // Otherwise a short fifth toe moves inward ahead of a long fourth toe.
   X+=(x+4)*dilation*smooth(-3,18,(dilation<0?Z:z)-sweep)
   X+=effect*((x-center)*c[id+'PulpWidth']*.006*smooth(.4,.8,q)+(1.55-i)*gap*(.68+2.2*q))
   Y+=effect*((y-r*.12)*c[id+'Depth']*.01+c[id+'Pad']*smooth(.5,.84,q))
  }
  X*=1+(c.width/96-1)*(.24+.76*smooth(36,161,z))
  pos[j]=X;pos[j+1]=Math.max(0,Y);pos[j+2]=Z
  minZ=Math.min(minZ,Z);maxZ=Math.max(maxZ,Z)
  // Broad colour fields follow the contact pads and the knuckles in bind
  // space, so the surface never slides when a joint bends.
  const sole=smooth(28,5,y)
  const pad=gauss((z-173-.18*x+.0047*x*x)/22)
  const heel=gauss((z-27)/25)
  let warm=sole*(.79*pad+.88*heel)
  if(i>=0){
   const q=(z-toes[i][5])/(toes[i][2]-toes[i][5])
   warm+=.91*gauss((q-.78)/.24)+.36*gauss((q-.39)/.16)
  }
  const shade=(1-.92*clamp(meta[2*k+1]/130,-.05,.83))*(.88+.12*smooth(0,18,y))
  if(clay){rgb[j]=rgbBase.r*shade;rgb[j+1]=rgbBase.g*shade;rgb[j+2]=rgbBase.b*shade;continue}
  rgb[j]=rgbBase.r*shade*(1+.13*warm+.04*sole)
  rgb[j+1]=rgbBase.g*shade*(1-.175*warm+.018*sole)
  rgb[j+2]=rgbBase.b*shade*(1-.126*warm+.04*sole)
 }
 const lengthScale=c.length/(maxZ-minZ)
 for(let k=2;k<pos.length;k+=3)pos[k]=(pos[k]-(maxZ+minZ)*.5)*lengthScale
 rig.bind(c.length)
 geom.attributes.color.needsUpdate=true
 foot.scale.x=c.side;shadow.scale.x=c.side
 lightScene()
 applyPose()
}
function applyPose(){
 rig.pose(time)
 normals(pos,indices,nor)
 geom.attributes.position.needsUpdate=geom.attributes.normal.needsUpdate=true
 updateShadow()
}
const mask=document.createElement('canvas');mask.width=mask.height=480
const footprint=new ImageData(480,480),pixels=new Uint32Array(footprint.data.buffer)
function updateShadow(){
 let ct=shadows.getContext('2d'),m=mask.getContext('2d')
 ct.clearRect(0,0,480,480)
 // Project the posed vertices into three contact layers. Rasterize into one
 // reusable buffer instead of creating thousands of canvas paths per frame.
 const c=Math.cos(foot.rotation.x),s=Math.sin(foot.rotation.x)
 pixels.fill(0)
 for(const [maxH,blur,opacity,offset] of [[6,3,.24,0],[22,9,.18,3],[65,26,.17,7]]){
  for(let k=0;k<skinN*3;k+=6){
   if(c*pos[k+1]-s*pos[k+2]+foot.position.y>=maxH)continue
   const x=Math.round(pos[k])+237,z=Math.round(s*pos[k+1]+c*pos[k+2]+foot.position.z)+237
   for(let row=0,p=z*480+x;row<6;row++,p+=480)pixels.fill(0xffffffff,p,p+6)
  }
  m.putImageData(footprint,0,0)
  ct.globalAlpha=opacity;ct.filter='blur('+blur+'px)';ct.drawImage(mask,-offset,-offset)
 }
 tex.needsUpdate=true
}
function pose(camera,a,e,r,xoff=0,yoff=0,center=57,toward=0){
 const dir=new T.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e))
 camera.position.copy(dir).multiplyScalar(820);camera.position.y+=center;camera.position.z+=toward;camera.lookAt(0,center,toward)
 camera.left=-r-xoff;camera.right=r-xoff;camera.top=r*height/width-yoff;camera.bottom=-r*height/width-yoff;camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
const axes=$('#axes').getContext('2d')
function compass(){
 axes.clearRect(0,0,240,240)
 const dirs=[[U,'X','#ce6461'],[new T.Vector3(0,1,0),'Y','#499e82'],[F,'Z','#5379d4']].map(([v,s,col])=>[v.clone().transformDirection(cam.matrixWorldInverse),s,col])
 for(let [v,s,col] of dirs.sort((a,b)=>a[0].z-b[0].z)){
  let x=v.x*83,y=-v.y*83
  axes.strokeStyle=col;axes.lineWidth=4;axes.beginPath();axes.moveTo(120,120);axes.lineTo(120+x,120+y);axes.stroke()
  axes.fillStyle=col;axes.beginPath();axes.arc(120+x,120+y,20,0,7);axes.fill();axes.font='bold 26px Arial';axes.textAlign='center';axes.fillStyle='white';axes.fillText(s,120+x,129+y)
 }
}
function span(){
 // Keep both ends clear of the view picker, including after resizing or
 // leaving the close-up from the sole view.
 const top=smooth(.81,1,Math.abs(Math.sin(el)))
 const fullHeight=width<620?337:319
 const safe=height/Math.max(1,height-2*(height<=270?50:46))
 const fitHeight=fullHeight+(Math.max(365,state.length*Math.max(1.47,safe))-fullHeight)*top
 const full=Math.max(343,fitHeight*width/height)
 const close=Math.max(state.width*1.65,152,(height>490?159:166)*width/height)
 return (full+(close-full)*focus)/zoom
}
function render(){
 underside.intensity=2.6*smooth(0,-.96,el)
 const r=span()/2, center=51-49*Math.abs(Math.sin(el))**6
 pose(cam,az,el,r,dx*r*2/width,(dy+(height>490?14:4))*r*2/width,
   center+(15-center)*focus,focus*state.length*.388)
 grid.material.opacity=.21*smooth(.04,.48,el);grid.visible=el>.04
 shadow.visible=el>0;shadow.material.opacity=smooth(0,.12,el)
 if(showJoints)rig.setScale(2*r/width)
 renderer.render(scene,cam);compass()
}
function resize(){
 width=Math.max(1,stage.clientWidth);height=Math.max(1,stage.clientHeight);renderer.setPixelRatio(Math.min(2,devicePixelRatio*1.35));renderer.setSize(width,height,false);render()
}
const previews=[]
function thumbnails(){
 const saved=state,other=new T.OrthographicCamera(-68,68,68,-68,1,1800)
 renderer.setSize(232,232,false)
 other.position.set(0,600,76);other.up.set(0,0,-1);other.lookAt(0,0,76)
 grid.visible=shadow.visible=false
 for(let i=0;i<3;i++){
  state={...initial,skin:0};applyShape(i);deform()
  renderer.render(scene,other);previews.push(canvas.toDataURL())
 }
 state=saved
}
function applyShape(i){names.forEach((name,k)=>state[name+'Length']=shapes[i][k])}
const groupA=[['length',210,285,'mm'],['width',78,116,'mm'],['arch',-80,100],['rise',-100,100],['anklePadding',...native.anklePadding]]
const groupB=[['toesLength'],['toesFullness'],['toeGapScale'],...names.map(name=>[name+'Length',-22,24])]
const groupC=[['finish',0,100],['footFat'],['heelPadding'],['ballPadding']]
function ranges(group){return group.map(([key,lo,hi,unit='%'])=>`<div class="param"><div class="row"><label for="${key}" data-text="${key}"></label><output for="${key}"></output></div><input id="${key}" type="range" min="${lo??native[key][0]}" max="${hi??native[key][1]}" value="${state[key]}" data-unit="${unit}"></div>`).join('')}
function swatches(id,arr){
 const daylight=tab===0?'<button id="restoreDaylight" data-text="restoreDaylight"></button>':''
 const note=id==='skin'?'<div id="clayInfo" hidden><span id="clayHint" data-text="clayHint"></span>'+daylight+'</div>':''
 const buttons=arr.map((color,i)=>`<button class="swatch" data-prop="${id}" data-index="${i}" style="--c:${color}" data-label="${id}"></button>`)
 return '<h2 data-text="'+id+'"></h2>'+note+'<div class="colors">'+buttons.join('')+'</div>'
}
function select(s,i){all(s).forEach((b,j)=>{b.classList.toggle('active',j===i);b.setAttribute('aria-pressed',j===i)})}
const rule='<div class="rule"></div>'
function panel(){
 select('.tabs button',tab)
 const presets=`<div id="presetHead"><h2 data-text="presets"></h2><button id="study">@focus-auto@ <span data-text="study"></span></button></div><div id="presets">`+['egyptian','greek','roman'].map((key,i)=>`<button class="preset"><b><img alt="" src="${previews[i]}"></b>@check@<span data-text="${key}"></span></button>`).join('')+'</div>'
 const surface=swatches('skin',colors)
 const design='<div id="pattern" role="group" data-label="pattern">'+['solid','french','moon'].map(key=>'<button data-text="'+key+'"></button>').join('')+'</div>'
 const studio='<h2 data-text="lighting"></h2><div id="lighting">'+['daylight','midnight','clay'].map(key=>'<button data-text="'+key+'"></button>').join('')+'</div>'
 $('#panel').innerHTML=[presets+rule+ranges(groupA)+rule+surface,'<h2 data-text="proportions"></h2>'+ranges(groupB.slice(0,3))+rule+'<h2 data-text="individual"></h2>'+ranges(groupB.slice(3)),studio+rule+surface+rule+swatches('nail',nails)+design+rule+ranges(groupC)][tab]
 translate($('#panel'))
 const study=$('#study')
 if(study)study.onclick=()=>{showCurl();$('#timeline').focus({preventScroll:true})}
 const daylight=$('#restoreDaylight')
 if(daylight)daylight.onclick=()=>{
  change(()=>state.scene=0)
  $('.swatch.active').focus()
 }
 all('.preset').forEach((b,i)=>b.onclick=()=>change(()=>applyShape(i)))
 all('#pattern button').forEach((b,i)=>b.onclick=()=>change(()=>state.pattern=i))
 all('#lighting button').forEach((b,i)=>b.onclick=()=>change(()=>state.scene=i))
 all('.swatch').forEach(b=>b.onclick=()=>change(()=>state[b.dataset.prop]=+b.dataset.index))
 all('#panel input').forEach(input=>{
  input.oninput=()=>{dragStart??={...state};state[input.id]=Number(input.value);sync()}
  input.onchange=finish
 })
}
function materialControls(){
 const note=$('#clayInfo')
 if(!note)return
 const clay=state.scene===2
 note.hidden=!clay
 for(const el of all('.swatch,#finish,#pattern button')){
  el.disabled=clay
  if(clay){
   el.title=t('clayHint')
   el.setAttribute('aria-describedby','clayHint')
  }else{
   el.removeAttribute('aria-describedby')
   if(el.tagName==='BUTTON')el.title=el.getAttribute('aria-label')
   else el.removeAttribute('title')
  }
 }
}
function sync(previous=state){
 select('#sides button',state.side===1?1:0)
 select('#lighting button',state.scene)
 select('#pattern button',state.pattern)
 materialControls()
 select('.preset',shapes.findIndex(s=>names.every((name,i)=>state[name+'Length']===s[i])))
 for(let b of all('.swatch')){let ok=state[b.dataset.prop]===+b.dataset.index;b.classList.toggle('active',ok);b.setAttribute('aria-pressed',ok)}
 for(let r of all('#panel input')){
  const v=state[r.id];r.value=v;r.style.setProperty('--v',100*(v-r.min)/(r.max-r.min)+'%')
  r.previousElementSibling.lastElementChild.innerHTML=v+'<small>'+r.dataset.unit+'</small>'
 }
 // The anatomical side follows the selected foot even during undo and redo.
 if(previous.side!==state.side&&(view===2||view===3))setView(view,true)
 deform();render();historyUI()
}
function historyUI(){$('#undo').disabled=!past.length;$('#redo').disabled=!future.length}
function push(before){
 if(JSON.stringify(state)!==JSON.stringify(before)){past.push(before);if(past.length>80)past.shift();future=[]}
 historyUI()
}
function finish(){if(dragStart){push(dragStart);dragStart=null}}
function change(f){finish();const before={...state};f();push(before);sync(before)}
function recall(a,b){
 finish()
 if(!a.length)return
 const before=state
 b.push(before);state=a.pop();sync(before)
}
$('#undo').onclick=()=>recall(past,future)
$('#redo').onclick=()=>recall(future,past)
$('#clear').onclick=()=>change(()=>{
 for(let [key] of [groupA,groupB,groupC][tab])state[key]=initial[key]
 if(tab===0){applyShape(0);state.skin=initial.skin}
 if(tab===2){state.nail=0;state.skin=initial.skin;state.scene=0;state.pattern=0}
})
$('#reset').onclick=()=>{
 setPlaying(false);time=0;stage.classList.remove('detail');detail=false;toggle($('#detail'),false);clockUI();setRig(false);setWire(false)
 change(()=>state={...initial});setView(0);setMode(0)
}
all('.tabs button').forEach((b,i)=>b.onclick=()=>{tab=i;panel();sync()})
all('#sides button').forEach((b,i)=>b.onclick=()=>change(()=>state.side=i?1:-1))
