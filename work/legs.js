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
import {material} from './dermis.js'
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
const trimPlane=new T.Plane(new T.Vector3(0,-1,0),145)
renderer.localClippingEnabled=true
skin.clippingPlanes=[trimPlane]
function closeTop(sr,p){
 const z=levels[extent],height=z+(z-.12)*state.legLength*.01
 trimPlane.constant=(height+model.position.y)*1000
 const arr=sr.index.array, contour=[],center=new T.Vector3()
 function segment(i,j){
  const u=p[3*i+1],v=p[3*j+1]
  if((u>height)===(v>height))return
  const t=(height-u)/(v-u)
  const a=new T.Vector3(p[3*i]+t*(p[3*j]-p[3*i]),height,p[3*i+2]+t*(p[3*j+2]-p[3*i+2]))
  center.add(a);contour.push(a)
 }
 for(let k=0;k<arr.length;k+=3){
  let a=arr[k],b=arr[k+1],c=arr[k+2]
  if(Math.max(p[a*3+1],p[b*3+1],p[c*3+1])<height||Math.min(p[a*3+1],p[b*3+1],p[c*3+1])>height)continue
  segment(a,b);segment(b,c);segment(c,a)
 }
 const pos=[]
 center.divideScalar(Math.max(1,contour.length))
 for(let j=0;j<contour.length-1;j+=2)pos.push(...center.toArray(),...contour[j].toArray(),...contour[j+1].toArray())
 cap.geometry.dispose()
 cap.geometry=new T.BufferGeometry()
 cap.geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));cap.geometry.computeVertexNormals()
}


surface.frustumCulled=false
surface.onBeforeRender=(_,sc,camera)=>{skin.userData.relief.getNormalMatrix(new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,surface.matrixWorld))}
const lines=new T.Mesh(geom,new T.MeshBasicMaterial({wireframe:true,color:0x392e3a,transparent:true,opacity:.25,depthWrite:false}))
lines.material.clippingPlanes=[trimPlane];lines.frustumCulled=false;lines.visible=false
model.add(surface,rawMesh,lines,cap);foot.add(model);scene.add(foot)
const detail=structuredClone(sourceFootDetail)
for(let side of Object.values(detail))Object.assign(side,{bone:108,tendon:101,toeExtensors:45,cushion:4,veins:51,veinColor:78,veinRelief:53,pigment:90,warmth:47,tipWarmth:28,knuckleWarmth:35,cuticleWarmth:47,nailOcclusion:34,toeOcclusion:74,soleWarmth:45,roughness:60,ankleRidge:42})
let sculptDetail,styleKey
const seats=createNailSeats(body)
let finalPatch,indicesBySide,lastFitted
let plates=null,plateKey='',lastKey=''
const pos=new Float32Array(patch.count*3)
let skinN=0
function shapeBody(p,c,level){
 const g=t=>Math.exp(-t*t),reach=levels[level]
 for(let j=0;j<p.length;j+=3){
  let x=p[j],y=p[j+1],z=p[j+2],s=Math.sign(x),u=Math.abs(x)
  const plantar=1-smooth(.055,.127,y),mid=g((z-.059)/.049),hind=g((z+.014)/.045),axis=.131+.147*z
  const medial=1-smooth(axis-.034,axis+.015,u)
  const band=smooth(.011,.046,z)*(1-smooth(.074,.121,z))
  const raised=g((y-.035)/.047)
  u+=(u-axis)*plantar*(mid*c.waist*.010+hind*c.hind*.010)
  u+=medial*band*c.arch*.000052*plantar
  y+=band*medial*plantar*c.arch*.000125*(1-smooth(.018,.048,y))*smooth(-.002,.012,y)
  y+=c.rise*.000090*mid*plantar*smooth(.02,.065,y)
  const shin=smooth(.055,.165,y)
  if(y>.044){
   const ankle=g((y-.124)/.074),lower=g((y-.31)/.118),upper=smooth(.471,.69,y)
   const centerX=.132-.008*smooth(.14,.31,y)-.027*smooth(.32,.68,y)
   const centerZ=-.006-.004*g((y-.31)/.1)+.038*smooth(.345,.64,y)
   const grow=1+.01*(ankle*c.ankleSize+lower*c.calf+upper*c.thigh)
   u=centerX+(u-centerX)*((1-shin)+shin*grow*(.5+47/c.width))
   z=centerZ+(z-centerZ)*((1-shin)+shin*grow*(.5+122/c.length))
   z-=.0007*c.calf*lower*shin
  }
  p[j]=s*u;p[j+1]=y+Math.max(0,y-.12)*c.legLength*.01;p[j+2]=z
 }
}
function activeIndex(arr,ref,which,s){
 const ids=[],rim=new Map(),upper=edgeLimits[which]
 for(let j=0;j<arr.length;j+=3){
  let a=arr[j],b=arr[j+1],c=arr[j+2]
  if(ref[3*a]*s>=0||Math.max(ref[a*3+1],ref[b*3+1],ref[c*3+1])>upper)continue
  ids.push(a,b,c)
 }
 return {index:new T.Uint32BufferAttribute(ids,1)}
}

function studioFit(){
 const c=state,sign=c.side,side=sign>0?'right':'left'
 const look={skin:colors[c.skin],nailColor:nails[c.nail],nailTint:c.nail===0?16:90,footDetail:detail,polishPower:24,polishSize:110,polishAngle:42,polishElevation:53}
 const digits={...c,ankleWidth:-3+c.anklePadding*.105,ankleDepth:c.anklePadding*.065,
  archHeight:4+c.arch*(c.arch<0?.11:.07),instepFullness:c.rise*(c.rise<0?.05:.07),forefootWidth:clamp(c.width-96,-14,16),toeSpacing:Math.max(0,c.toeGapScale)*.014,
  toePacking:40-c.toeGapScale*.4,ballDepth:0,toeBaseFullness:35,littleToeCurve:46,toePlates:100,toePlateGloss:c.nail===0?-17:c.finish*.55-20,toePlateFold:-10,toePlateContact:61,toePlateTranslucency:54,toePlateIvory:42,toePlateSatin:38}
 for(let id of names){
  digits[id+'NailEdge']=.1+c.edge/10
  digits[id+'NailSeat']=43
  digits[id+'NailCorners']=c.rounding??18
  digits[id+'NailPlateWidth']=c.nailWidth
  digits[id+'NailBand']=.14
 }
 const key=JSON.stringify({...c,extent,skin:0,nail:0,texture:0,finish:0,edge:0,nailWidth:0})
 const pk=[key,c.finish,c.edge,c.nailWidth].join(':')
 skin.color.set(look.skin);cap.material.color.copy(skin.color).multiplyScalar(.95)
 skin.roughness=.677-.0026*c.finish
 const sample=skin.userData.settings.skinSample
 sample.set(.126,.0106*c.texture,.010*c.texture,.019*c.texture)
 skin.userData.settings.skinTone.set(c.relief*.01,c.flush*.012,c.seed,0)
 if(styleKey!==c.seed*1000+c.relief){
  styleKey=c.seed*1000+c.relief
  for(const d of Object.values(detail))Object.assign(d,{bone:45+c.relief,tendon:30+c.relief*1.25,veins:13+c.relief*1.24,veinColor:124,veinRelief:86,trunk:3*(c.seed-3),arch:4*(c.seed-3),pattern:c.seed*19,branchRelief:62,ankleHollow:c.relief*.64,ankleRidge:c.relief,achilles:52+c.relief,wrinkles:125,pigment:107,cuticleWarmth:72,nailOcclusion:54,toeOcclusion:88})
  sculptDetail=createFootDetail({body,mesh:rawMesh,settings:detail})
 }
 const moved=lastKey!==key; if(moved){
  const frame=sculpt(restFrame,digits)
  const p=frame.positions.slice()
  sculptDetail.update({positions:p,digits})
  shapeBody(p,c,extent)
  const nn=normals(p,body.triangles)
  reconstruct(patch,p,nn,fade)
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
   if(reference[j+1]>.12)continue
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
  indicesBySide=Array.from({length:3},()=>[null,null])
 }
 const ix=sign===1?0:1
 const sr=indicesBySide[extent][ix]??=activeIndex(seated.triangles,geom.attributes.anchor.array,extent,sign)
 geom.setIndex(sr.index)
 closeTop(sr,seated.positions)
 geom.attributes.position.needsUpdate=geom.attributes.normal.needsUpdate=true
 for(let k of datum){
  interpolate(rawGeometry.attributes[k].array,geom.attributes[k].array,4,seated.parents)
  geom.attributes[k].needsUpdate=true
 }
}

scene.add(new T.HemisphereLight(0xf6f4ff,0xffe6dc,.98))
function light(x,y,z,p,col){let l=new T.DirectionalLight(col,p);l.position.set(x,y,z);scene.add(l)}
light(5,6,4,1.86,0xfffbf8);light(-5,3,-4,1.13,0xf7faff);light(2,1,-7,.58,0xeaf1ff)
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
const initial={legLength:0,calf:0,thigh:0,ankleSize:0,relief:54,seed:0,flush:52,hind:0,waist:0,edge:1,texture:78,nailWidth:0,length:245,width:94,arch:0,rise:0,anklePadding:0,heelPadding:0,side:1,footFat:0,ballPadding:0,skin:1,nail:0,finish:52,toesLength:0,toesFullness:0,toesPulp:0,toeGapScale:0,toeGap12:0,toeGap23:0,toeGap34:0,toeGap45:0}
for(let toe of names)for(let id of ['Length','Width','Depth','PulpWidth','Pad'])initial[toe+id]=0
const shapes=[[0,0,0,0,0],[-8,22,8,3,0],[-5,4,23,17,7]]
const colors=['#f8d8c7','#edc1ac','#d29977','#b67653','#885139','#593a32']
const nails=['#dc9a91','#e4a0a4','#e9919e','#b78eac','#127481','#141828','#911d32','#f7deda']
const designs=[
{name:'芭蕾',code:'01',basis:'脚踝纤细，足弓高，第二趾稍长。',fit:'足腰内收，小腿线条向上延伸。',toe:[-5,14,7,1,-5],params:{length:250,width:87,rise:40,arch:84,waist:-14,hind:-10,anklePadding:-37,ankleSize:-9,calf:-10,thigh:-10,legLength:7,heelPadding:-15,ballPadding:-12,footFat:-23,toesLength:3,toesFullness:1,toeGapScale:-20,skin:0,nail:7,finish:55,texture:89,edge:3,nailWidth:0,archWidth:-6,heelWidth:-7,forefootTaper:6,rounding:16,relief:63,flush:59,seed:1}},
{name:'蜜桃',code:'02',basis:'圆润趾尖，柔和脚背，小腿饱满。',fit:'前掌稍宽，足跟圆润。',toe:[10,3,2,-3,-8],params:{length:229,width:94,rise:42,arch:-22,waist:5,hind:7,anklePadding:13,ankleSize:-1,calf:3,thigh:4,legLength:-3,heelPadding:17,ballPadding:24,footFat:27,toesLength:-8,toesFullness:7,toeGapScale:-29,skin:1,nail:2,finish:58,texture:88,edge:2,nailWidth:6,archWidth:4,heelWidth:3,bigtoePulpWidth:8,rounding:39,relief:31,flush:63,seed:2}},
{name:'暖沙',code:'03',basis:'前掌舒展，三趾平齐，小腿紧实。',fit:'跟腱和足背的起伏更明显。',toe:[-8,0,22,18,12],params:{length:246,width:101,rise:10,arch:38,waist:-9,hind:-11,anklePadding:-13,ankleSize:-5,calf:10,thigh:4,legLength:2,heelPadding:3,ballPadding:12,footFat:1,toesLength:1,toesFullness:5,toesPulp:2,toeGapScale:-11,skin:2,nail:6,finish:56,texture:97,edge:4,nailWidth:7,heelWidth:3,bigtoeJointWidth:6,rounding:6,relief:72,flush:37,seed:3}},
{name:'月白',code:'04',basis:'足背清瘦，长拇趾，踝部收细。',fit:'小腿偏直，足跟较窄。',toe:[14,0,-6,-9,-10],params:{length:245,width:92,rise:-39,arch:42,waist:-6,hind:-8,anklePadding:-32,ankleSize:-9,calf:-13,thigh:-8,legLength:5,heelPadding:-8,ballPadding:7,footFat:-14,toesLength:3,toesFullness:0,toeGapScale:-13,skin:0,nail:0,finish:40,texture:94,edge:2,nailWidth:1,archWidth:-3,heelWidth:-5,forefootTaper:-3,rounding:17,relief:51,flush:61,seed:4}},
{name:'紫藤',code:'05',basis:'趾尖紧凑，低足弓，小腿弧度柔和。',fit:'脚跟稍宽，足背低。',toe:[-5,3,14,10,5],params:{length:234,width:89,rise:-45,arch:-58,waist:10,hind:10,anklePadding:4,ankleSize:3,calf:1,thigh:1,legLength:-1,heelPadding:12,ballPadding:9,footFat:10,toesLength:-10,toesFullness:4,toeGapScale:-41,skin:1,nail:3,finish:52,texture:89,edge:2,nailWidth:4,archWidth:3,heelWidth:-3,forefootTaper:4,rounding:25,relief:39,flush:55,seed:5}}
]

let extent=1
const levels=[.145,.492,.722]
const edgeLimits=[.171,.525,.762]
const groupD=[['legLength','腿长比例',-10,10],['ankleSize','踝围',-16,16],['calf','小腿围',-20,20],['thigh','大腿围',-20,20]]


const defaults=designs.map(d=>({...initial,...d.params,...Object.fromEntries(names.map((id,j)=>[id+'Length',d.toe[j]]))}))
let previewNatural=false
let current=0,mode=0,tab=0,dragStart,spin=false,state={...defaults[0]},past=[],future=[]
const edits=defaults.map(x=>({...x})),histories=defaults.map(()=>[[],[]])
function recallLocal(){
 try{
 const cache=JSON.parse(localStorage.getItem('forma.atelier.local.01')||'[]')
 for(let [i,e] of edits.entries()){
 for(let k in e)if(Number.isFinite(cache[i]?.[k])&&Math.abs(cache[i][k])<500)e[k]=cache[i][k]
 if(![1,-1].includes(e.side)||!colors[e.skin]||!nails[e.nail])edits[i]={...defaults[i]}
 }
 }catch{}
}
function keep(){
 edits[current]={...state}
 histories[current]=[past,future]
 try{localStorage.setItem('forma.atelier.local.01',JSON.stringify(edits))}catch{}
}
function openStudy(i){
 finish();stop();document.querySelector("main").inert=false;document.querySelector("header").inert=false
 current=i;state={...edits[i]};[past,future]=histories[i]
 select('#choose button',i)
 $('aside').scrollTop=0;$('#studyName').textContent=designs[i].code+'　'+designs[i].name
 $('#sourceNote').textContent=designs[i].basis+designs[i].fit
 panel();sync();if([2,3,5,6,7].includes(view))setView(view)
}
let boardAngle=0,boardBusy=false,neutral=false
const baked={}
const bank=new Map()
for(let i=0;i<5;i++)for(let j=0;j<12;j++){
 const data=baked[j]?.[i]
 if(data)bank.set(JSON.stringify([j%6,{...defaults[i],side:1,...(j>=6?{skin:1,nail:0,finish:43,texture:94}:{})}]),data)
}
async function compare(){
 if(boardBusy)return
 finish();stop();keep();clearTimeout(fineTimer);document.querySelector('main').inert=true;document.querySelector('header').inert=true
 boardBusy=true
 const target=$('#gallery')
 target.hidden=false;target.scrollTop=0
 const board=$('#grid5'),saved=state,oldWire=lines.visible,was=extent
 extent=boardAngle===0?1:boardAngle>=4?boardAngle-3:0
 lines.visible=false
 const [a,e,r,cy,cz,aspect]=[[.73,.56,136,139,-6,1.58],[0,1.5707,89,0,0,1.68],[1.57,.10,154,66,0,.84],[.14,1.20,72,18,93,1.06],[.96,.16,168,248,-18,1.83],[.97,.11,219,365,-22,2.02]][boardAngle]
 const other=new T.OrthographicCamera(-r,r,r*aspect,-r*aspect,1,1800)
 let rendering=false

 board.style.setProperty('--aspect','1 / '+aspect)
 board.innerHTML=designs.map((d,i)=>`<article><button class="study" data-i="${i}" title="编辑${d.name}"><b>${d.code}</b><span style="aspect-ratio:var(--aspect)"></span><strong>${d.name}</strong><small>${edits[i].length} × ${edits[i].width} mm</small></button><div class="proof">${d.basis}</div><div class="footlinks"><button class="enter" data-i="${i}">编辑 →</button></div></article>`).join('')
 const btns=all('#gallery button');btns.forEach(b=>b.disabled=true)
 select('#boardAngles button',boardAngle)
 $('#uniform').classList.toggle('active',neutral)
 $('#uniform').setAttribute('aria-pressed',neutral)
 for(let i=0;i<5;i++){
  const d=edits[i]
  state={...d,side:1,...(neutral?{skin:1,nail:0,finish:43,texture:94}:{})}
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
   if(bank.size>95)bank.delete(bank.keys().next().value)
   bank.set(key,canvas.toDataURL('image/webp',.95))
  }
  const img=new Image();img.src=bank.get(key);img.alt=designs[i].name
  all('.study span')[i].replaceChildren(img)
 }
 extent=was;state=saved;lines.visible=oldWire;if(rendering){deform();resize()}
 $('#progress').textContent='同一比例 · 右侧视图'
 all('#gallery [data-i]').forEach(b=>b.onclick=()=>{target.hidden=true;previewNatural=neutral;openStudy(+b.dataset.i);setView([0,1,2,5,6,7][boardAngle])})
 btns.forEach(b=>b.disabled=false);boardBusy=false
}
function setup5(){
 $('#bare').onclick=()=>{previewNatural=!previewNatural;sync()}
 recallLocal();state={...edits[0]};[past,future]=histories[0]
 $('#choose').innerHTML=designs.map((d,i)=>`<button title="${d.name}" aria-label="样本 ${d.code} ${d.name}">${d.code}</button>`).join('')
 all('#choose button').forEach((b,i)=>b.onclick=()=>openStudy(i))
 all('#boardAngles button').forEach((b,i)=>b.onclick=()=>{boardAngle=i;compare()})
 $('#uniform').onclick=()=>{neutral=!neutral;compare()}
 $('#backToEdit').onclick=()=>{$('#gallery').hidden=true;previewNatural=neutral;openStudy(current);setView([0,1,2,5,6,7][boardAngle])}
 $('#compare').onclick=()=>{neutral=previewNatural;boardAngle=view===0?0:extent?extent+3:([0,1,2,2,0,3][view]||0);compare()}
 window.addEventListener('keydown',e=>{
  if(boardBusy||e.ctrlKey||e.metaKey)return
  if(e.key==='Escape'&&!$('#gallery').hidden)$('#backToEdit').click()
  if(/^[1-5]$/.test(e.key)&&e.target.tagName!=='INPUT'){const visible=!$('#gallery').hidden;$('#gallery').hidden=true;if(visible)previewNatural=neutral;openStudy(+e.key-1);if(visible)setView([0,1,2,5,6,7][boardAngle])}
 })
}

let width,height,az=.73,el=.56,zoom=1,dx=0,dy=0,view=0,anim=null
const U=new T.Vector3(1,0,0),F=new T.Vector3(0,0,1),delta=new T.Vector3()
function deform(){const editing=state;if(previewNatural&&!boardBusy)state={...state,skin:1,nail:0,finish:43,texture:94};studioFit();state=editing}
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
function span(){if(view===0&&extent===1)return Math.max(365,510*width/height)/zoom;if(extent)return Math.max(extent===1?392:488,(extent===1?663:967)*width/height)/zoom;return Math.max(343,(width<620?337:319)*width/height)/zoom}
let inputFrame=0,fineTimer=0,wheeling=0
function render(full=false){
 const low=!full&&(dragStart||anim||spin||touches.size||performance.now()<wheeling)
 const target=low?Math.min(1,695/Math.max(width,height)):Math.min(2,devicePixelRatio*1.35)
 if(renderer.getPixelRatio()!==target)renderer.setPixelRatio(target)
 clearTimeout(fineTimer)
 if(low)fineTimer=setTimeout(()=>{if(!spin&&!anim)render(true)},240)

 underside.intensity=2.6*smooth(0,-.96,el)
 const r=span()/2
 pose(cam,az,el,r,dx*r*2/width,(dy+(height>490?14:4))*r*2/width,extent?(extent===1?(view===0?154:245):356):51-49*Math.abs(Math.sin(el))**6)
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
const groupA=[['length','足长',210,285,'mm'],['width','前掌宽度',78,116,'mm'],['arch','足弓高度',-80,100],['rise','脚背高度',-100,100],['waist','足腰宽度',-20,20],['hind','足跟宽度',-18,18],['anklePadding','脚踝粗细',...native.anklePadding]]
const groupB=[['toesLength','整体趾长'],['toesFullness','足趾粗细'],['toeGapScale','趾间距'],...names.map((name,i)=>[name+'Length',['拇趾','第二趾','第三趾','第四趾','小趾'][i]+'长度',-22,24])]
const groupC=[['texture','皮肤纹理',0,100],['relief','肌腱与静脉',0,100],['flush','局部红润度',0,100],['finish','表面光泽',0,100],['edge','甲缘长度',-5,15,'mm'],['nailWidth','甲面宽度',-15,15],['footFat','整体饱满度'],['heelPadding','足跟饱满度'],['ballPadding','前掌饱满度']]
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
 $('#panel').innerHTML=[presets+rule+ranges(groupA)+rule+surface,'<h2>整体比例</h2>'+ranges(groupB.slice(0,3))+rule+'<h2>单趾调整</h2>'+ranges(groupB.slice(3)),surface+rule+swatches('nail',nails,'趾甲颜色')+rule+ranges(groupC),'<h2>腿部比例</h2>'+ranges(groupD)+'<p class="note">选择小腿或大腿视角查看变化。百分比以基础模型为准。</p>'][tab]
 all('.preset').forEach((b,i)=>b.onclick=()=>change(()=>applyShape(i)))
 all('.swatch').forEach(b=>b.onclick=()=>change(()=>{previewNatural=false;state[b.dataset.prop]=+b.dataset.index}))
 all('input').forEach(input=>{
  input.oninput=()=>{dragStart??={...state};if(['texture','finish'].includes(input.id))previewNatural=false;state[input.id]=Number(input.value);sync()}
  input.onchange=finish
 })
}
function sync(){
 $('#bare').classList.toggle('active',previewNatural);$('#bare').setAttribute('aria-pressed',previewNatural)
 select('#sides button',state.side===1?1:0)
 select('.preset',shapes.findIndex(s=>names.every((name,i)=>state[name+'Length']===s[i])))
 for(let b of all('.swatch')){let ok=(previewNatural?(b.dataset.prop==='skin'?1:0):state[b.dataset.prop])===+b.dataset.index;b.classList.toggle('active',ok);b.setAttribute('aria-pressed',ok)}
 for(let r of all('input')){
  const v=previewNatural&&r.id==='texture'?94:previewNatural&&r.id==='finish'?43:state[r.id];r.value=v;r.style.setProperty('--v',100*(v-r.min)/(r.max-r.min)+'%')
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
 for(let [key] of [groupA,groupB,groupC,groupD][tab])state[key]=defaults[current][key]
 if(tab===0){for(let id of names)state[id+"Length"]=defaults[current][id+"Length"];state.skin=defaults[current].skin}
 if(tab===2){state.nail=defaults[current].nail;state.skin=defaults[current].skin}
})
$('#reset').onclick=()=>{previewNatural=false;change(()=>state={...defaults[current]});setView(0);setMode(0);lines.visible=false;$('#wire').classList.remove('active')}
all('.tabs button').forEach((b,i)=>b.onclick=()=>{tab=i;panel();if(i===3&&extent!==2)setView(7);sync()})
all('#sides button').forEach((b,i)=>b.onclick=()=>{change(()=>state.side=i?1:-1);if([2,3,5,6,7].includes(view))setView(view)})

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
 stop();const previous=extent;extent=i===0||i===6?1:i===7?2:0;if(previous!==extent){deform();focus=0;zoom=1}
 view=i;select('#views button',i)
 const half=Math.PI/2-.0001
 const [a,e]=[[.73,.56],[0,half],[state.side*half,.045],[-state.side*half,.045],[0,-half],[.29*state.side,1.07],[.97*state.side,.16],[.97*state.side,.11]][i]
 anim={start:performance.now(),from:[az,el,dx,dy,zoom,focus],to:[az+Math.atan2(Math.sin(a-az),Math.cos(a-az)),e,0,0,(i===1||i===4)?Math.min(1,span()*zoom*height/(365*width)):i===5?Math.min(3.75,span()*zoom/146,span()*zoom*height/(147*width)):1,i===5?1:0]}
 frameId=requestAnimationFrame(frame)
}
all('#views button').forEach((b,i)=>b.onclick=()=>setView(i))
function setMode(m){mode=m;select('#orbit,#pan',m);canvas.style.cursor=m?'move':'grab'}
$('#orbit').onclick=()=>setMode(0);$('#pan').onclick=()=>setMode(1)
$('#fit').onclick=()=>setView(view)
$('#wire').onclick=e=>{lines.visible=!lines.visible;e.currentTarget.classList.toggle('active',lines.visible);render()}
$('#spin').onclick=e=>{if(spin)return stop();stop();select('#views button',-1);spin=true;last=performance.now();e.currentTarget.classList.add('active');frameId=requestAnimationFrame(frame)}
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
 else{az-=x*.009;el=clamp(el+y*.009,-1.5707,1.5707);select('#views button',-1)}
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
setup5();thumbnails();width=stage.clientWidth;height=stage.clientHeight;renderer.setSize(width,height,false);panel();new ResizeObserver(()=>{if(boardBusy)return;if(!$('#gallery').hidden){width=stage.clientWidth;height=stage.clientHeight;renderer.setSize(width,height,false);return}if(stage.clientWidth!==width||stage.clientHeight!==height)resize()}).observe(stage)


await compare();$("#busy").remove()} start().catch(e=>{console.error(e.stack);document.getElementById("busy").textContent="模型加载失败 · "+e.message})
