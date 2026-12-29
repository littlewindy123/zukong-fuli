// Correct the transverse drift of the fitted last in its own forefoot
// frame. A shared field keeps the web continuous at the toe boundaries.
// The ramp is a smoothed positive part, with a linear run over the shafts.
import {smooth,rad,mix} from './math.js'
const ramp=t=>t<=-8?0:t>=8?t:(t+8)*(t+8)/32
function offset(x,z){
 const weight=smooth(-28,-12,x)*(1-.42*smooth(6,29,x))
 return weight*(.185*ramp(z-76.8)-.094*ramp(z-106.2))
}
export function alignBailu(last){
 const shiftMesh=g=>{
   const pos=g.attributes.position,p=pos.array
   for(let k=0;k<p.length;k+=3)if(p[k+2]>68.8)p[k]+=offset(p[k],p[k+2])
   pos.needsUpdate=true
   g.computeVertexNormals()
 }
 shiftMesh(last.g)
 for(const nail of last.nails){
   shiftMesh(nail.g)
   nail.center.fromBufferAttribute(nail.g.attributes.position,0)
 }
 const heading=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)/rad
 for(const q of last.chain){
   for(const p of [q.base,q.ip,q.dip,q.end])if(p)p.x+=offset(p.x,p.z)
   const first=heading(q.base,q.ip),next=heading(q.ip,q.dip||q.end),tip=q.dip?heading(q.dip,q.end):next
   q.rootAxis=first;q.axis=mix(first,next,.66);q.distalAxis=mix(next,tip,.54)
   q.length=q.base.distanceTo(q.end)
 }
}
