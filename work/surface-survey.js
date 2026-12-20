window.surveyPosition=cfg=>{
 alignPhoto({...cfg,k:1,study:false})
 const W=cfg.i===2?440:323,H=cfg.i===2?330:430
 const out=[]
 for(const s of cfg.subjects){
  const side=rig.sides[s.side],root=side.root,skin=root.children[0],v=new T.Vector3(),meas=new T.Vector3()
  root.updateMatrixWorld(true)
  const T0=cam.matrixWorldInverse.clone().multiply(root.matrixWorld)
  const pr=x=>[W/2-x.x*cfg.F/x.z,H/2+x.y*cfg.F/x.z]
  const round=a=>a.map(x=>Math.round(x*10)/10)
  const xyz=[]
  const minY=Array.from({length:8},()=>1e4)
  const p=skin.geometry.attributes.position,w=skin.geometry.attributes.skinWeight,idx=skin.geometry.attributes.skinIndex
  const target=cfg.i===0?(s.side?[171,309]:[106,113]):(cfg.i===4?[163,289]:[240,103])
  let choices=[]
  for(let j=0;j<p.count;j++){
   v.fromBufferAttribute(p,j)
   if(v.y>135)continue
   if(v.z<0&&cfg.i!==3&&cfg.i!==4)continue
   skin.applyBoneTransform(j,v)
   const a=meas.copy(v).applyMatrix4(root.matrixWorld)
   const ix=idx.getX(j),id=ix<3?ix:3+Math.floor((ix-3)/2)
   minY[id]=Math.min(minY[id],a.y)
   v.applyMatrix4(T0)
   const [x,y]=pr(v)
   if(cfg.i===2&&p.getZ(j)>53&&j%4===0)xyz.push(round(v.toArray()))
   if((x-target[0])**2+(y-target[1])**2<50)choices.push([v.z-.35*((x-target[0])**2+(y-target[1])**2),round([p.getX(j),p.getY(j),p.getZ(j)]),round([x,y])])
  }
  const nails=root.children[1].children.map(m=>{
   m.geometry.computeBoundingBox()
   const c=m.geometry.boundingBox.getCenter(new T.Vector3())
   c.y=m.geometry.boundingBox.max.y
   const pos=round(c.toArray())
   c.applyMatrix4(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse)
   return [pos,round(c.toArray()),round(pr(c))]
  })
  choices=choices.sort((a,b)=>b[0]-a[0]).slice(0,2)
  const sample=(x,y,z,link)=>round(pr(new T.Vector3(x,y,z).applyMatrix4(side.matrices[link]).applyMatrix4(T0)))
  const a=nails[0][0],ep=[a[0],a[1]+2,a[2]-12],mid=sample(...ep,4)
  out.push({xyz,nails,minY:round(minY),choices,ep,mid,offset:[sample(ep[0]+10,ep[1],ep[2],4),sample(ep[0],ep[1]+10,ep[2],4),sample(ep[0],ep[1],ep[2]+10,4)]})
 }
 return out
}
