// The leg skin, nail fold and plate deform with the same palette. Each side
// has its own motion. Joint pivots come from Humanoit's fitted rest frame.
function stageRig(){
 const labels=['shin','foot_r','ball_r',...names.flatMap(n=>[n+'_01_r',n+'_02_r'])]
 const num=labels.length
 const table=labels.map((name,index)=>{
  const j=body.jointNames.indexOf(name)
  if(index===0)return {name,point:new T.Vector3()}
  const pivot=new T.Vector3().fromArray(activeJoints,3*j)
  const q=new T.Quaternion().fromArray(activeRotations,4*j).normalize()
  const bind=new T.Matrix4().compose(pivot,q,new T.Vector3(1,1,1)).premultiply(model.matrixWorld)
  return {name,point:new T.Vector3().setFromMatrixPosition(bind),bind,inverse:bind.clone().invert()}
 })
 const tibia=table[1].point.clone(),ball=table[2].point.clone()
 const baseW=new Float32Array(n*num)
 for(let j=0;j<n;j++){
  for(let k=body.offsets[j];k<body.offsets[j+1];k++){
   const label=body.jointNames[body.jointIds[k]],factor=body.weights[k]
   let ix=labels.indexOf(label)
   if(ix<0&&label?.startsWith('ankle_')){baseW[j*num]+=factor*.5;baseW[j*num+1]+=factor*.5}
   else baseW[j*num+Math.max(0,ix)]+=factor
  }
 }
 const weights=new Float32Array(finalPatch.count*num)
 interpolate(baseW,weights,num,finalPatch.parents)
 const jointIndex=new Uint16Array(mapper.size*4),jointWeight=new Float32Array(mapper.size*4)
 const pos=display.children[0].children[0].geometry.attributes.position.array
 const ties=[]
 for(const [fr,to] of mapper){
  const start=fr*num,off=to*4
  const x=pos[3*to],y=pos[3*to+1],z=pos[3*to+2]
  // Span a broad band over the Achilles. This preserves the heel pad and
  // lets the front of the ankle open gradually as the toes point down.
  if(z<ball.z-20&&y<155){
   const rear=1-smooth(-20,19,z-tibia.z)
   const blend=smooth(tibia.y-32,tibia.y+61,y-.19*(z-tibia.z))
   const shin=clamp((1-rear*.3)*.48*weights[start]+(.52+.144*rear)*blend,0,1)
   weights[start]=shin
   weights[start+1]=Math.max(0,1-shin-weights[start+2])
  }
  let sum=0
  ties.length=0
  for(let j=0;j<num;j++)if(weights[start+j]>1e-5)ties.push(j)
  ties.sort((a,b)=>weights[start+b]-weights[start+a])
  for(let k=0;k<4&&k<ties.length;k++){
   jointIndex[off+k]=ties[k]
   sum+=jointWeight[off+k]=weights[start+ties[k]]
  }
  if(sum>0)for(let k=0;k<4;k++)jointWeight[off+k]/=sum
  else jointWeight[off]=1
 }
 const ixAttr=new T.Uint16BufferAttribute(jointIndex,4),wtAttr=new T.Float32BufferAttribute(jointWeight,4)
 const v3=new T.Vector3(),turn=new T.Matrix4(),translate=new T.Matrix4(),xyz=new T.Euler()
 const rotate=(matrix,pivot,x,y,z)=>{
  xyz.set(x,y,z,'YXZ')
  matrix.makeRotationFromEuler(xyz).multiply(translate.makeTranslation(-pivot.x,-pivot.y,-pivot.z)).premultiply(translate.makeTranslation(pivot.x,pivot.y,pivot.z))
 }
 const sides=display.children.map((root,side)=>{
  const restScale=root.scale.x
  const [limb,plates,ornament,ground,socks]=root.children
  const geo=limb.geometry
  shapeCalf(geo)
  geo.setAttribute('skinWeight',wtAttr);geo.setAttribute('skinIndex',ixAttr)
  const skeleton=new T.Skeleton(labels.map(()=>new T.Bone()))
  const skinMesh=new T.SkinnedMesh(geo,limb.material)
  skinMesh.bindMode=T.DetachedBindMode
  skinMesh.bind(skeleton,new T.Matrix4())
  skinMesh.castShadow=skinMesh.receiveShadow=true;skinMesh.frustumCulled=false
  root.remove(limb);root.add(skinMesh)
  root.children.unshift(root.children.pop())
  ground.visible=false;socks.visible=false
  const palms=plates.children.map(m=>{m.matrixAutoUpdate=false;m.frustumCulled=false;return [m,labels.indexOf(m.userData.toeJoint)]})
  const matrices=skeleton.bones.map(b=>b.matrixWorld)
  skinMesh.layers.enable(3)
  const rollFoot=grounded(current)?rollContact(geo,root):null
  const rad=Math.PI/180
  return {root,pose(s){
   const {point,twist=0,bank=0,pitch=0,ballPitch=0,curl=0,lift=0,fan=0,roll=0,yaw=0}=s
   root.visible=true;root.scale.x=restScale
   // Root motion is leg motion. Foot rotation is local to the ankle.
   root.rotation.set(pitch*rad,yaw*rad,roll*rad,'YXZ')
   v3.copy(tibia);if(side)v3.x*=-1
   v3.applyQuaternion(root.quaternion)
   root.position.set(...point).sub(v3)
   rotate(matrices[1],tibia,s.flex*rad,twist*rad,bank*rad)
   rotate(matrices[2],ball,ballPitch*rad,0,0)
   matrices[2].premultiply(matrices[1])
   const authored={toeCurl:curl,toeLift:lift,toeFan:fan}
   for(let j=0;j<5;j++){
    if(s.rays)authored[names[j]+'Mtp']=s.rays[j]||0
    if(s.tips)authored[names[j]+'Ip']=s.tips[j]||0
    if(s.spreads)authored[names[j]+'Spread']=s.spreads[j]||0
    if(s.rolls)authored[names[j]+'Roll']=s.rolls[j]||0
   }
   const angles=digitAngles({right:authored})||{}
   for(let j=3;j<num;j++){
    const m=matrices[j],{name,bind,inverse}=table[j]
    let [x,y,z]=angles[name]||[0,0,0]
    if(s.gesture){
     const [turn,spread,extension,flexion]=s.gesture[(j-3)>>1]
     if(j%2){x+=turn;y+=spread;z+=extension}
     else z-=flexion
    }
    xyz.set(x*rad,y*rad,z*rad,'ZYX')
    m.makeRotationFromEuler(xyz).premultiply(bind).multiply(inverse)
    m.premultiply(matrices[j%2===1?2:j-1])
   }
   if(s.stabilize)s.stabilize(matrices)
   for(const [plate,index] of palms){
    plate.matrix.copy(matrices[index]);plate.matrixWorldNeedsUpdate=true
   }
   if(s.land&&rollFoot)rollFoot(matrices,s,side,ball,tibia)
   skeleton.update()
  },skeleton,matrices}
 })
 groupDress.visible=false
 return {sides,table,tibia,ball,dispose(){for(const q of sides)q.skeleton.dispose()}}
}
let rig=null
// Store each fitted, rigged pair once. No refitting on a cut, orbit or replay.
const profileCache=new Map()
function prepareProfile(i,params={}){
 const key=i+JSON.stringify(params)
 if(display)gallery3d.remove(display)
 if(groupDress)gallery3d.remove(groupDress)
 current=i
 const got=profileCache.get(key)
 if(got){
  ;({display,groupDress,rig,state}=got)
  gallery3d.add(display,groupDress)
  floorMat.color.copy(got.floor)
  skin.color.copy(got.color);skin.roughness=got.roughness
  uniforms.skinSample.copy(got.fine);uniforms.skinTone.copy(got.pigment)
  gelTint.value=i
  return
 }
 display=null;groupDress=null;rig=null
 state={...defaults[i],...params}
 buildLook()
 rig=stageRig();polishSet();rig.jewels=createJewels(rig,i)
 profileCache.set(key,{display,groupDress,rig,state,
  color:skin.color.clone(),roughness:skin.roughness,floor:floorMat.color.clone(),
  fine:uniforms.skinSample.clone(),pigment:uniforms.skinTone.clone()})
}
