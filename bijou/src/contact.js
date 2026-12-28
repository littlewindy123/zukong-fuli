import * as T from 'three'
import {V,M,clamp,smooth,min,max,sqrt,exp} from './math.js'

// A narrow phase sampled from each moving surface, including individual nails.
// Keep one sample per small voxel so more subdivision doesn't add collision cost.
function surface(foot){
 const {last,root,matrices,silk}=foot,g=last.g
 const P=g.attributes.position.array,B=g.attributes.ids.array,W=g.attributes.ratio.array
 const bins=new Set(),samples=[],plates=[]
 function accept(x,y,z,resolution){
    const key=((Math.floor(x/resolution)+120)*300+Math.floor(z/resolution)+120)*401+Math.floor(y/resolution)
    if(bins.has(key))return false
    bins.add(key);return true
 }
 for(let k=0;k<P.length;k+=3){
   if(P[k+1]>326)continue
   if(accept(P[k],P[k+1],P[k+2],P[k+1]>130?4.82:2.57))samples.push(k/3)
 }
 bins.clear()
 for(const nail of last.nails){
   const p=nail.g.attributes.position.array
   for(let k=0;k<3*674;k+=3)if(accept(p[k],p[k+1],p[k+2],2.41))plates.push([p,k,nail.j])
 }
 const G=silk.sock.geometry.attributes.position.array
 const length=(samples.length+plates.length)*3+G.length
 let count=0,field=new Float32Array(length),old=new Float32Array(length),prior=-1,over=false
 const frames=matrices.map(M),world=frames.map(v=>v.elements)
 const far=V(),near=V()
 const add=(x,y,z)=>{
    field[count++]=x;field[count++]=y;field[count++]=z
    if(x>far.x)far.x=x;if(x<near.x)near.x=x
    if(y>far.y)far.y=y;if(y<near.y)near.y=y
    if(z>far.z)far.z=z;if(z<near.z)near.z=z
 }
 function refresh(reset=false){
    const t=old;old=field;field=t
    near.set(1e4,1e4,1e4);far.set(-1e4,-1e4,-1e4)
    frames.forEach((m,i)=>m.multiplyMatrices(root.matrixWorld,matrices[i]))
    count=0
    for(let n=0;n<samples.length;n++){
       const j=samples[n],k=j*3,x=P[k],y=P[k+1],z=P[k+2]
       let a=0,b=0,c=0
       for(let l=4*j;l<4*j+4;l++){
          if(!W[l])continue
          const m=world[B[l]],w=W[l]/255
          a+=(m[0]*x+m[4]*y+m[8]*z+m[12])*w
          b+=(m[1]*x+m[5]*y+m[9]*z+m[13])*w
          c+=(m[2]*x+m[6]*y+m[10]*z+m[14])*w
       }
       add(a,max(.023,b),c)
    }
    for(let j=0;j<plates.length;j++){
       const [p,k,q]=plates[j],m=world[q],x=p[k],y=p[k+1],z=p[k+2]
       add(m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14])
    }
    if(silk.sock.visible){
       const m=root.matrixWorld.elements
       for(let k=0;k<G.length;k+=9){
         const x=G[k],y=G[k+1],z=G[k+2]
         add(m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14])
       }
    }
    if(reset||prior!==last.version||over!==silk.sock.visible)old.set(field)
    prior=last.version;over=silk.sock.visible
 }
 const hit={n:V(),v:V(),depth:0,point:V()}
 function contact(pos,r,dt){
   const {x,y,z}=pos,extra=r+.54
   if(x<near.x-extra||x>far.x+extra||y>far.y+extra||y<near.y-extra||z<near.z-extra||z>far.z+extra)return null
   let best=extra*extra,idx=-1
   for(let i=0;i<count;i+=3){
     const dx=x-field[i];if(dx*dx>=best)continue
     const dz=z-field[i+2],ds=dx*dx+dz*dz;if(ds>=best)continue
     const dy=y-field[i+1],d=ds+dy*dy
     if(d<best){best=d;idx=i}
   }
   if(idx===-1)return null
   // Fit a small contact patch. A single closest vertex would rattle while rolling.
   let ax=0,ay=0,az=0,bx=0,by=0,bz=0,sw=0
   const over=best+46
   for(let i=0;i<count;i+=3){
     const dx=x-field[i];if(dx*dx>=over)continue
     const dz=z-field[i+2],ds=dx*dx+dz*dz;if(ds>=over)continue
     const dy=y-field[i+1],d=ds+dy*dy
     if(d>over)continue
     const w=(over-d)*(over-d)
     ax+=dx*w;ay+=dy*w;az+=dz*w
     bx+=(field[i]-old[i])*w;by+=(field[i+1]-old[i+1])*w;bz+=(field[i+2]-old[i+2])*w;sw+=w
   }
   hit.n.set(ax,ay,az).normalize()
   if(hit.n.lengthSq()<.5)hit.n.set(0,1,0)
   hit.v.set(bx,by,bz).divideScalar(sw*max(.004,dt)).clampLength(0,926)
   hit.point.set(field[idx],field[idx+1],field[idx+2])
   hit.depth=r+.097-sqrt(best)
   return hit.depth>0?hit:null
 }
 function roof(x,z,r){
    let best=0
    for(let i=0;i<count;i+=3){
       const dx=field[i]-x,dz=field[i+2]-z
       const v=r*r-dx*dx-dz*dz
       if(v>0)best=max(best,field[i+1]+sqrt(v))
    }
    return best
 }
 // Intersect a narrow beam with a local patch of the deformed point cloud.
 // A second, weighted pass follows the exact pointer rather than snapping
 // between neighbouring sample locations.
 function trace(ray){
    const o=ray.origin,r=ray.direction
    let s=Infinity
    for(let i=0;i<count;i+=3){
      const x=field[i]-o.x,y=field[i+1]-o.y,z=field[i+2]-o.z
      const u=x*r.x+y*r.y+z*r.z
      if(u<0||u>s)continue
      if(x*x+y*y+z*z-u*u<20.76)s=u
    }
    if(!Number.isFinite(s))return s
    let sum=0,amount=0
    for(let i=0;i<count;i+=3){
      const x=field[i]-o.x,y=field[i+1]-o.y,z=field[i+2]-o.z
      const u=x*r.x+y*r.y+z*r.z
      if(u>s+12||u<s-6)continue
      const d=x*x+y*y+z*z-u*u
      if(d>36)continue
      const w=Math.exp(-d/9.44)
      sum+=u*w;amount+=w
    }
    return amount?sum/amount:s
 }
 return {refresh,contact,roof,trace,get count(){return count/3}}
}
export function contacts(feet){
 let clouds=null,first=true
 function update(){
   if(!clouds)clouds=feet.map(surface)
   for(const c of clouds)c.refresh(first)
   first=false
    return clouds
 }
 const rv=V(),tangent=V(),separate=V(),floor=V(0,1,0)
 function impact(ball,n,v,loss,depth){
   ball.pos.addScaledVector(n,max(0,depth))
   const {vel}=ball
   rv.copy(vel)
   if(v)rv.sub(v)
   const speed=rv.dot(n)
   if(speed>=0)return 0
   const k=speed< -47?loss:0
   // Remove tangential energy gradually while keeping the rolling direction.
   tangent.copy(rv).addScaledVector(n,-speed)
   vel.addScaledVector(n,-speed*(1+k)).addScaledVector(tangent,-min(.28,.0027*abs(speed)))
   return -speed
 }
 const abs=Math.abs
 function advance(ball,step,dt,signal=()=>{},gravity=3610,enclosed=true){
   const {pos,vel,r,bounce}=ball
   vel.y-=gravity*step
   if(ball.goal){
      rv.copy(ball.goal).sub(pos).multiplyScalar(47).clampLength(0,1030)
      vel.lerp(rv,1-exp(-69*step));vel.y+=gravity*step
   }
   vel.clampLength(0,1590);pos.addScaledVector(vel,step)
   for(let i=0;i<2;i++){
      const c=clouds[i].contact(pos,r,dt)
      if(!c)continue
      const strength=impact(ball,c.n,c.v,.59*bounce,c.depth)
      if(signal(ball,i,strength,c))return
   }
   if(pos.y<r){
      const strength=impact(ball,floor,null,bounce,r-pos.y)
      if(signal(ball,-1,strength,null))return
      if(Math.abs(vel.y)<4.2){
         vel.y=0
         const damping=exp(-1.43*step)
         vel.x*=damping;vel.z*=damping
      }
   }
   if(!enclosed)return
   // Low padded rails keep the free-play marbles within reach.
   for(const axis of ['x','z']){
      const d=axis==='x'?218:186,mid=axis==='x'?-4:28
      const c=pos[axis],s=clamp(c,mid-d+r,mid+d-r)
      if(c!==s){
         pos[axis]=s
         if((c-s)*vel[axis]>0)vel[axis]*=-.52
      }
   }
 }
 function pairs(list){
   for(let i=0;i<list.length;i++)for(let j=0;j<i;j++){
      const a=list[i],b=list[j]
      separate.subVectors(a.pos,b.pos)
      const d=separate.length(),over=a.r+b.r-d
      if(over<=0)continue
      if(d<.0001)separate.set(1,0,0);else separate.divideScalar(d)
      const w=b.mass/(a.mass+b.mass)
      a.pos.addScaledVector(separate,w*over)
      b.pos.addScaledVector(separate,(w-1)*over)
      const x=rv.subVectors(a.vel,b.vel).dot(separate)
      if(x<0){
         const k=(1+min(a.bounce,b.bounce))*x
         a.vel.addScaledVector(separate,-k*w);b.vel.addScaledVector(separate,k*(1-w))
      }
   }
 }
 return {update,advance,pairs,reset(){first=true},get fields(){return clouds}}
}
