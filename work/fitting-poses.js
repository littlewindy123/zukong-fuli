// The fitting helpers are only included in the study build. Project the actual
// skinned surface and sample its silhouette in the source camera.
const selectionCache=new WeakMap()
function postureSets(obj){
 if(selectionCache.has(obj))return selectionCache.get(obj)
 const {position:p,skinIndex:idx,skinWeight:w}=obj.geometry.attributes
 const sets=Array.from({length:10},()=>[])
 const sections=[]
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
  let top=0,ix=0
  for(let k=0;k<4;k++){
   const i=idx.array[4*j+k],weight=w.array[4*j+k]
   if(i>=3&&weight>top){ix=i;top=weight}
  }
  if(ix>2&&ix%2===0&&top>.425)sets[(ix-4)/2].push(j)
  if(y<51&&z<-52)sets[5].push(j)
  if(y<45&&z<74&&z>24)sets[6].push(j)
  if(y<76&&z<=24&&z>-56)sets[7].push(j)
  if(y>=56&&y<=96)sets[8].push(j)
  if(y<38&&z>65)sets[9].push(j)
  if(y>69&&y<487){
   const q=Math.floor((y-69)/22)
   ;(sections[q]??=[]).push(j)
  }
 }
 function hull(ids,n){
  const hull=new Set()
  for(let k=0;k<n;k++){
   const a=k*2.4,h=(k+.5)*2/n-1,r=Math.sqrt(1-h*h),ax=Math.cos(a)*r,az=Math.sin(a)*r
   let top=-Infinity,id=0
   for(let j of ids){
    const f=p.getX(j)*ax+p.getY(j)*h+p.getZ(j)*az
    if(f>top){top=f;id=j}
   }
   hull.add(id)
  }
  return Array.from(hull)
 }
 const reduced=sets.map((group,j)=>hull(group,j>=5?110:63))
 const samples=sections.map(list=>hull(list,29))
 const result=[reduced,samples]
 selectionCache.set(obj,result)
 return result
}
function measurePosture(sh,cam,W,H,project){
 const obj=sh.root.children[0],p=obj.geometry.attributes.position,[sets,profiles]=postureSets(obj)
 const matrix=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(obj.matrixWorld)
 const v=new T.Vector3()
 function point(i){v.fromBufferAttribute(p,i);obj.applyBoneTransform(i,v).applyMatrix4(matrix);return [(1+v.x)*W*.5,(1-v.y)*H*.5]}
 function stats(ids){
  let minX=1e6,minY=1e6,maxX=-1e6,maxY=-1e6
  for(let i of ids){const [x,y]=point(i)
   if(x<minX)minX=x
   if(y<minY)minY=y
   if(x>maxX)maxX=x
   if(y>maxY)maxY=y
  }
  return [minX,minY,maxX,maxY,(minX+maxX)/2,(minY+maxY)/2]
 }
 const footing=[]
 for(let group=0;group<7;group++){
  let low=1e3
  for(let j of sets[group]){
   v.fromBufferAttribute(p,j);obj.applyBoneTransform(j,v).applyMatrix4(obj.matrixWorld)
   low=Math.min(low,v.y)
  }
  footing.push(low)
 }
 const hulls=sets.map(stats)
 const shaft=profiles.map(stats)
 const pivot=rig.tibia.clone().applyMatrix4(sh.root.matrixWorld)
 let anklePin=project(pivot)
 const floatHeight=sh.root.position.y
 return {hulls,shaft,anklePin,floatHeight,footing}
}
window.projectPose=cfg=>window.alignPhoto({...cfg,k:1,solver:true,study:true},false).result
