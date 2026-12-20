import * as T from './three/build/three.module.js'
import {footPadding,footProportions} from './upstream/src/extremities/foot-shape.js'
import {addFootShapeControls,gapFactor} from './upstream/src/extremities/foot-shape-controls.js'
import {smooth,clamp,normals} from './upstream/src/math/mesh.js'
import toes from './toes.json'
import {createNailSeats} from './upstream/src/extremities/nail-seat.js'
import {createNailMask} from './upstream/src/extremities/nails.js'
import {createFootDetail,sourceFootDetail} from './upstream/src/extremities/foot-detail.js'
import {createDigitSculpt} from './upstream/src/extremities/sculpt.js'
import {createToePlates} from './upstream/src/extremities/forma-toe-plates.js'
import {createPatch,reconstruct} from './upstream/src/dynamics/refine.js'
import {gunzipSync} from 'fflate'
import {material} from './skin.js'
async function start(){





const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const canvas=$('#viewport'),stage=$('#stage')
if(!canvas.getContext("webgl2",{alpha:true,antialias:true,preserveDrawingBuffer:true})){stage.innerHTML="<div style='margin:15% 10%'>此视图需要 WebGL 2。请在桌面 Chrome 或 Edge 中开启图形加速后重新打开。</div>";throw Error("No WebGL 2")}
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,3200)








const body=JSON.parse(new TextDecoder().decode(gunzipSync(Uint8Array.from(atob('FOOT_BIN'),c=>c.charCodeAt(0)))))
for(let name of ['jointRotation','jointBase','anchor','weights'])body[name]=Float32Array.from(body[name])
for(let name of ['offsets','jointIds','triangles'])body[name]=Uint32Array.from(body[name])
body.nailMask=createNailMask(body)
const sculpt=createDigitSculpt(body)
const n=body.anchor.length/3,fade=new Float32Array(n).fill(1),patch=createPatch(body,1)(new Uint8Array(n).fill(1))
const restFrame={positions:body.anchor,joints:Float32Array.from(body.jointBase,x=>x*.01),rotations:body.jointRotation}
const rawGeometry=new T.BufferGeometry(),geom=new T.BufferGeometry()
const skin=await material(),foot=new T.Group(),model=new T.Group(),surface=new T.Mesh(geom,skin)
const datum=['shade','footField','footRelief','footVein','footStyle']
for(let k of datum){
 rawGeometry.setAttribute(k,new T.BufferAttribute(new Float32Array(n*4),4))
 geom.setAttribute(k,new T.BufferAttribute(new Float32Array(4*patch.count),4))
}
function interpolate(src,dest,d,parents=patch.parents){
 dest.set(src)
 for(let k=0,i=n*d;k<parents.length;k+=2){
  let a=parents[k]*d,b=parents[k+1]*d
  for(let r=0;r<d;r++)dest[i++]=(dest[a+r]+dest[b+r])*.5
 }
}
const reference=new Float32Array(patch.count*3)
interpolate(body.anchor,reference,3)
geom.setAttribute('anchor',new T.BufferAttribute(reference,3))
geom.setAttribute('position',new T.BufferAttribute(patch.positions,3))
geom.setAttribute('normal',new T.BufferAttribute(patch.normals,3))
const rawMesh=new T.Mesh(rawGeometry,skin)
rawMesh.frustumCulled=false
rawMesh.geometry.setAttribute('position',new T.BufferAttribute(body.anchor,3))
rawMesh.geometry.setDrawRange(0,0);rawMesh.layers.disableAll()
const refined=[1,-1].map(side=>{
 const idx=[],rim=new Map()
 for(let k=0;k<patch.triangles.length;k+=3){
  const a=patch.triangles[k],b=patch.triangles[k+1],c=patch.triangles[k+2]
  if(reference[a*3]*side>=0)continue
  idx.push(a,b,c)
  for(const [i,j] of [[a,b],[b,c],[c,a]]){
   const key=Math.min(i,j)*patch.count+Math.max(i,j)
   if(rim.has(key))rim.delete(key);else rim.set(key,[i,j])
  }
 }
 return {index:new T.Uint32BufferAttribute(idx,1),rim:[...rim.values()]}
})
const cap=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.88}))
cap.frustumCulled=false
function closeTop({rim},p){
 let pos=[],center=new T.Vector3()
 for(const [a] of rim)center.add(new T.Vector3().fromArray(p,a*3))
 center.divideScalar(rim.length)
 for(const [a,b] of rim)pos.push(...center.toArray(),...p.subarray(3*b,3*b+3),...p.subarray(3*a,3*a+3))
 cap.geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));cap.geometry.computeVertexNormals()
}
surface.frustumCulled=false
surface.onBeforeRender=(_,sc,camera)=>{skin.userData.relief.getNormalMatrix(new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,surface.matrixWorld))}
const lines=new T.Mesh(geom,new T.MeshBasicMaterial({wireframe:true,color:0x392e3a,transparent:true,opacity:.25,depthWrite:false}))
lines.frustumCulled=false;lines.visible=false
model.add(surface,rawMesh,lines,cap);foot.add(model);scene.add(foot)
const detail=structuredClone(sourceFootDetail)
for(let side of Object.values(detail))Object.assign(side,{bone:108,tendon:101,toeExtensors:45,cushion:4,veins:51,veinColor:78,veinRelief:53,pigment:90,warmth:47,tipWarmth:28,knuckleWarmth:35,cuticleWarmth:47,nailOcclusion:34,toeOcclusion:74,soleWarmth:45,roughness:60,ankleRidge:42})
const sculptDetail=createFootDetail({body,mesh:rawMesh,settings:detail})
const seats=createNailSeats(body)
let finalPatch,indicesBySide,lastFitted
let plates=null,plateKey='',lastKey=''
const pos=new Float32Array(patch.count*3)
let skinN=0
function studioFit(){
 const c=state,sign=c.side,side=sign>0?'right':'left'
 const look={skin:colors[c.skin],nailColor:nails[c.nail],nailTint:c.nail===0?34:95,footDetail:detail,polishPower:24,polishSize:110,polishAngle:42,polishElevation:53}
 const digits={...c,ankleWidth:-3+c.anklePadding*.105,ankleDepth:c.anklePadding*.065,
  archHeight:4+c.arch*(c.arch<0?.11:.07),instepFullness:c.rise*(c.rise<0?.05:.07),forefootWidth:clamp(c.width-96,-14,16),toeSpacing:Math.max(0,c.toeGapScale)*.014,
  toePacking:40-c.toeGapScale*.4,ballDepth:0,toeBaseFullness:35,littleToeCurve:46,toePlates:100,toePlateGloss:c.finish*.5-25,toePlateFold:-10,toePlateContact:61,toePlateTranslucency:54,toePlateIvory:42,toePlateSatin:38}
 for(let id of names){
  digits[id+'NailEdge']=.1+c.edge/10
  digits[id+'NailSeat']=43
  digits[id+'NailCorners']=c.rounding??18
  digits[id+'NailPlateWidth']=c.nailWidth
  digits[id+'NailBand']=.14
 }
 const key=JSON.stringify({...c,skin:0,nail:0,texture:0,finish:0,edge:0,nailWidth:0})
 const pk=[key,c.finish,c.edge,c.nailWidth].join(':')
 skin.color.set(look.skin);cap.material.color.copy(skin.color).multiplyScalar(1.01)
 skin.roughness=.655-.0029*c.finish
 const sample=skin.userData.settings.skinSample
 sample.set(.103,.009*c.texture,.008*c.texture,.014*c.texture)
 const moved=lastKey!==key; if(moved){
  const frame=sculpt(restFrame,digits)
  const p=frame.positions.slice()
  sculptDetail.update({positions:p,digits})
  for(let j=1;j<p.length;j+=3)if(p[j]>.118){
    const t=p[j]-.118,u=smooth(.118,.185,p[j]),s=Math.sign(p[j-1])
    p[j-1]=(p[j-1]-s*.125)*(1-.105*u-.098*smooth(.148,.188,p[j]))+s*.125
    p[j+1]=p[j+1]*(1-.103*u-.098*smooth(.148,.188,p[j]))+.003*u
    p[j]=.118+.0265*Math.sin(Math.PI*.5*Math.min(t/.053,1))
  }
  const nn=normals(p,body.triangles)
  reconstruct(patch,p,nn,fade)
  const selected=refined[sign>0?0:1]
  geom.setIndex(selected.index)
  for(let j=1;j<patch.positions.length;j+=3){
   if(patch.positions[j]<.140)continue
   const f=smooth(.14,.1445,patch.positions[j])
   if(patch.positions[j]>.14449)patch.positions[j]=.1445
   const vec=new T.Vector3().fromArray(patch.normals,j-1).lerp(new T.Vector3(0,1,0),f*.98).normalize()
   vec.toArray(patch.normals,j-1)
  }
  closeTop(selected,patch.positions)
  geom.attributes.position.needsUpdate=geom.attributes.normal.needsUpdate=true
  const yaw=sign*.147
  model.rotation.y=yaw
  const cos=Math.cos(yaw),sin=Math.sin(yaw)
  let loX=1,hiX=-1,loZ=1,hiZ=-1,loY=1
  skinN=0
  for(let j=0;j<patch.positions.length;j+=3){
   if(reference[j]*sign>=0)continue
   const x=patch.positions[j],y=patch.positions[j+1],z=patch.positions[j+2]
   let X=x*cos+z*sin,Z=-x*sin+z*cos
   if(y<.056&&Z<.191&&Z>.113){loX=Math.min(loX,X);hiX=Math.max(hiX,X)}
   loZ=Math.min(loZ,Z);hiZ=Math.max(hiZ,Z);loY=Math.min(loY,y)
   const k=3*skinN++;pos[k]=X;pos[k+1]=y;pos[k+2]=Z
  }
  model.position.set(-(loX+hiX)/2,-loY,-(loZ+hiZ)/2)
  foot.scale.set(c.width/(hiX-loX),1000,c.length/(hiZ-loZ))
  for(let j=0;j<3*skinN;j+=3){
   pos[j]=(pos[j]+model.position.x)*foot.scale.x
   pos[j+1]=(pos[j+1]-loY)*1000
   pos[j+2]=(pos[j+2]+model.position.z)*foot.scale.z
  }
  shadow.scale.x=1;updateShadow();lastKey=key
 }
 if(!plates||pk!==plateKey&&(!dragStart||dragStart.edge!==c.edge||dragStart.nailWidth!==c.nailWidth)){
  plates?.dispose()
  plates=createToePlates({body,mesh:rawMesh,rest:patch.positions.slice(0,3*n),digits,look,enabled:true})
  plateKey=pk
 }
 for(let nail of plates.group.children)nail.visible=nail.name.startsWith(side)
 if(lastFitted!==plates||moved)plates.update(patch.positions)
 plates.recolor(look)
 if(!moved&&lastFitted===plates)return
 lastFitted=plates
 const seated=seats.update({positions:patch.positions.subarray(0,n*3),normals:patch.normals.subarray(0,n*3)},plates.group,patch)
 if(finalPatch!==seated){
  finalPatch=seated
  const extra=new Float32Array(seated.count*3)
  interpolate(body.anchor,extra,3,seated.parents)
  geom.setAttribute('anchor',new T.BufferAttribute(extra,3))
  geom.setAttribute('position',new T.BufferAttribute(seated.positions,3))
  geom.setAttribute('normal',new T.BufferAttribute(seated.normals,3))
  for(let k of datum)geom.setAttribute(k,new T.BufferAttribute(new Float32Array(seated.count*4),4))
  indicesBySide=[1,-1].map(s=>{
   const ids=[],arr=seated.triangles
   for(let j=0;j<arr.length;j+=3)if(extra[3*arr[j]]*s<0)ids.push(arr[j],arr[j+1],arr[j+2])
   return new T.Uint32BufferAttribute(ids,1)
  })
 }
 geom.setIndex(indicesBySide[sign===1?0:1])
 geom.attributes.position.needsUpdate=geom.attributes.normal.needsUpdate=true
 for(let k of datum){
  interpolate(rawGeometry.attributes[k].array,geom.attributes[k].array,4,seated.parents)
  geom.attributes[k].needsUpdate=true
 }
}

scene.add(new T.HemisphereLight(0xfffbfe,0xffefe8,.94))
function light(x,y,z,p,col){let l=new T.DirectionalLight(col,p);l.position.set(x,y,z);scene.add(l)}
light(3,8,6,1.82,0xfffbf7);light(-4,3,-5,1.82,0xfffafa);light(2,1,-7,.45,0xeaf1ff)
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
const initial={edge:1,texture:78,nailWidth:0,length:245,width:94,arch:0,rise:0,anklePadding:0,heelPadding:0,side:1,footFat:0,ballPadding:0,skin:1,nail:0,finish:52,toesLength:0,toesFullness:0,toesPulp:0,toeGapScale:0,toeGap12:0,toeGap23:0,toeGap34:0,toeGap45:0}
for(let toe of names)for(let id of ['Length','Width','Depth','PulpWidth','Pad'])initial[toe+id]=0
const shapes=[[0,0,0,0,0],[-8,22,8,3,0],[-5,4,23,17,7]]
const colors=['#f7d8ca','#eac1af','#dca98b','#b67653','#885139','#593a32']
const nails=['#dc9a91','#e4a0a4','#ec7394','#c091c5','#127481','#141828','#a03142','#f9e6df']
const designs=[
 {name:'墨蓝长趾',code:'01',id:'',source:'',likes:'46.9',basis:'深色亮甲，趾尖细长，略有间隔。',fit:'脚背与足跟被遮挡，采用窄掌设计。',toe:[-3,13,9,4,0],params:{length:248,width:88,rise:5,arch:53,anklePadding:-31,heelPadding:-25,ballPadding:-17,footFat:-24,toesLength:3,toesFullness:0,toesPulp:-3,toeGapScale:-12,skin:1,nail:5,finish:84,edge:6,nailWidth:-2,archWidth:-9,heelWidth:-7,forefootTaper:6,bigtoeTaper:6,rounding:12}},
 {name:'桃粉圆趾',code:'02',id:'',source:'',likes:'24.5',basis:'粉色圆甲，趾尖逐级收短。',fit:'按正面轮廓补出略厚的前掌。',toe:[9,5,1,-4,-7],params:{length:231,width:94,rise:37,arch:6,anklePadding:13,heelPadding:18,footFat:22,ballPadding:32,toesLength:-5,toesFullness:7,toeGapScale:-15,skin:0,nail:2,finish:66,edge:1,nailWidth:4,forefootTaper:-3,archWidth:6,heelWidth:4,bigtoePulpWidth:8,rounding:41}},
 {name:'湖蓝方甲',code:'03',id:'',source:'',likes:'14.0',basis:'蓝绿色亮甲，甲面宽而偏方。',fit:'采用宽掌和相对齐平的前三趾。',toe:[-6,3,21,16,8],params:{length:242,width:101,rise:18,arch:-26,anklePadding:3,heelPadding:11,ballPadding:11,footFat:5,toesLength:1,toesFullness:4,toesPulp:4,toeGapScale:-16,skin:2,nail:4,finish:76,edge:4,nailWidth:10,archWidth:7,heelWidth:4,forefootTaper:-5,bigtoeJointWidth:6,rounding:0}},
 {name:'银粉斜列',code:'04',id:'',source:'',likes:'13.1',basis:'银粉跳色，前掌展开，趾尖渐短。',fit:'鞋底有坡度，足弓按平放姿态估计。',toe:[10,6,5,0,-6],params:{length:250,width:97,rise:-26,arch:26,anklePadding:-18,heelPadding:-8,ballPadding:15,footFat:-7,toesLength:1,toesFullness:3,toeGapScale:1,skin:0,nail:1,finish:60,edge:1,nailWidth:1,archWidth:-4,heelWidth:-5,forefootTaper:-4,bigtoeTipHeading:-3,littletoeTipHeading:5,rounding:16}},
 {name:'雾紫短趾',code:'05',id:'',source:'',likes:'12.2',basis:'浅紫亮甲，趾尖靠拢，甲面圆方。',fit:'近景只见趾部，搭配短掌与低脚背。',toe:[-5,1,13,12,4],params:{length:227,width:89,rise:-43,arch:-42,anklePadding:2,heelPadding:13,ballPadding:8,footFat:8,toesLength:-9,toesFullness:2,toeGapScale:-46,skin:1,nail:3,finish:71,edge:0,nailWidth:6,archWidth:3,heelWidth:-3,forefootTaper:4,bigtoeShaftWidth:3,rounding:23}}
]


const defaults=designs.map(d=>({...initial,...d.params,...Object.fromEntries(names.map((id,j)=>[id+'Length',d.toe[j]]))}))
let current=0,mode=0,tab=0,dragStart,spin=false,state={...defaults[0]},past=[],future=[]
const edits=defaults.map(x=>({...x})),histories=defaults.map(()=>[[],[]])
function recallLocal(){
 try{
 const cache=JSON.parse(localStorage.getItem('forma.five.20')||'[]')
 for(let [i,e] of edits.entries()){
 for(let k in e)if(Number.isFinite(cache[i]?.[k])&&Math.abs(cache[i][k])<500)e[k]=cache[i][k]
 if(![1,-1].includes(e.side)||!colors[e.skin]||!nails[e.nail])edits[i]={...defaults[i]}
 }
 }catch{}
}
function keep(){
 edits[current]={...state}
 histories[current]=[past,future]
 try{localStorage.setItem('forma.five.20',JSON.stringify(edits))}catch{}
}
function openStudy(i){
 finish();stop();document.querySelector("main").inert=false;document.querySelector("header").inert=false
 current=i;state={...edits[i]};[past,future]=histories[i]
 select('#choose button',i)
 $('#studyName').textContent=designs[i].code+'　'+designs[i].name
 $('#sourceNote').innerHTML=designs[i].basis+designs[i].fit+' 尺寸为设计值。'+' <a href="https://www.douyin.com/video/'+designs[i].id+'" target="_blank" title="在抖音打开原作，可能播放声音" rel="noopener noreferrer">原作品 ↗</a>'
 panel();sync();if([2,3,5].includes(view))setView(view)
}
let boardAngle=0,boardBusy=false,neutral=false
const baked={}
const bank=new Map()
for(let i=0;i<5;i++)for(let j=0;j<8;j++){
 const data=baked[j]?.[i]
 if(data)bank.set(JSON.stringify([j%4,{...defaults[i],side:1,...(j>=4?{skin:1,nail:0,finish:46,texture:78}:{})}]),data)
}
async function compare(){
 if(boardBusy)return
 finish();stop();keep();clearTimeout(fineTimer);document.querySelector('main').inert=true;document.querySelector('header').inert=true
 boardBusy=true
 const target=$('#gallery')
 target.hidden=false
 const board=$('#grid5'),saved=state,oldWire=lines.visible
 lines.visible=false
 const [a,e,r,cy,cz,aspect]=[[.45,.96,103,44,5,1.55],[0,1.5707,89,0,0,1.68],[1.57,.10,154,66,0,.84],[.17,1.19,72,18,93,1.06]][boardAngle]
 const other=new T.OrthographicCamera(-r,r,r*aspect,-r*aspect,1,1800)
 let rendering=false

 board.style.setProperty('--aspect','1 / '+aspect)
 board.innerHTML=designs.map((d,i)=>`<article><button class="study" data-i="${i}" title="编辑${d.name}"><b>${d.code}</b><span style="aspect-ratio:var(--aspect)"></span><strong>${d.name}</strong><em>${d.likes} 万赞</em><small>${edits[i].length} × ${edits[i].width} mm</small></button><div class="proof">${d.basis}</div><div class="footlinks"><a href="https://www.douyin.com/video/${d.id}" target="_blank" title="在抖音打开原作，可能播放声音" rel="noopener noreferrer">@${d.source} ↗</a><button class="enter" data-i="${i}">编辑 →</button></div></article>`).join('')
 const btns=all('#gallery button');btns.forEach(b=>b.disabled=true)
 select('#boardAngles button',boardAngle)
 $('#uniform').classList.toggle('active',neutral)
 $('#uniform').setAttribute('aria-pressed',neutral)
 for(let i=0;i<5;i++){
  const d=edits[i]
  state={...d,side:1,...(neutral?{skin:1,nail:0,finish:46,texture:78}:{})}
  const key=JSON.stringify([boardAngle,state])
  if(!bank.has(key)){
   if(!rendering){rendering=true;renderer.setPixelRatio(1);renderer.setSize(410,Math.round(410*aspect),false)
   grid.visible=false;shadow.visible=true;shadow.material.opacity=.78;underside.intensity=0}
   $('#progress').textContent='正在渲染 '+(i+1)+' / 5'
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   deform()
   const z=boardAngle===3?state.length*.365:cz
   other.position.set(800*Math.sin(a)*Math.cos(e),cy+800*Math.sin(e),z+800*Math.cos(a)*Math.cos(e));other.lookAt(0,cy,z)
   renderer.render(scene,other)
   if(bank.size>45)bank.delete(bank.keys().next().value)
   bank.set(key,canvas.toDataURL('image/webp',.95))
  }
  const img=new Image();img.src=bank.get(key);img.alt=designs[i].name
  all('.study span')[i].replaceChildren(img)
 }
 state=saved;lines.visible=oldWire;if(rendering){deform();resize()}
 $('#progress').textContent='统一右足 · 同一比例'
 all('#gallery [data-i]').forEach(b=>b.onclick=()=>{target.hidden=true;openStudy(+b.dataset.i);setView([0,1,2,5][boardAngle])})
 btns.forEach(b=>b.disabled=false);boardBusy=false
}
function setup5(){
 recallLocal();state={...edits[0]};[past,future]=histories[0]
 $('#choose').innerHTML=designs.map((d,i)=>`<button title="${d.name}" aria-label="样本 ${d.code} ${d.name}">${d.code}</button>`).join('')
 all('#choose button').forEach((b,i)=>b.onclick=()=>openStudy(i))
 all('#boardAngles button').forEach((b,i)=>b.onclick=()=>{boardAngle=i;compare()})
 $('#uniform').onclick=()=>{neutral=!neutral;compare()}
 $('#backToEdit').onclick=()=>{$('#gallery').hidden=true;openStudy(current)}
 $('#compare').onclick=compare
 window.addEventListener('keydown',e=>{
  if(boardBusy||e.ctrlKey||e.metaKey)return
  if(e.key==='Escape'&&!$('#gallery').hidden)$('#backToEdit').click()
  if(/^[1-5]$/.test(e.key)&&e.target.tagName!=='INPUT'){$('#gallery').hidden=true;openStudy(+e.key-1)}
 })
}

let width,height,az=.70,el=.66,zoom=1,dx=0,dy=0,view=0,anim=null
const U=new T.Vector3(1,0,0),F=new T.Vector3(0,0,1),delta=new T.Vector3()
function deform(){studioFit()}
const mask=document.createElement('canvas');mask.width=mask.height=480
function updateShadow(){
 let ct=shadows.getContext('2d'),m=mask.getContext('2d')
 ct.clearRect(0,0,480,480)
 for(const [maxH,blur,opacity,offset] of [[65,26,.17,7],[22,9,.18,3],[6,3,.24,0]]){
  m.clearRect(0,0,480,480);m.beginPath()
  for(let k=0;k<skinN*3;k+=3)if(pos[k+1]<maxH)m.rect(pos[k]+236-offset,pos[k+2]+236-offset,8,8)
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
let inputFrame=0,fineTimer=0,wheeling=0
function render(full=false){
 const low=!full&&(dragStart||anim||spin||touches.size||performance.now()<wheeling)
 const target=low?Math.min(1,695/Math.max(width,height)):Math.min(2,devicePixelRatio*1.35)
 if(renderer.getPixelRatio()!==target)renderer.setPixelRatio(target)
 clearTimeout(fineTimer)
 if(low)fineTimer=setTimeout(()=>{if(!spin&&!anim)render(true)},240)

 underside.intensity=2.6*smooth(0,-.96,el)
 const r=span()/2
 pose(cam,az,el,r,dx*r*2/width,(dy+(height>490?14:4))*r*2/width,51-49*Math.abs(Math.sin(el))**6)
 grid.material.opacity=.21*smooth(.04,.48,el);grid.visible=el>.04
 shadow.visible=el>0;shadow.material.opacity=smooth(0,.12,el)
 cam.position.addScaledVector(new T.Vector3(0,14-(51-49*Math.abs(Math.sin(el))**6),state.length*.373),focus);cam.updateMatrixWorld();renderer.render(scene,cam);compass()
}
function resize(){
 width=stage.clientWidth;height=stage.clientHeight;renderer.setPixelRatio(Math.min(2,devicePixelRatio*1.35));renderer.setSize(width,height,false);render()
}
const previews=[]
function thumbnails(){if(baked.p){previews.push(...baked.p);return}
 const saved=state,other=new T.OrthographicCamera(-68,68,68,-68,1,1800)
 renderer.setSize(232,232,false)
 other.position.set(0,600,76);other.up.set(0,0,-1);other.lookAt(0,0,76)
 grid.visible=shadow.visible=false
 for(let i=0;i<3;i++){
  state={...initial,skin:1};applyShape(i);deform()
  renderer.render(scene,other);previews.push(canvas.toDataURL())
 }
 state=saved
}
function applyShape(i){names.forEach((name,k)=>state[name+'Length']=shapes[i][k])}
const groupA=[['length','足长',210,285,'mm'],['width','前掌宽度',78,116,'mm'],['arch','足弓高度',-80,100],['rise','脚背高度',-100,100],['anklePadding','脚踝粗细',...native.anklePadding]]
const groupB=[['toesLength','整体趾长'],['toesFullness','足趾粗细'],['toeGapScale','趾间距'],...names.map((name,i)=>[name+'Length',['拇趾','第二趾','第三趾','第四趾','小趾'][i]+'长度',-22,24])]
const groupC=[['texture','皮肤纹理',0,100],['finish','表面光泽',0,100],['edge','甲缘长度',-5,15,'mm'],['nailWidth','甲面宽度',-15,15],['footFat','整体饱满度'],['heelPadding','足跟饱满度'],['ballPadding','前掌饱满度']]
function ranges(group){return group.map(([key,label,lo,hi,unit='%'])=>`<div class="param"><div class="row"><label for="${key}">${label}</label><output for="${key}"></output></div><input id="${key}" type="range" min="${lo??native[key][0]}" max="${hi??native[key][1]}" value="${state[key]}" data-unit="${unit}"></div>`).join('')}
function swatches(id,arr,label){return '<h2>'+label+'</h2><div class="colors">'+arr.map((color,i)=>`<button class="swatch" data-prop="${id}" data-index="${i}" style="--c:${color}" aria-label="${label} ${i+1}"></button>`).join('')+'</div>'}
function select(s,i){all(s).forEach((b,j)=>{b.classList.toggle('active',j===i);b.setAttribute('aria-pressed',j===i)})}
const rule='<div class="rule"></div>'
function panel(){
 select('.tabs button',tab)
 const presets='<h2>趾长排列</h2><div id="presets">'+['埃及型','希腊型','罗马型'].map((t,i)=>`<button class="preset"><b><img alt="" src="${previews[i]}"></b><svg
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
  r.previousElementSibling.lastElementChild.innerHTML=(r.id==='edge'?((v+1)/10).toFixed(1):v)+'<small>'+r.dataset.unit+'</small>'
 }
 if(dragStart){cancelAnimationFrame(inputFrame);inputFrame=requestAnimationFrame(()=>{deform();render()})}else{deform();render()}historyUI()
}
function historyUI(){$('#undo').disabled=!past.length;$('#redo').disabled=!future.length}
function push(before){
 if(JSON.stringify(state)!==JSON.stringify(before)){past.push(before);if(past.length>80)past.shift();future=[]}
 historyUI();keep()
}
function finish(){if(dragStart){cancelAnimationFrame(inputFrame);push(dragStart);dragStart=null;deform();render()}}
function change(f){finish();let before={...state};f();push(before);sync()}
function recall(a,b){finish();if(a.length){b.push(state);state=a.pop();keep();sync()}}
$('#undo').onclick=()=>recall(past,future)
$('#redo').onclick=()=>recall(future,past)
$('#clear').onclick=()=>change(()=>{
 for(let [key] of [groupA,groupB,groupC][tab])state[key]=defaults[current][key]
 if(tab===0){for(let id of names)state[id+"Length"]=defaults[current][id+"Length"];state.skin=defaults[current].skin}
 if(tab===2){state.nail=defaults[current].nail;state.skin=defaults[current].skin}
})
$('#reset').onclick=()=>{change(()=>state={...defaults[current]});setView(0);setMode(0);lines.visible=false;$('#wire').classList.remove('active')}
all('.tabs button').forEach((b,i)=>b.onclick=()=>{tab=i;panel();sync()})
all('#sides button').forEach((b,i)=>b.onclick=()=>{change(()=>state.side=i?1:-1);if(view===2||view===3||view===5)setView(view)})

let frameId,last,focus=0
function stop(){spin=false;anim=null;$('#spin').classList.remove('active');cancelAnimationFrame(frameId)}
function frame(now){
 if(spin)az+=Math.min(.04,(now-last)*.00047)
 if(anim){
  let t=clamp((now-anim.start)/330,0,1),w=smooth(0,1,t)
  ;[az,el,dx,dy,zoom,focus]=anim.from.map((v,i)=>v+(anim.to[i]-v)*w)
  if(t>=1)anim=null
 }
 last=now;render()
 if(anim||spin)frameId=requestAnimationFrame(frame)
}
function setView(i){
 stop();view=i;select('#views button',i)
 const half=Math.PI/2-.0001
 const [a,e]=[[.70,.66],[0,half],[state.side*half,.045],[-state.side*half,.045],[0,-half],[.29*state.side,1.07]][i]
 anim={start:performance.now(),from:[az,el,dx,dy,zoom,focus],to:[az+Math.atan2(Math.sin(a-az),Math.cos(a-az)),e,0,0,(i===1||i===4)?Math.min(1,span()*zoom*height/(365*width)):i===5?Math.min(3.75,span()*zoom/146,span()*zoom*height/(147*width)):1,i===5?1:0]}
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
canvas.addEventListener('wheel',e=>{e.preventDefault();wheeling=performance.now()+160;zoom=clamp(zoom*Math.exp(-e.deltaY*.0012),.48,4);render()},{passive:false})
window.onkeydown=e=>{if(!$('#gallery').hidden)return;
 if(e.key.toLowerCase()==='f')setView(view)
 if(e.ctrlKey||e.metaKey){
 if(e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'#redo':'#undo').click()}
 if(e.key.toLowerCase()==='y'){e.preventDefault();$('#redo').click()}
 }
}
$('#save').onclick=()=>{
 render(true)
 const c=document.createElement('canvas'),ct=c.getContext('2d')
 c.width=canvas.width;c.height=canvas.height;ct.fillStyle='#f2f3f5';ct.fillRect(0,0,c.width,c.height);ct.drawImage(canvas,0,0)
 const a=document.createElement('a');a.download='Forma-'+Date.now()+'.png';a.href=c.toDataURL('image/png');a.click()
}
setup5();thumbnails();deform();resize();openStudy(0);new ResizeObserver(()=>{if(boardBusy)return;if(stage.clientWidth!==width||stage.clientHeight!==height)resize()}).observe(stage)


await compare();$("#busy").remove()} start().catch(e=>{console.error(e.stack);document.getElementById("busy").textContent="模型加载失败 · "+e.message})
