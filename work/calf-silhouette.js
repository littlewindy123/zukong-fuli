// Fit the change in width up the shin, preserving the patella and ankle.
// Estimate a local axis per horizontal ring, smooth it, then taper in 3D.
function shapeCalf(geo){
 if(current!==3||geo.userData.taperFitted)return
 geo.userData.taperFitted=true
 const pos=geo.attributes.position,ring=Array.from({length:63},()=>[Infinity,-Infinity,Infinity,-Infinity])
 for(let i=0;i<pos.count;i++){
  const h=Math.round(pos.getY(i)/10),r=ring[h]
  if(!r)continue
  const u=pos.getX(i),v=pos.getZ(i)
  r[0]=Math.min(r[0],u);r[1]=Math.max(r[1],u)
  r[2]=Math.min(r[2],v);r[3]=Math.max(r[3],v)
 }
 const axis=ring.map((r,h)=>{
  let sx=0,sz=0,total=0
  for(let j=-4;j<=4;j++){
   const v=ring[h+j];if(!v||!Number.isFinite(v[0]))continue
   const w=Math.exp(-.213*j*j)
   sx+=(v[0]+v[1])*.5*w;sz+=(v[2]+v[3])*.5*w;total+=w
  }
  return total?[sx/total,sz/total]:[0,0]
 })
 for(let i=0;i<pos.count;i++){
  const y=pos.getY(i)
  if(y<88||y>512)continue
  const j=Math.floor(y*.1),k=y*.1-j,u=axis[j],v=axis[j+1]
  const x=u[0]+(v[0]-u[0])*k,z=u[1]+(v[1]-u[1])*k
  const c=smooth(220,331,y)*(1-smooth(373,498,y))
  const bulb=smooth(96,183,y)*(1-smooth(220,293,y))
  const w=1+.066*bulb-.271*c
  pos.setX(i,x+(pos.getX(i)-x)*w-4.12*c)
  pos.setZ(i,z+(pos.getZ(i)-z)*(w+.065*c))
 }
 pos.needsUpdate=true
 geo.computeVertexNormals()
 geo.computeBoundingSphere()
}
