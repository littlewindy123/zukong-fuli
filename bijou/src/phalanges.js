import {V,clamp,smooth,mix,turn,RX,RY,RZ} from './math.js'

// Keep the end bone indices (and the rigid nail sockets) compatible with
// old lasts. Slots 21..24 are the middle phalanges of digits II..V.
export const rayIndex=id=>id>=21?id-20:(id-3)>>1
export const middle=j=>20+j
export const count=25

// Interpolate a centre through the middle shaft, slightly below the nail
// bed. Use the morphed pivots every time the length or toe line changes.
export function hingePoint(j,ip,socket){
   const a=[0,.476,.509,.474,.4][j]
   return V(mix(ip.x,socket.x,a),mix(ip.y,socket.y-[0,4.65,4.35,4.08,3.72][j],a),
            mix(ip.z,socket.z,a))
}

export function segmentWeights(p,b,w,joints,nails){
   const dip=nails.map((n,j)=>hingePoint(j,joints[4+j*2],n.center))
   const rays=new Float64Array(5)
   for(let k=0,u=0;k<p.length;k+=3,u+=4){
      const y=p[k+1],z=p[k+2]
      if(z<42||y>49)continue
      rays.fill(0)
      const parts=[]
      for(let i=u;i<u+4;i++){
         if(!w[i])continue
         const j=rayIndex(b[i])
         if(j<0||j>4)parts.push([b[i],w[i]])
         else rays[j]+=w[i]
      }
      for(let j=0;j<5;j++){
         if(!rays[j])continue
         const h=3+j*2,ip=joints[h+1],seat=nails[j].center
         const dorsal=smooth(2.1,seat.y-1.8,y)
         // The tissue on the closing side slides over a much longer arc
         // than the bone. Its envelope must span the displacement of the
         // pad, or adjacent triangles reverse at maximum curl.
         const band=[10.2,10.21,9.51,8.54,7.73][j]
         const taper=mix(1.,.63,dorsal)
         const pivot=ip.z+mix(.56,-.58,dorsal)
         const distal=rays[j]*smooth(pivot-band*taper,pivot+band*taper,z)*smooth(.38,.84,rays[j]/255)
         if(rays[j]-distal>.001)parts.push([h,rays[j]-distal])
         if(!distal)continue
         if(j===0){parts.push([h+1,distal]);continue}
         const span=[0,7.45,7.05,6.12,5.36][j]
         const end=mix(dip[j].z+span,Math.min(dip[j].z+span*.63,
                     seat.z-[0,5.61,5.0,4.24,3.32][j]),dorsal)
         const start=dip[j].z-span*mix(1.05,.85,dorsal)
         const t=smooth(start,end,z)
         if(t<1)parts.push([middle(j),distal*(1-t)])
         if(t>0)parts.push([h+1,distal*t])
      }
      parts.sort((a,b)=>b[1]-a[1])
      // There are only four influences in the skinning buffer. Carry
      // discarded hinge weight on the same ray rather than suddenly
      // transferring it to a neighbouring digit as influence order flips.
      for(let h=4;h<parts.length;h++){
         const id=rayIndex(parts[h][0])
         const use=parts.findIndex(a=>rayIndex(a[0])===id)
         if(use<4)parts[use][1]+=parts[h][1]
         else{
             const all=parts[0][1]+parts[1][1]+parts[2][1]+parts[3][1]
             for(let a=0;a<4;a++)parts[a][1]*=1+parts[h][1]/all
         }
      }
      let sum=0
      for(let c=0;c<4;c++){
         b[u+c]=parts[c]?.[0]||0;w[u+c]=Math.round(parts[c]?.[1]||0);sum+=w[u+c]
      }
      w[u]+=255-sum
   }
}

// The long flexor acts across both hinges. At the start of a curl the
// middle phalanx leads. The last phalanx tucks once the pulp comes round.
// The other four toes can tuck while the hallux stays upright.
export function curlRay(m,last,j,tip,close,curl,spread,grip,held=0){
   const k=3+j*2
   const turnIn=j===4?spread:0
   const roll=RY(-turnIn*.23).multiply(RX(tip-turnIn*.37+(j===0?held*6.7:0))).multiply(RZ(turnIn*.26))
   const ip=last.joints[k+1].clone()
   ip.y-=close*[1.07,1.97,1.66,1.03,.66][j]
   const end=m[k+1].copy(m[k]).multiply(turn(ip,roll))
   if(!j)return
   const mid=m[middle(j)]
   if(!curl||grip>.98){mid.copy(end);return}
   // Split the original small movements. Reserve the deeper bend for
   // unloaded toes. The hallux has its own single interphalangeal hinge.
   const load=1-clamp(grip)
   const lag=smooth(14,78,curl)
   const curlEnd=(lag*.21*tip)*load
   const fold=close*lag*load
   const first=tip-curlEnd+fold*[0,15.9,12.35,14.8,18.6][j]+held*[0,8.5,8.2,7.2,10.][j]
   const lastBend=curlEnd+fold*[0,28.6,26.9,31.5,32.8][j]+held*[0,3.1,.22,.5,1.7][j]
   const dip=hingePoint(j,ip,last.nails[j].center)
   dip.y-=close*[0,1.64,1.49,.91,.72][j]
   mid.copy(m[k]).multiply(turn(ip,RY(-turnIn*.18).multiply(RX(first-turnIn*.32)).multiply(RZ(turnIn*.18))))
   // On a tight curl the outside digits turn obliquely under the ball.
   // Transport the whole end joint, including its nail, on that arc.
   if(held)mid.multiply(turn(ip,RZ(held*[0,.76,1.15,3.1,3.5][j])))
   end.copy(mid).multiply(turn(dip,RY(-turnIn*.05).multiply(RX(lastBend-turnIn*.05)).multiply(RZ(turnIn*.08))))
   if(held)end.multiply(turn(dip,RY(held*[0,-1.1,2.05,17.7,20.1][j])))
}
