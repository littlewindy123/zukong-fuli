window.soleCalibrate=(i)=>{
 prepareProfile(i)
 const side=rig.sides[0],obj=side.root.children[0]
 side.pose({point:[0,0,0],flex:0,twist:0,bank:0,yaw:0,fan:0,curl:0,ballPitch:0,land:false})
 const {position:p,skinIndex:idx,skinWeight:wt}=obj.geometry.attributes
 const pts=[]
 for(let j=0;j<p.count;j++){
   const y=p.getY(j)
   if(y>140&&j%16)continue
   const raw=new T.Vector3().fromBufferAttribute(p,j)
   const world=obj.applyBoneTransform(j,raw.clone())
   pts.push([...raw.toArray(),...world.toArray(),...idx.array.subarray(4*j,4*j+4),...wt.array.subarray(4*j,4*j+4)].map(v=>+v.toFixed(6)))
 }
 return {probes:pts,tibia:rig.tibia.toArray(),ball:rig.ball.toArray(),joints:rig.table.map(r=>r.bind?.toArray()||null),skin:side.matrices.map(m=>m.toArray()),plates:side.root.children[1].children.map(o=>{
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
   const b=o.geometry.boundingBox
   const c=b.getCenter(new T.Vector3())
   c.y=b.max.y-.56
   return c.toArray()
 })}
}
