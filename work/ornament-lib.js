// The ornaments are geometry. Curves on the skin inherit the weights of the
// underlying surface; a fitted ring is rigid relative to its own phalanx.
function createJewels(rig,which){
 const tau=2*Math.PI,cos=Math.cos,sin=Math.sin,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
 const pick=(rgb,metalness=.43,roughness=.26,reflection=1.07)=>{
  const m=new T.MeshStandardMaterial({color:rgb,roughness,metalness,side:T.DoubleSide})
  m.envMapIntensity=reflection
  return m
 }
 const gold=pick(0xefbb66,.79,.22,1.86),pale=pick(0xffdb9a,.71,.26,1.82)
 const silver=pick(0xd8e4f7,.74,.19,1.89),pearl=pick(0xfff8eb,.16,.21,1.16)
 const ivory=pick(0xfffaf2,.08,.33,.83),petal=pick(0xffede6,.11,.27,.92)
 const blush=pick(0xf697b3,.36,.21,1.52),opal=pick(0xeacdfc,.32,.23,1.64)
 const sea=pick(0x2087aa,.25,.19,1.8),ink=pick(0x1f2437,.47,.32,1.17)
 ivory.emissive.setHex(0xfff8f3);ivory.emissiveIntensity=.198
 petal.emissive.setHex(0xffefe6);petal.emissiveIntensity=.15
 pale.emissive.setHex(0xffca80);pale.emissiveIntensity=.117
 gold.emissive.setHex(0xffbf71);gold.emissiveIntensity=.075
 silver.emissive.setHex(0xdad7cc);silver.emissiveIntensity=.102
 const parts=[],visibility=[],sways=[]
 // Build a single indexed mesh per alloy and joint. Avoid hundreds of
 // independent draw calls for the beads, settings, petals and fine links.
 function piece(side,link,anchors){
  const parent=side.root.children[2]
  const group=new T.Group()
  parent.add(group)
  if(link!==null){
   group.matrixAutoUpdate=false
   parts.push([group,side,link])
  }
  const bins=new Map()
  function grid(mat,n,m,fn,closed=false){
   if(!bins.has(mat))bins.set(mat,{p:[],idx:[]})
   let {p,idx}=bins.get(mat),base=p.length/3,columns=closed?n:n+1
   for(let j=0;j<=m;j++)for(let k=0;k<columns;k++){
    const v=fn(k/n,j/m,k,j)
    p.push(v.x,v.y,v.z)
    if(j===m||k===n)continue
    const a=base+j*columns+k,b=base+j*columns+(k+1)%columns
    idx.push(a,b,a+columns,a+columns,b,b+columns)
   }
  }
  function bead(mat,center,x,y=x,z=x,turn=0,steps=9){
   const c=cos(turn),s=sin(turn)
   grid(mat,steps,Math.max(5,steps>>1),(u,v)=>{
    const r=sin(Math.PI*v),a=x*cos(tau*u)*r,b=z*sin(tau*u)*r
    return V(center.x+c*a+s*b,center.y+y*cos(Math.PI*v),center.z+c*b-s*a)
   },true)
  }
  function tube(mat,fn,r=.49,N=72,normal=V(0,1,0),sides=6){
   const cs=Array.from({length:N+1},(_,j)=>fn(j/N)),rows=cs.map((p,j)=>{
    const t=cs[Math.min(N,j+1)].clone().sub(cs[Math.max(0,j-1)]).normalize()
    const d=t.clone().cross(normal).normalize()
    return [p,d,t.clone().cross(d).normalize()]
   })
   grid(mat,sides,N,(u,v,k,j)=>{
    const [p,a,b]=rows[j]
    return p.clone().addScaledVector(a,r*cos(tau*u)).addScaledVector(b,r*sin(tau*u))
   },true)
  }
  function finish(){
   for(const [mat,{p,idx}] of bins){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setIndex(idx);g.computeVertexNormals()
    let o
    if(anchors){
     const w=new Float32Array(p.length/3*4),ix=new Uint16Array(w.length)
     const pt=V()
     for(let j=0;j<p.length/3;j++){
      pt.fromArray(p,3*j)
      let min=1e8,closest
      for(let k=0;k<anchors.length;k++){
       const a=anchors[k],d=a.v.distanceToSquared(pt)
       if(d<min){min=d;closest=a}
      }
      for(let k=0;k<4;k++){w[4*j+k]=closest.ws[k]||0;ix[4*j+k]=closest.ids[k]||0}
     }
     g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ix,4))
     g.setAttribute('skinWeight',new T.Float32BufferAttribute(w,4))
     o=new T.SkinnedMesh(g,mat)
     o.bindMode=T.DetachedBindMode
     o.bind(side.skeleton,new T.Matrix4())
    }else o=new T.Mesh(g,mat)
    o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true
    group.add(o)
   }
  }
  return {parent,group,grid,tube,bead,finish}
 }
 /*INDEX_SKIN*/
 function surfaceFor(side){
  const geo=side.root.children[0].geometry
  const {position:p,skinIndex:ix,skinWeight:wt}=geo.attributes
  const query=surfaceQuery(geo)
  const culling=side.root.children[0].material.side
  const tri=new T.Triangle(),p3=V()
  function sample(origin,direction,offset){
   const hit=query(origin,direction,culling)
   if(!hit)return null
   const {a,b,c}=hit.face
   tri.a.fromBufferAttribute(p,a);tri.b.fromBufferAttribute(p,b);tri.c.fromBufferAttribute(p,c)
   const bc=tri.getBarycoord(hit.point,p3).toArray()
   const weights=new Map()
   for(let j=0;j<3;j++)for(let k=0;k<4;k++){
    const q=[a,b,c][j]*4+k,joint=ix.array[q]
    weights.set(joint,(weights.get(joint)||0)+bc[j]*wt.array[q])
   }
   const sorted=[...weights.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4)
   while(sorted.length<4)sorted.push([0,0])
   let sum=sorted.reduce((s,v)=>s+v[1],0)
   const n=tri.getNormal(V())
   return {v:hit.point.clone().addScaledVector(n,offset*.45).addScaledVector(direction,-offset*.55),ids:sorted.map(k=>k[0]),ws:sorted.map(k=>k[1]/sum),n}
  }
  function ring(y,r=1.25,tilt=5){
   const arr=[]
   for(let k=0;k<44;k++){
    const a=k/44*tau,q=V(sin(a),0,cos(a))
    const o=V(10,y-tilt*cos(a)+1.7*sin(a),-69).addScaledVector(q,85)
    const p=sample(o,q.negate(),r)
    if(p)arr.push(p)
   }
   return arr
  }
  function line(start,end,curve=0,pad=1.45){
   const d=V(0,-.82,-.572).normalize(),arr=[]
   for(let j=0;j<=42;j++){
    const t=j/42
    const at=start.clone().lerp(end,t)
    at.x+=curve*sin(t*Math.PI)
    let o=sample(at.addScaledVector(d,-152),d,pad)
    if(o)arr.push(o)
   }
   return arr
  }
  function top(x,z){
   return sample(V(x,96,z),V(0,-1,0),.2)?.v
  }
  function anchor(x,z,offset=1.35){return sample(V(x,150,z),V(0,-1,0),offset)}
  return {ring,line,top,anchor,dispose(){}}
 }
 function laceCurve(points,closed=false){
  const path=new T.CatmullRomCurve3(points.map(p=>p.v),closed,'centripetal')
  path.arcLengthDivisions=180
  return t=>path.getPointAt(clamp(t,0,1))
 }
 function miniChain(builder,fn,mat,count,r=.42,normal=V(0,1,0),dots=true){
  builder.tube(mat,fn,r,Math.max(count*2,42),normal)
  for(let k=0;k<count;k++){
   const t=(k+.47)/count
   const v=fn(t)
   const u=fn(t+.34/count).sub(fn(t-.34/count)).normalize()
   const b=u.clone().cross(normal).normalize()
   const n=u.clone().cross(b).normalize()
   const lateral=(k%2?n:b).clone().multiplyScalar(1.515*r)
   if(dots&&k%4===1)builder.bead(mat,v,1.81*r,1.81*r,1.81*r,0,7)
   else builder.tube(mat,z=>v.clone().addScaledVector(u,2.82*r*cos(z*tau)).addScaledVector(lateral,sin(z*tau)),r*.57,9,k%2?b:n,5)
  }
 }
