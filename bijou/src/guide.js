import {middle,hingePoint} from './phalanges.js'
import * as T from 'three'
import {V,M,group,clamp,rad} from './math.js'

// These are the actual deforming transforms, projected as a technical overlay.
export function guides(env,feet){
   const root=group(env.scene);root.visible=false
   function layer(g,color,n,order,alpha){
      const mat=new T.MeshBasicMaterial({color,depthWrite:false,depthTest:false,transparent:true,opacity:alpha})
      const m=new T.InstancedMesh(g,mat,n)
      m.frustumCulled=false;m.renderOrder=order;m.count=0;root.add(m)
      return m
   }
   const sphere=new T.SphereGeometry(1,14,9),line=new T.CylinderGeometry(1,1,1,7)
   const border=layer(line,0x192c3a,52,21,.92),stick=layer(line,0xf9edc9,52,22,1)
   const rim=layer(sphere,0x16191c,52,23,1),knuckle=layer(sphere,0x8ff8fc,52,24,1)
   const list=[border,stick,rim,knuckle]
   const m=M(),u=V(0,1,0),v=V(),q=new T.Quaternion(),scale=V(),mid=V()
   const segment=(a,b,k)=>{
       v.subVectors(b,a)
       const d=v.length()
       q.setFromUnitVectors(u,v.normalize())
       mid.copy(a).lerp(b,.5)
       for(const l of [border,stick]){
          const t=(l===border?.69:.34)*k
          m.compose(mid,q,scale.set(t,d,t))
          l.setMatrixAt(l.count++,m)
       }
   }
   function pivot(p,k){
     for(const l of [rim,knuckle]){
       const s=(l===rim?1.69:1.1)*k
       m.makeScale(s,s,s).setPosition(p)
       l.setMatrixAt(l.count++,m)
     }
   }
   function update(span){
      if(!root.visible)return
      for(const l of list)l.count=0
      const size=clamp(span/480,.62,1.66)
      for(const f of feet){
         const {root:g,last,matrices:bind,ankle:a}=f
         const joint=(p,j)=>p.clone().applyMatrix4(bind[j]).applyMatrix4(g.matrixWorld)
         const shin=joint(V(5.4,388,-73.),20)
         segment(shin,a,size);pivot(a,1.4*size)
         const c=joint(V(5.5,24,10.3),1)
         segment(a,c,size);pivot(c,1.24*size)
         for(let i=0;i<5;i++){
            const j=3+i*2,p=joint(last.joints[j],j),r=joint(last.joints[j+1],i?middle(i):j+1)
            const n=last.nails[i].center.clone()
            n.y-=i?4.5:6.2;n.z+=i?3.7:8
            const t=joint(last.chain?.[i].end||n,j+1)
            segment(c,p,size);segment(p,r,size)
            if(i){
               const v=joint(last.chain?.[i].dip||hingePoint(i,last.joints[j+1],last.nails[i].center),middle(i))
               segment(r,v,size);segment(v,t,size);pivot(v,size*.89)
            }else segment(r,t,size)
            pivot(p,size*1.18);pivot(r,size);pivot(t,size*.79)
         }
      }
      for(const l of list)l.instanceMatrix.needsUpdate=true
   }
   return {root,update}
}
