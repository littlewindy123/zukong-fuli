import * as T from 'three'
import {V,M,clamp,smooth,cos,sin,PI,TAU,max,min,sqrt,mesh,uni} from './math.js'

// A knit toe box cannot descend into five individual gaps. Measure a posed
// transverse support function in the moving forefoot frame, then remove
// concavities along each strand before weaving the closed toe.
const K=52,N=88,L=88,cosT=Array.from({length:K},(_,i)=>cos(i*TAU/K)),sinT=Array.from({length:K},(_,i)=>sin(i*TAU/K))
const cx=Array.from({length:N},(_,j)=>cos(j*TAU/N)),sy=Array.from({length:N},(_,j)=>sin(j*TAU/N))
const co=Float32Array.from({length:K*N},(_,i)=>{
 const d=i%K,j=Math.floor(i/K)
 return 1/Math.max(.0001,cx[j]*cosT[d]+sy[j]*sinT[d])
})
const arcStarts=Int16Array.from({length:N},(_,i)=>Math.floor(i*K/N-K*.25)+1+K)
const gradient=`
vec3 dye(float code){
 if(code>3.5)return vec3(.931,.938,1.);
 if(code<1.5)return vec3(.907,.857,.823);
 return code<2.5?vec3(.128,.112,.133):vec3(.023,.018,.024);
}
float lacework(vec3 p){
 float w=length(fwidth(p));float aa=1.-smoothstep(.093,.49,w*.83);
 float a=(p.x+.38*p.y)*11.5,b=p.z*10.45+.56*p.x-9.8*p.y;
 float row=sin(b+sin(a)*1.2)*.48+cos(a+.9*sin(b))*.47;
 float wool=fract(sin(dot(floor(p*2.51),vec3(44.71,8.73,39.23)))*191.31)-.5;
 return row*aa+.43*wool*(.44+.56*aa);
}
`
export const knit=gradient
export function stockings(root,last,matrices,uniforms){
 const {g,nails}=last
 const P=g.attributes.position.array,W=g.attributes.ratio.array,B=g.attributes.ids.array
 const probes=[]
 for(let k=0;k<P.length/3;k++){
    const z=P[k*3+2]
    if(z>17&&((z<62&&k%2===0)||k%9===0||P[k*3+1]<.3&&k%3===0))probes.push(k)
 }
 const count=probes.length+5*126
 const pts=new Float32Array(count*3)
 let num=0
 const az=Array.from({length:L},(_,i)=>1-(1-i/(L-1))**1.43)
 let hull=new Float32Array(K*L),stack=new Uint16Array(L)
 const geometry=new T.BufferGeometry(),points=new Float32Array((N*L+1)*3)
 let indices=[]
 for(let r=1;r<L;r++){
   for(let i=0;i<N;i++){
     const j=(i+1)%N,a=r*N,b=a-N
     indices.push(b+i,b+j,a+i,a+i,b+j,a+j)
   }
 }
 for(let i=0;i<N;i++)indices.push(L*N,(L-1)*N+i,(L-1)*N+(i+1)%N)
 geometry.setAttribute('position',new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage))
 geometry.setAttribute('yarn',new T.BufferAttribute(points.slice(),3).setUsage(T.DynamicDrawUsage))
 const normals=new Float32Array(points.length)
 geometry.setAttribute('normal',new T.BufferAttribute(normals,3).setUsage(T.DynamicDrawUsage))
 geometry.setIndex(indices)
 const material=new T.MeshStandardMaterial({color:0xffffff,roughness:.589,transparent:true,depthWrite:false})
 material.customProgramCacheKey=()=>'knit'
 material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,uniforms)
   s.vertexShader='attribute vec3 yarn;varying vec3 vYarn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvYarn=yarn;')
   s.fragmentShader=gradient+'uniform float textile,footwear,density;varying vec3 vYarn;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     float omega=lacework(vYarn);
     float fall=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),.83);
     float line=abs(vYarn.y-6.3-.042*vYarn.x+1.22*sin(vYarn.x*.081+.55));
     float yarn=sin(5.45*vYarn.x+.324*vYarn.z);
     float reach=smoothstep(59.,86.,vYarn.z-.32*vYarn.x);
     float seam=(exp(-line*line*1.22)+.38*exp(-pow(abs(line-1.13)*2.7,2.)))*reach;
     seam*=(.92+.08*yarn)*mix(.23,.105,step(3.5,textile));
     float opaque=step(3.5,textile);
     float a=smoothstep(36.,mix(72.,64.,opaque),vYarn.z-.229*vYarn.x);
     // Ease the visible outer layer out from under the leather bridge.
     if(footwear>.5)a*=smoothstep(69.,80.,vYarn.z-.29*vYarn.x-.31*vYarn.y);
     if(a<.025)discard;
     vec3 thread=dye(textile);
     float cloud=.85+.14*omega+.16*fall;
     outgoingLight=totalDiffuse*thread*cloud+totalSpecular*.21+thread*seam*.62;
     outgoingLight+=vec3(.09,.084,.08)*seam;
     outgoingLight+=vec3(.099,.081,.085)*fall*(.71+.25*omega);
     outgoingLight=clamp(outgoingLight,vec3(0.),vec3(5.));
     float stretch=textile<1.5?(1.-smoothstep(4.,21.,vYarn.y)):0.;
     outgoingLight+=thread*vec3(.195,.158,.147)*stretch;
     if(opaque>.5){
       vec3 light=max(totalDiffuse,vec3(.43,.466,.498));
       outgoingLight=thread*(.219+light*.787)*(.962+.103*omega+.122*fall)+totalSpecular*.24+seam*.19;
     }
     diffuseColor.a=a*mix(clamp(.487-.139*stretch+.149*omega+.218*fall+.139*seam+(density-.56)*.641,.109,.91),clamp(.89+.161*density,.89,.999),opaque);
     #include <opaque_fragment>`)
 }
 const sock=mesh(root,geometry,material,0,0,0,false)
 sock.visible=false;sock.frustumCulled=false;sock.renderOrder=2
 // Keep the transparent layer's coverage in the off-screen colour buffer.
 // The focus pass can use it to avoid defocusing silk over distant scenery.
 // Preserve skin depth under the veil, including at the soft upper seam.
 material.blendSrc=T.SrcAlphaFactor;material.blendDst=T.OneMinusSrcAlphaFactor
 material.blendSrcAlpha=T.ZeroFactor;material.blendDstAlpha=T.OneMinusSrcAlphaFactor
 const inv=matrices.map(M)
 const snapshot=matrices.map(M)
 let version=-1,lastWear=-1
 function setNormals(m){
   // The yarn is a regular lattice. Its two finite differences give the
   // actual normal across the wrap, avoiding a full indexed mesh traversal.
   for(let row=0;row<L;row++)for(let j=0;j<N;j++){
      const i=3*(row*N+j)
      const left=j===0?i+3*(N-1):i-3,right=j===N-1?i-3*(N-1):i+3
      const before=row?i-3*N:i,after=row===L-1?N*L*3:i+N*3
      const ax=points[right]-points[left],ay=points[right+1]-points[left+1],az=points[right+2]-points[left+2]
      const bx=points[after]-points[before],by=points[after+1]-points[before+1],bz=points[after+2]-points[before+2]
      const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx
      const r=1/Math.sqrt(Math.max(.0000001,x*x+y*y+z*z))
      normals[i]=x*r;normals[i+1]=y*r;normals[i+2]=z*r
   }
   normals[N*L*3]=m[8];normals[N*L*3+1]=m[9];normals[N*L*3+2]=m[10]
   geometry.attributes.normal.needsUpdate=true
 }
 function update(code){
   sock.visible=code>0&&uniforms.footwear.value<2.5
   material.depthWrite=code>3
   material.blending=code===1?T.CustomBlending:T.NormalBlending
   if(!sock.visible)return
   if(lastWear===uniforms.footwear.value&&version===last.version&&snapshot.every((p,i)=>p.equals(matrices[i])))return
   version=last.version;lastWear=uniforms.footwear.value;snapshot.forEach((p,i)=>p.copy(matrices[i]))
   const free=M().copy(matrices[1]).invert()
   for(let j=0;j<matrices.length;j++)inv[j].multiplyMatrices(free,matrices[j])
   let end=0;num=0
   for(let v=0;v<probes.length;v++){
      const j=probes[v],x=P[j*3],y=P[j*3+1],z=P[j*3+2]
      let X=0,Y=0,Z=0
      for(let k=j*4;k<j*4+4;k++){
        if(!W[k])break
        const m=inv[B[k]].elements,w=W[k]/255
        X+=(m[0]*x+m[4]*y+m[8]*z+m[12])*w
        Y+=(m[1]*x+m[5]*y+m[9]*z+m[13])*w
        Z+=(m[2]*x+m[6]*y+m[10]*z+m[14])*w
      }
      const pad=g.attributes.recoil.array[j*4+3]
      if(!lastWear&&pad){
        const line=matrices[1].elements
        const height=line[1]*X+line[5]*Y+line[9]*Z+line[13]
        const lift=pad*.025*smooth(.18,13.4,height)
        for(let k=j*4;k<j*4+4;k++){
          if(!W[k])break
          const m=inv[B[k]].elements,q=lift*W[k]/255
          X-=m[4]*q; Y-=m[5]*q; Z-=m[6]*q
        }
      }
      if(Z<21)continue
      pts[num++]=X;pts[num++]=Y;pts[num++]=Z;end=max(end,Z)
   }
   for(const {g,j} of nails){
     const a=g.attributes.position.array,m=inv[j].elements
     for(let k=0;k<654;k+=6){
       const x=a[3*k],y=a[3*k+1],z=a[3*k+2]
       pts[num++]=m[0]*x+m[4]*y+m[8]*z+m[12]
       pts[num++]=m[1]*x+m[5]*y+m[9]*z+m[13]
       const Z=m[2]*x+m[6]*y+m[10]*z+m[14]
       pts[num++]=Z;end=max(end,Z)
     }
   }
   const start=22
   hull.fill(-999)
   for(let k=0;k<num;k+=3){
      const x=pts[k],y=pts[k+1],z=pts[k+2]
      const row=Math.round((1-Math.pow(clamp((end-z)/(end-start)),1/1.43))*(L-1))*K
      for(let j=0;j<K;j++){
         const h=x*cosT[j]+y*sinT[j]
         if(h>hull[row+j])hull[row+j]=h
      }
   }
   // A taut silk membrane skips hollows between toes, including during a fan.
   for(let j=0;j<K;j++){
      let n=0
      for(let r=0;r<L;r++){
         if(hull[r*K+j]<-990)hull[r*K+j]=r===0?hull[K+j]:hull[(r-1)*K+j]
         while(n>1){
            const a=stack[n-2],b=stack[n-1]
            if((hull[b*K+j]-hull[a*K+j])*(az[r]-az[b])>(hull[r*K+j]-hull[b*K+j])*(az[b]-az[a]))break
            n--
         }
         stack[n++]=r
      }
      for(let k=1;k<n;k++){
        const a=stack[k-1],b=stack[k]
        for(let l=a+1;l<b;l++)hull[l*K+j]=hull[a*K+j]+(hull[b*K+j]-hull[a*K+j])*(az[l]-az[a])/(az[b]-az[a])
      }
   }
   const rpx=geometry.attributes.yarn.array
   let q=0,mx,my,mz
   for(let r=0;r<L;r++){
      const base=r*K
      mx=.5*(hull[base]-hull[base+K/2])
      my=.5*(hull[base+K/4]-hull[base+K*3/4])
      mz=start+(end-start)*az[r]+1.18*az[r]**5
      for(let j=0;j<K;j++)hull[base+j]+=.67-mx*cosT[j]-my*sinT[j]
      for(let i=0;i<N;i++){
         let span=150
         // Only support planes facing this ray can clip it.
         const arc=arcStarts[i],offset=i*K
         for(let l=arc,stop=arc+K/2;l<stop;l++){
            const j=l%K
            span=min(span,hull[base+j]*co[offset+j])
         }
         rpx[q++]=mx+cx[i]*span;rpx[q++]=my+sy[i]*span;rpx[q++]=mz
      }
   }
   rpx.set([mx,my,mz+.16],q)
   const m=matrices[1].elements
   for(let k=0;k<rpx.length;k+=3){
      const x=rpx[k],y=rpx[k+1],z=rpx[k+2]
      points[k]=m[0]*x+m[4]*y+m[8]*z+m[12]
      points[k+1]=max(.044,m[1]*x+m[5]*y+m[9]*z+m[13])
      points[k+2]=m[2]*x+m[6]*y+m[10]*z+m[14]
   }
   geometry.attributes.position.needsUpdate=geometry.attributes.yarn.needsUpdate=true
   setNormals(m)
 }
 return {sock,update}
}
