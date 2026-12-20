window.meshIntervals=(cfg)=>{
 alignPhoto({...cfg,k:1,study:false})
 const points=rig.sides.map(({root})=>{
  const v=new T.Vector3(),m=root.children[0],p=m.geometry.attributes.position,out=[],b=new T.Box3()
  root.updateMatrixWorld(true)
  for(let k=0;k<p.count;k++){
   if(p.getY(k)>405)continue
   v.fromBufferAttribute(p,k)
   m.applyBoneTransform(k,v).applyMatrix4(root.matrixWorld)
   b.expandByPoint(v)
   out.push([v.x,v.y,v.z,p.getY(k)])
  }
  return {out,b}
 })
 const [a,b]=points
 let m=Infinity,key=[],num=0
 let bins=new Map()
 const ix=(x,y,z)=> (x*4194304+y*2048+z)
 for(let p of a.out){
  const k=ix(Math.floor(p[0]/3),Math.floor(p[1]/3),Math.floor(p[2]/3))
  if(!bins.has(k))bins.set(k,[])
  bins.get(k).push(p)
 }
 for(let q of b.out){
  if(a.b.distanceToPoint(new T.Vector3(...q))>6)continue
  let close=false
  const i=ix(Math.floor(q[0]/3),Math.floor(q[1]/3),Math.floor(q[2]/3))
  for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
   const ps=bins.get(i+ix(x,y,z))
   if(!ps)continue
   for(let p of ps){
    const d=(q[0]-p[0])**2+(q[1]-p[1])**2+(q[2]-p[2])**2
    if(d<m){m=d;key=[p.slice(0,3).map(Math.round),Math.round(p[3]),Math.round(q[3])]}
    if(d<1)close=true
   }
  }
  if(close)num++
 }
 return {min:Math.round(Math.sqrt(m)*100)/100,num,key}
}
