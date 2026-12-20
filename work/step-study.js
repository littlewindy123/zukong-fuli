const ui={proofFrame:i=>({width:i===2?440:323,height:i===2?330:430,crop:[0,0,i===2?440:323,i===2?330:430]}),moveProof(){}}
window.gestureShot=([i,phase,W,H,plain=false,close=0,format='webp',quality=.977,solo=2,press=0,turn=0,tilt=0])=>{
 viewPhotoPose(i,plain,W,H,turn,tilt,1,0,0,close,phase,press,solo)
 return canvas.toDataURL('image/'+format,quality)
}
function analyzeDancer(cfg){
 const fmt=v=>Math.round(v*1e3)*.001
 let poses=[]
 for(const sub of cfg.subjects){
  const side=rig.sides[sub.side],root=side.root
  root.updateMatrixWorld(true)
  const skin=root.children[0]
  const obj=skin.geometry.attributes.position
  const {footing}=measurePosture(side,cam,canvas.width,canvas.height,v=>v.toArray())
  const nailxyz=root.children[1].children.map(o=>{
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
    const b=o.geometry.boundingBox
    const v=b.getCenter(new T.Vector3());v.y=b.max.y-.56
    return v.applyMatrix4(o.matrixWorld)
  })
  const xy=nailxyz.map(a=>a.clone().project(cam)).map(p=>[fmt((1+p.x)*canvas.width/2),fmt((1-p.y)*canvas.height/2)])
  const gap=nailxyz.slice(1).map((n,i)=>fmt(n.distanceTo(nailxyz[i])))
  const toe=nailxyz.map(a=>a.toArray().map(fmt))
  const rot=root.quaternion.toArray()
  const pos=root.position.toArray()
  const m=side.matrices
  const ref=referenceReady.plane
  const tmp=new T.Vector3()
  let low=1e4,ground=1e4,high=-1e4
  for(let j=0;j<obj.count;j++){
   if(obj.getY(j)>61)continue
   tmp.fromBufferAttribute(obj,j);skin.applyBoneTransform(j,tmp).applyMatrix4(skin.matrixWorld)
   const r=tmp.x*ref.x+tmp.y*ref.y+tmp.z*ref.z+ref.w
   low=Math.min(low,r);high=Math.max(high,r)
   ground=Math.min(ground,tmp.y)
  }
  poses.push({xy,toe,pos,rot,footing:footing.map(fmt),low:fmt(low),high:fmt(high),gap,ground:fmt(ground),width:fmt(nailxyz[0].distanceTo(nailxyz[4]))})
 }
 return poses
}
window.stepAudit=([i,p,press=0])=>{
 const cfg=photoPostures[i]
 if(!referenceReady||referenceReady.i!==i||current!==i)viewPhotoPose(i,false,640,800,0,0,1,0,0,0,0,0,2)
 playStance(cfg,referenceReady.stance,p,press)
 referenceReady.phase=p;referenceReady.press=press
 return analyzeDancer(cfg)
}
