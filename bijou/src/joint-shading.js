// Surface differential of linear blend skinning in rest millimetres.
// The rotations alone move highlights as if the skin between two joints
// were rigid. The missing term is the derivative of the binding weights.
// Compute three independent gradients once when the last changes. The
// fourth weight is the complement, so the gradients sum to zero.
import {BufferAttribute} from 'three'
import {clamp} from './math.js'

const fields=['weightDy','weightDz','weightDw']
export function initGradient(g){
 const n=g.attributes.position.count
 for(const name of fields)g.setAttribute(name,new BufferAttribute(new Int16Array(3*n),3,true))
}

export function jointGradient(g,enabled){
 const {position,ids,ratio}=g.attributes
 const p=position.array,B=ids.array,W=ratio.array,t=g.index.array
 const target=fields.map(name=>g.attributes[name])
 for(const attr of target){attr.array.fill(0);attr.needsUpdate=true}
 if(!enabled)return
 const area=new Float32Array(position.count)
 const grad=new Float32Array(9*position.count)
 // Slot order can differ at the other end of an edge. Match the bones
 // by identity, including the transition into the interdigital web.
 const weight=(k,h)=>B[k]===h?W[k]:B[k+1]===h?W[k+1]:B[k+2]===h?W[k+2]:B[k+3]===h?W[k+3]:0
 for(let i=0;i<t.length;i+=3){
    const ia=3*t[i],ib=3*t[i+1],ic=3*t[i+2]
    if(p[ia+2]<35||p[ia+1]>47)continue
    const ax=p[ib]-p[ia],ay=p[ib+1]-p[ia+1],az=p[ib+2]-p[ia+2]
    const bx=p[ic]-p[ia],by=p[ic+1]-p[ia+1],bz=p[ic+2]-p[ia+2]
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx
    const a=Math.sqrt(nx*nx+ny*ny+nz*nz)
    if(a<1e-8)continue
    // Barycentric derivative multiplied by twice the triangle area.
    const r=1/(a*255)
    const ux=(by*nz-bz*ny)*r,uy=(bz*nx-bx*nz)*r,uz=(bx*ny-by*nx)*r
    const vx=(ny*az-nz*ay)*r,vy=(nz*ax-nx*az)*r,vz=(nx*ay-ny*ax)*r
    const A=t[i]*4,C=t[i+1]*4,D=t[i+2]*4
    for(let j=i;j<i+3;j++){
       const n=t[j],k=4*n
       if(!W[k+1])continue
       area[n]+=a
       for(let slot=1;slot<4;slot++){
          if(!W[k+slot])continue
          const bone=B[k+slot],u=weight(A,bone)
          const b=weight(C,bone)-u,c=weight(D,bone)-u,q=9*n+(slot-1)*3
          grad[q]+=b*ux+c*vx
          grad[q+1]+=b*uy+c*vy
          grad[q+2]+=b*uz+c*vz
       }
    }
 }
 for(let n=0;n<area.length;n++)if(area[n]){
    const k=32767/area[n]
    for(let slot=0;slot<3;slot++){
       const dst=target[slot].array
       for(let d=0;d<3;d++)dst[3*n+d]=Math.round(clamp(k*grad[9*n+slot*3+d],-32767,32767))
    }
 }
}
