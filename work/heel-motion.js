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
