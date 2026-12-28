import * as T from 'three'
import {V,M,uni,std,mesh,group,TAU,PI,rad,clamp,abs,cos,sin,min,max,mix,smooth,sqrt,move,turn,RX,RY,RZ} from './math.js'
import {finishes,patch,bead,cord,dart,makeSole} from './leather.js'
import {pump,patentColors} from './pump.js'
import {supportHeight} from './ankle.js'
import {imprint} from './insole.js'

// Local shoe coordinates use the posed heel seat, not the flat bind pose.
export const angle=29,raise=8.12
function skin(last,bones){
 const {position,ids,ratio}=last.g.attributes,P=position.array,I=ids.array,W=ratio.array
 const matrices=bones.map(m=>m.elements)
 const nodes=new Float32Array(P.length)
 for(let j=0;j<position.count;j++){
   let i=j*3,x=P[i],y=P[i+1],z=P[i+2],a=0,b=0,c=0
   for(let k=4*j;k<4*j+4;k++){
     if(!W[k])continue
     const m=matrices[I[k]],w=W[k]/255
     a+=(m[0]*x+m[4]*y+m[8]*z+m[12])*w
     b+=(m[1]*x+m[5]*y+m[9]*z+m[13])*w
     c+=(m[2]*x+m[6]*y+m[10]*z+m[14])*w
   }
   nodes[i]=a;nodes[i+1]=b;nodes[i+2]=c
 }
 return nodes
}
const NS=64,cs=[],sn=[]
for(let i=0;i<NS;i++){cs.push(cos(i*TAU/NS));sn.push(sin(i*TAU/NS))}
function contour(P,fn,level,range,xc,yc,rear=false){
   const support=new Float32Array(NS).fill(-1000)
   for(let i=0;i<P.length;i+=3){
      const x=P[i],y=P[i+1],z=P[i+2],d=abs(fn(x,y,z)-level)
      if(d>range)continue
      const a=x-xc,b=(rear?z:y)-yc
      for(let k=0;k<NS;k++){
         const e=cs[k]*a+sn[k]*b-.113*d*d
         if(e>support[k])support[k]=e
      }
   }
   return (t,offset)=>{
     const a=cos(t),b=sin(t)
     let span=120
     for(let k=0;k<NS;k++){
       const u=cs[k]*a+sn[k]*b
       if(u>.044)span=min(span,(support[k]+offset)/u)
     }
     return [xc+a*span,yc+b*span]
   }
}
// A small leather fold encloses the lining and the two rolled edges.
function trimStrap(parent,colors,N,W,path,inner,outer,closed=false){
   const border=colors.edging
   patch(parent,colors.upper,N,W,(u,t,i,j)=>path(i,j,outer),{wrap:closed})
   patch(parent,colors.lining,N,W,(u,t,i,j)=>path(i,j,inner),{flip:true,wrap:closed})
   for(const j of [0,W]){
      patch(parent,border,N,3,(u,v,i)=>{
         const p=path(i,j,mix(inner,outer,v))
         const dir=p.clone().sub(path(i,j?j-1:j+1,mix(inner,outer,v))).normalize()
         return p.addScaledVector(dir,.27*sin(v*PI))
      },{flip:!j,wrap:closed})
      const line=[]
      for(let i=0;i<=(closed?N-1:N);i++)line.push(path(i,j,outer-.09))
      cord(parent,colors.trim,line,.255,closed,N,6,false)
   }
}
function frontBand(parent,colors,bed,P,variant){
 const u=.285,v=.341
 const intersect=(x,y,z)=>z-u*x-v*(y-8)
 const N=116,W=12,depth=1.77,width=variant===1?13.5:10.6
 const center=58.6
 const cuts=Array.from({length:W+1},(_,j)=>contour(P,intersect,center+width*(j/W-.5),3.2,0,18.5))
 const cache=new Map()
 const section=(i,j,k)=>{
    const key=(j*130+i)*1000+Math.round(k*100)
    if(cache.has(key))return cache.get(key).clone()
    const t=i/N,theta=mix(PI+.31,-.317,t)
    const [x,y]=cuts[j](theta,k)
    const s=center+width*(j/W-.5)
    let z=s+u*x+v*(y-8.)
    const target=bed.seat(x,z)
    const end=1.-smooth(0,.13,min(t,1-t))
    const edge=i<N/2?bed.pair(z)[0]:bed.pair(z)[1]
    const p=V(mix(x,edge+Math.sign(x)*(k*.5-.85),end),
       mix(y,target-1.29,end),z)
    cache.set(key,p);return p.clone()
 }
 trimStrap(parent,colors,N,W,section,.21,depth)
 for(const j of [1,W-1]){
   const thread=[]
   for(let i=0;i<=N;i+=2)thread.push(section(i,j,depth+.028))
   cord(parent,colors.thread,thread,.089,false,82,4,false)
 }
 if(variant===2){
   // Gold-rimmed pearl rivets with a subtle asymmetric arrangement.
   for(let i=9;i<N-8;i+=10){
      const p=section(i,6,depth+.21)
      const across=section(i,8,depth).sub(section(i,4,depth)).normalize()
      const edge=section(i+2,6,depth).sub(section(i-2,6,depth)).normalize()
      const n=across.cross(edge).normalize()
      if(n.dot(p.clone().sub(V(0,18,59)))<0)n.negate()
      dart(parent,colors.gold,p,n,2.19,1.03)
      bead(parent,colors.pearl,p.clone().addScaledVector(n,.84),1.77)
   }
 }else{
   const i=24
   const p=section(i,W/2,depth+.36)
   const ex=section(i+1,W/2,depth).sub(section(i-1,W/2,depth)).normalize()
   const ez=section(i,W,depth).sub(section(i,0,depth)).normalize()
   const n=ez.clone().cross(ex).normalize()
   if(n.y<0)n.negate()
   const origin=p.clone().addScaledVector(n,.74)
   for(const s of [-1,1]){
     const line=[]
     for(let j=0;j<36;j++){
        const a=TAU*j/36
        line.push(origin.clone().addScaledVector(ex,s*4.12+6.24*cos(a)).addScaledVector(ez,3.56*sin(a)+s*.61*cos(a)).addScaledVector(n,.68*sin(2*a)*s-.014*(s*4.12+6.24*cos(a))**2))
     }
     cord(parent,colors.gold,line,.69,true,62,9)
   }
   dart(parent,colors.trim,origin,n,2.11,1.11)
   bead(parent,colors.pearl,origin.clone().addScaledVector(n,1.21),1.8)
 }
}
function cuff(parent,colors,P){
 const N=128,W=8,center=168,width=10
 const planes=Array.from({length:W+1},(_,j)=>{
    const y=center+width*(j/W-.5)
    return contour(P,(x,y,z)=>y,y,3.9,10,-12,true)
 })
 function spot(i,j,d){
    const angle=TAU*i/N
    const [x,z]=planes[j](angle,d)
    return V(x,center+width*(j/W-.5),z)
 }
 trimStrap(parent,colors,N,W,spot,.39,2.04,true)
 // The miniature buckle faces the outside of the shoe.
 const i=54,point=spot(i,4,2.27)
 const tangent=spot(i-2,4,2.8).sub(spot(i+2,4,2.8)).normalize()
 const up=V(0,1,0),n=tangent.clone().cross(up).normalize()
 function b(x,y,z){
   return point.clone().addScaledVector(tangent,x).addScaledVector(up,y).addScaledVector(n,z-.0115*x*x)
 }
 const path=[]
 for(let j=0;j<4;j++){
   const sx=[1,-1,-1,1][j],sy=[1,1,-1,-1][j]
   for(let k=0;k<=7;k++){
      const t=PI/2*(j+k/7)
      path.push(b(sx*7.73+cos(t)*2.26,sy*4.58+sin(t)*2.26,1.09))
   }
 }
 cord(parent,colors.gold,path,.826,true,76,10)
 cord(parent,colors.gold,[b(-1,-6.5,1),b(-1,0,1.12),b(-1,6.5,1.04)],.683,false,12,9)
 cord(parent,colors.gold,[b(-1,0,1.12),b(2.6,0,1.24),b(7.1,0,.74)],.674,false,12,8)
 dart(parent,colors.trim,b(7.12,0,.58),n,1.34,.627)
 for(const t of [15.,20.2,25.55]){
   const loc=spot(i-Math.round(t*.61),4,2.14)
   dart(parent,colors.trim,loc,n,.99,.42)
   dart(parent,colors.lining,loc.clone().addScaledVector(n,.265),n,.51,.29)
 }
 const loop=[b(-15.,-5.36,-.52),b(-15.5,-4.82,1.48),b(-15.62,0,1.82),b(-15.56,4.85,1.49),b(-15.,5.46,-.52)]
 cord(parent,colors.gold,loop,.91,false,36,9)
 return spot
}
function back(parent,colors,bed,P){
   // The counter has two skins, a shallow return at the topline and a
   // flexible bridge to the clasp which can move with ankle flexion.
   const N=76,K=37
   const sections=Array.from({length:K+1},(_,j)=>{
      const y=mix(76,167,j/K)
      const base=mix(-58,-14,smooth(95,151,y))
      const xc=mix(5,10,smooth(94,148,y))
      const radius=contour(P,(x,y,z)=>y,y,4.45,xc,base,true)
      return {y,xc,base,radius}
   })
   function shape(i,j,d){
      const u=i/N,t=j/K
      const {y,radius,base,xc}=sections[j]
      const span=mix(1.68,.183,smooth(.081,.759,t))-.05*sin(PI*t)
      const theta=1.5*PI+span*(2*u-1)
      const pair=radius(theta,d+.49)
      const x=pair[0],z=pair[1]
      const p=V(x,y,z)
      const floor=bed.seat(x,z)
      const a=1-smooth(.0,.411,t)
      if(a>0){
         const v=V(xc+(30.31+d*.56)*sin(theta-1.5*PI),0,-60.5-(31.36+d*.56)*cos(theta-1.5*PI))
         v.y=mix(bed.seat(v.x,v.z)-.51,76.,smooth(0,.37,t))+91*t
         p.lerp(v,a)
      }
      return p
   }
   patch(parent,colors.upper,N,K,(_,__,i,j)=>shape(i,j,2.25))
   patch(parent,colors.lining,N,K,(_,__,i,j)=>shape(i,j,.21),{flip:true})
   for(const i of [0,N]){
      patch(parent,colors.edging,K,3,(u,v,j)=>shape(i,j,mix(.21,2.25,v)),{flip:!i})
      const row=Array.from({length:K+1},(_,j)=>shape(i,j,2.22))
      cord(parent,colors.trim,row,.366,false,65)
   }
}
function disposeContents(root){
  root.traverse(o=>{
    if(o.geometry)o.geometry.dispose()
    if(o.isInstancedMesh)o.dispose()
  })
  root.clear()
}
export function salon(root,last,env,matrices){
 const mount=group(root),collar=group(root),heel=group(root)
 const footprint=group(env.footprint)
 footprint.matrixAutoUpdate=false
 const depth=new T.ShaderMaterial({side:T.DoubleSide,
  vertexShader:`varying float altitude;
     void main(){
       vec4 p=modelMatrix*vec4(position,1.);
       altitude=p.y;
       gl_Position=projectionMatrix*viewMatrix*p;
     }`,
  fragmentShader:`varying float altitude;
     void main(){float h=max(0.,altitude);gl_FragColor=vec4(exp(-h/2.05),exp(-h/13.4),exp(-h/51.3),1.);}`})
 const supports=[],flex=[],canonical=matrices.map(M),inv=matrices.map(M)
 const materials=[]
 let fitted=0,seen=-1,raised=null
 // Store just the alternate pair on the same last. Any change of shape
 // invalidates both and releases the old GPU buffers.
 const rack=new Map()
 for(const g of [mount,collar,heel]){g.visible=false;g.matrixAutoUpdate=false}
 function assemble(type){
    if(seen===last.version&&fitted&&fitted!==type){
       rack.set(fitted,{items:[mount,heel,collar,footprint].map(q=>q.children.slice()),
          soles:supports.slice(),flex:flex.slice(),raised})
       for(const q of [mount,heel,collar,footprint])q.clear()
    }else if(seen!==last.version){
       for(const pair of rack.values())for(const list of pair.items.slice(0,3))for(const m of list){
          m.geometry?.dispose();if(m.isInstancedMesh)m.dispose()
       }
       rack.clear()
    }
    supports.length=flex.length=0
    footprint.clear()
    for(const q of [mount,heel,collar])disposeContents(q)
    previous.elements[15]=-1
    if(rack.has(type)){
       const pair=rack.get(type)
       const groups=[mount,heel,collar,footprint]
       pair.items.forEach((list,i)=>{if(list.length)groups[i].add(...list)})
       supports.push(...pair.soles);flex.push(...pair.flex)
       raised=pair.raised;rack.delete(type);fitted=type
       return
    }
    const dyes=materials[type]||(materials[type]=type===3?patentColors(finishes()):finishes(type===2))
    matrices.forEach((m,i)=>{
       canonical[i].copy(m);canonical[i].elements[13]+=raise
       inv[i].copy(canonical[i]).invert()
    })
    const samples=skin(last,canonical)
    const closed=type===3
    const sole=closed?pump(mount,last,dyes,supports,samples):makeSole(mount,last,dyes,supports,samples)
    raised=closed?uni(0):imprint(dyes.bed,sole,samples)
    for(const m of mount.children){
       if(!m.isMesh||m.isInstancedMesh||(closed&&m.material!==dyes.bottom))continue
       const cast=mesh(footprint,m.geometry,depth,0,0,0,false)
       cast.matrixAutoUpdate=false;m.updateMatrix();cast.matrix.copy(m.matrix)
       cast.frustumCulled=false
    }
    if(!closed){
       frontBand(mount,dyes,sole,samples,type)
       back(heel,dyes,sole,samples)
       cuff(collar,dyes,samples)
    }
    heel.traverse(o=>{
      if(!o.isMesh)return
      o.frustumCulled=false
      const g=o.geometry,p=g.attributes.position
      flex.push({p,g,xyz:p.array.slice(),norm:g.attributes.normal?.array.slice()})
    })
    fitted=type;seen=last.version
 }
 const mat=M(),socket=M(),temp=M(),normal=new T.Matrix3(),previous=M(),dir=V(),x=V(),y=V(),relative=M()
 function enable(v){for(const g of [mount,collar,heel,footprint])g.visible=!!v}
 function support(base,pose){
    mat.multiplyMatrices(matrices[1],inv[1])
    raised.value=clamp(pose.digits.reduce((a,d)=>a+max(0,d),0)/215.)
    let front=1e4,rear=1e4
    const m=mat.elements
    for(const p of supports){
       const y=m[1]*p.x+m[5]*p.y+m[9]*p.z+m[13]
       if(p.z<0)rear=min(rear,y)
       else front=min(front,y)
    }
    const dy=base-supportHeight(rear,front,base)+.024
    for(let j=0;j<5;j++){
       const k=3+j*2
       for(let l=k;l<=k+1;l++)matrices[l].multiplyMatrices(mat,canonical[l])
       // The closed vamp prevents the toes from lifting through patent leather.
       if(fitted===3)continue
       const up=clamp(pose.digits[j],0,74)
       const curl=clamp(-pose.digits[j],0,68)
       const knuckle=last.joints[k].clone().applyMatrix4(matrices[k])
       const reach=turn(knuckle,RY(pose.fan*[.019,.007,-.003,-.011,-.021][j]).multiply(RX(-up*.235-curl*.07)))
       matrices[k].premultiply(reach);matrices[k+1].premultiply(reach)
       const ip=last.joints[k+1].clone().applyMatrix4(matrices[k+1])
       matrices[k+1].premultiply(turn(ip,RX(curl*.122-up*.049)))
    }
    return dy
 }
 function sync(){
    mount.matrix.multiplyMatrices(matrices[1],inv[1])
    collar.matrix.multiplyMatrices(matrices[19],inv[19])
    heel.matrix.copy(mount.matrix)
    mount.matrixWorldNeedsUpdate=heel.matrixWorldNeedsUpdate=collar.matrixWorldNeedsUpdate=true
    relative.copy(mount.matrix).invert().multiply(collar.matrix)
    if(relative.equals(previous))return
    previous.copy(relative)
    normal.setFromMatrix4(relative)
    for(const {p,g,xyz,norm} of flex){
       const normals=g.attributes.normal
       for(let k=0;k<p.count;k++){
          const t=smooth(98.,166.,xyz[3*k+1])
          if(t===0)continue
          x.fromArray(xyz,3*k)
          x.lerp(y.copy(x).applyMatrix4(relative),t)
          p.setXYZ(k,x.x,x.y,x.z)
          if(norm){
             x.fromArray(norm,3*k)
             x.lerp(y.copy(x).applyMatrix3(normal),t).normalize()
             normals.setXYZ(k,x.x,x.y,x.z)
          }
       }
       p.needsUpdate=true;if(normals)normals.needsUpdate=true
    }
 }
 function contactMap(){
    footprint.matrix.copy(mount.matrixWorld)
    footprint.matrixWorldNeedsUpdate=true
 }
 return {assemble,enable,support,sync,mount,heel,collar,supports,canonical,contactMap,
   available:type=>seen===last.version&&rack.has(type),needs:type=>type!==fitted||seen!==last.version}
}
