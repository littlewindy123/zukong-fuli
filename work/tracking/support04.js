// Camera passes for the campaign. Render the articulated scene directly,
 // omitting comparison footage and interface elements from every frame.
window.campaignShot=([i,j,yaw,pitch,zoom,px,py,plain,W,H])=>{
 const t=clamp(j/videoTakes[i].n,0,.99999)
 viewPhotoPose(i,plain,W,H,yaw,pitch,zoom,px,py,0,t,0,4)
 return canvas.toDataURL('image/jpeg',.993)
}
// Offline diagnostics. Project the articulated skin into floor coordinates.
window.soleDetails=([at,plain=false,angle=0,pitch=0,scale=1,measure=true,n=3])=>{
 const src=videoTakes[n],phase=(at-1-src.start)/src.n,[w,h]=src.size
 viewPhotoPose(n,plain,2*w,2*h,angle,pitch,scale,0,0,0,phase,0,4)
 const tracks=referenceReady.stance.map(row=>{
  const {side,first}=row,r=side.root,o=r.children[0],p=o.geometry.attributes.position
  r.updateMatrixWorld(true)
  const v=new T.Vector3(),d=new T.Vector3(),camAt=v=>{const pv=v.clone().project(cam);return [w*(1+pv.x)/2,h*(1-pv.y)/2]}
  const pre=point=>point.toArray().concat(camAt(point)).map(z=>+z.toFixed(2))
  const axis=new T.Vector3(0,0,1).transformDirection(r.matrixWorld.clone().multiply(side.matrices[1]))
  axis.y=0;axis.normalize()
  const lateral=new T.Vector3(axis.z,0,-axis.x)
  const ctr=new T.Vector3(0,0,-82).applyMatrix4(side.matrices[1]).applyMatrix4(r.matrixWorld)
  const bottom={},qs=[],upper={}
  const samples=Array.from({length:14},()=>[1e6,-1e6,1e6,-1e6,1e6,-1e6])
  let flat=[0,0,0]
  if(measure)for(let j=0;j<p.count;j++){
    const z=p.getZ(j),x=p.getX(j),y=p.getY(j)
    if(y>90)continue
    v.fromBufferAttribute(p,j)
    o.applyBoneTransform(j,v).applyMatrix4(r.matrixWorld)
    let zone=z<-48?'heel':z<24?'arch':z<64+.29*x?'ball':'toe'
    if(v.y<1.3)flat[zone==='heel'?0:zone==='toe'?2:1]++
    if(!bottom[zone]||bottom[zone][1]>v.y)bottom[zone]=pre(v)
    if(z>41&&y<14){
      for(const [k,[mx,mz,r0,r1]] of padsPerProfile[n].entries()){
       const key='p'+k
       if(((x-mx)/r0)**2+((z-mz)/r1)**2<1.25&&(!bottom[key]||bottom[key][1]>v.y))bottom[key]=pre(v)
      }
    }
    d.copy(v).sub(ctr)
    const s=d.dot(axis),u=d.dot(lateral),a=samples[Math.floor((s+30)/18)]
    if(a&&y<56){a[0]=Math.min(a[0],u);a[1]=Math.max(a[1],u);a[2]=Math.min(a[2],v.y);a[3]=Math.max(a[3],v.y);if(Math.abs(u)<14){a[4]=Math.min(a[4],v.y);a[5]=Math.max(a[5],v.y)}}
  }
  const nails=r.children[1].children.map((g,j)=>{
    if(!g.geometry.boundingBox)g.geometry.computeBoundingBox()
    const a=g.geometry.boundingBox.getCenter(new T.Vector3())
    return pre(a.applyMatrix4(side.matrices[j*2+4]).applyMatrix4(r.matrixWorld))
  })
  const support=beachActive?beachStyles[first?0:1].root:null
  const shoeCamera=support?cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).multiply(support.matrixWorld).toArray():null
  const ornaments=support?support.children.filter(c=>c.isGroup).map(c=>[c.position.toArray(),c.quaternion.toArray()]):[]
  const seated=beachActive?beachStyles[first?0:1]:null
  const section=seated?{low:Array.from(seated.low),high:Array.from(seated.high)}:null
  const ankle=first&&support?(side.ankletAnchors||[]).map(a=>{
    const p=new T.Vector3()
    for(let j=0;j<4;j++)if(a.ws[j])p.addScaledVector(a.v.clone().applyMatrix4(side.matrices[a.ids[j]]),a.ws[j])
    p.applyMatrix4(r.matrixWorld)
    return pre(p)
  }):null
  return {first,shoeCamera,ornaments,section,ankle,bottom,flat,nails,ctr:pre(ctr),axis:axis.toArray(),samples:samples.map(a=>a.map(Math.round)),tibia:pre(rig.tibia.clone().applyMatrix4(r.matrixWorld)),support:row.footMetrics}
 })
 return {tracks,eye:cam.position.toArray(),y:plinth.position.y,image:canvas.toDataURL('image/jpeg',.996)}
}
