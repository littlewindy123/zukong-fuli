import {createNailSeats} from './upstream/src/extremities/nail-seat.js'
import {createNailMask} from './upstream/src/extremities/nails.js'
import {createFootDetail,sourceFootDetail} from './upstream/src/extremities/foot-detail.js'
import {createDigitSculpt} from './upstream/src/extremities/sculpt.js'
import {createToePlates} from './upstream/src/extremities/toe-plates.js'
import {createPatch,reconstruct} from './upstream/src/dynamics/refine.js'
import {gunzipSync} from 'fflate'
import {material} from './skin.js'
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
  digits[id+'NailCorners']=18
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
