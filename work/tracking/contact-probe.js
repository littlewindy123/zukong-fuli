// Read-back diagnostics for a local studio build. Never part of the live app.
window.testImprint=(spec)=>{
 let [key,i,phase=0,detail=0,y=0,t=0,zoom=1,plain=false,W=864,H=936]=spec
 window.trialMove=key
 viewPhotoPose(i,plain,W,H,y,t,zoom,0,0,detail,phase,0,2)
 const projected=canvas.toDataURL('image/webp',.988)
 const N=contactTarget.width,pixels=new Uint8Array(N*N*4)
 renderer.readRenderTargetPixels(contactTarget,0,0,N,N,pixels)
 let occupied=0,lo=N,hi=0,z0=N,z1=0,dark=0
 const row=(x,z)=>4*(Math.floor((z-12)/640*N+N*.5)*N+Math.floor(x/640*N+N*.5))
 for(let n=0;n<N*N;n++){
    if(pixels[4*n+2]>36){occupied++;lo=Math.min(n%N,lo);hi=Math.max(n%N,hi);z0=Math.min(z0,n/N|0);z1=Math.max(z1,n/N|0)}
    if(pixels[4*n]>94)dark++
 }
 const mir=key==='unison'||key==='velvet'
 const plates=(mir?pairedReflection.children:rig.sides.map(s=>s.root)).map(r=>r.children[1].children.map(o=>{
  const g=o.geometry,{position:p,normal:n,nailCoord:q}=g.attributes
  const mv=new T.Matrix4().multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld)
  const nt=new T.Matrix3().getNormalMatrix(mv)
  const v=new T.Vector3(),normal=new T.Vector3()
  const sample=k=>{
    v.fromBufferAttribute(p,k).applyMatrix4(mv)
    normal.fromBufferAttribute(n,k).applyMatrix3(nt).normalize()
    const R=v.normalize().reflect(normal)
    const W=R.x+.062*R.z,H=R.y-.019*R.z
    return [q.getX(k),q.getY(k),W*.982-.189*H+.16*(q.getX(k)-.5),.189*W+.982*H+.078*(q.getY(k)-.5),R.z].map(x=>+x.toFixed(3))
  }
  return [sample(0),...[0,2,4,5,6].flatMap(j=>Array.from({length:14},(_,k)=>sample(1+j*56+k*4)))]
 }))
 const probes=[]
 for(const {side:s} of referenceReady.stance){
  const skin=s.root.children[0]
  const {position:p,skinIndex:ix}=skin.geometry.attributes
  const min=Array.from({length:8},()=>[0,1e4,0])
  const v=new T.Vector3()
  for(let j=0;j<p.count;j++){
    v.fromBufferAttribute(p,j);skin.applyBoneTransform(j,v).applyMatrix4(s.root.matrixWorld)
    const b=ix.getX(j),g=b<=2?b:3+((b-3)>>1)
    if(v.y<min[g][1])min[g]=v.toArray()
  }
  const readings=min.map(a=>{
     const k=row(a[0],a[2])
     v.set(a[0],a[1],key==='unison'?-a[2]:a[2]).project(cam)
     const screen=[(v.x+1)*W/2,(1-v.y)*H/2].map(Math.round)
     return {pos:a.map(v=>+v.toFixed(2)),sample:[...pixels.slice(k,k+3)],screen}
  })
  probes.push(readings)
 }
 return {plates,occupied,dark,box:[lo,hi,z0,z1],probes,projected}
}

window.relaxProbe=i=>{
 prepareProfile(i)
 useFreePads(rig,i,true)
 const obj=rig.sides[0].root.children[0],g=obj.geometry
 const {position:p}=g.attributes
 const data=[],index=new Int32Array(p.count).fill(-1)
 for(let j=0;j<p.count;j++){
  if(p.getY(j)>140&&j%16)continue
  index[j]=data.length/3
  data.push(p.getX(j),p.getY(j),p.getZ(j))
 }
 const faces=[]
 for(let j=0;j<g.index.count;j+=3){
  const ids=[0,1,2].map(k=>index[g.index.array[j+k]])
  if(ids.some(x=>x<0))continue
  if(ids.every(x=>data[x*3+2]<44))continue
  faces.push(...ids)
 }
 return {data,faces}
}

window.shinProbe=i=>{
 prepareProfile(i)
 const geo=rig.sides[0].root.children[0].geometry
 const {position:p,skinIndex:ix,skinWeight:wt}=geo.attributes
 const data=[];let peak=0
 for(let j=0;j<p.count;j++){
   if(p.getY(j)<119||ix.getX(j)!==0)continue
   data.push(p.getX(j),p.getY(j),p.getZ(j),j)
   peak=Math.max(peak,1-wt.getX(j))
 }
 return {data,peak}
}
