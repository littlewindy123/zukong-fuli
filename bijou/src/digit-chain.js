// Millimetres, in the rest frame of the adult #12 sculpt. The small
// discrepancy between the skin folds, knuckle and actual pivot is deliberate.
// A skin crease is not the centre of the bone. Each row runs from the head
// under the ball to the distal phalanx, ending INSIDE the supporting pad.
// These are rigging landmarks fitted to sections of our mesh, not scan data.
import {V,clamp,smooth,mix,rad,turn,RX,RY,RZ} from './math.js'
import {middle,rayIndex} from './phalanges.js'
const landmarks=[
 [[31.92,16.35,74.44],[28.42,12.44,104.18],[24.94, 8.54,126.12]],
 [[10.15,14.89,76.87],[7.91,11.55,103.57],[5.4, 7.96,114.95],[ 2.99,5.99,124.04]],
 [[-6.25,13.37,70.93],[-6.34,11.02, 95.22],[-8.92, 7.77,105.37],[-11.,5.79,113.62]],
 [[-19.6,11.67,64.59],[-19.47,9.87, 86.84],[-20.8, 7.17, 95.13],[-21.92,5.39,102.04]],
 [[-34.6,10.32,55.74],[-33.08,8.85, 75.34],[-32.25,6.73,81.61],[-31.91,5.31,86.98]]]
// Stations in the undeformed cage. Evaluate only the user's *difference*
// from the reference last here. Once bound, no motion or nail edit can
// modify a joint, change the length of a segment, or slide a pivot.
const stations=[
 [[31.1,16.5,74.3],[27.9,12.1,101.3],[23.96,8.7,119.6]],
 [[7.1,14.9,76.32],[4.07,11.75,97.64],[3.66,8.1,107.5],[2.66,6.11,115.8]],
 [[-9.14,13.38,70.5],[-11.26,11.2,91.7],[-11.89,7.94,100.88],[-12.48,5.85,108.1]],
 [[-22.6,11.71,64.3],[-24.3,10.04,85.2],[-25.38,7.23,92.97],[-25.86,5.42,99.5]],
 [[-36.25,10.31,56.1],[-37.38,8.88,76.6],[-37.96,6.84,83.28],[-37.31,5.39,88.2]]]
const heading=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)/rad
export function bindDigits(last,deform,nominal){
 const current=[],standard=[]
 const chain=landmarks.map((row,j)=>{
   const p=row.map((loc,h)=>{
     const [x,y,z]=stations[j][h]
     nominal(standard,x,y,z,0,j)
     deform(current,x,y,z,0,j)
     return V(...loc).add(V().fromArray(current)).sub(V().fromArray(standard))
   })
   const base=last.joints[3+2*j].copy(p[0])
   const ip=last.joints[4+2*j].copy(p[1])
   const dip=j?p[2]:null,end=p[p.length-1]
   const a=heading(base,ip),b=heading(ip,dip||end),c=dip?heading(dip,end):b
   return {base,ip,dip,end,rootAxis:a,axis:mix(a,b,.66),distalAxis:mix(b,c,.54),
       length:base.distanceTo(end)}
 })
 last.chain=chain
 rebind(last.g,chain)
}

// Repartition the weight carried by each ray, keeping the topology-aware
// membrane weights at the base. Use the actual *posed-to-rest binding*,
// not a generic Z slice. The nail bed moves entirely with the last link.
// At the outside of a bend the transition is short. On the inside the
// pad compresses over a longer arc so that adjacent faces do not invert.
function rebind(g,chain){
 const {position,ids,ratio}=g.attributes
 const p=position.array,B=ids.array,W=ratio.array
 const parts=new Float64Array(25),carry=new Float64Array(5)
 const plane=(a,theta)=>({x:a.x,z:a.z,s:Math.sin(theta*rad),c:Math.cos(theta*rad)})
 const profile=chain.map(q=>({
    ip:plane(q.ip,q.axis),dip:q.dip?plane(q.dip,q.distalAxis):null,
    phalanx:q.base.distanceTo(q.ip)}))
 const at=(x,z,v)=>(x-v.x)*v.s+(z-v.z)*v.c
 const picked=new Int32Array(4)
 const front=[5.6,4.93,4.65,4.16,3.74]
 const back=[12.7,10.85,10.16,9.31,8.15]
 const near=[0,3.08,2.91,2.75,2.26],far=[0,7.2,6.78,5.83,5.39]
 for(let k=0,l=0;k<p.length;k+=3,l+=4){
   const x=p[k],y=p[k+1],z=p[k+2]
   if(z<41||y>45)continue
   parts.fill(0);carry.fill(0)
   for(let r=l;r<l+4;r++)if(W[r]){
     const j=rayIndex(B[r])
     if(j>=0&&j<5)carry[j]+=W[r]
     else parts[B[r]]+=W[r]
   }
   // An inherited web can still have load on BOTH the metatarsus and
   // midfoot at the first interphalangeal joint. With only four slots,
   // that makes neighbouring triangles choose different parents in flexion.
   // Hand support over continuously along the proximal shaft, preserving
   // the ratio between the rays where two of them share the web.
   let through=0,wRay=0
   for(let j=0;j<5;j++)if(carry[j]){
      const local=profile[j]
      const u=at(x,z,local.ip)/local.phalanx
      through=Math.max(through,smooth(-1.17,-.49,u))
      wRay+=carry[j]
   }
   if(!wRay)continue
   // The forefoot is the last supporting bone. Preserve its gradual
   // falloff under each digit. Never sharpen a membrane weight by
   // multiplying it by itself, which can reverse a neighbouring face.
   const carryThrough=parts[1]*through
   parts[1]-=carryThrough
   parts[2]+=carryThrough
   for(let j=0;j<5;j++){
      const w=carry[j]
      if(!w)continue
      const q=chain[j],local=profile[j],ip=at(x,z,local.ip)
      const h=j*2+3,dorsal=smooth(.28*q.ip.y,q.ip.y*1.17,y)
      const width=mix(back[j],front[j],dorsal)
      const drive=smooth(-width,width,ip+mix(-.53,.18,dorsal))*smooth(65,194,w)
      parts[h]+=w*(1-drive)
      if(j===0){parts[h+1]+=w*drive;continue}
      const d=at(x,z,local.dip)
      const top=smooth(.44*q.dip.y,1.12*q.dip.y,y)
      const len=mix(far[j],near[j],top)
      const distal=smooth(-len,len,d+.38*top)
      parts[middle(j)]+=w*drive*(1-distal)
      parts[h+1]+=w*drive*distal
   }
   // Quantize the four largest influences while keeping the exact byte sum.
   picked.fill(-1)
   for(let b=0;b<25;b++){
     if(parts[b]<.00001)continue
     for(let r=0;r<4;r++)if(picked[r]<0||parts[b]>parts[picked[r]]){
       for(let n=3;n>r;n--)picked[n]=picked[n-1]
       picked[r]=b;break
     }
   }
   let total=0,cum=0,prev=0
   for(const id of picked)if(id>=0)total+=parts[id]
   if(total<=0)continue
   for(let r=0;r<4;r++){
     const b=picked[r]
     B[l+r]=b<0?0:b
     if(b>=0)cum+=parts[b]
     const fixed=Math.round(255*cum/total)
     W[l+r]=fixed-prev;prev=fixed
   }
 }
 ids.needsUpdate=ratio.needsUpdate=true
}

const flex=(angle,axis)=>RY(axis).multiply(RX(angle)).multiply(RY(-axis))
function limited(a,lo,hi){
 const limit=a<0?-lo:hi
 const width=.236*limit,soft=limit-width
 const v=Math.abs(a)
 return v<soft?a:Math.sign(a)*(soft+width*Math.tanh((v-soft)/width))
}
// Fixed axes are stored in the unposed frame. Composing onto the parent
// transports the axis *and* the shared endpoint in a single rigid move.
export function articulate(m,j,q,{lateral,hinge,tip,curl,up,close,held,grip,reach,spread,trail,free,worn,compact,rest=0}){
 const k=3+2*j
 const relaxed=1-clamp(grip),lag=smooth(5,66,curl)
 const fold=close*lag*relaxed
 // Translate the former separation corrections into rotations at the
 // metatarsal head. The skin between neighbours is still shared.
 const room=reach*[.84,0,-1.32,-2.85,-3.94][j]+spread*[.054,.132,.087,.29,.132][j]
 const offset=Math.atan2(room,q.length)/rad
 // A shorter ray reaches the same spread sooner. On the return the
 // outer pair rolls in before the big toe, keeping the grip compact.
 const tuck=compact&&!worn?held:0
 const bias=tuck*[-1.8,-.48,.81,2.35,3.24][j]+(compact&&!worn?free*(1.-close)*smooth(1.,9.,Math.abs(lateral))*[1.52,-.27,.18,.93,3.01][j]:0)
 const splay=limited(lateral+offset+bias,-[6,7,12,18,26][j],[21,9,8,6,6][j])
 // The outer pads roll inward as the unloaded toes settle.
 const roll=rest*[-4.32,1.99,2.58,3.93,1.26][j]-splay*.153+held*[0,.67,1.47,3.5,5.15][j]+tuck*[0,.7,2,4.5,6.5][j]
 const drive=hinge+(worn?0:.136*curl*relaxed*(1.-close)*free)+tuck*[2.8,1.4,.9,1.78,2.8][j]
 const toeOff=limited(drive,-[40,34,32,30,27][j],[24,25,24,22,20][j])
 m[k].copy(m[2]).multiply(turn(q.base,RY(splay).multiply(flex(toeOff,q.rootAxis)).multiply(RZ(roll))))
 // No hard switch at zero flexion. A toe raised at its base keeps a
 // nearly straight end; a curl engages the next joint progressively.
 if(j===0){
   const a=limited(tip+held*4.7,-8,41)
   m[k+1].copy(m[k]).multiply(turn(q.ip,flex(a,q.axis)))
   return
 }
 // Distribute flexion over each ray. The shorter outside digits
 // reach their distal bend earlier, keeping the nail seated on the tip.
 const phase=compact&&!worn?[0,-.022,.008,.039,.062][j]*smooth(3,54,curl):0
 const balance=(.132+.18*lag+phase)*relaxed
 const load=tip*(1-.15*smooth(0,47,up))+tuck*[0,2,3,3.8,4.4][j]
 const primary=limited(load*(1-balance)+fold*[0,8.5,8.8,7.9,6.8][j]+
                    held*[0,3.6,3.3,2.3,1.29][j],-6,[0,46,46,43,36][j])
 const terminal=limited(load*balance+fold*[0,12.,11.4,10.1,7.7][j]+
              held*[0,2.5,2.,1.,.6][j],-4,[0,26,26,23,18][j])
 const tilted=flex(primary,q.axis)
 if(rest)tilted.premultiply(RY(rest*[0,1.69,1.31,1.94,0][j]))
 const mid=m[middle(j)].copy(m[k]).multiply(turn(q.ip,tilted))
 m[k+1].copy(mid).multiply(turn(q.dip,flex(terminal,q.distalAxis)))
}
