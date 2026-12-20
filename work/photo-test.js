
// Comparison-only camera rig. The geometry, nails and jewellery are shared
// with the published player. Use projected nail centres to fit the framing.
window.alignPhoto=(opt,render=false)=>{
 const {i,F=560,d=595,e=.73,roll=0,k=2,subjects,plain=false}=opt
 const width=i===2?440:323,height=i===2?330:430
 const W=width*d/F,H=height*d/F
 clearReflection()
 prepareProfile(i,opt.params||{})
 ledgeFloor.value=opt.pane?3:opt.floor?1:opt.parlor?2:0;plinth.position.y=opt.pane||opt.floor||opt.parlor?0:-.6
 useFreePads(rig,i,!!opt.freeLens&&!opt.floor&&!opt.parlor)
 showGlaze(rig,!!opt.parlor&&!plain)
 updateCuticles(rig.sides[0].root.children[1].children)
 if(opt.floor)tuckIntoCuff(rig)
 if(opt.floor||opt.parlor)for(let j=0;j<5;j++)uniforms.padLandmarks[j].fromArray(padsPerProfile[i][j])
 const relaxed=opt.id==='poise'||!!opt.pane
 bareNail.value=plain||relaxed?1:0;rig.jewels.show(!plain&&!relaxed,!!opt.floor,!!opt.parlor);gelTint.value=opt.parlor?6:opt.floor?5:i
 sizePortrait(opt.displayWidth??width*k,opt.displayHeight??height*k)
 const ground=grounded(i)
 const center=new T.Vector3(0,opt.cy??(ground?0:12),0)
 studioCamera(cam,0,e,W,H,...center.toArray())
 cam.position.sub(center).setLength(d).add(center);cam.focus=d
 cam.rotation.set(-e,0,roll,'YXZ')
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 for(let j=0;j<2;j++)rig.sides[j].root.visible=false
 const result=[]
 if(opt.hover!==undefined)plinth.visible=!opt.hover
 for(let s of subjects){
  const {side=1,yaw=0,point,angle=0,tilt=.69,spin=0,ppm=1.47,select=[0,1,2,3,4],posture={}}=s
  const sh=rig.sides[side],root=sh.root
  root.visible=true;root.position.set(0,0,0)
  sh.pose({point:[0,0,0],flex:0,twist:0,bank:0,yaw,fan:-3,...posture,land:ground&&!!s.stand})
  if(s.mirrored)root.scale.x*=-1
  if(!ground||s.free){
    const orient=new T.Quaternion().setFromEuler(new T.Euler(tilt,-angle,-spin,'ZXY'))
    if(s.axis){
     // Orient the metatarsals in the photo frame, then solve the ankle.
     // bend points the long axis towards the eye; bank turns the dorsum.
     const d=Math.PI/180,a=(s.bearing||0)*d,b=(s.bend||0)*d
     const z=new T.Vector3(Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b))
     const y=new T.Vector3(-Math.cos(a)*Math.sin(b),-Math.sin(a)*Math.sin(b),Math.cos(b)).applyAxisAngle(z,(s.cant||0)*d)
     const x=y.clone().cross(z).normalize()
     orient.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
     const orientLocal=new T.Quaternion().setFromRotationMatrix(sh.matrices[2])
     if(root.scale.x<0){orientLocal.y*=-1;orientLocal.z*=-1}
     orient.multiply(orientLocal.invert())
    }
    root.quaternion.copy(cam.quaternion).multiply(orient)
    root.position.set(0,0,0)
  }
  root.updateMatrixWorld(true)
  const nails=root.children[1].children.map(o=>{
   let b=o.geometry.boundingBox
   if(!b){o.geometry.computeBoundingBox();b=o.geometry.boundingBox}
   const c=b.getCenter(new T.Vector3())
   c.y=b.max.y-.56
   return c.applyMatrix4(o.matrixWorld)
  })
  const mid=new T.Vector3()
  for(const j of select)mid.add(nails[j])
  mid.divideScalar(select.length)
  const dir=new T.Vector3((point[0]-width/2)/F,(height/2-point[1])/F,-1).applyQuaternion(cam.quaternion)
  const z=ground&&s.stand?(mid.y-cam.position.y)/dir.y:F/ppm
  const offset=cam.position.clone().addScaledVector(dir,z).sub(mid)
  root.position.add(offset)
  root.updateMatrixWorld(true)
  const xy=v=>{
   const p=v.clone().project(cam)
   return [+((p.x+1)*width*.5).toFixed(1),+((1-p.y)*height*.5).toFixed(1)]
  }
  const platesXY=opt.solver||opt.live?[]:root.children[1].children.map(o=>{
   const g=o.geometry,ids=g.index.array,n=g.groups[0].count,pp=g.attributes.position,projected=new T.Vector3(),mat=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(o.matrixWorld)
   const bounds=[1000,1000,-1000,-1000]
   for(let k=0;k<n;k+=3){
    projected.fromBufferAttribute(pp,ids[k]).applyMatrix4(mat)
    const u=(1+projected.x)*width*.5,v=(1-projected.y)*height*.5
    bounds[0]=Math.min(bounds[0],u);bounds[1]=Math.min(bounds[1],v)
    bounds[2]=Math.max(bounds[2],u);bounds[3]=Math.max(bounds[3],v)
   }
   return bounds.map(Math.round)
  })
  const precision=opt.solver?function(v){const p=v.clone().project(cam);return [(p.x+1)*width*.5,(1-p.y)*height*.5]}:xy
  const projected=nails.map(a=>precision(a.add(offset)))
  let metrics={}
  if(opt.study&&window.projectPose)metrics=measurePosture(sh,cam,width,height,precision)
  const ankle=rig.tibia.clone().applyMatrix4(root.matrixWorld)
  const heel=new T.Vector3(10,19,-.48*state.length).applyMatrix4(sh.matrices[1]).applyMatrix4(root.matrixWorld)
  result.push({side,...metrics,platesXY,nails:projected,ankle:xy(ankle),heel:xy(heel),ppm:+(F/z).toFixed(3),pos:root.position.toArray().map(x=>Math.round(x))})
 }
 if(opt.solver)return {result}
 rig.jewels.move(0)
 if(opt.mirror)mountReflection(opt.mirror)
 if(opt.parlor)mirrorForShow(rig)
 lightStage(i,0,e,0,W,H)
 plinth.visible=ground&&!opt.hover
 renderer.shadowMap.needsUpdate=true
 let picture=null
 if(render){
   if(ground)contactPass()
   if(highQuality)studioFrame();else studioRender(scene,cam)
   picture=canvas.toDataURL('image/webp',.982)
 }
 return {picture,result}
}
