// Called once per bare-foot build. The second leg is reflected by its parent,
// so both right-foot meshes can share one palette and the same moving vertices.
function prepareExercise(){
 const pair=display.children
 if(state.shoe||state.sock||!activeJoints||pair.length!==2)return ()=>{}
 const legs=pair.map(root=>root.children[0].geometry)
 const first=legs[0].attributes,other=legs[1].attributes
 const rest=first.position.array.slice(),out=first.position.array
 const rotations=typeof activeRotations!=='undefined'&&activeRotations||body.jointRotation
 const ids=names.flatMap(name=>[name+'_01_r',name+'_02_r'])
 const size=ids.length,lookup=new Int16Array(body.jointNames.length).fill(-1)
 const bones=ids.map((name,i)=>{
  const j=body.jointNames.indexOf(name)
  lookup[j]=i
  const origin=new T.Vector3().fromArray(activeJoints,j*3)
  const q=new T.Quaternion().fromArray(rotations,j*4).normalize()
  const bind=new T.Matrix4().compose(origin,q,new T.Vector3(1,1,1)).premultiply(model.matrixWorld)
  return {name,bind,inv:bind.clone().invert(),pivot:new T.Vector3().setFromMatrixPosition(bind),matrix:new T.Matrix4()}
 })

 // Interpolate the original sparse skin through both the surface refinement
 // and the extra triangles cut around the fitted nail beds.
 const base=new Float32Array(n*size),weights=new Float32Array(finalPatch.count*size)
 for(let i=0;i<n;i++){
  for(let j=body.offsets[i];j<body.offsets[i+1];j++){
   const b=lookup[body.jointIds[j]]
   if(b>=0)base[i*size+b]+=body.weights[j]
  }
 }
 interpolate(base,weights,size,finalPatch.parents)
 const moving=[],channels=[],factors=[],offset=[0],pads=[]
 const mask=new Uint8Array(mapper.size)
 for(const [from,to] of mapper){
  const begin=channels.length,k=to*3
  let best=0,ray=0
  for(let b=0;b<size;b++){
   const w=weights[from*size+b]
   if(w<.00001)continue
   channels.push(b);factors.push(w)
   if(w>best){best=w;ray=b&~1}
  }
  if(channels.length===begin)continue
  if(rest[k+1]<12&&best>.4&&rest[k+2]>bones[ray].pivot.z+8)pads.push([moving.length,ray])
  mask[to]=1;moving.push(k);offset.push(channels.length)
 }
 // The two legs differ above the ankle. Only normals touching the moving
 // region may be shared. Include one ring of neighbours for the boundary.
 const triangles=legs[0].index.array,normalMask=mask.slice(),adjacent=[]
 for(let j=0;j<triangles.length;j+=3){
  const a=triangles[j],b=triangles[j+1],c=triangles[j+2]
  if(mask[a]||mask[b]||mask[c])normalMask[a]=normalMask[b]=normalMask[c]=1
 }
 for(let i=0;i<normalMask.length;i++)if(normalMask[i])adjacent.push(3*i)
 const plates=[]
 for(const root of pair)for(const plate of root.children[1].children){
  const b=ids.indexOf(plate.userData.toeJoint)
  if(b<0)continue
  plate.matrixAutoUpdate=false
  plates.push([plate,bones[b].matrix])
 }
 // Anklet and toe ring may be batched by metal. Select just the ring and
 // crystal, and edit their shared geometry only once for the mirrored pair.
 const rings=[],ringCenter=new T.Vector3()
 let count=0
 for(const mesh of pair[0].children[2].children){
  const {position,normal}=mesh.geometry.attributes,indices=[]
  for(let k=0;k<position.array.length;k+=3){
   if(position.array[k+2]<state.length*.28)continue
   indices.push(k);count++
   ringCenter.x+=position.array[k];ringCenter.y+=position.array[k+1];ringCenter.z+=position.array[k+2]
  }
  if(indices.length)rings.push({indices,position,normal,p:position.array.slice(),v:normal.array.slice()})
 }
 const second=ids.indexOf('indextoe_02_r')
 const ringBlend=count?smooth(-6,6,ringCenter.z/count-bones[second].pivot.z):0
 const ring=new T.Matrix4(),temp=new T.Vector3(),normalMatrix=new T.Matrix3()
 const euler=new T.Euler(),rad=Math.PI/180,zero=[0,0,0],ground=new Float64Array(size)
 const correction=new T.Matrix4(),translate=new T.Matrix4()
 function deform(i){
  const k=moving[i],x=rest[k],y=rest[k+1],z=rest[k+2]
  let a=x,b=y,c=z
  for(let j=offset[i];j<offset[i+1];j++){
   const e=bones[channels[j]].matrix.elements,w=factors[j]
   a+=w*((e[0]-1)*x+e[4]*y+e[8]*z+e[12])
   b+=w*(e[1]*x+(e[5]-1)*y+e[9]*z+e[13])
   c+=w*(e[2]*x+e[6]*y+(e[10]-1)*z+e[14])
  }
  out[k]=a;out[k+1]=b;out[k+2]=c
 }
 return (u,mode)=>{
  u=Math.max(0,Math.min(1,u||0))
  const spread=mode==='spread',curl=spread?0:54*u
  const angles=digitAngles({right:{toeFan:spread?85*u:0,toeCurl:curl,toeLift:1.1*curl}})||{}
  for(let i=0;i<size;i++){
   const {name,matrix,bind,inv}=bones[i]
   if(!u){matrix.identity();continue}
   const [x,y,z]=angles[name]||zero
   euler.set(x*rad,y*rad,z*rad,'ZYX')
   matrix.makeRotationFromEuler(euler).premultiply(bind).multiply(inv)
   if(i&1)matrix.premultiply(bones[i-1].matrix)
  }
  // Unlike the original full-body solver the hips are stationary here.
  // Unload each planted pad by rolling its ray about the metatarsal head.
  if(u){
   ground.fill(0)
   for(const [i,b] of pads){
    deform(i)
    const k=moving[i],depth=-1.03-out[k+1]
    if(depth>0)ground[b]=Math.max(ground[b],Math.atan2(depth,Math.max(9,out[k+2]-bones[b].pivot.z)))
   }
   for(let b=0;b<size;b+=2)if(ground[b]){
    const {x,y,z}=bones[b].pivot
    correction.makeRotationX(-Math.min(.24,ground[b])).multiply(translate.makeTranslation(-x,-y,-z)).premultiply(translate.makeTranslation(x,y,z))
    bones[b].matrix.premultiply(correction);bones[b+1].matrix.premultiply(correction)
   }
  }
  for(let i=0;i<moving.length;i++){
   const k=moving[i]
   deform(i)
   if(u&&out[k+1]<-1.03)out[k+1]=-1.03
   other.position.array[k]=out[k];other.position.array[k+1]=out[k+1];other.position.array[k+2]=out[k+2]
  }
  first.position.needsUpdate=other.position.needsUpdate=true
  legs[0].computeVertexNormals()
  const v=first.normal.array,w=other.normal.array
  for(const k of adjacent){w[k]=v[k];w[k+1]=v[k+1];w[k+2]=v[k+2]}
  other.normal.needsUpdate=true
  for(const [plate,matrix] of plates){
   plate.matrix.copy(matrix);plate.matrixWorldNeedsUpdate=true
  }
  if(count){
   const {name,bind,inv}=bones[second]
   const z=angles[name]?.[2]||0
   if(u)ring.makeRotationZ(z*rad*ringBlend).premultiply(bind).multiply(inv).premultiply(bones[second-1].matrix)
   else ring.identity()
   normalMatrix.getNormalMatrix(ring)
   for(const {position,normal,p,v,indices} of rings){
    for(const k of indices){
     temp.fromArray(p,k).applyMatrix4(ring).toArray(position.array,k)
     temp.fromArray(v,k).applyMatrix3(normalMatrix).toArray(normal.array,k)
    }
    position.needsUpdate=normal.needsUpdate=true
   }
  }
  renderer.shadowMap.needsUpdate=true
 }
}
