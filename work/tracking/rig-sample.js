// Record the live palette in the coordinate system of the original lens.
window.motionBind=(i)=>{
 const w=i===2?440:323,h=i===2?330:430
 viewPhotoPose(i,false,w,h,0,0,1,0,0,0,0,0,0)
 const cfg=photoPostures[i],camView=cam.matrixWorldInverse
 const profiles=cfg.subjects.map((subject,row)=>{
  const side=rig.sides[subject.side]
  const root=side.root
  root.updateMatrixWorld(true)
  const mat=camView.clone().multiply(root.matrixWorld)
  const xy=v=>{let p=v.clone().applyMatrix4(root.matrixWorld).project(cam);return [(p.x+1)*w*.5,(1-p.y)*h*.5]}
  const shape=root.children[0]
  const position=shape.geometry.attributes.position
  const probes=[]
  for(let j=0;j<position.count;j+=Math.max(1,Math.floor(position.count/5200))){
   if(position.getY(j)>252)continue
   const v=new T.Vector3().fromBufferAttribute(position,j)
   shape.applyBoneTransform(j,v)
   const screen=xy(v),view=v.clone().applyMatrix4(mat)
   probes.push([...screen,view.z,...v.toArray()].map(a=>+a.toFixed(4)))
  }
  const anchors=root.children[1].children.map(o=>{
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
   const bb=o.geometry.boundingBox
   const p=bb.getCenter(new T.Vector3())
   p.y=bb.max.y-.56
   return p.toArray()
  })
  return {root:mat.toArray(),skin:side.matrices.map(m=>m.toArray()),anchors,
     tibia:rig.tibia.toArray(),ball:rig.ball.toArray(),probes,
     joints:rig.table.map(r=>r.bind?.toArray()||null),rest:referenceReady.stance[row].rest,
     side:subject.side}
 })
 return {i,w,h,F:cfg.F,view:camView.toArray(),profiles}
}

window.readCapture=([i,frame,w,h,kind='jpeg',quality=.986,measure=false,natural=false])=>{
 const phase=frame/videoTakes[i].n
 viewPhotoPose(i,natural,w,h,0,0,1,0,0,0,phase,0,4)
 const image=kind?canvas.toDataURL('image/'+kind,quality):''
 let audit=null
 if(measure)audit=analyzeDancer(photoPostures[i])
 return {image,audit}
}

window.contactSeries=(i)=>{
 const w=i===2?440:323,h=i===2?330:430
 viewPhotoPose(i,false,w,h,0,0,1,0,0,0,0,0,4)
 const poses=videoTakes[i],cfg=photoPostures[i],fitted=referenceReady
 fitted.phase=-1
 return Array.from({length:poses.n},(_,j)=>{
   playStance(cfg,fitted.stance,j/poses.n,0,'source',fitted.initial)
   return analyzeDancer(cfg).map(o=>[o.ground,o.low,o.gap])
 })
}
