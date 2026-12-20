import * as T from './three/build/three.module.js'
import {footPadding,footProportions} from './upstream/src/extremities/foot-shape.js'
import {addFootShapeControls,gapFactor} from './upstream/src/extremities/foot-shape-controls.js'
import {smooth,clamp,normals} from './upstream/src/math/mesh.js'
import toes from './toes.json'
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const canvas=$('#viewport'),stage=$('#stage')
if(!canvas.getContext("webgl2",{alpha:true,antialias:true,preserveDrawingBuffer:true})){stage.innerHTML="<div style='margin:15% 10%'>此视图需要 WebGL 2。请在桌面 Chrome 或 Edge 中开启图形加速后重新打开。</div>";throw Error("No WebGL 2")}
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,3200)
let data=Uint8Array.from(atob('MESH_DATA'),c=>c.charCodeAt(0)).buffer
const [n,skinN,faces]=new Uint32Array(data,0,3), rest=new Int16Array(data,12,3*n),meta=new Int8Array(data,12+6*n,2*n)
const indices=new Uint16Array(data,12+n*8,3*faces)
const pos=new Float32Array(n*3),nor=new Float32Array(n*3),rgb=new Float32Array(n*3)
const geom=new T.BufferGeometry()
for(let [name,a] of Object.entries({position:pos,normal:nor,color:rgb}))geom.setAttribute(name,new T.BufferAttribute(a,3))
geom.setIndex(new T.BufferAttribute(indices,1))
geom.addGroup(0,50300*3,0);geom.addGroup(50300*3,indices.length-50300*3,1)
const skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.71}),plate=new T.MeshPhysicalMaterial({roughness:.27,clearcoat:.45,clearcoatRoughness:.2})
const foot=new T.Mesh(geom,[skin,plate]);foot.frustumCulled=false
scene.add(foot)
const lines=new T.Mesh(geom,new T.MeshBasicMaterial({wireframe:true,color:0x22345c,transparent:true,opacity:.29,depthWrite:false}))
lines.frustumCulled=false;lines.visible=false;foot.add(lines)
scene.add(new T.HemisphereLight(0xfff9f6,0xffede7,1.06))
function light(x,y,z,p,col){let l=new T.DirectionalLight(col,p);l.position.set(x,y,z);scene.add(l)}
light(4,8,4,1.85,0xfffbf7);light(-6,5,-2,1.55,0xfffafa);light(2,1,-7,.45,0xeaf1ff)
const underside=new T.DirectionalLight(0xfff4ee,0);underside.position.set(3,-6,2);scene.add(underside)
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
const initial={length:245,width:96,arch:0,rise:0,anklePadding:0,heelPadding:0,side:1,footFat:0,ballPadding:0,skin:1,nail:0,finish:40,toesLength:0,toesFullness:0,toesPulp:0,toeGapScale:0,toeGap12:0,toeGap23:0,toeGap34:0,toeGap45:0}
for(let toe of names)for(let id of ['Length','Width','Depth','PulpWidth','Pad'])initial[toe+id]=0
const shapes=[[0,0,0,0,0],[-8,22,8,3,0],[-5,4,23,17,7]]
const colors=['#f2dfcb','#e6bca7','#d69576','#b67653','#885139','#593a32']
const nails=['#dc9a91','#f1e6df','#ce8790','#a03142','#63253b','#323546']
let state={...initial},past=[],future=[],mode=0,tab=0,dragStart,spin=false
let width,height,az=.82,el=.625,zoom=1,dx=0,dy=0,view=0,anim=null
const U=new T.Vector3(1,0,0),F=new T.Vector3(0,0,1),delta=new T.Vector3()
function deform(){
 let c=footProportions(state,names),padding=footPadding(c,U,F,137)
 let rgbBase=new T.Color(colors[c.skin])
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
   let gap=gapFactor(c,Math.min(3,i))-1;if(gap<0)gap*=.42
   const dilation=c[id+'Width']*.01
   X+=effect*((x-center)*(dilation+c[id+'PulpWidth']*.006*smooth(.4,.8,q))+(1.55-i)*(gap*(.68+2.2*q)+dilation*16))
   Y+=effect*((y-r*.12)*c[id+'Depth']*.01+c[id+'Pad']*smooth(.5,.84,q))
   Z+=Math.max(0,z-joint)*c[id+'Length']*.01
  }
  X*=1+(c.width/96-1)*(.24+.76*smooth(36,161,z))
  pos[j]=X;pos[j+1]=Math.max(0,Y);pos[j+2]=Z
  minZ=Math.min(minZ,Z);maxZ=Math.max(maxZ,Z)
  const ao=1-clamp(meta[2*k+1]/130,-.05,.83)*.88
  const warm=(.7*smooth(164,215,z)+.3*smooth(50,0,z))*smooth(50,16,y)
  const shade=ao*(.76+.24*smooth(0,18,y))*(.94+.06*smooth(65,143,y))
  rgb[j]=rgbBase.r*shade*(1+.06*warm);rgb[j+1]=rgbBase.g*shade*(1-.11*warm);rgb[j+2]=rgbBase.b*shade*(1-.1*warm)
 }
 const lengthScale=c.length/(maxZ-minZ)
 for(let k=2;k<pos.length;k+=3)pos[k]=(pos[k]-(maxZ+minZ)*.5)*lengthScale
 normals(pos,indices,nor)
 for(let a of Object.values(geom.attributes))a.needsUpdate=true
 foot.scale.x=c.side;shadow.scale.x=c.side
 plate.color.set(nails[c.nail]);plate.roughness=.55-.0046*c.finish;plate.clearcoat=c.finish/100
 skin.roughness=.87-.0028*c.finish
 updateShadow()
}
const mask=document.createElement('canvas');mask.width=mask.height=480
function updateShadow(){
 let ct=shadows.getContext('2d'),m=mask.getContext('2d')
 ct.clearRect(0,0,480,480)
 for(const [maxH,blur,opacity,offset] of [[65,26,.17,7],[22,9,.18,3],[6,3,.24,0]]){
  m.clearRect(0,0,480,480);m.beginPath()
  for(let k=0;k<skinN*3;k+=6)if(pos[k+1]<maxH)m.rect(pos[k]+237-offset,pos[k+2]+237-offset,6,6)
  m.fill();ct.globalAlpha=opacity;ct.filter='blur('+blur+'px)';ct.drawImage(mask,0,0)
 }
 tex.needsUpdate=true
}
function pose(camera,a,e,r,xoff=0,yoff=0,center=57){
 const dir=new T.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e))
 camera.position.copy(dir).multiplyScalar(820);camera.position.y+=center;camera.lookAt(0,center,0)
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
function span(){return Math.max(343,(width<620?337:319)*width/height)/zoom}
function render(){
 underside.intensity=2.6*smooth(0,-.96,el)
 const r=span()/2
 pose(cam,az,el,r,dx*r*2/width,(dy+(height>490?14:4))*r*2/width,51-49*Math.abs(Math.sin(el))**6)
 grid.material.opacity=.21*smooth(.04,.48,el);grid.visible=el>.04
 shadow.visible=el>0;shadow.material.opacity=smooth(0,.12,el)
 renderer.render(scene,cam);compass()
}
function resize(){
 width=stage.clientWidth;height=stage.clientHeight;renderer.setPixelRatio(Math.min(2,devicePixelRatio*1.35));renderer.setSize(width,height,false);render()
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
const groupA=[['length','足长',210,285,'mm'],['width','前掌宽度',78,116,'mm'],['arch','足弓高度',-80,100],['rise','脚背高度',-100,100],['anklePadding','脚踝粗细',...native.anklePadding]]
const groupB=[['toesLength','整体趾长'],['toesFullness','足趾粗细'],['toeGapScale','趾间距'],...names.map((name,i)=>[name+'Length',['拇趾','第二趾','第三趾','第四趾','小趾'][i]+'长度',-22,24])]
const groupC=[['finish','表面光泽',0,100],['footFat','整体饱满度'],['heelPadding','足跟饱满度'],['ballPadding','前掌饱满度']]
function ranges(group){return group.map(([key,label,lo,hi,unit='%'])=>`<div class="param"><div class="row"><label for="${key}">${label}</label><output for="${key}"></output></div><input id="${key}" type="range" min="${lo??native[key][0]}" max="${hi??native[key][1]}" value="${state[key]}" data-unit="${unit}"></div>`).join('')}
function swatches(id,arr,label){return '<h2>'+label+'</h2><div class="colors">'+arr.map((color,i)=>`<button class="swatch" data-prop="${id}" data-index="${i}" style="--c:${color}" aria-label="${label} ${i+1}"></button>`).join('')+'</div>'}
function select(s,i){all(s).forEach((b,j)=>{b.classList.toggle('active',j===i);b.setAttribute('aria-pressed',j===i)})}
const rule='<div class="rule"></div>'
function panel(){
 select('.tabs button',tab)
 const presets='<h2>基础脚型</h2><div id="presets">'+['埃及型','希腊型','罗马型'].map((t,i)=>`<button class="preset"><b><img alt="" src="${previews[i]}"></b><svg
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  class="icon icon-tabler icons-tabler-outline icon-tabler-check"
>
  <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
  <path d="M5 12l5 5l10 -10" />
</svg>${t}</button>`).join('')+'</div>'
 const surface=swatches('skin',colors,'模型肤色')
 $('#panel').innerHTML=[presets+rule+ranges(groupA)+rule+surface,'<h2>整体比例</h2>'+ranges(groupB.slice(0,3))+rule+'<h2>单趾调整</h2>'+ranges(groupB.slice(3)),surface+rule+swatches('nail',nails,'趾甲颜色')+rule+ranges(groupC)][tab]
 all('.preset').forEach((b,i)=>b.onclick=()=>change(()=>applyShape(i)))
 all('.swatch').forEach(b=>b.onclick=()=>change(()=>state[b.dataset.prop]=+b.dataset.index))
 all('input').forEach(input=>{
  input.oninput=()=>{dragStart??={...state};state[input.id]=Number(input.value);sync()}
  input.onchange=finish
 })
}
function sync(){
 select('#sides button',state.side===1?1:0)
 select('.preset',shapes.findIndex(s=>names.every((name,i)=>state[name+'Length']===s[i])))
 for(let b of all('.swatch')){let ok=state[b.dataset.prop]===+b.dataset.index;b.classList.toggle('active',ok);b.setAttribute('aria-pressed',ok)}
 for(let r of all('input')){
  const v=state[r.id];r.value=v;r.style.setProperty('--v',100*(v-r.min)/(r.max-r.min)+'%')
  r.previousElementSibling.lastElementChild.innerHTML=v+'<small>'+r.dataset.unit+'</small>'
 }
 deform();render();historyUI()
}
function historyUI(){$('#undo').disabled=!past.length;$('#redo').disabled=!future.length}
function push(before){
 if(JSON.stringify(state)!==JSON.stringify(before)){past.push(before);if(past.length>80)past.shift();future=[]}
 historyUI()
}
function finish(){if(dragStart){push(dragStart);dragStart=null}}
function change(f){finish();let before={...state};f();push(before);sync()}
function recall(a,b){finish();if(a.length){b.push(state);state=a.pop();sync()}}
$('#undo').onclick=()=>recall(past,future)
$('#redo').onclick=()=>recall(future,past)
$('#clear').onclick=()=>change(()=>{
 for(let [key] of [groupA,groupB,groupC][tab])state[key]=initial[key]
 if(tab===0){applyShape(0);state.skin=initial.skin}
 if(tab===2){state.nail=0;state.skin=initial.skin}
})
$('#reset').onclick=()=>{change(()=>state={...initial});setView(0);setMode(0);lines.visible=false;$('#wire').classList.remove('active')}
all('.tabs button').forEach((b,i)=>b.onclick=()=>{tab=i;panel();sync()})
all('#sides button').forEach((b,i)=>b.onclick=()=>{change(()=>state.side=i?1:-1);if(view===2||view===3)setView(view)})

let frameId,last
function stop(){spin=false;anim=null;$('#spin').classList.remove('active');cancelAnimationFrame(frameId)}
function frame(now){
 if(spin)az+=Math.min(.04,(now-last)*.00047)
 if(anim){
  let t=clamp((now-anim.start)/330,0,1),w=smooth(0,1,t)
  ;[az,el,dx,dy,zoom]=anim.from.map((v,i)=>v+(anim.to[i]-v)*w)
  if(t>=1)anim=null
 }
 last=now;render()
 if(anim||spin)frameId=requestAnimationFrame(frame)
}
function setView(i){
 stop();view=i;select('#views button',i)
 const half=Math.PI/2-.0001
 const [a,e]=[[.82,.625],[0,half],[state.side*half,.045],[-state.side*half,.045],[0,-half]][i]
 anim={start:performance.now(),from:[az,el,dx,dy,zoom],to:[az+Math.atan2(Math.sin(a-az),Math.cos(a-az)),e,0,0,(i===1||i===4)?Math.min(1,span()*zoom*height/(365*width)):1]}
 frameId=requestAnimationFrame(frame)
}
all('#views button').forEach((b,i)=>b.onclick=()=>setView(i))
function setMode(m){mode=m;select('#orbit,#pan',m);canvas.style.cursor=m?'move':'grab'}
$('#orbit').onclick=()=>setMode(0);$('#pan').onclick=()=>setMode(1)
$('#fit').onclick=()=>setView(view)
$('#wire').onclick=e=>{lines.visible=!lines.visible;e.currentTarget.classList.toggle('active',lines.visible);render()}
$('#spin').onclick=e=>{if(spin)return stop();stop();view=0;select('#views button',0);spin=true;last=performance.now();e.currentTarget.classList.add('active');frameId=requestAnimationFrame(frame)}
const touches=new Map()
function pinch(){const [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 stop();canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button!==0||mode||e.shiftKey})
}
canvas.onpointermove=e=>{
 const p=touches.get(e.pointerId);if(!p)return
 const x=e.clientX-p.x,y=e.clientY-p.y
 const d=touches.size===2?pinch():0
 p.x=e.clientX;p.y=e.clientY
 if(d){zoom=clamp(zoom*pinch()/d,.48,4);dx+=x*.5;dy-=y*.5}
 else if(p.pan){dx+=x;dy-=y}
 else{az-=x*.009;el=clamp(el+y*.009,-1.5707,1.5707);view=0;select('#views button',0)}
 render()
}
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>touches.delete(e.pointerId)
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0012),.48,4);render()},{passive:false})
window.onkeydown=e=>{
 if(e.key.toLowerCase()==='f')setView(view)
 if(e.ctrlKey||e.metaKey){
 if(e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'#redo':'#undo').click()}
 if(e.key.toLowerCase()==='y'){e.preventDefault();$('#redo').click()}
 }
}
$('#save').onclick=()=>{
 render()
 const c=document.createElement('canvas'),ct=c.getContext('2d')
 c.width=canvas.width;c.height=canvas.height;ct.fillStyle='#f2f3f5';ct.fillRect(0,0,c.width,c.height);ct.drawImage(canvas,0,0)
 const a=document.createElement('a');a.download='Forma-'+Date.now()+'.png';a.href=c.toDataURL('image/png');a.click()
}
thumbnails();resize();panel();sync();new ResizeObserver(resize).observe(stage)
