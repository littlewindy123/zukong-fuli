// A corrective for the two pairs of pads on the compact adult last.
// The two sides of III belong to different contacts. Keep the nail beds,
// floor solve, and the two outer toes out of the pressure field.
import {BufferAttribute,Vector2} from 'three'
import {M,RY,rad,turn,smooth,clamp,min,max,exp} from './math.js'
import {rayIndex,middle} from './phalanges.js'

export function contactFields(g){
 const n=g.attributes.position.count
 g.setAttribute('cheek',new BufferAttribute(new Uint16Array(n*4),4))
 return new Vector2()
}
const byte=v=>clamp(Math.round(v),-127,127)
const sq=x=>x*x
export function bindContact(last,scratch){
 const {g,chain}=last
 const {position,normal,cheek,recoil,ids}=g.attributes
 const P=position.array,C=new Int8Array(cheek.array.length),R=recoil.array
 const A=scratch.attributes.position
 A.copyArray(P)
 // Each contact centre is an offset from the tip landmark of its
 // own ray. The shorter digit nestles against the longer one's side.
 const sites=[[1,1,-6.48,2.42,-5.94],[2,-1,5.81,4.52,2.88],
              [2,1,-4.78,1.87,-6.24],[3,-1,5.13,4.22,2.03]]
 const sides=sites.map(([j,sg,x,y,z],s)=>{
    const q=chain[j].end
    return {j,sg,x:q.x+x,y:y+.55*(q.y-6),z:q.z+z,indices:[],pair:s>>1}
 })
 for(let i=0,k=0,h=0;i<position.count;i++,k+=3,h+=4){
    const x=P[k],y=P[k+1],z=P[k+2]
    A.array[k+1]-=.025*R[h+3]
    if(z<72||y>17||x< -26||x>10)continue
    const j=rayIndex(ids.array[h])
    if(j<1||j>3)continue
    const q=sides[j===1?0:j===3?3:x>chain[2].end.x?1:2]
    const dx=x-q.x,dy=y-q.y,dz=z-q.z
    const {sg,pair}=q
    if(Math.abs(dx)<5.35&&Math.abs(dz)<5.25&&Math.abs(dy)<4.8)q.indices.push(i)
    // Flatten a short oval and carry the displaced volume into the
    // soft underside. Fall off completely before the dorsal plate.
    const along=sg>0?5.5:4.13
    const r=sq(dx/4.37)+sq(dy/4.17)+sq(dz/along)
    const clearance=1-smooth(4.6,j===1?8.94:j===2?7.95:6.54,y)
    const split=j===2?smooth(0.,1.6,Math.abs(x-chain[2].end.x)):1
    const w=split*clearance*(1-smooth(3.1,5.25,Math.abs(dx)))*
            (1-smooth(6.5,9.0,Math.abs(dz)))
    if(w<=0)continue
    const pressure=sg*w*(sg>0?.57:.71)*exp(-r)
    const fullness=w*(1-smooth(1.15,4.6,y))*exp(-sq((dx-sg*2.9)/2.98)-sq((dz+1.)/5.66))
    C[h]=byte(100*(pressure*(pair?.84:.88)-sg*.18*fullness))
    C[h+1]=byte(100*(.19*pressure-.7*fullness))
    C[h+2]=byte(100*(pressure*(pair?.47:.39)+.18*fullness))
    C[h+3]=pair+1
    for(let a=0;a<3;a++)A.array[k+a]+=C[h+a]*.01
 }
 scratch.computeVertexNormals()
 const N=scratch.attributes.normal.array
 // Pack a signed offset and a signed normal correction into one
 // unsigned short per axis to stay within the vertex-input limit.
 const encoded=cheek.array
 for(let i=0;i<position.count;i++){
    const h=i*4
    for(let axis=0;axis<3;axis++){
       const k=i*3+axis
       const slope=byte(360*(N[k]-normal.array[k]-(R[h+axis]-128)/127))
       encoded[h+axis]=256*(C[h+axis]+128)+slope+128
    }
    encoded[h+3]=C[h+3]
 }
 cheek.needsUpdate=true
 for(const s of sides){
    // Keep the outward sample in each tangent-plane cell. Index this
    // once per last so animation cost does not scale with mesh density.
    const boundary=new Map()
    for(const i of s.indices){
       const h=i*4,k=i*3,x=P[k],y=P[k+1]-.025*R[h+3],z=P[k+2]
       const cell=Math.round((z-.51*x)*1.68)*256+Math.round((y-.18*x)*1.68)
       const rank=s.sg*(x+.18*y+.51*z),prev=boundary.get(cell)
       if(!prev||rank<prev.rank)boundary.set(cell,{rank,i})
    }
    s.indices=Uint32Array.from(boundary.values(),row=>row.i)
    s.points=new Float32Array(3*s.indices.length)
 }
 return sides
}

// Small separating-plane search on only the facing flanks, in the
// metatarsal frame. Distances and pivot lengths are in millimetres.
function support(s,sign,ny,nz){
 const p=s.points
 let d=1e6
 for(let i=0;i<p.length;i+=3)d=min(d,sign*(p[i]+ny*p[i+1]+nz*p[i+2]))
 return d
}
function separation(a,b){
 let gap=-1e4
 // Search the same cone on every update. Taking the largest support
 // distance over fixed axes is continuous as the toes separate.
 const tilt=a.pair?.604:.503
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const y=.075+.084*i,z=tilt+.084*j
    const h=(support(a,1,y,z)+support(b,-1,y,z))/Math.sqrt(1+y*y+z*z)
    gap=max(gap,h)
 }
 return gap
}
function project(side,A,local,t,pressure){
 const P=A.position.array,R=A.recoil.array,C=A.cheek.array,D=A.tissuePose.array
 const W=A.ratio.array,B=A.ids.array
 let a=0
 for(const i of side.indices){
    const k=i*3,h=i*4
    const x=P[k]+(D[h]-128)*t+((C[h]>>8)-128)*pressure
    const y=P[k+1]+(D[h+1]-128)*t+((C[h+1]>>8)-128)*pressure-.025*R[h+3]
    const z=P[k+2]+(D[h+2]-128)*t+((C[h+2]>>8)-128)*pressure
    let u=0,v=0,w=0
    for(let r=h;r<h+4;r++)if(W[r]){
       const e=local[B[r]].elements,f=W[r]/255
       u+=f*(e[0]*x+e[4]*y+e[8]*z+e[12])
       v+=f*(e[1]*x+e[5]*y+e[9]*z+e[13])
       w+=f*(e[2]*x+e[6]*y+e[10]*z+e[14])
    }
    side.points[a++]=u;side.points[a++]=v;side.points[a++]=w
 }
}
export function approach(last,m,tissue){
 const local=m.map(()=>M()),inverse=M()
 const bones=[5,6,7,8,9,10,21,22,23]
 return (strength,opening)=>{
    const amounts=last.pressure
    amounts.set(0,0)
    if(strength<=.0001||!last.sides)return
    inverse.copy(m[2]).invert()
    for(const id of bones)local[id].multiplyMatrices(inverse,m[id])
    const turnRay=(j,theta)=>{
       const move=turn(last.chain[j].base,RY(theta))
       for(const id of [3+2*j,4+2*j,middle(j)])local[id].premultiply(move)
    }
    for(let pair=0;pair<2;pair++){
       const a=last.sides[2*pair],b=last.sides[2*pair+1]
       if(a.indices.length<20||b.indices.length<20)continue
       const read=amount=>{
          project(a,last.g.attributes,local,tissue.w*.025,amount*.01)
          project(b,last.g.attributes,local,tissue.w*.025,amount*.01)
          return separation(a,b)
       }
       const gap=read(0)
       const load=strength*(1-smooth(pair?1.5:.93,pair?3.65:2.9,gap))
       if(load<.0001)continue
       const pressure=load*(pair?.96:.98)
       amounts.setComponent(pair,pressure)
       const target=gap+(.058-gap)*load
       const share=pair?0:.59-.23*smooth(4,17,opening)
       // Roll around the real MTP pivots. Recheck the contact after
       // the first step, because a flexed ray has a shorter lever.
       const arc=rad*(pair?27.6:30.86)
       let angle=0
       for(let step=0;step<2;step++){
          const change=clamp((read(pressure)-target)/arc,-1.9-angle,(pair?6.25:4.7)-angle)
          if(change===0)break
          if(share)turnRay(a.j,-change*share)
          turnRay(b.j,change*(1-share))
          angle+=change
       }
    }
    for(const id of bones)m[id].multiplyMatrices(m[2],local[id])
 }
}
