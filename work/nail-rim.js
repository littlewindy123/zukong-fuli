// Take the cuticle shape from the actual fitted plate. In rest space the
// five nail beds follow the toes even when they curl, with no screen mask.
const nailProfiles=new WeakMap()
const nailAngles=128
const nailSamples=new Float32Array(nailAngles*5*4)
const rimField=new T.DataTexture(nailSamples,nailAngles,5,T.RGBAFormat,T.FloatType)
rimField.minFilter=rimField.magFilter=T.NearestFilter
rimField.generateMipmaps=false;rimField.needsUpdate=true
const rimAxes=Array.from({length:15},()=>new T.Vector4())
const rimSource={value:rimField},rimFrame={value:rimAxes}
let lastRim=null
function measurePlate(g){
 const {position:p,normal:n,nailCoord:uv}=g.attributes
 const vertex=j=>new T.Vector3().fromBufferAttribute(p,j)
 const center=vertex(0)
 const ring=1+8*56
 const across=vertex(ring).sub(vertex(ring+28)).normalize()
 const along=vertex(ring+14).sub(vertex(ring+42))
 if(uv.getY(ring+14)<uv.getY(ring+42))along.negate()
 along.addScaledVector(across,-across.dot(along)).normalize()
 const up=new T.Vector3().crossVectors(across,along)
 if(up.y<0){across.negate();up.negate()}
 const points=Array.from({length:56},(_,k)=>{
  const d=vertex(ring+k).sub(center)
  return [d.dot(across),d.dot(along),d.dot(up)]
 })
 const field=new Float32Array(nailAngles*4)
 for(let j=0;j<nailAngles;j++){
   const a=j*Math.PI*2/nailAngles,x=Math.cos(a),y=Math.sin(a)
   for(let k=0;k<56;k++){
     const u=points[k],v=points[(k+1)%56],dx=v[0]-u[0],dy=v[1]-u[1]
     const det=x*dy-y*dx
     if(Math.abs(det)<.000001)continue
     const radial=(u[0]*dy-u[1]*dx)/det
     const fraction=(y*u[0]-x*u[1])/det
     if(fraction<-.00005||fraction>1.00005||radial<=0)continue
     const slope=Math.abs(det)/Math.max(.0001,Math.hypot(dx,dy))
     field.set([radial,u[2]+fraction*(v[2]-u[2]),slope,1],j*4)
     break
   }
 }
 return {center,across,along,field}
}
function updateCuticles(plates){
 if(!plates.length||lastRim===plates[0].geometry)return
 for(const [j,o] of plates.entries()){
   const g=o.geometry
   if(!nailProfiles.has(g))nailProfiles.set(g,measurePlate(g))
   const {center,across,along,field}=nailProfiles.get(g)
   rimAxes[3*j].set(...center.toArray(),j===0?1:.78)
   rimAxes[3*j+1].set(...across.toArray(),j===0?18:11)
   rimAxes[3*j+2].set(...along.toArray(),0)
   nailSamples.set(field,j*nailAngles*4)
 }
 rimField.needsUpdate=true
 lastRim=plates[0].geometry
}
