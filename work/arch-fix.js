// Arc-length-preserving last in local millimetres. The metatarsal break
// and contoured heel seat each have their own radius. The outsole and foot
// use the same mapping, including at the two tangent points of each arc.
function goldLast(y,z,length){
 const L=length/245,Z=z/L
 const start=71,ball=12,waist=-42,heel=-94,grade=.604,seat=.115
 const R=(start-ball)/grade,H=(waist-heel)/(grade-seat)
 const ca=Math.cos(grade),sa=Math.sin(grade)
 const q=Math.max(0,Math.min(1,(y-55)/92)),weight=q*q*(3-2*q)
 const up=length*.491*Math.sin(.489)+78*(Math.cos(.489)-1)
 const forward=length*.491*(1-Math.cos(.489))+78*Math.sin(.489)
 if(weight>=1)return [y+up,z+forward]
 let a=0,rise=0,shift=0
 if(Z<start){
  a=Math.min(grade,(start-Z)/R)
  rise=R*(1-Math.cos(a))
  shift=R*(a-Math.sin(a))
  if(Z<ball){
   const s=ball-Math.max(waist,Z)
   rise+=s*sa;shift+=s*(1-ca)
   if(Z<waist){
    a=Math.max(seat,grade-(waist-Z)/H)
    rise+=H*(Math.cos(a)-ca);shift+=H*(grade-a-sa+Math.sin(a))
    if(Z<heel){rise+=(heel-Z)*Math.sin(seat);shift+=(heel-Z)*(1-Math.cos(seat))}
   }
  }
 }
 if(Z>85){
  // Gentle toe spring beyond the weight-bearing forefoot.
  const toe=(Z-85)/280
  rise=280*(1-Math.cos(toe));shift=280*(Math.sin(toe)-toe);a=-toe
 }
 // Above the heel fat pad follow the ankle, rather than extending the
 // rapidly turning normal all the way into the Achilles tendon.
 const u=Math.min(1,Math.max(0,(y-4)/63))
 a+=(.485-a)*u*u*(3-2*u)*Math.min(1,Math.max(0,(ball-Z)/54))
 const dy=L*rise+y*(Math.cos(a)-1)
 const dz=L*shift+y*Math.sin(a)
 return [y+dy+(up-dy)*weight,z+dz+(forward-dz)*weight]
}
// Arch around the metatarsal heads. Above the ankle the offset becomes
// constant, keeping the tibia vertical and the knee and skirt aligned.
export function heelWarp(x,y,z,length,shoe){
 if(shoe===6)return [x,...goldLast(y,z,length)]
 if(shoe!==3)return [x,y,z]
 const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
 const hinge=.192*length
 const angle=.435
 const approach=Math.min(1,Math.max(0,(hinge+21-z)/42))
 const lift=approach<1?21*approach*approach:hinge-z
 const a=angle*approach, c=Math.cos(a),s=Math.sin(a)
 const weight=smooth((y-55)/92)
 const radius=hinge+.299*length
 const up=radius*Math.sin(angle)+78*(Math.cos(angle)-1)
 const forward=radius*(1-Math.cos(angle))+78*Math.sin(angle)
 const dy=lift*Math.sin(angle)+y*(c-1)
 const dz=lift*(1-Math.cos(angle))+y*s
 return [x,y+dy+(up-dy)*weight,z+dz+(forward-dz)*weight]
}

// Footwear in the posed foot frame, measured in mm. Work on the right last and
// reflect the assembled shoe once for the other side. Input vertices are read only.
export function makeShoes(T,{side=1,points,indices,sock=0,length=242,width=94,style=0,shoe=0,anklet=0,ornament=true}={}){
 const group=new T.Group(),V=(x,y,z)=>new T.Vector3(x,y,z)
 const {sin,cos,PI,sqrt,abs,max,min}=Math, tau=PI*2
 const mix=(a,b,t)=>a+(b-a)*t, clamp=(x,a,b)=>max(a,min(b,x))
 const noir=shoe===1&&style===2,jade=shoe===5
 const stiletto=shoe===3||shoe===6
 const height=[0,noir?30:12,36,16,22,20,10][shoe]||0
 group.scale.x=side; group.name='Atelier · shoes'
 group.userData={height,floor:-height,shoe}
 if(!points?.length||(!shoe&&!anklet&&!ornament))return group
 const L=length/245,W=width/94,r=length*.5
 // Build one indexed draw per finish. Tiny findings, stitches and gemstones
 // share a batch, including alternating links on the curb chain.
 const mats=new Map(), batches=new Map()
 function finish(tint,rough=.5,metal=.0,glint=0){
  const mat=new T.MeshStandardMaterial({color:tint,side:T.DoubleSide,roughness:rough,metalness:metal})
  mat.name='Atelier '+tint
  if(glint>0){
   // Two reflected studio strip lights for a scene without a reflection probe.
   mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 refl=reflect(-normalize(vViewPosition),normal);
     float key=exp(-pow(abs(refl.x+refl.y*.38-.32)*5.6,2.0))*.73;
     float rim=exp(-pow(abs(refl.y-.61)*10.,2.0))*.50;
     float fill=.13+.14*smoothstep(-.45,1.,refl.y);
     outgoingLight+=(mix(vec3(.98),diffuseColor.rgb,.72)*(key+rim)+diffuseColor.rgb*fill)*${glint.toFixed(3)};
     #include <opaque_fragment>`)
   }
   mat.customProgramCacheKey=()=> 'atelier-metal-'+glint
  }
  return mat
 }
 function mat(c,rough,metal,glint){
  const key=[c,rough,metal,glint].join('/')
  if(!mats.has(key))mats.set(key,finish(c,rough,metal,glint))
  return mats.get(key)
 }
 function batch(m){
  if(!batches.has(m))batches.set(m,{vertices:[],indices:[]})
  return batches.get(m)
 }
 // rows along the guide, columns around the section
 function grid(m,rows,cols,fn,wrapU=false,wrapV=false){
  const {vertices:v,indices:t}=batch(m),start=v.length/3
  const nr=rows+Number(!wrapU),nc=cols+Number(!wrapV)
  for(let i=0;i<nr;i++)for(let j=0;j<nc;j++){
   const p=fn(i/rows,j/cols,i,j);v.push(p.x,p.y,p.z)
  }
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
   const a=start+i*nc,b=start+(i+1)%nr*nc,k=(j+1)%nc
   t.push(a+j,b+j,a+k,b+j,b+k,a+k)
  }
 }
 const Y=V(0,1,0),X=V(1,0,0),Z=V(0,0,1)
 const curve=(points,closed=false)=>new T.CatmullRomCurve3(points,closed,'centripetal')
 function wire(m,pts,rad=.6,n=20,k=6,closed=false){
  const line=curve(pts,closed),p=line.getPoints(n),f=line.computeFrenetFrames(n,closed)
  grid(m,n,k,(u,v,i)=>p[i].clone().addScaledVector(f.normals[i],rad*cos(tau*v)).addScaledVector(f.binormals[i],rad*sin(tau*v)),closed,true)
 }
 function bead(m,c,x,y=x,z=x,n=10,U=X,H=Y,D=Z){
  grid(m,Math.ceil(n*.66),n,(u,v)=>c.clone().addScaledVector(U,x*sin(PI*u)*cos(tau*v)).addScaledVector(H,y*cos(PI*u)).addScaledVector(D,z*sin(PI*u)*sin(tau*v)),false,true)
 }
 function oval(m,c,a,b,rad=.5,n=24,k=6){
  const normal=a.clone().cross(b).normalize(),axis=[]
  for(let i=0;i<n;i++)axis.push(a.clone().multiplyScalar(-sin(tau*i/n)).addScaledVector(b,cos(tau*i/n)).cross(normal).normalize())
  grid(m,n,k,(u,v,i)=>c.clone().addScaledVector(a,cos(tau*u)).addScaledVector(b,sin(tau*u)).addScaledVector(normal,rad*sin(tau*v)).addScaledVector(axis[i],rad*cos(tau*v)),true,true)
 }
 function assemble(){
  for(const [m,{vertices,indices,colors}] of batches){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices)
   if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   g.computeVertexNormals()
   const mesh=new T.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
  }
  return group
 }
 const silver=mat('#c5cbcf',.205,.65,.94),gold=mat('#e8ac55',.23,.55,.96),pearl=mat('#f9edda',.29,.11,.38)
 const emerald=mat('#087867',.17,.42,.74),aqua=mat('#45c6ae',.21,.32,.51)
 const crystal=mat('#f0fbff',.15,.27,.74), amber=mat('#b77e46',.33,.22,.36)
 const trim=shoe===3||shoe===4?silver:gold,champagne=mat('#eac487',.22,.57,.79)
 // Gather support points for the ankle, heel pad and instep. Index into
 // longitudinal bands once, to avoid searching all vertices for every strap.
 const bins=Array.from({length:76},()=>[]),rear=[],ankle=[],toes=[]
 const slot=z=>clamp(Math.round(z/L/4)+37,0,75)
 const used=indices?.length?new Uint8Array(points.length/3):null
 if(used)for(const i of indices)used[i]=1
 for(let j=0;j+2<points.length;j+=3){
  if(used&&!used[j/3])continue
  let y=points[j+1]; if(y>128||y<(shoe===6?-1.2:-.8))continue
  let x=points[j]*side,z=points[j+2]
  if(!isFinite(x+z+y))continue
  const p={x,y,z}
  for(let i=max(0,slot(z)-3);i<=min(75,slot(z)+3);i++)bins[i].push(p)
  if(z<-.22*length&&y<39)rear.push(p)
  if(y>85&&y<125&&z<-length*.043)ankle.push(p)
  if(y<38&&z>length*.27)toes.push(p)
 }
 function range(arr,axis,fallback){
  let a=Infinity,b=-Infinity
  for(const v of arr){a=min(a,v[axis]);b=max(b,v[axis])}
  return a<b?[a,b]:fallback
 }
 const [h0,h1]=range(rear,'x',[-28*W,40*W]),heelX=(h0+h1)*.5
 const heelW=clamp((h1-h0)/2+2,32*W,45*W)
 const [a0,a1]=range(ankle,'x',[-19*W,42*W]),[b0,b1]=range(ankle,'z',[-115*L,-28*L])
 const ax=(a0+a1)*.5,az=(b0+b1)*.5
 const ring=(y,extra=0,sag=0)=>{
  const N=80,out=[]
  for(let i=0;i<N;i++){
   const t=i/N*tau,c=cos(t),s=sin(t),h=y-sag*max(0,s)**2
   let rad=0
   for(const p of ankle){
    const away=max(0,abs(h-p.y)-3)
    rad=max(rad,c*(p.x-ax)+s*(p.z-az)-away*.29)
   }
   if(rad<14)rad=Math.hypot(c*(a1-a0)*.5,s*(b1-b0)*.5)
   out.push(V(ax+c*(rad+extra),h,az+s*(rad+extra)))
  }
  return curve(out,true)
 }
 function jewel(center,metal,sz=1){
  bead(metal,center,sz*3,sz*3,sz*1.25)
  bead(crystal,center.clone().addScaledVector(Z,.94*sz),2.15*sz,2.15*sz,1.38*sz,8)
  for(let j=0;j<6;j++)bead(metal,center.clone().add(V(cos(j*tau/6)*sz*2.36,sin(j*tau/6)*sz*2.36,sz*1.12)),.48*sz)
 }
 function leaf(p,a,sz=1){
  const radial=V(cos(a),0,sin(a)),tangent=V(-sin(a),0,cos(a))
  const top=p.clone(),base=p.clone().addScaledVector(Y,-7*sz).addScaledVector(radial,3.6*sz)
  const angle=.64*sin(a*5)
  base.addScaledVector(tangent,angle*4.3*sz)
  const u=base.clone().sub(top).normalize(),w=radial.clone().cross(u).normalize()
  oval(gold,top.clone().addScaledVector(Y,-1.1),Y.clone().multiplyScalar(1.75),w.clone().multiplyScalar(1.22),.37,12,5)
  const shape=(t,v)=>top.clone().lerp(base,t).addScaledVector(w,2.55*sz*sin(t*PI)*(v-.5)*2).addScaledVector(radial,.92*sin(t*PI)*sin(v*PI)*sz)
  grid(gold,8,5,shape)
  wire(gold,[shape(0,.5),shape(.5,.5),shape(1,.5)],.33,6,4)
  const d=base.clone().addScaledVector(radial,.73).addScaledVector(Y,-.86)
  bead(gold,d,2.16*sz,2.61*sz,1.72*sz,8,w,u,radial)
  bead(cos(a*7)>0?emerald:aqua,d.addScaledVector(radial,1.15),1.81*sz,2.34*sz,1.49*sz,9,w,u,radial)
 }
 function necklace(points,metal,spacing=3.5){
  const line=curve(points),n=Math.ceil(line.getLength()/spacing)
  for(let i=0;i<=n;i++){
   const z=i/n,c=line.getPointAt(z),a=line.getTangentAt(z)
   const b=X.clone().addScaledVector(a,-a.x).normalize().applyAxisAngle(a,i%2?.86:-.86)
   oval(metal,c,a.multiplyScalar(2.31),b.multiplyScalar(1.02),.43,10,5)
  }
 }
 if(anklet){
  const metal=anklet===2?silver:gold, pearls=anklet===3
  const cord=ring(111,pearls?4.1:3.4,7),n=max(34,2*Math.round(cord.getLength()/(pearls?11.8:7.6)))
  for(let j=0;j<n;j++){
   let t=j/n,c=cord.getPointAt(t),e=cord.getTangentAt(t),up=e.clone().cross(Y).normalize()
   if(pearls){
    bead(j%6===0?metal:pearl,c,2.82)
   }else{
    const across=Y.clone().addScaledVector(up,j%2?.93:-.93).normalize()
    oval(metal,c,e.multiplyScalar(2.64),across.multiplyScalar(1.18),.46,10,5)
    if(j%11===3)bead(crystal,c,1.89)
   }
  }
  if(jade&&anklet===1&&ornament){
   for(let j=0;j<17;j++){const t=j/17+.011;leaf(cord.getPoint(t),t*tau,.90+.13*sin(j*2.3))}
  }
  if(anklet!==3&&!jade)wire(metal,ring(104.8,2.95,9).getPoints(44).slice(0,-1),.47,96,6,true)
  if(ornament&&!(jade&&anklet===1)&&!noir){
   const t=.277,p=cord.getPoint(t)
   const q=p.clone().add(V(0,-13,6))
   wire(metal,[p,p.clone().add(V(0,-6,3.7)),q],.52,10)
   oval(metal,p.clone().add(V(0,-3,1)),V(1.9,0,0),V(0,2.45,0),.48)
   jewel(q,metal,1.14)
   bead(pearl,q.clone().add(V(0,-6,1.8)),2.59,3.55,2.59)
   const d=cord.getPoint(.46)
   for(let j=0;j<5;j++)oval(metal,d.clone().add(V(-1.25-.8*j,-3.63*j,0)),V(.96,0,j%2?-1:1),V(-.38,2.7,0),.47,10,5)
   bead(metal,d.clone().add(V(-4.8,-19,0)),2.2)
  }
 }
 // Locate the cleft between the first two toes from the surface trough.
 function findGap(){
  const histogram=new Float32Array(41)
  let start=7*W
  for(const p of toes){
   if(p.z<.377*length||p.z>.445*length||p.y<6)continue
   const j=Math.round((p.x-start)/W*2)
   if(j>=0&&j<histogram.length)histogram[j]=max(histogram[j],p.y)
  }
  let score=1e4,g=15
  for(let j=9;j<=31;j++){
   let sum=abs(j-19)*.85
   for(let k=-2;k<=2;k++)sum+=histogram[j+k]*(3-abs(k))
   if(sum<score){score=sum;g=start+W*j/2}
  }
  return g
 }
 const gap=findGap()
 if(ornament&&shoe!==4&&shoe!==1&&shoe!==2&&shoe!==6){
  let z=.373*length,lo=Infinity,hi=-Infinity,x=gap-10*W,span=9*W
  for(const p of toes)if(abs(p.x-x)<8*W&&abs(p.z-z)<4){lo=min(lo,p.y);hi=max(hi,p.y)}
  if(hi>lo){
   const c=V(x,(hi+lo)*.5,z),a=V(span+.7,0,.46),b=V(0,(hi-lo)*.5+1.15,0)
   oval(anklet===2?silver:trim,c,a,b,.83,32,8)
   bead(crystal,c.clone().add(b),1.78,1.65,1.9)
  }
 }
 if(!shoe)return assemble()
 // Last outline. The heel is displaced medially according to the current foot.
 const heelFit=clamp(heelX,-W*5,16*W),crown=shoe===4?18:stiletto?7.8:9.2,waist=shoe===4?40:37
 const outline=[
  [heelFit,-r-(stiletto?4:7)],[heelFit-heelW*.69,-r+1],[heelFit-heelW,-r+23*L],
  [min(-28*W,heelFit-heelW),-68*L],[-38*W,-26*L],[-49*W,9*L],
  [-width/2-6,46*L],[-width/2-5,74*L],[-47*W,94*L],[-35*W,111*L],
  [-17*W,r+2],[4*W,r+crown-1],[25*W,r+crown],[41*W,r+(stiletto?3.8:6)],
  [51*W,111*L],[width/2+6,78*L],[width/2+6,45*L],
  [49*W,14*L],[max(waist*W+3,heelFit+heelW-4),-29*L],
  [heelFit+heelW,-75*L],[heelFit+heelW-.6,-r+26*L],[heelFit+heelW*.68,-r+1]]
 if(stiletto){
  for(const p of outline){
   const c=clamp((15-p[1]/L)/50,0,1)
   const w=Math.exp(-((p[1]/L+21)**2)/1630)
   p[0]=mix(p[0],heelFit*.95,c*.033+.124*w)
  }
 }
 if(shoe===6){
  // In the arched pose the medial side recedes under the instep. Follow
  // the load-bearing heel and ball widths, not the widest ankle sample.
  const sw=sock?1.2:0
  const heelRadius=clamp((h1-h0)*.5+1.4+sw,26*W,39*W)
  const hx=heelFit,b=width*.5+3.35+sw
  outline.splice(0,outline.length,
   [hx,-r-2.8],[hx-.65*heelRadius,-r+3.3*L],[hx-heelRadius,-r+24*L],
   [hx-heelRadius-1.2,-70*L],[-31.8*W-sw,-28*L],[-42*W-sw,14*L],
   [-b,46*L],[-b+.6,72*L],[-40.8*W-sw,92*L],[-31.7*W-sw,106*L],
   [-15.8*W-sw,119*L],[4*W,125.5*L],[21*W,126.2*L],
   [35*W+sw,122*L],[44*W+sw,110*L],[b-.34,78*L],[b,48*L],
   [38*W+sw,17*L],[24*W+sw,-13*L],[26*W+sw,-40*L],
   [hx+heelRadius,-80*L],[hx+heelRadius-.57,-r+22*L],[hx+heelRadius*.64,-r+3.2*L])
 }
 const footbed=curve(outline.map(([x,z])=>V(x,0,z)),true)
 const steps=shoe===6?148:112
 const perimeter=Array.from({length:steps},(_,i)=>{
  const p=footbed.getPoint(i/steps),n=footbed.getTangent(i/steps).cross(Y).normalize()
  return (h,d=0)=>p.clone().addScaledVector(n,d).addScaledVector(Y,h)
 })
 // Welded sidewall profiles with rounded piping; bottom faces are opaque.
 function layer(m,section){
  grid(m,steps,section.length-1,(u,v,i,j)=>perimeter[i](...section[j]),true)
 }
 const rose=shoe===1,camel=shoe===2,mary=shoe===4,chrome=shoe===3
 const upper=mat(['',noir?'#1b1720':'#b20744','#795155','#ccd2d9','#221c24','#6dbfad','#e2bd83'][shoe],mary?.29:.39,chrome?.48:.02,chrome?.63:mary?.19:.08)
 const edge=mat(['',noir?'#14131b':'#8c0539','#543639','#a1a4ad','#171419','#4c9688','#ab7f4b'][shoe],.36)
 const liner=mat(['',noir?'#211e22':'#c20f47','#885e60','#c9b4a2','#32242b','#cca780','#b18668'][shoe],.59)
 const rubber=mat(noir?'#0c0c10':rose?'#35202c':camel?'#4b3437':mary?'#100e12':jade?'#917151':shoe===6?'#9a7553':'#8a6252',.75)
 const canvas=mat(noir?'#19191e':rose?'#af063e':camel?'#715156':mary?'#201e23':chrome?'#b8a28a':shoe===6?'#b4865a':'#b6956d',.5)
 const h=-height
 layer(rubber,[[h,-1],[h+.22,.2],[h+1,1.12],[h+2.7,1.12],[h+3,.82]])
 grid(rubber,steps,stiletto?25:1,(u,v,i)=>perimeter[i](h,-1).multiplyScalar(1-v).setY(h),true)
 if(noir){
  layer(canvas,[[h+2.72,.84],[h+3.7,1.51],[h+5,2.16],[h+8,2.61],[h+15,2.74],[-8,2.14],[-5.3,1.76],[-4,.65]])
  layer(rubber,[[h+6,2.45],[h+6.3,2.72],[h+7,2.65],[h+7.3,2.55]])
 }else layer(canvas,[[h+2.85,.84],[h+3.72,1.22],[h+4.3,1.15],[-5,1.04],[-4,-.25]])
 layer(edge,[[-5,.43],[-4.3,1.42],[-3.6,1.51],[-2.9,1.24],[-2.3,.2]])
 layer(liner,[[-3,.44],[-2.3,.6],[-1.45,-.15],[-.75,-1.6],[-.73,-3]])
 grid(liner,steps,41,(u,v,i)=>perimeter[i](-.73,-3).multiplyScalar(1-v).setY(-.73+.45*sin(PI*v)),true)
 if(camel||mary)for(let i=0;i<(camel?10:3);i++){
  let y=-6.4-i*(camel?2.68:2.04)
  layer(i===0&&camel?gold:edge,[[y-.48,1.06],[y-.23,1.38],[y+.18,1.38],[y+.51,1.06]])
 }
 if(!mary)wire(rose?edge:mat(chrome?'#987766':camel?'#684341':'#875e42',.62),perimeter.map(fn=>fn(-.52,-3.34)),.235,160,5,true)
 // Support-function envelope in the transverse plane. The strap is pulled
 // over the convex silhouette of each section of the moving foot, including
 // both sidewalls. The resulting ribbon has a rounded, raised edge.
 const cache=new Map()
 function dome(z){
  const key=Math.round(z*2)
  if(cache.has(key))return cache.get(key)
  const mid=V(0,z>62*L?11:17,z),row=bins[slot(z)]
  const N=30,planes=[]
  for(let j=0;j<=N;j++){
   let a=PI*j/N,x=cos(a),y=sin(a),d=0
   for(let k=0;k<row.length;k++){
    const p=row[k],dz=abs(p.z-z)
    const v=x*p.x+y*(p.y-mid.y)-max(0,dz-2.9)*.84
    if(v>d)d=v
   }
   planes.push([x,y,d+(sock?2.65:1.65)])
  }
  const result=[]
  for(let j=0;j<=N;j++){
   let t=PI*(N-j)/N,x=cos(t),y=sin(t),dist=200
   for(const [a,b,d] of planes){let dot=x*a+y*b;if(dot>.0001)dist=min(dist,d/dot)}
   result.push(V(x*dist,mid.y+y*dist,z))
  }
  for(let it=0;it<2;it++){
   const a=result.map(p=>p.clone())
   for(let i=1;i<N;i++)result[i].copy(a[i]).multiplyScalar(.5).addScaledVector(a[i-1],.25).addScaledVector(a[i+1],.25)
  }
  const c=curve(result)
  cache.set(key,c)
  return c
 }
 function crownAt(t,z,raise=0){
  const c=dome(z),v=clamp((t-.10)/.80,0,1)
  const p=c.getPointAt(v),n=V(0,0,1).cross(c.getTangentAt(v)).normalize()
  if(t<.10||t>.90){
   const a=t<.10?1-t/.10:(t-.90)/.10
   p.y=mix(p.y,shoe===6?-1.98:-.5,a)
   if(shoe===6)p.x=mix(p.x,Math.sign(p.x)*(width*.5+(sock?2.07:1.19)),a)
   else p.x+=Math.sign(p.x)*a*.49
  }
  const anchoring=clamp(min(t,1-t)/.10,0,1)
  return p.addScaledVector(n,raise*anchoring)
 }
 function strip(m,points,direction,breadth=10,thick=2.2,seam=false,emboss=false){
  const c=curve(points),n=42
  const path=c.getPoints(n),widths=[],ups=[]
  for(let i=0;i<=n;i++){
   let tangent=c.getTangent(i/n)
   let w=(typeof direction==='function'?direction(i/n):direction).clone()
   w.addScaledVector(tangent,-tangent.dot(w)).normalize()
   const norm=tangent.clone().cross(w).normalize()
   widths.push(w);ups.push(norm)
  }
  function at(i,w,h){return path[i].clone().addScaledVector(widths[i],w).addScaledVector(ups[i],h)}
  const power=x=>Math.sign(x)*Math.pow(abs(x),.58)
  grid(m,n,16,(u,v,i)=>at(i,breadth*.5*power(cos(tau*v)),thick*.5*power(sin(tau*v))),false,true)
  if(seam)for(let k of [-1,1])wire(edge,path.map((_,i)=>at(i,k*(breadth*.5-.8),-.41*thick)),.38,n,5)
  if(emboss)for(let i=3;i<n-2;i+=2){
   const center=at(i,0,-thick*.63)
   bead(trim,center,1.65,1.65,1.65,7)
   bead(crystal,center.clone().addScaledVector(ups[i],-1.08),1.14,1.14,1.14,6)
  }
  return c
 }
 function bridge(m,start,end,breadth,lift=1,seam=false,emboss=false){
  let pts=[]
  for(let i=0;i<=42;i++){
   let t=i/42
   pts.push(crownAt(t,mix(start,end,t)*L,lift>5?lift*(.28+.60*max(0,1-abs(t-.5)*4)):lift))
  }
  return strip(m,pts,Z,breadth,2.52,seam,emboss)
 }
 function bow(center,m,size=1){
  // Puffed folded satin loops with two loose pointed ends.
  const point=(x,y,z)=>center.clone().add(V(x*size,(y-z*.29)*size,z*size))
  for(let s of [-1,1]){
   const loop=curve([[0,2,0],[s*10,6,-2],[s*23,8,-3],[s*29,5,-2],[s*27,1,-.5],[s*17,.2,0],[s*2,1,0]].map(p=>point(...p)))
   const lines=loop.getPoints(30)
   grid(m,30,12,(u,v,i)=>{
    const f=v*2-1
    return lines[i].clone().add(V(0,size*(1.38*f*f+.7*sin(f*PI)-2.0*f),size*f*(3+5.6*sin(u*PI))))
   })
   for(let edgeSign of [-1,1])wire(trim,lines.map((p,i)=>p.clone().add(V(0,(1.38-2.0*edgeSign)*size,size*edgeSign*(3+5.6*sin(i/30*PI))))),.31,32,5)
   const tail=[[0,1,0],[s*7,1,6],[s*13,.5,10],[s*20,-1,16],[s*22,-1.6,19]].map(p=>point(...p))
   strip(m,tail,V(1,0,-.6*s),8*size,1.12)
  }
  bead(m,point(0,4,0),6*size,5*size,7*size)
  bead(pearl,point(0,8,0),3.28*size)
 }
 if(rose||camel){
  const stop=.338*length
  let join=.61
  for(let t=.49;t<.74;t+=.008)if(abs(crownAt(t,stop).x-gap)<abs(crownAt(join,stop).x-gap))join=t
  let tip=crownAt(join,stop,1.35)
  tip.x=gap
  wire(upper,[V(gap,-.7,stop+3),V(gap,16,stop+1),tip],2.54,9,9)
  for(let s of [-1,1]){
   const pts=[]
   for(let i=0;i<=30;i++){
    const u=i/30,t=mix(s<0?0:1,join,u),z=mix((s<0?0:-3)*L,stop,u)
    const p=crownAt(t,z,.99)
    if(i>26)p.lerp(tip,(i-26)/4)
    pts.push(p)
   }
   for(let k=0;k<3;k++)for(let j=1;j<pts.length-1;j++)pts[j].lerp(pts[j-1].clone().lerp(pts[j+1],.5),.61)
   // Orient the seam consistently on both sides of the V.
   strip(upper,s<0?pts:pts.reverse(),Z,camel?12.8:noir?11.4:9,3.55,true,false)
   if(camel){
    const braid=curve(pts)
    for(let k=0;k<3;k++){
     const rib=[]
     for(let j=0;j<=95;j++){
      const u=j/95,tangent=braid.getTangent(u),f=u*10*tau+k*tau/3
      const n=Z.clone().addScaledVector(tangent,-tangent.z).normalize()
      const b=n.clone().cross(tangent).normalize()
      rib.push(braid.getPoint(u).addScaledVector(n,3.92*sin(f)).addScaledVector(b,1.8+.67*cos(2*f)))
     }
     wire(k===1?amber:mat('#976e6b',.49),rib,.86,126,6)
    }
   }
  }
  if(noir&&ornament){
   const n=12,chain=[tip.clone().add(V(0,2.5,0))]
   const end=ring(104.8,3.05,9).getPoint(.25)
   for(let j=1;j<n;j++){
    const u=j/n,x=mix(gap,end.x,u),z=mix(stop,end.z+11,u)
    let y=-1
    for(const p of bins[slot(z)]){
     const dist=Math.hypot(p.x-x,p.z-z)
     y=max(y,p.y-.4*dist-.067*dist**2)
    }
    chain.push(V(x,max(26,y+4.6),z))
   }
   chain.push(end.clone().add(V(0,-7,4)),end)
   for(let j=1;j<chain.length-1;j++)chain[j].y=max(chain[j].y,.5*(chain[j-1].y+chain[j+1].y))
   necklace(chain,gold,3.36)
   const med=curve(chain).getPointAt(.38).add(V(0,2.9,1.88))
   const u=V(1,0,0),v=V(0,-.5,.866),front=V(0,.866,.5)
   oval(gold,med,u.clone().multiplyScalar(7.26),v.clone().multiplyScalar(7.26),.72,30,7)
   bead(gold,med,7.2,7.2,1.22,22,u,v,front)
   const face=med.clone().addScaledVector(front,1.23)
   oval(amber,face,u.clone().multiplyScalar(5.68),v.clone().multiplyScalar(5.68),.31,26)
   for(let i=0;i<8;i++){
    const spin=u.clone().multiplyScalar(cos(PI*i/4)).addScaledVector(v,sin(PI*i/4))
    const across=spin.clone().cross(front)
    bead(gold,face.clone().addScaledVector(spin,2.87),i%2?1.39:1.98,.58,.48,8,spin,across,front)
   }
   bead(crystal,face,1.56)
   oval(gold,tip.clone().add(V(0,2,0)),V(3.46,0,0),V(0,-1.5,3),.89)
   if(!anklet)wire(gold,ring(104.8,3.05,9).getPoints(50).slice(0,-1),.72,82,6,true)
  }else if(!noir&&rose){
   const sling=curve([crownAt(.044,2*L,1.45),V(h0-4.5,42,-44*L),V(heelX-heelW-2,48,-94*L),V(heelX-20,50,-117*L),V(heelX,51,-119*L),V(heelX+23,49,-117*L),V(h1+5,49,-96*L),V(h1+4.9,38,-48*L),crownAt(.956,-3*L,2)])
   strip(upper,sling.getPoints(25),Y,14,3.28)
   const d=sling.getPoint(.22)
   oval(gold,d,V(0,9.3,0),V(0,0,8.8),1.3,24)
   wire(gold,[d.clone().add(V(-1,-7,0)),d.clone().add(V(-2,1,0)),d.clone().add(V(-1,7,0))],.84,6)
   if(ornament){
    const d=tip.clone().add(V(0,3,-1))
    bead(gold,d,6,2.2,6)
    bead(crystal,d.clone().add(V(0,2,0)),3.84,2.49,3.84)
    for(let i=0;i<8;i++)bead(gold,d.clone().add(V(4.58*cos(i*PI/4),1.64,4.58*sin(i*PI/4))),1.06)
   }
  }else if(ornament&&camel){
   // Slightly arched shell flutes and a gold shell hinge.
   const mid=tip.clone().add(V(-2,6,-1))
   const shell=(u,v)=>{
    const a=(v-.5)*2.34,len=4+u*(18+1.1*cos(16*a))
    return mid.clone().add(V(len*sin(a),2.3+3.1*sin(u*PI)-.015*(len*sin(a))**2+.89*cos(16*a),7.7-len*cos(a)))
   }
   grid(mat('#f8dcaf',.35,.14,.25),14,72,shell)
   wire(gold,Array.from({length:45},(_,i)=>shell(1,i/44)),.56,54)
   for(let i=-2;i<=2;i++)wire(amber,[shell(0,.5+i*.17),shell(.5,.5+i*.17),shell(1,.5+i*.17)],.4,9)
   bead(gold,mid.clone().add(V(0,2,6)),7,3,4)
   bead(pearl,mid.clone().add(V(0,5,6)),3.94)
  }
 }else if(chrome){
  const bar=bridge(upper,47,69,13,1.22,true,ornament)
  bridge(upper,-1,27,7,2,false,ornament)
  if(ornament)bow(bar.getPoint(.52).add(V(0,2.5,0)),upper,1)
 }else if(shoe===6){
  // A continuous gilded coiled strap, studded along its outside edge.
  bridge(champagne,46,65,6.68,.18,false,ornament)
  const start=.75,revolutions=2.68
  const wrap=[]
  // Intersect the ankle with oblique support planes for a fitted coil.
  // A circular support alone would float in front of a tapered ankle.
  const normals=[]
  for(let j=-6;j<=6;j++)normals.push([cos(j*.128),sin(j*.128)])
  for(let i=0;i<=190;i++){
   const t=i/190,phi=(start+t*revolutions)*tau,cc=cos(phi),ss=sin(phi)
   const y=87+t*37-3.2*ss
   let distance=0
   for(const p of ankle)distance=max(distance,cc*(p.x-ax)+ss*(p.z-az)-max(0,abs(y-p.y)-1.5)*.39)
   if(distance<14)distance=Math.hypot(cc*(a1-a0)*.5,ss*(b1-b0)*.5)
   for(const [co,si] of normals){
    const u=co*cc-si*ss,v=co*ss+si*cc
    let large=-1e8
    for(const p of ankle){
     const d=abs(p.y-y)
     if(d>8.5)continue
     large=max(large,u*(p.x-ax)+v*(p.z-az)-max(0,d-2.6)*.68)
    }
    if(large>10)distance=min(distance,(large+.4)/co)
   }
   const ext=sock?3.35:1.76
   wrap.push(V(ax+(distance+ext)*cc,y,az+(distance+ext)*ss))
  }
  const line=curve(wrap)
  const at=(u,t)=>{const q=line.getPoint(u),phi=(start+u*revolutions)*tau;return q.add(V(cos(phi)*t,0,sin(phi)*t))}
  grid(champagne,190,10,(u,v)=>at(u,.94*cos(tau*v)).addScaledVector(Y,2.17*sin(tau*v)),false,true)
  for(const s of [-1,1])wire(gold,wrap.map(q=>q.clone().addScaledVector(Y,1.94*s)),.39,195,5)
  if(ornament){
   for(let i=1;i<=124;i++){
    const t=i/126
    bead(gold,at(t,1),1.70,1.70,1.70,7)
    bead(crystal,at(t,1.94),1.39,1.39,1.39,7)
   }
  }
  const back=[V(heelX,-2.06,-r-.78),V(heelX+.54,13,-r-(sock?1.93:.8)),V(heelX+1,27,-r-(sock?2.59:1.54)),V(mix(heelX,ax,.6),50,-r+1.65),V(ax,71,-r+5),wrap[0]]
  strip(champagne,back,X,5.7,2.36)
  const outside=line.getPoint(1),tangent=line.getTangent(1)
  const normal=tangent.clone().cross(Y).normalize()
  if(normal.x>0)normal.negate()
  outside.addScaledVector(normal,1.04)
  const pt=(u,v,h=0)=>outside.clone().addScaledVector(tangent,u).addScaledVector(Y,v).addScaledVector(normal,h)
  const shape=[[-4,-4.3],[4,-4.3],[5,-3],[5,3],[4,4.3],[-4,4.3],[-5,3],[-5,-3]]
  wire(gold,shape.map(([u,v])=>pt(u,v)),.92,36,7,true)
  wire(gold,[pt(-4.7,0),pt(0,0,1.37),pt(5,0)],.59,7)
  bead(crystal,pt(2,0,1.6),1.74)
 }else if(mary){
  // Rounded patent-leather apron. The lip follows the changing instep and
  // the front extends past the longest nail. The heel cup stays open on top.
  const edgePts=footbed.getPoints(360)
  function shapeAt(z){
   let left=Infinity,right=-Infinity
   for(let j=1;j<edgePts.length;j++){
    const a=edgePts[j-1],b=edgePts[j]
    if((a.z<z)!==(b.z<z)){
     const x=mix(a.x,b.x,(z-a.z)/(b.z-a.z))
     left=min(left,x);right=max(right,x)
    }
   }
   return right>left?[left,right]:[18*W,18*W]
  }
  const surface=(u,v)=>{
   let arc=sin(PI*v),start=(3+39*arc**2)*L,z=mix(start,r+18.1,u)
   const [left,right]=shapeAt(z)
   const mid=(left+right)/2,wide=(right-left)*.5
   const x=mid-(max(0,wide-1.37)+3.6*max(0,1-z/(50*L))*min(arc*4,1))*cos(v*PI)
   const ratio=max(0,z/L)
   const roll=clamp((r+18.2-z)/19,0,1)
   const toeDome=(30+38*Math.exp(-ratio/55)+4.9*sin(PI*ratio/140))*(.99-.17*cos(PI*v))
   const y=toeDome*max(0,arc)**.54*sqrt(max(0,2*roll-roll*roll))-.82
   return V(x,y,z)
  }
  const lip=Array.from({length:57},(_,i)=>surface(0,i/56))
  grid(upper,52,56,surface)
  wire(edge,lip,2.2,66,9)
  for(const s of [0,1])wire(edge,Array.from({length:41},(_,j)=>surface(j/40,s)),1.3,48)
  const band=bridge(upper,-9,-9,18,2.22,true)
  const h=band.getPoint(.245).add(V(-2.3,1,0))
  const tangent=band.getTangent(.245)
  oval(trim,h,tangent.clone().multiplyScalar(10),V(0,0,12),1.42,28)
  wire(trim,[h.clone().add(V(0,0,-11)),h,h.clone().add(V(0,0,11))],.85,7)
  const base=curve([V(-49*W,-1,6*L),V(-40*W,-1,-27*L),V(heelX-heelW-1,-1,-85*L),V(heelX-heelW*.75,-1,-115*L),V(heelX,-1,-r-6),V(heelX+heelW*.74,-1,-115*L),V(heelX+heelW+1,-1,-85*L),V(max(h1+4,48.2*W),-1,-28*L),V(49*W,-1,6*L)])
  const top=curve([V(-50*W,24,11*L),V(-41*W,31,-28*L),V(h0-3,51,-85*L),V(heelX-heelW*.69,61,-112*L),V(heelX,69,-r-1),V(heelX+heelW*.72,61,-112*L),V(h1+4,51,-85*L),V(max(h1+6,49*W),31,-28*L),V(51.4*W,31,13*L)])
  grid(upper,70,10,(u,v)=>base.getPoint(u).lerp(top.getPoint(u),v))
  wire(edge,top.getPoints(52),1.77,66,8)
  if(ornament)bow(lip[28].clone().add(V(0,2,9)),upper,.71)
 }else{
  const fall=bridge(upper,23,69,17,1.19,true)
  const rise=bridge(upper,66,18,15,5.82,true)
  if(ornament){
   const p=rise.getPoint(.50).add(V(0,4.2,0))
   for(let j=0;j<6;j++){
    const a=j*PI/3,d=V(cos(a),0,sin(a)),n=V(-sin(a),0,cos(a))
    bead(pearl,p.clone().addScaledVector(d,7.5),7.8,2.68,4.69,12,d,Y,n)
   }
   bead(gold,p.clone().add(V(0,1,0)),4.73,3.38,4.73)
   bead(emerald,p.clone().add(V(0,3.47,0)),3.44)
  }
 }
 // Last-specific contact tint on the insole. Evaluate with the flat mesh,
 // before the heel lift, so shading remains attached across all views.
 // Build a low-resolution plantar distance field in the unbent frame.
 // Its lower envelope includes heel and forefoot pressure samples below
 // zero. Raising the medial edge only where the foot clears it preserves
 // the actual flat contact patch and allows a flexible shoe waist.
 function makeSeat(){
  const nx=37,nz=70,field=new Float32Array(nx*nz).fill(16)
  const dx=3.35*W,dz=4*L
  for(let j=0;j<points.length;j+=3){
   const y=points[j+1]
   if(y>15||y< -2||used&&!used[j/3])continue
   const x=points[j]*side/dx+18,z=points[j+2]/dz+34
   if(!isFinite(x+y+z))continue
   for(let b=max(0,Math.floor(z)-9);b<=min(nz-1,z+9);b++){
    const rz=((b-z)*dz*.53)**2
    for(let a=max(0,Math.floor(x)-7);a<=min(nx-1,x+7);a++){
     const k=b*nx+a
     field[k]=min(field[k],y+sqrt(((a-x)*dx*.67)**2+rz+.68)-.82)
    }
   }
  }
  // A padded insole follows broad curvature instead of individual toes.
  for(let pass=0;pass<3;pass++){
   const src=field.slice()
   for(let a=1;a<nx-1;a++)for(let b=1;b<nz-1;b++){
    const k=b*nx+a
    field[k]=(4*src[k]+src[k-1]+src[k+1]+src[k-nx]+src[k+nx])*.125
   }
  }
  const ramp=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
  return (x,y,z)=>{
   const i=clamp(x/dx+18,0,nx-1.001),j=clamp(z/dz+34,0,nz-1.001)
   const a=Math.floor(i),b=Math.floor(j),k=a+nx*b
   const surface=mix(mix(field[k],field[k+1],i-a),mix(field[k+nx],field[k+nx+1],i-a),j-b)
   const X=x/W,Z=z/L
   const medial=ramp((X+2)/23)*ramp((Z+75)/47)*(1-ramp((Z+5)/50))
   const edge=ramp((abs((x-heelFit)/W)-16)/15)*(1-ramp((Z+66)/44))
   const back=1-ramp((Z+123)/16)
   const profile=.28+7.6*medial+1.82*edge+1.53*back
   const pressure=max(0,surface+.69-(sock?1.28:0))*.88
   const support=pressure*profile/Math.pow(pressure**4+profile**4,.25)
   // Keep the forepart flat at the floor. Transfer more of the rise to
   // the shank and let the top layer supply the remaining cushioning.
   const base=ramp((y+height)/(height-.75))
   const fraction=.67*(1-ramp((Z+6)/43))*(1-ramp((-Z-57)/18))
   const pad=(support*(base+fraction*(1-base))+.18*base)
   return pad*(1-ramp((y-1)/15))
  }
 }
 const seat=shoe===6?makeSeat():null
 function shadeLiner(){
  const b=batches.get(liner)
  if(!b)return
  liner.vertexColors=true
  const colors=[]
  for(let i=0;i<b.vertices.length;i+=3){
   const x=b.vertices[i],y=b.vertices[i+1],z=b.vertices[i+2]
   const altitude=seat?seat(x,y,z):0
   let d=1000
   const row=bins[slot(z)]
   for(let k=0;k<row.length;k++){
    const p=row[k]
    if(p.y>27)continue
    const d0=(p.x-x)**2+(p.z-z)**2+(.78*(p.y-altitude))**2
    if(d0<d)d=d0
   }
   const shade=(.43*Math.exp(-d/45)+.22*Math.exp(-d/198))*(y< -1.1?.42:1)
   const bevel=1-.13*clamp((-y-.93)/1.15,0,1)
   colors.push(bevel*(1-.89*shade),bevel*(1-shade),bevel*(1-1.06*shade))
  }
  b.colors=colors
 }
 function leather(m,amount,welt=false){
  const prev=m.onBeforeCompile,tag=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>tag+'-hide-'+amount+'-'+welt
  m.onBeforeCompile=(s,r)=>{
   prev.call(m,s,r)
   s.vertexShader='varying vec3 vLastPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vLastPos=position;')
   s.fragmentShader=`
   varying vec3 vLastPos;
   float hideHash(vec3 p){
    p=fract(p*vec3(.1031,.11369,.13787));
    p+=dot(p,p.yzx+19.19);
    return fract((p.x+p.y)*p.z);
   }
   float hideNoise(vec3 p){
    vec3 q=floor(p),t=fract(p);
    t=t*t*(3.-2.*t);
    vec2 f=vec2(0.,1.);
    return mix(mix(mix(hideHash(q),hideHash(q+f.yxx),t.x),
                   mix(hideHash(q+f.xyx),hideHash(q+f.yyx),t.x),t.y),
               mix(mix(hideHash(q+f.xxy),hideHash(q+f.yxy),t.x),
                   mix(hideHash(q+f.xyy),hideHash(q+f.yyy),t.x),t.y),t.z)-.5;
   }
   `+s.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 mm=vLastPos;
    float footprint=length(fwidth(mm));
    float largeHide=hideNoise(mm*vec3(.13,.077,.065));
    float mids=hideNoise(mm*vec3(.93,1.16,.76))*(1.-smoothstep(.68,2.7,footprint));
    float pore=hideNoise(mm*vec3(4.82,5.7,4.3))*(1.-smoothstep(.16,.84,footprint));
    float hide=${amount.toFixed(2)}*(.15*largeHide+.21*mids+.34*pore);
    ${welt?'hide+=.035*sin(mm.y*9.3+1.9*largeHide)*(1.-smoothstep(.28,1.4,footprint));':''}
    diffuseColor.rgb*=max(.64,1.+hide);
    roughnessFactor=clamp(roughnessFactor+hide*.51,.21,.89);
    vec3 g=vec3(dFdx(hide),dFdy(hide),0.);
    normal=normalize(normal-(g-normal*dot(g,normal))*.63);
   `)
  }
 }
 shadeLiner()
 leather(liner,1.05)
 leather(rubber,.76,true)
 leather(canvas,.84,true)
 leather(upper,mary?.35:chrome?.32:.81)
 leather(edge,.58)
 if(stiletto){
  for(const {vertices:p} of batches.values())for(let i=0;i<p.length;i+=3){
   const pad=seat&&p[i+1]<16?seat(p[i],p[i+1],p[i+2]):0
   const [x,y,z]=heelWarp(p[i],p[i+1]+pad,p[i+2],length,shoe)
   p[i]=x;p[i+1]=y;p[i+2]=z
  }
  // Separate turned heel pieces are already in the final space. The
  // mushroom flare runs along the slope beneath the rear third of the sole.
  const postZ=-length*.381,postX=heelFit
  const [,rootY,rootZ]=heelWarp(postX,h,postZ,length,shoe)
  const endZ=rootZ+6.2
  const heelMat=chrome?mat('#9a9aa4',.26,.68,.72):champagne
  const tube=(m,profile)=>{
   grid(m,profile.length-1,36,(u,v,i)=>{
    const [dx,dz,t,angle,extra=0]=profile[i]
    const y=mix(h,rootY,t),z=mix(endZ,rootZ,t)+extra
    return V(postX+dx*cos(tau*v),y-dz*sin(tau*v)*Math.sin(angle),z+dz*sin(tau*v)*Math.cos(angle))
   },false,true)
  }
  const a=chrome?.435:.119
  tube(heelMat,[[4.98,5.34,.043,0],[4.92,5.25,.12,0],[5.37,5.94,.32,.02],[6.58,7.38,.53,.06],[8.6,9.25,.68,.11],[12,12.3,.79,.17],[16,16,.87,a*.6],[20.6,19.5,.94,a*.87],[24,23,1.025,a]])
  tube(trim,[[4.98,5.34,.054,0],[5.18,5.58,.07,0],[5.17,5.57,.11,0],[4.91,5.31,.125,0]])
  tube(rubber,[[0,0,0,0],[4.48,4.88,0,0],[5.12,5.54,.01,0],[5.12,5.54,.062,0]])
 }
 return assemble()
}
