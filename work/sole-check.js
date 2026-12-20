window.readSupport=t=>{
 applyPortrait(t)
 const o=rig.sides[1],m=o.root.children[0],map={},vert=new T.Vector3(),p=m.geometry.attributes.position
 o.root.updateMatrixWorld(true)
 const low=(key,i,y)=>{if(!map[key])map[key]=new Array(7).fill(100);map[key][i]=Math.min(map[key][i],+y.toFixed(1))}
 for(let j=0;j<p.count;j++){
  vert.fromBufferAttribute(p,j);const x=vert.x,z=vert.z
  m.applyBoneTransform(j,vert).applyMatrix4(m.matrixWorld)
  const i=Math.min(6,Math.max(0,Math.round(x/14)+3))
  if(vert.y<85)low(Math.round(z*.1)*10,i,vert.y)
 }
 return Object.entries(map).map(([z,Y])=>[z,...Y.map(a=>a===100?'':a)].join(' ')).join('\n')
}
