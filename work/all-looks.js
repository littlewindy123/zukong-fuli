import {digitAngles} from './upstream/src/extremities/angles.js'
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
import {makeHosiery} from './hosiery.js'
import {makeShoes,heelWarp} from './arch-fix.js'
import {makeSkirt} from './skirts.js'
import {RoomEnvironment} from './three/examples/jsm/environments/RoomEnvironment.js'
import {material} from './dermis.js'
async function start(){





const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const canvas=$('#viewport'),stage=$('#stage')
if(!canvas.getContext("webgl2",{alpha:true,antialias:true,preserveDrawingBuffer:true})){stage.innerHTML="<div style='margin:15% 10%'>此视图需要 WebGL 2。请在桌面 Chrome 或 Edge 中开启图形加速后重新打开。</div>";throw Error("No WebGL 2")}
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,25,6500)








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
const cap=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.88}))
cap.frustumCulled=false
surface.frustumCulled=false
surface.onBeforeRender=(_,sc,camera)=>{skin.userData.relief.getNormalMatrix(new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,surface.matrixWorld))}
const lines=new T.Mesh(geom,new T.MeshBasicMaterial({wireframe:true,color:0x392e3a,transparent:true,opacity:.25,depthWrite:false}))
lines.frustumCulled=false;lines.visible=false
model.add(surface,rawMesh,lines,cap);foot.add(model);foot.visible=false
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
   const grow=.955+.01*(ankle*c.ankleSize+lower*c.calf+upper*c.thigh)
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
 const look={skin:colors[c.skin],nailColor:nails[c.nail],nailTint:c.nail===0?11:96,footDetail:detail,polishPower:24,polishSize:110,polishAngle:42,polishElevation:53}
 const digits={...c,ankleWidth:-3+c.anklePadding*.105,ankleDepth:c.anklePadding*.065,
  archHeight:4+c.arch*(c.arch<0?.11:.07),instepFullness:c.rise*(c.rise<0?.05:.07),forefootWidth:clamp(c.width-96,-14,16),toeSpacing:Math.max(0,c.toeGapScale)*.014,
  toePacking:66-c.toeGapScale*.59,ballDepth:0,toeBaseFullness:35,littleToeCurve:46,toePlates:100,toePlateGloss:c.nail===0?-17:c.finish*.55-20,toePlateFold:-10,toePlateContact:68,toePlateTranslucency:54,toePlateIvory:42,toePlateSatin:22}
 for(let id of names){
  digits[id+'NailEdge']=.1+c.edge/10
  digits[id+'NailSeat']=48;digits[id+'NailPlateLength']=id==='bigtoe'?6:4;digits[id+'NailThickness']=-.038;digits[id+'NailTilt']=[0,-2,-4,-6,-9][names.indexOf(id)]
  digits[id+'NailCorners']=(c.rounding??18)-7
  digits[id+'NailPlateWidth']=c.nailWidth
  digits[id+'NailBand']=.14
 }
 const key=JSON.stringify({...c,extent,skin:0,nail:0,texture:0,finish:0,edge:0,nailWidth:0})
 const pk=[key,c.finish,c.edge,c.nailWidth].join(':')
 skin.color.set(look.skin);cap.material.color.copy(skin.color).multiplyScalar(.95)
 skin.roughness=.645-.0029*c.finish
 const sample=skin.userData.settings.skinSample
 sample.set(.126,.0106*c.texture,.010*c.texture,.019*c.texture)
 skin.userData.settings.skinTone.set(c.relief*.01,c.flush*.012,c.seed,0)
 if(styleKey!==c.seed*1000+c.relief){
  styleKey=c.seed*1000+c.relief
  for(const d of Object.values(detail))Object.assign(d,{bone:45+c.relief,tendon:30+c.relief*1.25,veins:13+c.relief*1.24,veinColor:124,veinRelief:86,trunk:3*(c.seed-3),arch:4*(c.seed-3),pattern:c.seed*19,branchRelief:62,ankleHollow:c.relief*.64,ankleRidge:c.relief,achilles:52+c.relief,wrinkles:125,pigment:107,cuticleWarmth:72,nailOcclusion:54,toeOcclusion:56})
  sculptDetail=createFootDetail({body,mesh:rawMesh,settings:detail})
 }
 const moved=lastKey!==key; if(moved){
  const frame=sculpt(restFrame,digits)
  activeJoints=frame.joints.slice();activeRotations=frame.rotations.slice();const p=frame.positions.slice()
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
  lastKey=key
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

 geom.attributes.position.needsUpdate=geom.attributes.normal.needsUpdate=true
 for(let k of datum){
  interpolate(rawGeometry.attributes[k].array,geom.attributes[k].array,4,seated.parents)
  geom.attributes[k].needsUpdate=true
 }
}

const names=['bigtoe','indextoe','middletoe','ringtoe','littletoe'],native={}
addFootShapeControls((_,group,id,label,min,max)=>native[id]=[min,max])
const initial={legLength:0,calf:0,thigh:0,ankleSize:0,relief:54,seed:0,flush:52,hind:0,waist:0,edge:1,texture:78,nailWidth:0,length:245,width:94,arch:0,rise:0,anklePadding:0,heelPadding:0,side:1,footFat:0,ballPadding:0,skin:1,nail:0,finish:52,toesLength:0,toesFullness:0,toesPulp:0,toeGapScale:0,toeGap12:0,toeGap23:0,toeGap34:0,toeGap45:0}
for(let toe of names)for(let id of ['Length','Width','Depth','PulpWidth','Pad'])initial[toe+id]=0
const shapes=[[0,0,0,0,0],[-8,22,8,3,0],[-5,4,23,17,7]]
const colors=['#f8d8c7','#edc1ac','#d29977','#b67653','#885139','#593a32']
const nails=['#dc9a91','#e4a0a4','#e9919e','#b78eac','#2a80aa','#141828','#911d32','#f7deda']
const designs=[
{name:'芭蕾',code:'01',basis:'脚踝纤细，足弓高，第二趾稍长。',fit:'足腰内收，小腿线条向上延伸。',toe:[-5,14,7,1,-5],params:{length:250,width:87,rise:40,arch:84,waist:-14,hind:-10,anklePadding:-37,ankleSize:-9,calf:-10,thigh:-10,legLength:7,heelPadding:-15,ballPadding:-12,footFat:-23,toesLength:3,toesFullness:1,toeGapScale:-20,skin:0,nail:7,finish:55,texture:89,edge:3,nailWidth:0,archWidth:-6,heelWidth:-7,forefootTaper:6,rounding:16,relief:63,flush:59,seed:1}},
{name:'蜜桃',code:'02',basis:'圆润趾尖，柔和脚背，小腿饱满。',fit:'前掌稍宽，足跟圆润。',toe:[10,3,2,-3,-8],params:{length:229,width:94,rise:42,arch:-22,waist:5,hind:7,anklePadding:13,ankleSize:-1,calf:3,thigh:4,legLength:-3,heelPadding:17,ballPadding:24,footFat:27,toesLength:-8,toesFullness:7,toeGapScale:-29,skin:1,nail:2,finish:58,texture:88,edge:2,nailWidth:6,archWidth:4,heelWidth:3,bigtoePulpWidth:8,rounding:39,relief:31,flush:63,seed:2}},
{name:'暖沙',code:'03',basis:'前掌舒展，三趾平齐，小腿紧实。',fit:'跟腱和足背的起伏更明显。',toe:[-8,0,22,18,12],params:{length:246,width:101,rise:10,arch:38,waist:-9,hind:-11,anklePadding:-13,ankleSize:-5,calf:10,thigh:4,legLength:2,heelPadding:3,ballPadding:12,footFat:1,toesLength:1,toesFullness:5,toesPulp:2,toeGapScale:-11,skin:2,nail:6,finish:56,texture:97,edge:4,nailWidth:7,heelWidth:3,bigtoeJointWidth:6,rounding:6,relief:72,flush:37,seed:3}},
{name:'月白',code:'04',basis:'足背清瘦，长拇趾，踝部收细。',fit:'小腿偏直，足跟较窄。',toe:[14,0,-6,-9,-10],params:{length:245,width:92,rise:-39,arch:42,waist:-6,hind:-8,anklePadding:-32,ankleSize:-9,calf:-13,thigh:-8,legLength:5,heelPadding:-8,ballPadding:7,footFat:-14,toesLength:3,toesFullness:0,toeGapScale:-13,skin:0,nail:0,finish:40,texture:94,edge:2,nailWidth:1,archWidth:-3,heelWidth:-5,forefootTaper:-3,rounding:17,relief:51,flush:61,seed:4}},
{name:'紫藤',code:'05',basis:'趾尖紧凑，低足弓，小腿弧度柔和。',fit:'脚跟稍宽，足背低。',toe:[-5,3,14,10,5],params:{length:234,width:89,rise:-45,arch:-58,waist:10,hind:10,anklePadding:4,ankleSize:3,calf:1,thigh:1,legLength:-1,heelPadding:12,ballPadding:9,footFat:10,toesLength:-10,toesFullness:4,toeGapScale:-41,skin:1,nail:3,finish:52,texture:89,edge:2,nailWidth:4,archWidth:3,heelWidth:-3,forefootTaper:4,rounding:25,relief:39,flush:55,seed:5}}
]

// RGB diffusion on a curved strip. Radius is in mm, Lambert response sampled along an arc.
function diffusionLut(T){
 const w=192,h=32,a=new Uint8Array(w*h*4)
 for(let y=0;y<h;y++){
  const bend=(y+.5)/h*.25
  const lobes=[[.39,1.8,4.7],[.28,.68,2.1],[.22,.56,1.12]]
  const mass=[[.24,.46,.30],[.46,.45,.09],[.60,.36,.04]]
  for(let x=0;x<w;x++){
   const theta=Math.acos(2*(x+.5)/w-1)
   const index=(x+y*w)*4
   for(let j=0;j<3;j++){
    let diffuse=0
    for(let q=0;q<3;q++){
     let sum=0,den=0
     for(let k=-15;k<=15;k++){
      const s=k*.215,b=Math.exp(-.5*s*s)
      sum+=b*Math.max(0,Math.cos(theta+bend*s*lobes[j][q]));den+=b
     }
     diffuse+=mass[j][q]*sum/den
    }
    a[index+j]=Math.round(255*diffuse)
   }
   a[index+3]=255
  }
 }
 const lut=new T.DataTexture(a,w,h)
 lut.minFilter=lut.magFilter=T.LinearFilter;lut.needsUpdate=true
 return lut
}
const scatterLight=`
 vec3 n0=normalize(vNormal);
 float cosT=clamp(dot(n0,directLight.direction),-1.,1.);
 vec2 deriv=vec2(length(dFdx(n0)),length(dFdy(n0)));
 float k=clamp(length(deriv)/max(.01,length(fwidth(vViewPosition))),0.,.246);
 float tilt=dot(geometryNormal,directLight.direction)-cosT;
 vec3 soft=texture2D(scatterMap,vec2(.5+.5*cosT,min(1.,4.*k+.136))).rgb;
 soft=max(vec3(0.),soft+vec3(.23,.44,.61)*tilt*smoothstep(-.18,.36,cosT));
 vec3 wrapGain=vec3(.035,.006,.003)*pow(1.-abs(cosT),3.);
 reflectedLight.directDiffuse += (soft+wrapGain)*directLight.color*BRDF_Lambert(material.diffuseColor);
`
const specHighlight=`
 PhysicalMaterial coat=material;
 coat.roughness=max(.28,material.roughness*.76);
 vec3 broad=BRDF_GGX_Multiscatter(directLight.direction,geometryViewDir,geometryNormal,material);
 vec3 tight=BRDF_GGX_Multiscatter(directLight.direction,geometryViewDir,geometryNormal,coat);
 reflectedLight.directSpecular+=irradiance*(broad*.63+tight*.17);
`
const direct=T.ShaderChunk.lights_physical_pars_fragment
 .replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',scatterLight)
 .replace('reflectedLight.directSpecular += irradiance * BRDF_GGX_Multiscatter( directLight.direction, geometryViewDir, geometryNormal, material );',specHighlight)
const lut=diffusionLut(T)
const initialBuild=skin.onBeforeCompile
skin.onBeforeCompile=(shader,r)=>{
 initialBuild(shader,r)
 shader.uniforms.scatterMap={value:lut}
 shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('directionalLightShadow.shadowIntensity,','directionalLightShadow.shadowIntensity * (1.-.96*legMask),'))
 shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_pars_fragment>','uniform sampler2D scatterMap;\n'+direct)
}


const floorMat=new T.MeshStandardMaterial({color:0xe1dcd3,roughness:.81})
floorMat.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 floorAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloorAt=(modelMatrix*vec4(position,1.)).xyz;')
 s.fragmentShader=`
 varying vec3 floorAt;
 float rhash(vec2 c){
 vec3 p=fract(c.xyx*vec3(.1013,.1027,.1031));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
 }
 float stone(vec2 p){
 vec2 f=fract(p);f=f*f*(3.-2.*f);
 vec2 i=floor(p);
 return mix(mix(rhash(i),rhash(i+vec2(1.,0.)),f.x),mix(rhash(i+vec2(0.,1.)),rhash(i+1.),f.x),f.y)-.5;
 }
 `+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec2 q=floorAt.xz;
 float shade=.925+stone(q*.007)*.060+stone(q*.04)*.043+stone(q*.18)*.038+stone(q*1.1)*.037;
 float sidePath=q.x-q.y*.48;
 float veil=smoothstep(130.,430.,sidePath)+1.-smoothstep(-490.,-240.,sidePath);
 float strip=1.-smoothstep(0.,70.,abs(sidePath+208.));
 // Blend out high, distant casters, retaining the contact with the ground.
 float under=mix(.0,.28,smoothstep(130.,450.,length(q)));
 outgoingLight=mix(outgoingLight,diffuseColor.rgb*.93,under);
 outgoingLight*=shade*mix(vec3(1.,1.,1.),vec3(.77,.805,.84),min(1.,veil+.35*strip));
 outgoingLight=mix(outgoingLight, vec3(.64,.614,.576),smoothstep(420.,2000.,length(q)));
 #include <opaque_fragment>
 `)
}
const plinth=new T.Mesh(new T.PlaneGeometry(60000,60000),floorMat)
plinth.rotation.x=-Math.PI/2;plinth.position.y=-.6;plinth.receiveShadow=true;scene.add(plinth)
scene.background=new T.Color(0xd3cec6)
const studioRender=renderer.render.bind(renderer)
const postScene=new T.Scene(),flatCam=new T.OrthographicCamera(-1,1,1,-1,-1,1)
const highQuality=renderer.extensions.has('EXT_color_buffer_float')
const gpu=renderer.getContext()
const support=gpu.getInternalformatParameter(gpu.RENDERBUFFER,gpu.RGBA16F,gpu.SAMPLES)
const sampleCount=support?.length?Math.min(2,support[0]):0
const capture=new T.WebGLRenderTarget(4,4,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,samples:sampleCount,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)})
const textile=new T.ShaderMaterial({
 uniforms:{uBase:{value:capture.texture},uDepth:{value:capture.depthTexture},uStep:{value:new T.Vector2()},uScale:{value:1.},uRange:{value:1100.}},
 depthWrite:false,depthTest:false,
 vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 varying vec2 st;
 uniform sampler2D uBase;
 uniform highp sampler2D uDepth;
 uniform vec2 uStep;
 uniform float uScale,uRange;
 float z(vec2 p){return (25.*6500.)/(6500.-6475.*texture2D(uDepth,clamp(p,uStep,1.-uStep)).x);}
 float rand(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 float contact(float Z,float random){
 float pixelSize=uScale*Z/uRange;
 vec2 dx=vec2(uStep.x,0.),dy=vec2(0.,uStep.y);
 float x0=Z-z(st-dx),x1=z(st+dx)-Z,y0=Z-z(st-dy),y1=z(st+dy)-Z;
 vec3 n=normalize(vec3(abs(x0)<abs(x1)?x0:x1,abs(y0)<abs(y1)?y0:y1,pixelSize));
 vec2 dir=vec2(cos(random*6.28318),sin(random*6.28318));
 const mat2 turn=mat2(-.737369,.675490,-.675490,-.737369);
 float ao=0.;
 for(int i=0;i<16;i++){
  float t=(float(i)+random)/16.;
  float radius=1.5+t*t*min(88.,22./pixelSize);
  vec2 pixel=round(radius*dir);
  vec3 diff=vec3(pixel*pixelSize,Z-z(st+pixel*uStep));
  float d2=dot(diff,diff)+.001;
  float t1=dot(n,diff)*inversesqrt(d2);
  ao+=max(0.,t1-.135)*max(0.,1.-d2/690.);
  dir=turn*dir;
 }
 return clamp(ao*.13,0.,.55);
 }
 void main(){
 float randVal=rand(gl_FragCoord.xy);
 vec3 c=texture2D(uBase,st).rgb;

 float Z=z(st);
 float occ=contact(Z,randVal)*.58*(1.-smoothstep(410.,1050.,Z-uRange))*smoothstep(0.,17.,min(min(st.x,1.-st.x)/uStep.x,min(st.y,1.-st.y)/uStep.y));
 c*=1.-vec3(.90,1.,1.)*occ;
 vec2 r=st-.5;
 c*=1.027-.129*dot(r,r);
 c=pow(max(vec3(.001),c),vec3(1.025))*1.024;
 vec3 shoulder=max(vec3(0.),c-.64);
 c=min(c,vec3(.64))+shoulder/(1.+shoulder*2.53);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=.011*(rand(gl_FragCoord.yx+.47)-.5);
 }`
})
const post=new T.Mesh(new T.PlaneGeometry(2,2),textile)
post.frustumCulled=false;postScene.add(post)
function studioFrame(){
 const w=canvas.width,h=canvas.height
 const target=capture

 textile.uniforms.uBase.value=target.texture
 target.setSize(w,h);textile.uniforms.uRange.value=cam.focus;
 textile.uniforms.uStep.value.set(1/w,1/h);textile.uniforms.uScale.value=(cam.right-cam.left)/w
 renderer.setRenderTarget(target);studioRender(scene,cam)
 renderer.setRenderTarget(null);studioRender(postScene,flatCam)
}



const levels=[.145,.492,.753],edgeLimits=[.171,.525,.762],extent=2
const styleTable=[
 ['香槟缠带','一字细带 · 绕踝高跟','19.1','','note','借鉴香槟色绕踝细带和珊瑚色甲面。',6,0,0,0,2,0],
 ['薄荷金叶','交叉鞋面 · 金叶脚链','14.4','','video','根据薄荷绿交叉带和脚踝金色流苏设计。',5,1,1,1,0,1],
 ['黑金海岸','厚底夹趾 · 金链圆牌','5.2','','video','黑色夹趾厚底配蓝色美甲，细链由脚背延伸至踝部。',1,1,4,2,4,1],
 ['银色蝶影','银色细跟 · 蝶结鞋饰','4.4','','video','参考封面银色细跟与花饰，改成蝴蝶结和银链。',3,2,2,3,6,0],
 ['可可贝壳','编织厚底 · 金边贝壳','13.1','','video','参考藕棕色厚底和夹趾鞋扣，补配金边贝壳、珍珠。',2,3,3,4,1,1]
]
const defaults=designs.map((d,i)=>{
 const [name,desc,like,id,type,note,shoe,anklet,skirt,pose,nail,skin]=styleTable[i]
 return {...initial,...d.params,...Object.fromEntries(names.map((n,j)=>[n+'Length',d.toe[j]])),style:i,shoe,anklet,skirt,pose,nail,skin,sock:0,ornament:1,hem:[604,666,630,635,650][i],angle:0,stance:0}
})
defaults[0].toesLength=1;defaults[0].toeGapScale=-22;defaults[0].indextoeLength=12;defaults[0].length=245;defaults[0].width=89
defaults[2].calf=2;defaults[2].width=97;defaults[2].footFat=-5
defaults[4].width=91;defaults[4].length=237;defaults[4].toesLength=-5
nails[2]='#c43a35';nails[4]='#1678a8'
defaults[0].nailWidth=7;defaults[0].rounding=24;defaults[0].indextoeLength=6
defaults[1].nailWidth=8;defaults[1].rounding=24;defaults[1].ankleSize=-4
defaults[2].nailWidth=9;defaults[2].rounding=22;defaults[2].middletoeLength=15
defaults[3].nailWidth=8;defaults[3].rounding=13;defaults[3].bigtoeLength=11
defaults[4].nailWidth=7;defaults[4].rounding=26
defaults[0].arch=36;defaults[0].rise=15
const uniforms=skin.userData.settings
let dragStart=false,state={...defaults[0]},current=0
let display=null,groupDress=null

const gallery3d=new T.Group();scene.add(gallery3d)
const sun=new T.DirectionalLight(), back=new T.DirectionalLight(0xe7f0ff)
const sideLight=new T.DirectionalLight(0xfff3ef)
const domeLight=new T.HemisphereLight(0xfffcff,0xffeee6)
const beautyFill=new T.DirectionalLight(0xfffaf7)
scene.add(sun,back,sideLight,domeLight,beautyFill)
back.position.set(6,2,-4);sideLight.position.set(1,4,-8)
const moods=[
 // name, key xyz, intensity, key color, rim, bounce, shadow, camera fill, edge
 ['跟随柔光',-575,1910,708,1.48,0xfffaf8,.66,1.09,.36,.63,.26],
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
const probe=new T.PMREMGenerator(renderer)
const studio=new RoomEnvironment()
const ambientMap=probe.fromScene(studio,.034)
scene.environment=ambientMap.texture;scene.environmentIntensity=.198;probe.dispose();studio.dispose()
skin.envMapIntensity=.33
function shadowPatch(points,idx,height,shoe){
 const can=document.createElement('canvas');can.width=can.height=384
 const ctx=can.getContext('2d')
 const tile=document.createElement('canvas');tile.width=tile.height=384
 const tc=tile.getContext('2d')
 let spread=shoe?8:1
 for(let [limit,radius,alpha,x,y] of [[185,30,.12,-12,-16],[85,15,.19,-4,-7],[38,6,.23,0,0],[shoe?25:8,2,.27,0,0]]){
  tc.clearRect(0,0,384,384);tc.beginPath()
  for(let j=0;j<points.length;j+=3){
   if(points[j+1]>limit||points[j+1]<-100)continue
   if((shoe===3||shoe===6)&&limit<40&&points[j+2]<26)continue
   tc.rect(192+points[j]-spread+x,192+points[j+2]-spread+y,spread*2+1,spread*2+1)
  }
  if(shoe===3||shoe===6){tc.moveTo(198,103);tc.ellipse(shoe===6?197:193,shoe===6?120:103,10,9,0,0,6.29)}
  tc.fill();ctx.globalAlpha=alpha;ctx.filter='blur('+radius+'px)';ctx.drawImage(tile,0,0)
 }
 const tex=new T.CanvasTexture(can)
 const sh=new T.Mesh(new T.PlaneGeometry(384,384),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,color:0x422e28,opacity:.9}))
 sh.rotation.x=-Math.PI/2;sh.position.y=-height-.15;sh.renderOrder=-2
 return sh
}
const keyBody=()=>JSON.stringify(Object.entries(state).filter(([k])=>!['style','skirt','shoe','anklet','ornament','sock','pose','hem','stance','angle'].includes(k)))
function pressInsole(a) {
 for(let k=1;k<a.length;k+=3) {
 const y=a[k],z=a[k+1]
 if(y<24) a[k]=Math.max(-1.03, y-(1-smooth(3,23,y))*(1.33+.52*smooth(52,92,z)))
 }
}
let activeJoints,activeRotations,originalPoints,originalIndex,mapper,bodyCache='',basePos,legTop
function makeBase(){
 const key=keyBody()
 if(key===bodyCache)return
 studioFit();foot.updateMatrixWorld(true)
 const p=geom.attributes.position.array,mat=model.matrixWorld
 let ids=geom.index.array
 mapper=new Map()
 for(let x of ids)if(!mapper.has(x))mapper.set(x,mapper.size)
 originalIndex=Uint32Array.from(ids,k=>mapper.get(k))
 originalPoints=new Float32Array(mapper.size*3)
 let point=new T.Vector3();legTop=0
 for(let [i,k] of mapper){
  point.fromArray(p,i*3).applyMatrix4(mat)
  point.toArray(originalPoints,3*k);legTop=Math.max(legTop,point.y)
 }
 pressInsole(originalPoints);bodyCache=key
}
function shapeGeometry(pts){
 let g=new T.BufferGeometry()
 g.setIndex(new T.BufferAttribute(originalIndex,1))
 g.setAttribute('position',new T.BufferAttribute(pts,3));g.computeVertexNormals()
 for(let key of ['anchor',...datum]){
  const source=geom.attributes[key],k=source.itemSize
  const values=new Float32Array(mapper.size*k)
  for(const [from,to] of mapper)for(let j=0;j<k;j++)values[k*to+j]=source.array[k*from+j]
  g.setAttribute(key,new T.BufferAttribute(values,k))
 }
 return g
}
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.00023;sun.shadow.normalBias=.68;sun.shadow.radius=2.8;sun.shadow.intensity=.63
setLights(0);sun.target.position.set(0,356,0);scene.add(sun.target)
Object.assign(sun.shadow.camera,{top:735,bottom:-660,left:-534,right:534,near:10,far:2900});sun.shadow.camera.updateProjectionMatrix()
renderer.shadowMap.autoUpdate=false
function composition(i,j,a,w){
 let min=1e6,max=-1e6
 const C=Math.cos(a),S=Math.sin(a)
 for(let root of display.children){
  const map=new T.Matrix4().compose(root.position,root.quaternion,root.scale)
  const v=new T.Vector3()
  const add=mesh=>{
   const p=mesh.geometry.attributes.position.array
   for(let k=0;k<p.length;k+=9){
    if(j!==1&&p[k+1]>245)continue
    v.fromArray(p,k).applyMatrix4(map)
    let X=v.x*C-v.z*S
    min=Math.min(min,X);max=Math.max(max,X)
   }
  }
  add(root.children[0]);root.children[2].children.forEach(add)
 }
 return [Math.max(w*.86,(max-min)*1.17),.5*(max+min)]
}


const poses=[
 [[-77,106,-.26,18,25],[78,16,.16,3,4]],
 [[-98,39,-.32,3,3],[78,96,.09,-10,25]],
 [[-72,115,-.12,12,17],[90,7,.39,-2,5]],
 [[-83,-1,-.15,4,4],[62,129,.38,-10,35]],
 [[-97,85,-.44,2,5],[73,55,.11,-5,13]]
]
function warp(pts,shoe,fn){
 if(!fn||![3,6].includes(shoe))return pts
 for(let j=0;j<pts.length;j+=3){
  let [x,y,z]=fn(pts[j],pts[j+1],pts[j+2],state.length,shoe)
  pts[j]=x;pts[j+1]=y;pts[j+2]=z
 }
 return pts
}
function buildLook(){
 makeBase()
 if(groupDress){groupDress.userData.dispose();gallery3d.remove(groupDress)}
 if(display){
  const seen=new Set()
  display.traverse(m=>{if(m.geometry&&!m.userData.original){m.geometry.dispose();if(m.material!==skin&&!m.userData.nails)for(const mm of [m.material].flat()){if(!seen.has(mm)){mm.map?.dispose();mm.dispose();seen.add(mm)}}}})
  gallery3d.remove(display)
 }
 const c=state
 floorMat.color.set([0xe0d7cb,0xd6d9d4,0xd3cbc2,0xd4d2d5,0xe1cfbd][c.style]);
 display=new T.Group();gallery3d.add(display)
 const info={...c,style:c.shoe===1?2:c.style,side:1,points:originalPoints,indices:originalIndex}
 const shoeGroup=makeShoes(T,info),off=shoeGroup.userData.height||0
 const hosiery=makeHosiery(T,info)
 const sole=warp(originalPoints.slice(),c.shoe,heelWarp)
 let heel=heelWarp(0,205,-72,c.length,c.shoe)
 let h=heel[1]-205, heelZ=heel[2],legFactor=legTop/760
 const skirtStart=off+h
 const shad=shadowPatch(sole,originalIndex,off,c.shoe)
 const pairNails=new T.Group()
 for(let m of plates.group.children)if(m.visible){
  const clone=new T.Mesh(m.geometry.clone(),m.material);clone.userData.nails=true;clone.userData.toeJoint=m.userData.toeJoint
  clone.geometry.applyMatrix4(m.matrixWorld);pressInsole(clone.geometry.attributes.position.array)
  if(c.shoe===3||c.shoe===6){
   warp(clone.geometry.attributes.position.array,c.shoe,heelWarp)
   clone.geometry.computeVertexNormals()
  }
  pairNails.add(clone)
 }
 for(let ix=0;ix<2;ix++){
  const mirror=ix===0?1:-1
  let [xx,zz,yaw,kx,kz]=poses[c.pose][ix]
  xx-=mirror*c.stance;yaw-=mirror*c.angle*.01745329
  const root=new T.Group();root.position.set(xx,off,zz);root.rotation.y=yaw;root.scale.x=mirror;display.add(root)
  const C=Math.cos(yaw),S=Math.sin(yaw)
  const points=sole.slice()
  const ankleWorldX=xx+heelZ*S,ankleWorldZ=zz+heelZ*C
  const wx=-mirror*94, wz=0
  function position(a){
   for(let j=0;j<a.length;j+=3){
    const y=(a[j+1]-h)/legFactor
    if(y<=112)continue
    const f=smooth(112,745,y),g=Math.exp(-Math.pow((y-446)/140,2))
    const xx1=(wx-ankleWorldX)*f+kx*g,zz1=(wz-ankleWorldZ)*f+kz*g
    const tx=(xx1*C-zz1*S)*mirror,tz=xx1*S+zz1*C
    let x=a[j],z=a[j+2]
    const t=smooth(390,699,y),cx=14+33*t,cz=heelZ+40*t
    x-=f*cx;z-=f*(cz-heelZ)
    a[j]=x+tx;a[j+2]=z+tz
   }
  }
  position(points)
  const leg=new T.Mesh(shapeGeometry(points),skin)
  root.add(leg,ix?pairNails.clone():pairNails,ix?shoeGroup.clone():shoeGroup,ix?shad.clone():shad)
  let sock=ix?hosiery.clone():hosiery
  root.add(sock)
 }
 let socks=display.children.map(root=>root.children.at(-1))
 if(c.sock){
  const sockMesh=socks[0].children[0]
  if(sockMesh){
   const src=sockMesh.geometry
   for(let ix=0;ix<2;ix++){
    const m=socks[ix].children[0];m.geometry=src.clone()
    const a=m.geometry.attributes.position.array
    warp(a,c.shoe,heelWarp)
    const leg=display.children[ix].children[0].geometry.attributes.position.array
    const offsets=new Map()
    for(let j=0;j<leg.length;j+=3){
     let k=Math.round(leg[j+1]);offsets.set(k,[leg[j]-sole[j],leg[j+2]-sole[j+2]])
    }
    let prev=[0,0];let sample=[]
    for(let i=0;i<1000;i++){prev=offsets.get(i)||prev;sample.push(prev)}
    for(let j=0;j<a.length;j+=3){let [x,z]=sample[Math.max(0,Math.round(a[j+1]))]||prev;a[j]+=x;a[j+2]+=z}
    m.geometry.computeVertexNormals()
   }
   src.dispose()
  }
 }
 groupDress=makeSkirt(T,{style:c.style,skirt:c.skirt,waist:1020*legFactor,hip:839*legFactor,hem:c.hem*legFactor})
 groupDress.position.y=skirtStart
 gallery3d.add(groupDress)
 gallery3d.traverse(m=>{
  if(!m.isMesh||m.material?.isMeshBasicMaterial)return
  m.receiveShadow=true;m.castShadow=!m.material?.transparent
 })
 groupDress.traverse(m=>{if(m.isMesh)m.castShadow=false})
 renderer.shadowMap.needsUpdate=true
}




cam.updateProjectionMatrix=function(){
 const k=this.near/this.focus
 this.projectionMatrix.makePerspective(k*this.left,k*this.right,k*this.top,k*this.bottom,this.near,this.far)
 this.projectionMatrixInverse.copy(this.projectionMatrix).invert()
}
function studioCamera(cam,a,e,w,h,cx,cy,cz){
 // Main softbox follows the view around the vertical axis. Its height stays steady.
 if(lighting===0){
  const c=Math.cos(a),s=Math.sin(a)
  if(Math.abs(sun.position.x-(-575*c+708*s))>.001||Math.abs(sun.position.z-(708*c+575*s))>.001)renderer.shadowMap.needsUpdate=true
  sun.position.set(-575*c+708*s,1910,708*c+575*s)
  back.position.set(6*c-4*s,2,-4*c-6*s)
  sideLight.position.set(c-8*s,4,-8*c-s)
 }else{back.position.set(6,2,-4);sideLight.position.set(1,4,-8)}
 beautyFill.position.set(Math.sin(a+.18),.18+.16*Math.sin(e),Math.cos(a+.18))
 cam.focus=clamp(945+cy*1.86,1050,2480)
 cam.focus+=135*smooth(.64,1.17,e)
 cam.left=-w*.5;cam.right=w*.5;cam.top=h*.5;cam.bottom=-h*.5
 cam.position.set(cx+cam.focus*Math.sin(a)*Math.cos(e),cy+cam.focus*Math.sin(e),cz+cam.focus*Math.cos(a)*Math.cos(e))
 cam.lookAt(cx,cy,cz);cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
function presetCamera(i,j){
 const A=[.57,-.43,.35,-.59,.51][i],H=[0,3,6].includes(state.shoe)?19:0
 const spec=[[A,[.60,.58,.70,.47,.62][i],405,0,94+H,72],[A*.55,.096,[738,685,710,734,696][i],0,[553,499,526,550,514][i],24],[.09,1.09,386,0,38,82],[-1.09,.24,489,0,114,68],[A,.3,466,0,256,59]][j]
 if(j!==1){
 const [size,center]=composition(i,j,spec[0],spec[2])
 const d=center+spec[5]*Math.sin(spec[0])
 spec[2]=Math.max(size, j===0?421:426);spec[3]+=d*Math.cos(spec[0]);spec[5]-=d*Math.sin(spec[0])
 }
 return spec
}
function bakeSpec(i,j){
 const [a,e,w,x,y,z]=presetCamera(i,j)
 const ratio=[1.26,1.84,1.04,1.05,1.56][j]
 studioCamera(cam,a,e,w,w*ratio,x,y,z)
 return ratio
}




// Called once per bare-foot build. The second leg is reflected by its parent,
// so both right-foot meshes can share one palette and the same moving vertices.
function prepareExercise(){
 const pair=display.children
 if(state.shoe||state.sock||!activeJoints||pair.length!==2)return ()=>{}
 const legs=pair.map(root=>root.children[0].geometry)
 const first=legs[0].attributes,other=legs[1].attributes
 const rest=first.position.array.slice(),out=first.position.array
 const rotations=typeof activeRotations!=='undefined'&&activeRotations||body.jointRotation
 const ids=names.flatMap(name=>[name+'_01_r',name+'_02_r'])
 const size=ids.length,lookup=new Int16Array(body.jointNames.length).fill(-1)
 const bones=ids.map((name,i)=>{
  const j=body.jointNames.indexOf(name)
  lookup[j]=i
  const origin=new T.Vector3().fromArray(activeJoints,j*3)
  const q=new T.Quaternion().fromArray(rotations,j*4).normalize()
  const bind=new T.Matrix4().compose(origin,q,new T.Vector3(1,1,1)).premultiply(model.matrixWorld)
  return {name,bind,inv:bind.clone().invert(),pivot:new T.Vector3().setFromMatrixPosition(bind),matrix:new T.Matrix4()}
 })

 // Interpolate the original sparse skin through both the surface refinement
 // and the extra triangles cut around the fitted nail beds.
 const base=new Float32Array(n*size),weights=new Float32Array(finalPatch.count*size)
 for(let i=0;i<n;i++){
  for(let j=body.offsets[i];j<body.offsets[i+1];j++){
   const b=lookup[body.jointIds[j]]
   if(b>=0)base[i*size+b]+=body.weights[j]
  }
 }
 interpolate(base,weights,size,finalPatch.parents)
 const moving=[],channels=[],factors=[],offset=[0],pads=[]
 const mask=new Uint8Array(mapper.size)
 for(const [from,to] of mapper){
  const begin=channels.length,k=to*3
  let best=0,ray=0
  for(let b=0;b<size;b++){
   const w=weights[from*size+b]
   if(w<.00001)continue
   channels.push(b);factors.push(w)
   if(w>best){best=w;ray=b&~1}
  }
  if(channels.length===begin)continue
  if(rest[k+1]<12&&best>.4&&rest[k+2]>bones[ray].pivot.z+8)pads.push([moving.length,ray])
  mask[to]=1;moving.push(k);offset.push(channels.length)
 }
 // The two legs differ above the ankle. Only normals touching the moving
 // region may be shared. Include one ring of neighbours for the boundary.
 const triangles=legs[0].index.array,normalMask=mask.slice(),adjacent=[]
 for(let j=0;j<triangles.length;j+=3){
  const a=triangles[j],b=triangles[j+1],c=triangles[j+2]
  if(mask[a]||mask[b]||mask[c])normalMask[a]=normalMask[b]=normalMask[c]=1
 }
 for(let i=0;i<normalMask.length;i++)if(normalMask[i])adjacent.push(3*i)
 const plates=[]
 for(const root of pair)for(const plate of root.children[1].children){
  const b=ids.indexOf(plate.userData.toeJoint)
  if(b<0)continue
  plate.matrixAutoUpdate=false
  plates.push([plate,bones[b].matrix])
 }
 // Anklet and toe ring may be batched by metal. Select just the ring and
 // crystal, and edit their shared geometry only once for the mirrored pair.
 const rings=[],ringCenter=new T.Vector3()
 let count=0
 for(const mesh of pair[0].children[2].children){
  const {position,normal}=mesh.geometry.attributes,indices=[]
  for(let k=0;k<position.array.length;k+=3){
   if(position.array[k+2]<state.length*.28)continue
   indices.push(k);count++
   ringCenter.x+=position.array[k];ringCenter.y+=position.array[k+1];ringCenter.z+=position.array[k+2]
  }
  if(indices.length)rings.push({indices,position,normal,p:position.array.slice(),v:normal.array.slice()})
 }
 const second=ids.indexOf('indextoe_02_r')
 const ringBlend=count?smooth(-6,6,ringCenter.z/count-bones[second].pivot.z):0
 const ring=new T.Matrix4(),temp=new T.Vector3(),normalMatrix=new T.Matrix3()
 const euler=new T.Euler(),rad=Math.PI/180,zero=[0,0,0],ground=new Float64Array(size)
 const correction=new T.Matrix4(),translate=new T.Matrix4()
 function deform(i){
  const k=moving[i],x=rest[k],y=rest[k+1],z=rest[k+2]
  let a=x,b=y,c=z
  for(let j=offset[i];j<offset[i+1];j++){
   const e=bones[channels[j]].matrix.elements,w=factors[j]
   a+=w*((e[0]-1)*x+e[4]*y+e[8]*z+e[12])
   b+=w*(e[1]*x+(e[5]-1)*y+e[9]*z+e[13])
   c+=w*(e[2]*x+e[6]*y+(e[10]-1)*z+e[14])
  }
  out[k]=a;out[k+1]=b;out[k+2]=c
 }
 return (u,mode)=>{
  u=Math.max(0,Math.min(1,u||0))
  const spread=mode==='spread',curl=spread?0:54*u
  const angles=digitAngles({right:{toeFan:spread?85*u:0,toeCurl:curl,toeLift:1.1*curl}})||{}
  for(let i=0;i<size;i++){
   const {name,matrix,bind,inv}=bones[i]
   if(!u){matrix.identity();continue}
   const [x,y,z]=angles[name]||zero
   euler.set(x*rad,y*rad,z*rad,'ZYX')
   matrix.makeRotationFromEuler(euler).premultiply(bind).multiply(inv)
   if(i&1)matrix.premultiply(bones[i-1].matrix)
  }
  // Unlike the original full-body solver the hips are stationary here.
  // Unload each planted pad by rolling its ray about the metatarsal head.
  if(u){
   ground.fill(0)
   for(const [i,b] of pads){
    deform(i)
    const k=moving[i],depth=-1.03-out[k+1]
    if(depth>0)ground[b]=Math.max(ground[b],Math.atan2(depth,Math.max(9,out[k+2]-bones[b].pivot.z)))
   }
   for(let b=0;b<size;b+=2)if(ground[b]){
    const {x,y,z}=bones[b].pivot
    correction.makeRotationX(-Math.min(.24,ground[b])).multiply(translate.makeTranslation(-x,-y,-z)).premultiply(translate.makeTranslation(x,y,z))
    bones[b].matrix.premultiply(correction);bones[b+1].matrix.premultiply(correction)
   }
  }
  for(let i=0;i<moving.length;i++){
   const k=moving[i]
   deform(i)
   if(u&&out[k+1]<-1.03)out[k+1]=-1.03
   other.position.array[k]=out[k];other.position.array[k+1]=out[k+1];other.position.array[k+2]=out[k+2]
  }
  first.position.needsUpdate=other.position.needsUpdate=true
  legs[0].computeVertexNormals()
  const v=first.normal.array,w=other.normal.array
  for(const k of adjacent){w[k]=v[k];w[k+1]=v[k+1];w[k+2]=v[k+2]}
  other.normal.needsUpdate=true
  for(const [plate,matrix] of plates){
   plate.matrix.copy(matrix);plate.matrixWorldNeedsUpdate=true
  }
  if(count){
   const {name,bind,inv}=bones[second]
   const z=angles[name]?.[2]||0
   if(u)ring.makeRotationZ(z*rad*ringBlend).premultiply(bind).multiply(inv).premultiply(bones[second-1].matrix)
   else ring.identity()
   normalMatrix.getNormalMatrix(ring)
   for(const {position,normal,p,v,indices} of rings){
    for(const k of indices){
     temp.fromArray(p,k).applyMatrix4(ring).toArray(position.array,k)
     temp.fromArray(v,k).applyMatrix3(normalMatrix).toArray(normal.array,k)
    }
    position.needsUpdate=normal.needsUpdate=true
   }
  }
  renderer.shadowMap.needsUpdate=true
 }
}

// One foot rolls from the flat stance to toe support. A shoe remains rigid;
// barefoot, the transition instead spans the metatarsal heads.
function prepareHeel(){
 const root=display.children[0]
 const [leg,nailsGroup,shoeGroup,ground,sock]=root.children
 const shod=state.shoe!==0
 const liftAngle=(shod?([3,6].includes(state.shoe)?8.4:10):26)*Math.PI/180
 const off=root.position.y,L=state.length,base=leg.geometry.attributes.position.array
 const h=heelWarp(0,205,-72,L,state.shoe)[1]-205
 const toePivot=L*.25,flexBand=15
 const sole=[]
 if(shod)shoeGroup.traverse(o=>{
  if(!o.isMesh)return
  const p=o.geometry.attributes.position.array
  for(let i=0;i<p.length;i+=3)if(p[i+1]+off<12&&p[i+2]>L*.18)sole.push(p[i+1]+off,p[i+2])
 })
 const Z=L*.437
 function footPose(u){
  const angle=liftAngle*u,c=Math.cos(angle),s=Math.sin(angle)
  let dy=0,dz=0
  if(shod){
   let low=Infinity
   for(let i=0;i<sole.length;i+=2)low=Math.min(low,sole[i]*c-sole[i+1]*s)
   dy=(1-c)*off+(isFinite(low)?-low:Z*s)
   dz=(1-c)*Z+off*s
  }else{
   const R=angle?2*flexBand/angle:0
   dy=R*(1-c)+(toePivot-flexBand)*s
   dz=toePivot+flexBand-R*s-(toePivot-flexBand)*c
   if(!angle)dz=0
  }
  return {angle,c,s,dy,dz}
 }
 function foot(f,y,z){
  let {angle,c,s,dy,dz}=f
  if(!shod && z>toePivot-flexBand){
   if(z>=toePivot+flexBand||!angle)return [y,z]
   const R=2*flexBand/angle,a=(toePivot+flexBand-z)/R
   return [R*(1-Math.cos(a))+y*Math.cos(a),toePivot+flexBand+(y-R)*Math.sin(a)]
  }
  return [y*c-z*s+dy,z*c+y*s+dz]
 }
 const ankleY=87+h,ankleZ=heelWarp(0,87,-L*.27,L,state.shoe)[2]
 const levelY=legTop/760
 const kneeY=440*levelY+h,hipY=776*levelY+h
 // Two-link sagittal solve, with an initial bend. Pin the top inside the skirt.
 const k0=[kneeY,ankleZ+20],hip=[hipY,ankleZ-40],ank=[ankleY,ankleZ]
 const shinLen=Math.hypot(k0[0]-ank[0],k0[1]-ank[1]),thighLen=Math.hypot(k0[0]-hip[0],k0[1]-hip[1])
 function solveKnee(f){
  const a=foot(f,...ank)
  const y=hip[0]-a[0],z=hip[1]-a[1],d=Math.hypot(y,z)
  const along=(shinLen*shinLen-thighLen*thighLen+d*d)/(2*d)
  const bend=Math.sqrt(Math.max(0,shinLen*shinLen-along*along))
  return [a[0]-ank[0],a[1]-ank[1],a[0]+(y*along-z*bend)/d-k0[0],a[1]+(z*along+y*bend)/d-k0[1]]
 }
 const count=8, samples=[]
 function addLeg(m){
  const g=m.geometry,position=g.attributes.position,normal=g.attributes.normal
  const p0=position.array.slice(),n0=normal.array.slice(),frames=[{p:p0,n:n0}]
  for(let i=1;i<=count;i++){
   const u=i/count,f=footPose(u),[ay,az,ky,kz]=solveKnee(f),p=position.array
   for(let j=0;j<p.length;j+=3){
    const y=p0[j+1],z=p0[j+2]
    let Y=y,Z=z
    if(y<ankleY+94)[Y,Z]=foot(f,y,z)
    if(y>ankleY-8){
     const blend=smooth(ankleY-8,ankleY+94,y)
     const below=clamp((y-ankleY)/(kneeY-ankleY),0,1)
     const above=1-smooth(kneeY,hipY-23,y)
     const bias=(y<=kneeY?below:above)
     const ty=y+ay*(1-below)+ky*bias, tz=z+az*(1-below)+kz*bias
     Y+=(ty-Y)*blend;Z+=(tz-Z)*blend
    }
    p[j+1]=Y;p[j+2]=Z
   }
   g.computeVertexNormals()
   frames.push({p:p.slice(),n:normal.array.slice()})
  }
  position.array.set(p0);normal.array.set(n0)
  samples.push({position,normal,frames})
  m.frustumCulled=false
 }
 addLeg(leg)
 sock.traverse(o=>{if(o.isMesh)addLeg(o)})
 const bareTrim=[]
 if(!shod){
  // Rings stay on the toes while the separate ankle chain follows the foot.
  for(const mesh of shoeGroup.children){
   mesh.geometry=mesh.geometry.clone()
   const g=mesh.geometry.attributes,ids=[]
   for(let j=0;j<g.position.array.length;j+=3)if(g.position.array[j+2]<L*.23)ids.push(j)
   bareTrim.push([g,g.position.array.slice(),g.normal.array.slice(),ids])
  }
 }
 const a0=ground.material.opacity
 ground.material=ground.material.clone()
 return function applyHeel(u){
  u=clamp(u,0,1)
  const k=Math.min(count-1,Math.floor(u*count)),b=u*count-k
  for(const {position,normal,frames} of samples){
   const l=frames[k],r=frames[k+1],p=position.array,n=normal.array
   if(!u){p.set(l.p);n.set(l.n)}
   else for(let j=0;j<p.length;j++){
    p[j]=l.p[j]+(r.p[j]-l.p[j])*b
    n[j]=l.n[j]+(r.n[j]-l.n[j])*b
   }
   position.needsUpdate=normal.needsUpdate=true
  }
  const f=footPose(u)
  if(shod){
   for(const g of [nailsGroup,shoeGroup]){
    g.rotation.x=f.angle;g.position.set(0,f.dy,f.dz)
   }
  }else for(const [g,p,n,ids] of bareTrim){
   for(const j of ids){
    const [y,z]=foot(f,p[j+1],p[j+2])
    g.position.array[j+1]=y;g.position.array[j+2]=z
    g.normal.array[j+1]=n[j+1]*f.c-n[j+2]*f.s;g.normal.array[j+2]=n[j+1]*f.s+n[j+2]*f.c
   }
   g.position.needsUpdate=g.normal.needsUpdate=true
  }
  ground.material.opacity=a0*(1-.78*u)
  renderer.shadowMap.needsUpdate=true
 }
}

;(()=>{
const photos=JSON.parse($('#photos').textContent||'{}'),storage='forma.looks.local.1'
const book=$('#book'),editor=$('#edit'),box=$('#settings')
const tag=i=>String(i+1).padStart(2,'0'),specRatios=[1.26,1.84,1.04]
const swatches=['#eaded0','#deebe4','#e9ddd3','#e3e3ec','#e8dcd8']
const on=(selector,i)=>all(selector).forEach((el,k)=>{el.classList.toggle('active',i===k);el.setAttribute('aria-pressed',i===k)})
const slots=defaults.map(c=>({...c})),history=defaults.map(()=>({past:[],future:[]}))
const choices={
 shoe:['赤足','黑金厚底','可可贝壳','银色蝶结',null,'薄荷交叉带','香槟缠带'],
 anklet:['不佩戴','金色细链','银色细链','珍珠链'],
 ornament:['基础款','加配饰'],
 skirt:['奶油缎裙','杏色褶裙','黑色丝绒裙','雾灰百褶裙','蓝色牛仔裙'],
 sock:['不穿袜','轻薄黑丝','自然肤色丝袜','白色蕾丝短袜','黑色长筒袜','奶白罗纹中筒袜'],
 pose:['右脚向前','左脚向前','右脚斜伸','左脚斜伸','自然分立']
}
const ranges={
 hem:['裙摆高度',582,686,' mm'],stance:['两脚外移',-9,36,' mm'],angle:['脚尖外转',-7,16,'°'],
 legLength:['腿长比例',-9,9],calf:['小腿围',-17,17],ankleSize:['踝围',-14,14],thigh:['大腿围',-14,14],
 length:['足长',215,267,' mm'],width:['前掌宽度',80,108,' mm'],arch:['足弓高度',-76,96],rise:['脚背高度',-76,92],
 waist:['足腰宽度',-18,19],hind:['足跟宽度',-15,17],footFat:['足部饱满度',-52,55],
 toesLength:['整体趾长',-14,13],toesFullness:['足趾粗细',-13,13],toeGapScale:['趾间距',-60,46],
 texture:['皮肤纹理',0,100],relief:['肌腱与静脉',0,100],flush:['局部红润度',0,100],finish:['表面光泽',0,100],
 nailWidth:['甲面宽度',-12,14],edge:['甲缘长度',-1,10,' mm']
}
names.forEach((n,i)=>{ranges[n+'Length']=[['拇趾','第二趾','第三趾','第四趾','小趾'][i]+'长度',-20,23]})
const shadeLabels={skin:['珍珠白','暖杏','蜜糖','琥珀','焦糖','深棕'],nail:['自然色','淡粉','珊瑚红','灰紫','湖蓝','墨黑','莓红','奶白']}
const isThong=c=>c.shoe===1||c.shoe===2
let sheet=0,view=0,tab=0,bookY=0,pose=null,zoom=1,px=0,py=0,spinning=false,raf=0,last=0,base=null,loadId=0,toastTime=0,sliding=0,needsBuild=false
const touches=new Map()
const fillKey='forma.softlight.fill.v1'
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
 if(preview){drawMotion()}else{
  try{localStorage.setItem(fillKey,String(x))}catch{}
  render()
 }
}
box.addEventListener('click',e=>{if(e.target.id==='restoreFill')setFill(100,false)})
box.addEventListener('change',e=>{if(e.target.id==='fillPower')setFill(e.target.valueAsNumber,false)})
function toast(text){
 const el=$('#notify');el.textContent=text;el.hidden=false
 clearTimeout(toastTime);toastTime=setTimeout(()=>el.hidden=true,2350)
}
try{
 const data=JSON.parse(localStorage.getItem(storage)||'[]')
 slots.forEach((s,i)=>{
  const val=data[i]||{}
  for(const [k,[,a,b]] of Object.entries(ranges))if(Number.isFinite(val[k])&&val[k]>=a&&val[k]<=b)s[k]=val[k]
  for(const [k,m] of Object.entries({...choices,skin:colors,nail:nails}))if(Number.isInteger(val[k])&&m[val[k]])s[k]=val[k]
  if(i===0&&s.arch===84&&s.rise===40){s.arch=defaults[0].arch;s.rise=defaults[0].rise}
  if(isThong(s))s.sock=0
 })
}catch{}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function store(){
 slots[current]={...state}
 try{localStorage.setItem(storage,JSON.stringify(slots))}catch{toast('浏览器未开启本地存储，本次修改仅在当前页面保留。')}
 $('#undo').disabled=!history[current].past.length;$('#redo').disabled=!history[current].future.length
}
function snapshot(before){
 if(!same(before,state)){
  let h=history[current]
  h.past.push(before);if(h.past.length>60)h.past.shift()
  h.future.length=0;store()
 }
}
function album(){
 on('#chooser button',sheet)
 $('#cards').innerHTML=styleTable.map(([name,desc,like],i)=>{
  const pic=photos[i+'-'+sheet]||photos[i+'-0']
  const edited=!same(slots[i],defaults[i])
  return `<button class="card" data-look="${i}" style="--paper:${swatches[i]};--ratio:1 / ${specRatios[sheet]}"><span class="photo"><span class="index">${tag(i)}</span>${pic?'<img alt="'+name+'" src="'+pic+'">':''}</span><span class="titleLine"><strong>${name}</strong><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round"><path d="M5 19 19 5M6 5h13v13"/></svg></span><small>${desc}</small><span class="ref">${edited?'已保存修改 · 图示原款':'参考作品 · '+like+' 万赞'}</span></button>`
 }).join('')
 all('.card').forEach((b,i)=>b.onclick=()=>open(i,true))
}
$('#references').innerHTML=styleTable.map(([title,,like,id,type,note],i)=>`<div><a href="https://www.douyin.com/${type}/${id}" target="_blank" rel="noopener noreferrer">${tag(i)}　${title} · ${like} 万赞 ↗</a><p>${note}</p></div>`).join('')
all('#chooser button').forEach((b,i)=>b.onclick=()=>{sheet=i;album()})
$('#switch').innerHTML=styleTable.map(([name],i)=>`<button title="${name}" aria-label="${name}">${tag(i)}</button>`).join('')
all('#switch button').forEach((b,i)=>b.onclick=()=>open(i,false))
function opts(k,name){
 const locked=k==='sock'&&isThong(state)
 return '<h3>'+name+'</h3><div class="opts">'+choices[k].map((label,i)=>!label?'':`<button class="opt ${state[k]===i?'active':''}" aria-pressed="${state[k]===i}" data-key="${k}" data-value="${i}" ${locked&&i?'disabled':''}>${label}</button>`).join('')+'</div>'+(locked?'<p class="tip">夹趾鞋需赤脚穿着，换成横带凉鞋即可搭配袜子。</p>':'')
}
function chips(k,a,name){
 return '<h3>'+name+'</h3><div class="chips">'+a.map((c,i)=>`<button class="chip ${i===state[k]?'active':''}" aria-pressed="${i===state[k]}" data-key="${k}" data-value="${i}" style="--sw:${c}" aria-label="${shadeLabels[k][i]}" title="${shadeLabels[k][i]}"></button>`).join('')+'</div>'
}
function number(k){return (k==='edge'?((state[k]+1)/10).toFixed(1):state[k])+(ranges[k][3]||'%')}
function sliders(...keys){
 return keys.map(k=>{
  let [label,min,max]=ranges[k]
  return `<div class="row"><label for="${k}">${label}</label><output for="${k}">${number(k)}</output></div><input type="range" id="${k}" min="${min}" max="${max}" value="${state[k]}">`
 }).join('')
}
let acting=false,gesture=0,positionFrame=0,animId=0,beat=0,rate=1,shoeSnapshot=null
let raiseFoot=null,moveToes=null
const gestureLabels=['提踵','赤足提踵','屈趾','展趾']
function motionHTML(){
 const bare=state.shoe===0&&state.sock===0
 const row=gestureLabels.map((label,i)=>i===1&&bare?'':'<button class="opt '+(gesture===i?'active':'')+'" data-step="'+i+'">'+label+'</button>').join('')
 return '<h3>足部动作</h3><div class="opts">'+row+'</div><p class="tip">'+(gesture===0?(bare?'前脚掌支撑，抬起右脚脚跟。':'脚和鞋一起抬跟，鞋底前端保持接地。'):'临时隐藏鞋袜，退出动作时恢复穿搭。')+'</p>'+
 '<div id="scrub"><div class="row"><label for="atTime">动作进度</label><output id="clockText">0.00 / 4.00 秒</output></div><input id="atTime" type="range" min="0" max="120" step="1" value="'+Math.round(positionFrame)+'">'+
 '<div class="player"><button data-dir="-1" title="上一帧">−1 帧</button><button id="playAction" class="primary">播放</button><button data-dir="1" title="下一帧">+1 帧</button></div></div>'+
 '<div class="row"><span>速度</span><button class="opt" id="playRate">'+rate+' ×</button><button class="opt" id="toStart">回到起点</button></div><p class="tip">每轮 4 秒，按 30 帧每秒分段。暂停后可逐帧查看，旋转视角不改变动作进度。</p>'
}
function syncMotion(){
 const el=$('#atTime')
 if(el){
  el.value=Math.round(positionFrame)
  $('#clockText').value=(positionFrame/30).toFixed(2)+' / 4.00 秒'
  $('#playAction').textContent=acting?'暂停':'播放'
 }
 $('#perform span').textContent=acting?'暂停动作':'播放动作'
 $('#perform').classList.toggle('active',acting)
 $('#perform').setAttribute('aria-pressed',String(acting))
}
function scrubMotion(t){
 positionFrame=clamp(t,0,120)
 // Match the four-second cycle of Humanoit's motion/foot-tests.js.
 const u=.5-.5*Math.cos(positionFrame*Math.PI/60)
 if(!raiseFoot)raiseFoot=prepareHeel()
 if(gesture<2)raiseFoot(u)
 else{
  if(!moveToes)moveToes=prepareExercise()
  moveToes(u,gesture===2?'curl':'spread')
 }
 syncMotion()
}
function pauseAction(){
 cancelAnimationFrame(animId);acting=false;beat=0;syncMotion()
}
function stopAction(){
 pauseAction()
 if(raiseFoot&&display){
  if(gesture>=2&&moveToes)moveToes(0)
  else raiseFoot(0)
 }
 positionFrame=0;gesture=0;moveToes=null;raiseFoot=null
 if(shoeSnapshot){buildLook();shoeSnapshot=null}
 syncMotion()
}
function actionTick(now){
 if(!acting||editor.hidden)return
 const tick=beat?Math.min(100,now-beat):0
 beat=now
 scrubMotion((positionFrame+tick*.03*rate)%120)
 if(!spinning)render(true)
 animId=requestAnimationFrame(actionTick)
}
function playAction(){
 if(!display||!pose||editor.hidden)return
 if(acting){pauseAction();return}
 acting=true;beat=0;syncMotion()
 animId=requestAnimationFrame(actionTick)
}
function stimulus(i){
 if(gesture===i){if(!acting)playAction();return}
 const bare=!!shoeSnapshot
 pauseAction()
 if(gesture>=2&&moveToes)moveToes(0)
 else if(raiseFoot)raiseFoot(0)
 gesture=i;positionFrame=0
 if((i>0)!==bare){
  raiseFoot=null;moveToes=null
  if(i>0){
   const saved=state
   try{state={...state,shoe:0,sock:0};buildLook();raiseFoot=prepareHeel();moveToes=prepareExercise();shoeSnapshot=saved}
   finally{state=saved}
  }else{buildLook();shoeSnapshot=null}
 }
 settings();syncMotion()
 frame(i<2?3:2);playAction()
}
$('#perform').onclick=()=>{
 if(!pose||editor.hidden)return
 if(tab!==4){commit();tab=4;settings();$('aside').scrollTop=0;frame(3)}
 playAction()
}
box.addEventListener('click',e=>{
 if(tab!==4)return
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.step!==undefined){stimulus(+b.dataset.step);return}
 if(b.id==='playAction'){playAction();return}
 if(b.id==='playRate'){rate=rate===1?.5:rate===.5?.25:1;b.textContent=rate+' ×';return}
 if(b.dataset.dir||b.id==='toStart'){
  pauseAction()
  scrubMotion(b.id==='toStart'?0:Math.round(positionFrame)+Number(b.dataset.dir))
  render()
 }
})
box.addEventListener('input',e=>{
 if(e.target.id!=='atTime')return
 const next=e.target.valueAsNumber;pauseAction();scrubMotion(next);drawMotion()
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&acting)pauseAction()})



function settings(){
 const [name,desc]=styleTable[current]
 $('#count').textContent='LOOK '+tag(current)+' / 05'
 $('#title').textContent=name
 $('#desc').textContent=desc
 on('#tabs button',tab);on('#switch button',current)
 const line='<div class="cut"></div>'
 box.innerHTML=tab===4?motionHTML():tab===0?opts('shoe','鞋履')+opts('anklet','脚链')+opts('ornament','鞋饰与趾戒')+opts('pose','站姿')+sliders('stance','angle'):
 tab===1?opts('skirt','半裙')+sliders('hem')+line+opts('sock','袜子与丝袜'):
 tab===2?'<h3>腿部比例</h3>'+sliders('legLength','thigh','calf','ankleSize')+line+'<h3>脚型</h3>'+sliders('length','width','arch','rise','waist','hind','footFat')+line+'<h3>足趾</h3>'+sliders('toesLength','toesFullness','toeGapScale',...names.map(n=>n+'Length')):
 exposureControl()+chips('skin',colors,'肤色')+chips('nail',nails,'趾甲颜色')+sliders('nailWidth','edge')+line+'<h3>皮肤细节</h3>'+sliders('texture','relief','flush','finish')
}
function assetChange(k,v){
 if(k==='sock'&&isThong(state)&&v)return
 if(state[k]===v)return
 commit()
 const before={...state}
 state[k]=v
 if(isThong(state)&&state.sock){state.sock=0;toast('夹趾凉鞋已切换为赤脚穿着')}
 snapshot(before);settings()
 if(k==='skirt')view=1
 if(k==='sock'&&v>=3)view=4
 if((k==='shoe'||k==='anklet'||k==='ornament'||k==='nail')&&view===1)view=0
 refresh(true)
}
box.addEventListener('click',e=>{const b=e.target.closest('[data-key]');if(b&&!b.disabled)assetChange(b.dataset.key,+b.dataset.value)})
box.addEventListener('input',e=>{
 const r=e.target;if(r.id==='fillPower'){setFill(r.valueAsNumber,true);return}
 if(!ranges[r.id])return
 base??={...state};state[r.id]=r.valueAsNumber
 r.previousElementSibling.lastElementChild.value=number(r.id)
 clearTimeout(sliding)
 needsBuild=true
 sliding=setTimeout(()=>{if(!editor.hidden&&needsBuild){rebuild();render(true)}},95)
})
box.addEventListener('change',commit)
function commit(){
 clearTimeout(sliding)
 if(!base)return
 snapshot(base);base=null
 if(needsBuild)rebuild()
 render(false)
}
function recall(from,to){
 commit();const h=history[current];if(!h[from].length)return
 h[to].push({...state});state=h[from].pop();store();settings();refresh(true)
}
$('#undo').onclick=()=>recall('past','future')
$('#redo').onclick=()=>recall('future','past')
$('#reset').onclick=()=>{commit();const before={...state};state={...defaults[current]};snapshot(before);settings();refresh(true);toast('已重置当前穿搭')}
all('#tabs button').forEach((b,i)=>b.onclick=()=>{
 if(tab===4&&i===4)return
 if(tab===4)stopAction()
 commit();tab=i;settings()
 $('aside').scrollTop=0
 if(i===1)frame(1)
 else if(i===2)frame(4)
 else if(i===0||i===3)frame(0)
 else if(i===4){frame(3);syncMotion()}
})
function rebuild(){
 if(raiseFoot||acting||shoeSnapshot){stopAction();if(tab===4)settings()}
 needsBuild=false
 buildLook()
}
let motionFrame=0,orbitX=0,orbitY=0,orbitId=0,orbitTime=0
function easeOrbit(t){
 orbitId=0
 if(!pose||editor.hidden){orbitX=orbitY=orbitTime=0;return}
 const dt=orbitTime?clamp(t-orbitTime,1,50):13
 orbitTime=t
 const k=Math.abs(orbitX)+Math.abs(orbitY)<.001?1:1-Math.exp(-dt/18)
 pose[0]+=orbitX*k;pose[1]=clamp(pose[1]+orbitY*k,.055,1.33)
 orbitX*=1-k;orbitY*=1-k
 if(!acting&&!spinning)render(true)
 if(k<1)orbitId=requestAnimationFrame(easeOrbit)
 else orbitTime=0
}
function clearOrbit(){
 cancelAnimationFrame(orbitId);orbitId=orbitX=orbitY=orbitTime=0
}
function drawMotion(){
 if(!motionFrame)motionFrame=requestAnimationFrame(()=>{motionFrame=0;render(true)})
}
function render(low=false){
 if(!low){
  cancelAnimationFrame(motionFrame);motionFrame=0
 }
 if(!display||editor.hidden||!pose)return
 const W=stage.clientWidth,H=stage.clientHeight
 if(W<4||H<4)return
 const density=Math.min(W<680?1.65:1.2,1512/Math.max(W,H))
 if(renderer.getPixelRatio()!==density||canvas.width!==Math.floor(W*density)||canvas.height!==Math.floor(H*density)){
  renderer.setPixelRatio(density);renderer.setSize(W,H,false)
 }
 const [a,e,size,x,y,z]=pose
 const top=$('#switch').offsetTop+$('#switch').offsetHeight+6,bottom=H-$('#views').offsetTop+7
 const left=$('#toolrow').offsetLeft+$('#toolrow').offsetWidth+4
 const uw=Math.max(.66*W,W-left-14),uh=Math.max(.58*H,H-top-bottom)
 const spanY=[417,1256,438,392,734][view]*(view===1?1+state.legLength*.006:1)
 const w=Math.max(size*W/uw,spanY*W/uh)/zoom,h=w*H/W
 studioCamera(cam,a,e,w,h,x,y,z)
 const ox=w*(px+(left-14)*.5)/W,oy=h*(py+(top-bottom)*.5)/H
 cam.left-=ox;cam.right-=ox;cam.top+=oy;cam.bottom+=oy
 cam.updateProjectionMatrix();if(!highQuality){renderer.render(scene, cam)}else{studioFrame()}
}
function stop(){
 clearOrbit();spinning=false;cancelAnimationFrame(raf)
 $('#spin').classList.remove('active');$('#spin').setAttribute('aria-pressed',false)
}
function frame(i){
 stop();view=i;pose=presetCamera(current,view);px=py=0;zoom=1
 on('#views button',i);render()
}
function refresh(resetView=false){
 rebuild()
 if(resetView||!pose)frame(view);else render()
}
function open(i,fromBook,preview=false){
 if(tab===4)stopAction()
 commit();stop();touches.clear()
 if(fromBook){bookY=window.scrollY;view=sheet;tab=0}
 current=i;state={...slots[i]}
 $('#book').hidden=$('#topIntro').hidden=true
 editor.hidden=$('#topEdit').hidden=false
 window.scrollTo(0,0);$('aside').scrollTop=0
 store();settings();$('#status').hidden=false
 const ticket=++loadId
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(editor.hidden||ticket!==loadId)return
  try{refresh(true);if(preview)$('#perform').click()}catch(e){console.error(e);toast('模型加载遇到问题，可尝试重置本套。')}
  finally{$('#status').hidden=true}
 }))
}
function home(){
 if(tab===4)stopAction()
 if(editor.hidden){window.scrollTo(0,0);return}
 commit();stop();loadId++;touches.clear()
 editor.hidden=$('#topEdit').hidden=true
 book.hidden=$('#topIntro').hidden=false
 album();window.scrollTo(0,bookY)
}
$('#home').onclick=home
$('#logo').onclick=e=>{e.preventDefault();home()}
all('#views button').forEach((b,i)=>b.onclick=()=>{if(display)frame(i)})
$('#fit').onclick=()=>{if(display)frame(view)}
function magnify(s,dx=0,dy=0){
 const old=zoom;zoom=clamp(zoom*s,.38,5.8)
 px=dx+(px-dx)*zoom/old;py=dy+(py-dy)*zoom/old
 drawMotion()
}
$('#plus').onclick=()=>magnify(1.22)
$('#minus').onclick=()=>magnify(1/1.22)
function roll(now){
 if(!spinning)return
 pose[0]+=Math.min(.06,(now-last)*.00040);last=now;render(true);raf=requestAnimationFrame(roll)
}
$('#spin').onclick=()=>{
 if(!pose)return
 if(spinning){stop();render();return}
 spinning=true;last=performance.now()
 $('#spin').classList.add('active');$('#spin').setAttribute('aria-pressed',true)
 raf=requestAnimationFrame(roll)
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 if(!pose)return
 stop();canvas.setPointerCapture(e.pointerId)
 touches.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button!==0||e.shiftKey})
}
function pinch(){
 const [a,b]=touches.values()
 return Math.hypot(a.x-b.x,a.y-b.y)
}
canvas.onpointermove=e=>{
 const p=touches.get(e.pointerId);if(!p||!pose)return
 const d=touches.size===2?pinch():0
 const x=e.clientX-p.x,y=e.clientY-p.y
 p.x=e.clientX;p.y=e.clientY
 if(d>1){px+=x*.5;py+=y*.5;magnify(pinch()/d);return}
 if(p.pan){px+=x;py+=y}
 else{
  orbitX-=x*.006;orbitY+=y*.0048
  if(!orbitId)orbitId=requestAnimationFrame(easeOrbit)
  return
 }
 drawMotion()
}
canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>{
 touches.delete(e.pointerId)
}
canvas.addEventListener('wheel',e=>{
 e.preventDefault()
 const box=canvas.getBoundingClientRect()
 magnify(Math.exp(-clamp(e.deltaY,-200,200)*.0014),e.clientX-box.left-box.width*.5,e.clientY-box.top-box.height*.5)
},{passive:false})
new ResizeObserver(()=>{
 if(editor.hidden||!pose||!stage.clientHeight||!stage.clientWidth)return
 const expected=Math.floor(stage.clientWidth*renderer.getPixelRatio())
 if(canvas.width!==expected||canvas.height!==Math.floor(stage.clientHeight*renderer.getPixelRatio())){drawMotion()}
}).observe(stage)
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey){
  if(!editor.hidden&&['z','y'].includes(e.key.toLowerCase())){
   e.preventDefault();$(e.shiftKey||e.key.toLowerCase()==='y'?'#redo':'#undo').click()
  }
  return
 }
 if(e.altKey||e.repeat)return
 if(e.key==='Escape')home()
 if(/^[1-5]$/.test(e.key))open(+e.key-1,!book.hidden)
 if(!editor.hidden&&e.code==='Space'&&!e.target.closest('button,input')){e.preventDefault();$('#perform').click()}
 if(!editor.hidden&&e.key.toLowerCase()==='f')$('#fit').click()
})
$('#save').onclick=()=>{
 if(!pose||editor.hidden)return
 commit();stop();pauseAction();render()
 const output=document.createElement('canvas')
 output.width=canvas.width;output.height=canvas.height
 const c=output.getContext('2d'),w=output.width,h=output.height
 const bg=c.createRadialGradient(.48*w,.69*h,0,.48*w,.69*h,.74*Math.hypot(w,h))
 bg.addColorStop(0,'#fffcf7');bg.addColorStop(.85,'#ece6df');bg.addColorStop(1,'#e0d8d0')
 c.fillStyle=bg;c.fillRect(0,0,w,h);c.drawImage(canvas,0,0)
 output.toBlob(blob=>{
  if(!blob){toast('导出失败，请重试');return}
  const a=document.createElement('a');a.download='Forma-'+tag(current)+'-'+styleTable[current][0]+'.png';a.href=URL.createObjectURL(blob);a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 },'image/png')
}
if(window.formaStart)sheet=window.formaStart[0]
else sheet=Math.max(0,all('#chooser button').findIndex(b=>b.classList.contains('active')))
album()
if(window.formaStart){$('#notify').hidden=true;open(window.formaStart[1],true)}
else if(new URLSearchParams(location.search).get('motion')==='1')open(0,true,true)
})()
}
start().catch(e=>{
 window.formaProblem=true; console.error(e.stack)
 const n=document.getElementById('notify')
 if(n){n.hidden=false;n.textContent='图册可正常浏览。3D 编辑需要支持 WebGL 2 的浏览器。'}
})
