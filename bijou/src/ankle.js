import * as T from 'three'
import {V,M,clamp,smooth,rad,abs,min,max,mix,RX,RY,RZ,turn,move} from './math.js'

// Rig limits in degrees. They are aesthetic constraints on this last, not
// measurements or a clinical range of motion. tanh keeps angular velocity
// continuous as a user pulls through a limit; neutral values are unchanged.
function cushion(x,lo,hi,soft=.3){
   const a=abs(x),limit=x<0?-lo:hi
   const width=soft*limit,edge=limit-width
   return a<=edge?x:Math.sign(x)*(edge+width*Math.tanh((a-edge)/width))
}
const quaternion=m=>new T.Quaternion().setFromRotationMatrix(m)
// Only a loaded foot needs the exact lowest point. In the swing phase
// ease the passage from heel-led to forefoot-led pitch. The finite band
// keeps the same floor contact at touchdown, without temporal filtering.
export function supportHeight(heel,ball,clearance){
   const bottom=min(heel,ball)
   if(clearance<=.05)return bottom
   const width=21*smooth(.05,23,clearance)
   const q=max(0,1-abs(heel-ball)/width)
   return bottom+.25*width*(1-q*q)
}
export function ankleRig(s,sg,heel,worn,A,O,fitting){
   const yaw=s.yaw||0,twist=s.twist||0
   const free=smooth(.5,24,s.base||0)
   // A heel pivot frees the metatarsals to roll before the entire leg
   // lifts. Keep the original narrow limit for flat contact and shoes.
   const pivot=worn?0:smooth(1.8,11.5,-(s.bend||0)-heel)
   const rollLimit=worn?mix(2.1,9.6,free):mix(mix(5.3,11.6,pivot),12.7,free)
   const bank=cushion(sg*(s.bank||0),-rollLimit,rollLimit,.34)
   // The shoe last already includes its pitch. Only the remaining rocking
   // movement can come from a toe-off in a rigid heel.
   const desire=(s.bend||0)+(worn?.54*(s.heel||0):0)
   const bend=cushion(desire,-71,(worn?11.2:33.)+free*(worn?7.3:6.)-(worn?0:heel),.31)
   const ankle=RZ(bank).multiply(RX(heel+bend))
   const tibia=RY(-sg*yaw).multiply(RZ(sg*(s.sway||0))).multiply(RX((s.shin||0)+(worn?3:0))).multiply(RY(sg*(yaw+twist)))
   // Resolve the shin in the foot's own frame. Its up axis specifies the
   // sagittal and frontal bends. The last axis is residual axial twist.
   const rel=ankle.clone().transpose().multiply(tibia).elements
   const desiredPitch=Math.atan2(rel[6],rel[5])/rad
   const desiredRoll=Math.asin(clamp(-rel[4],-1,1))/rad
   const desiredTwist=Math.atan2(rel[8],rel[0])/rad
   const pitch=cushion(desiredPitch,-(36.4+free*1.6),17.8,.245)
   const flex=clamp(abs(pitch)/(pitch<0?38:18))
   const lateral=(1.-.25*flex*flex)*(worn?mix(.59,.93,free):mix(.78,1.,free))
   const roll=cushion(desiredRoll,-13.4*lateral,10.8*lateral,.31)
   const yawLimit=(13.5+free*3.7)*(1.-.34*flex*flex-.23*(roll/13)**2)
   const axial=cushion(desiredTwist,-yawLimit,yawLimit,.35)
   const joint=RX(pitch).multiply(RZ(roll)).multiply(RY(axial))
   const q0=quaternion(ankle)
   if(!fitting){
      // A raised foot is free to turn toward the shin. Under load preserve
      // the planted sole, sending the excess to the knee instead.
      const footTarget=tibia.clone().multiply(joint.clone().transpose())
      const share=mix(worn?.15:.23,.937,free)
      q0.slerp(quaternion(footTarget),share)
   }
   const q1=fitting?quaternion(tibia):q0.clone().multiply(quaternion(joint)).normalize()
   // A reclined subject rolls the entire limb at the hip. Change the
   // parent frame after the ankle solver. Both ends rotate together, so
   // the relative motion and existing joint limits remain in force.
   if(!fitting&&(s.recline||s.turnout)){
      const parent=quaternion(RZ(sg*(s.turnout||0)).multiply(RX(s.recline||0)))
      q0.premultiply(parent)
      q1.premultiply(parent)
   }
   const wheel=turn(O,RX(heel))
   const center=A.clone().applyMatrix4(wheel)
   const foot=M().makeRotationFromQuaternion(q0)
   // Only one anatomical hinge. Bring the rotated ankle back to its
   // post-heel-rise centre, avoiding a second swing about the old origin.
   const b=move(center.x,center.y,center.z).multiply(foot).multiply(move(-A.x,-A.y,-A.z))
   return {b,q0,q1,end:center}
}

// Continuous heel-to-shin blend. Keep both the value and the spatial
// gradient for the inverse-transpose correction of deformed normals.
export function ankleWeights(y,z){
   const h=clamp((y-25-.251*(z+63))/124)
   const t=clamp((y-86)/65),front=clamp((z+38)/63)
   const v=front*(1-t*t*(3-2*t))
   const vy=-front*6*t*(1.-t)/65,vz=front>0&&front<1?(1-t*t*(3-2*t))/63:0
   const f=h*h*(3-2*h),k=1-v*v*(3-2*v)
   const dy=6*h*(1-h)/124
   return [7*f*k,7*(k*dy-6*f*v*(1-v)*vy),-7*(.251*dy*k+6*f*v*(1-v)*vz)]
}

// Sections measured on the neutral last. Test the two tapered shins in
// world space. In a crossed stance the near leg may pass in front of the
// other; an x-only clamp would incorrectly uncross it.
const sections=[
 [10,108,-69,38],[10,128,-72,36],[9,150,-74,35],[9,174,-74,35],
 [9,198,-75,37],[10,221,-75,39],[10,246,-75,42],[9,269,-75,46],
 [8,293,-75,48],[6,315,-76,50],[5,340,-76,52],[4,365,-75,53],
 [4,390,-75,53],[5,414,-73,52],[4,438,-68,52],[3,461,-62,54],
 [1,485,-58,57],[0,508,-55,59],[0,526,-53,60]
]
function aimKnee(f,dx,dz,length){
   const A=f.last.joints[1],m=f.matrices
   const base=quaternion(m[1]),shin=quaternion(m[20])
   const axis=V(0,1,0).applyQuaternion(shin)
   const offset=V(dx,0,dz),mag=offset.length()
   if(mag<.001)return
   offset.transformDirection(f.root.matrixWorld.clone().invert()).multiplyScalar(mag)
   const goal=axis.clone().multiplyScalar(length).add(offset).normalize()
   const step=new T.Quaternion().setFromUnitVectors(axis,goal).multiply(shin)
   const delta=M().makeRotationFromQuaternion(base.clone().invert().multiply(step)).elements
   const pitch=clamp(Math.atan2(delta[6],delta[5])/rad,-38,18)
   const roll=clamp(Math.asin(clamp(-delta[4],-1,1))/rad,-13.4,10.8)
   const spin=clamp(Math.atan2(delta[8],delta[0])/rad,-17.2,17.2)
   const adjusted=base.clone().multiply(quaternion(RX(pitch).multiply(RZ(roll)).multiply(RY(spin))))
   const axisPoint=A.clone().applyMatrix4(m[1])
   for(let i=1;i<=7;i++){
      const rot=M().makeRotationFromQuaternion(base.clone().slerp(adjusted,i/7))
      m[13+i].copy(move(...axisPoint.toArray())).multiply(rot).multiply(move(-A.x,-A.y,-A.z))
   }
   m[0].copy(m[20])
   f.refreshShin()
}
export function kneeClearance(feet){
 const shapes=feet.map(()=>sections.map(()=>({p:V(),r:0})))
 const transforms=feet.map(M)
 const fitVersion=[-1,-1]
 // Sculpted calves do not always follow the nominal slider scale.
 // Cover each band of the actual rest mesh with its nearest shin sphere.
 // These points move rigidly with bone 20 above the ankle blend.
 function measure(i){
   const {shape,version,g}=feet[i].last,band=shapes[i]
   if(fitVersion[i]===version)return
   fitVersion[i]=version
   for(let k=0;k<sections.length;k++){
     const [,y,,r]=sections[k]
     band[k].r=r*(1+.01*mix(shape.ankle,shape.calf,smooth(124,247,y)))
   }
   const p=g.attributes.position.array
   for(let j=0;j<p.length;j+=3){
      if(p[j+1]<160)continue
      let k=0
      while(k+1<sections.length&&p[j+1]*2>sections[k][1]+sections[k+1][1])k++
      const [x,y,z]=sections[k]
      const radius=Math.hypot(p[j]-x,p[j+1]-y,p[j+2]-z)
      band[k].r=max(band[k].r,radius)
   }
 }
 return function resolve(poses,stage=0){
   for(let i=0;i<2;i++){
     const f=feet[i]
     measure(i)
     const m=transforms[i].multiplyMatrices(f.root.matrixWorld,f.matrices[20])
     for(let k=0;k<sections.length;k++){
       const [x,y,z]=sections[k],q=shapes[i][k]
       q.p.set(x,y,z).applyMatrix4(m)
     }
   }
   const [a,b]=shapes
   let nx=0,nz=0,maxDepth=0,armA=0,armB=0,total=0
   for(const l of a)for(const r of b){
     const h=l.r+r.r+3,dy=l.p.y-r.p.y
     if(abs(dy)>h)continue
     const x=l.p.x-r.p.x,z=l.p.z-r.p.z
     const d2=x*x+dy*dy+z*z
     if(d2>=h*h)continue
     const depth=h-Math.sqrt(d2)
     const factor=depth*depth/max(1,Math.hypot(x,z))
     maxDepth=max(depth,maxDepth)
     nx+=x*factor;nz+=z*factor
     const strength=depth*depth
     armA+=strength*l.p.distanceTo(feet[0].ankle)
     armB+=strength*r.p.distanceTo(feet[1].ankle)
     total+=strength
   }
   if(!maxDepth)return 0
   if(Math.hypot(nx,nz)<.00001){nx=feet[0].ankle.x-feet[1].ankle.x||-1;nz=feet[0].ankle.z-feet[1].ankle.z}
   const mag=Math.hypot(nx,nz);nx/=mag;nz/=mag
   let distance=0
   for(const l of a)for(const r of b){
     const h=l.r+r.r+3,dy=l.p.y-r.p.y
     if(abs(dy)>h)continue
     const x=l.p.x-r.p.x,z=l.p.z-r.p.z
     const dist2=h*h-dy*dy-(x*nz-z*nx)**2,along=x*nx+z*nz
     if(dist2>0&&along>0)distance=max(distance,Math.sqrt(dist2)-along)
   }
   distance=min(distance*smooth(0,2.5,maxDepth),maxDepth*1.5)
   const wa=smooth(.5,22,poses[0].base||0),wb=smooth(.5,22,poses[1].base||0)
   if(stage===0){
      // Correct the upper segments first. Ankle and toe contacts stay put.
      const la=max(41,armA/total),lb=max(41,armB/total)
      const angle=min(.087,distance*1.028/(la+lb))
      aimKnee(feet[0],angle*la*nx,angle*la*nz,la)
      aimKnee(feet[1],-angle*lb*nx,-angle*lb*nz,lb)
      return resolve(poses,1)
   }
   if(wa+wb===0)return 0
   // Only a free limb can translate to remove any residual overlap.
   distance*=min(1,wa+wb)
   const aMove=distance*wa/(wa+wb),bMove=aMove-distance
   feet[0].shift(nx*aMove,nz*aMove)
   feet[1].shift(nx*bMove,nz*bMove)
   return distance
 }
}
