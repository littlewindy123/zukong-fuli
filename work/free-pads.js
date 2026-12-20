// A floor-fitted sole has long flattened areas. Use an unloaded shape while
// it is hanging in space. Keep the same skeleton, skin weights and nail beds.
const padsPerProfile=/*SOLE_MARKS*/[]
const pressureMeshes=new WeakMap()
const growthMeshes=new WeakMap()
function relaxedSurface(geo,i){
 if(growthMeshes.has(geo))return growthMeshes.get(geo)
 const fresh=new T.BufferGeometry()
 for(const [name,att] of Object.entries(geo.attributes))if(name!=='normal'&&name!=='position')fresh.setAttribute(name,att)
 fresh.setIndex(geo.index)
 for(const q of geo.groups)fresh.addGroup(q.start,q.count,q.materialIndex)
 const p=geo.attributes.position.clone(),centres=padsPerProfile[i]
 const pad=(v,r)=>Math.exp(-(v*v)/(r*r))
 for(let k=0;k<p.count;k++){
   const x=p.getX(k),y=p.getY(k),z=p.getZ(k)
   if(y>39)continue
   const sole=1-smooth(1.4,z>65?14:27,y)
   const waist=pad(z+18,42),inside=smooth(-21,28,x)
   const heel=pad(x-4,25)*pad(z+80,28)
   const outer=pad(x+23,16)*pad(z-3,39)
   const fore=pad(z-45-.28*x,23)
   const medial=pad(x-24,17.7)*pad(z-53,19)
   const lateral=pad(x+14,24)*pad(z-41,21)
   const volume=[.95,1.11,.86,1.04,.99][i]
   let depth=5.55*heel+.61*outer+1.91*fore+3.57*medial+2.23*lateral
   depth-=waist*(2.6+inside*3.1)+1.23*pad(z+46,14)
   let flesh=0,fold=0
   if(z>31)for(let j=0;j<5;j++){
     const [cx,cz,w,r]=centres[j]
     const h=(x-cx)/w,v=(z-cz)/r
     const round=pad(h,.92)*pad(v,.85)
     flesh+=round*[3.14,2.49,2.13,1.91,1.8][j]
     const valley=v+1.13-.13*h+.16*h*h
     fold+=pad(valley,.36)*pad(h,.94)*(j?1.47:1.82)
   }
   depth*=1-smooth(54+.3*x,84+.3*x,z)
   const archPull=(x<0?1.76:-1.77)*pad(Math.abs(x)-32,19)*waist
   const width=1.01*pad(z+83,30)+.61*fore
   const inset=(1.6+1.48*inside)*waist+.7*pad(z+45,14)
   const groove=1.19*pad(z-65-.32*x+.004*x*x,4.5)*pad(x+1,41)
   const change=(volume*(depth+flesh)-fold-groove-.34)*sole
   p.setXYZ(k,x+(archPull+width*x/38)*(1-smooth(6,36,y)),y-change,z+inset*sole*.23)
 }
 fresh.setAttribute('position',p);fresh.computeVertexNormals()
 fresh.computeBoundingBox();fresh.computeBoundingSphere()
 growthMeshes.set(geo,fresh)
 return fresh
}
function useFreePads(rig,i,on){
 for(const sh of rig.sides){
   const mesh=sh.root.children[0]
   if(!pressureMeshes.has(mesh))pressureMeshes.set(mesh,mesh.geometry)
   const rest=pressureMeshes.get(mesh)
   mesh.geometry=on?relaxedSurface(rest,i):rest
 }
 if(on)for(let j=0;j<5;j++)uniforms.padLandmarks[j].fromArray(padsPerProfile[i][j])
}

// Analytic near-field ambient occlusion. Spheres follow MTP, phalanges,
// heel and calf in camera space. The clamped response is deliberately soft.
const sphereM=new T.Matrix4(),sphereP=new T.Vector3()
function localOcclusion(i){
 let n=0
 const targets=uniforms.nearTissue
 for(const side of rig.sides){
  const r=side.root
  if(!r.visible)continue
  r.updateMatrixWorld(true)
  sphereM.multiplyMatrices(cam.matrixWorldInverse,r.matrixWorld)
  function sample(bone,x,y,z,radius){
   sphereP.set(x,y,z).applyMatrix4(side.matrices[bone]).applyMatrix4(sphereM)
   targets[n++].set(sphereP.x,sphereP.y,sphereP.z,radius)
  }
  for(const [j,[x,z,s]] of padsPerProfile[i].entries()){
   sample(j*2+4,x,j?6.1:8.3,z+.2,s*.91)
   sample(j*2+3,x*.95,j?9.6:12.2,z-[25,20,19,15.5,12.3][j],s*.87)
  }
  sample(1,4,20,-81,24)
  sample(1,-7,22,-40,22)
  sample(2,21,17,43,18)
  sample(2,-13,16,35,17.9)
  sample(0,0,93,-63,24)
  sample(0,0,176,-59,29)
  sample(0,0,243,-62,37)
  sample(0,0,317,-68,41)
 }
 for(;n<targets.length;n++)targets[n].w=0
}
