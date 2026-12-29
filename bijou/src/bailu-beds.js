// Shape each keratin plate and the skin below it in a common tangent
// frame. The input is the unmirrored, already morphed compact last.
// Bounding the field here keeps changes away from the interdigital webs.
import {V,RX,RZ,smooth,mix,TAU} from './math.js'

// Tangent heading, transverse and axial scales, roundness exponent,
// pitch, bank, and displacement in the bind frame (mm).
const beds=[
 [ .128,.962,.94,3.42, -2.8,  .65, .93,.10,-.48],
 [ .195,.944,.92,3.24, -3.4, -1.2, .05,.08,-.32],
 [ .132,1.01,.85,3.13, -4.1, -2.9, .18,.10,-.31],
 [ .092,1.05,.88,2.98, -6.4, -4.9, .25,.12,-.34],
 [-.053,1.16,.95,2.93,-12.8,-10.4, .16,.165,-.40]
]
// The source contains concentric loops of 56 vertices, with the first
// underside loop after the side wall. Bury the hidden base, not the crown.
const ringStart=449,segments=56,underStart=561
function localFrame(geom,j){
 const pos=geom.attributes.position,n=V().fromBufferAttribute(geom.attributes.normal,0).normalize()
 const u=V(1,0,beds[j][0]).projectOnPlane(n).normalize(),v=u.clone().cross(n).normalize()
 const origin=V().fromBufferAttribute(pos,0),p=V()
 let left=Infinity,right=-Infinity,back=Infinity,front=-Infinity
 const samples=[]
 for(let i=0;i<segments;i++){
   p.fromBufferAttribute(pos,ringStart+i).sub(origin)
   const x=p.dot(u),z=p.dot(v)
   left=Math.min(x,left);right=Math.max(x,right)
   back=Math.min(z,back);front=Math.max(z,front)
   samples.push([x,z])
 }
 // Sample the actual outline around its own centre. Reusing it for skin
 // and plate preserves their seating when changing side or toe length.
 const cx=(left+right)*.5,cz=(back+front)*.5,a=(right-left)*.5,b=(front-back)*.5
 origin.addScaledVector(u,cx).addScaledVector(v,cz)
 const edge=samples.map(([x,z])=>{
   x=(x-cx)/a;z=(z-cz)/b
   return [Math.atan2(z,x),Math.hypot(x,z)]
 }).sort((s,t)=>s[0]-t[0])
 // Smooth sampling noise from quantised source vertices only.
 const radius=edge.map((e,k)=>.54*e[1]+.23*(edge[(k+1)%segments][1]+edge[(k+segments-1)%segments][1]))
 for(let k=0;k<segments;k++)edge[k][1]=radius[k]
 edge.push([edge[0][0]+TAU,edge[0][1]])
 const at=angle=>{
   let l=0,r=segments
   if(angle<edge[0][0])angle+=TAU
   while(l+1<r){
     const mid=(l+r)>>1
     if(angle<edge[mid][0])r=mid
     else l=mid
   }
   return mix(edge[l][1],edge[r][1],(angle-edge[l][0])/(edge[r][0]-edge[l][0]))
 }
 return {origin,u,v,n,a,b,at}
}

export function plateBeds(last,masks){
 const {g,nails}=last
 const p=V(),q=V()
 for(let j=0;j<5;j++){
   const nail=nails[j].g
   const {origin,u,v,n,a,b,at}=localFrame(nail,j)
   const [,sx,sz,power,pitch,bank,dx,dy,dz]=beds[j]
   const rotation=RZ(bank).multiply(RX(pitch))
   const depth=Math.max(3.25,a*.8)
   const limit=2.35*Math.max(a,b)
   const warp=(attr,cover)=>{
     const xyz=attr.array
     for(let k=0,i=0;k<xyz.length;k+=3,i++){
       if(cover&&(!cover[i]||Math.abs(xyz[k+2]-origin.z)>limit||Math.abs(xyz[k]-origin.x)>limit))continue
       p.fromArray(xyz,k).sub(origin)
       const h=p.dot(n)
       if(h<=-depth)continue
       const x=p.dot(u),z=p.dot(v),tx=x/a,tz=z/b
       const r=Math.hypot(tx,tz)
       if(r>2.14)continue
       const influence=(cover?cover[i]:1)*smooth(-depth,-depth*.53,h)*(1-smooth(1.14,2.14,r))
       if(!influence)continue
       const radius=at(Math.atan2(tz,tx))
       // Blend into a rounded rectangle, retaining the original bias at
       // the corners and easing the free edge in from the end of the pad.
       const target=r/Math.max(1e-6,Math.pow(Math.pow(Math.abs(tx),power)+Math.pow(Math.abs(tz),power),1/power))
       const ratio=mix(1,target/radius,.79*smooth(.08,.91,r))
       const transverse=ratio*sx*(1+.023*tz)
       const longitudinal=ratio*sz
       const underside=!cover&&i>=underStart?(j===0?.024:.092):0
       const crown=-.115*(1-smooth(.06,1.03,r))
       const rim=cover ? .082*smooth(.86,1.06,r/radius)*(1-smooth(1.09,1.34,r/radius))*(1-smooth(.21,.93,tz)):0
       q.copy(p).addScaledVector(u,x*(transverse-1)).addScaledVector(v,z*(longitudinal-1))
         .addScaledVector(n,crown+rim-underside).applyMatrix4(rotation)
       xyz[k]+=influence*(q.x+dx-p.x)
       xyz[k+1]+=influence*(q.y+dy-p.y)
       xyz[k+2]+=influence*(q.z+dz-p.z)
     }
     attr.needsUpdate=true
   }
   warp(g.attributes.position,masks[j])
   warp(nail.attributes.position)
   nail.computeVertexNormals()
 }
 g.computeVertexNormals()
}
