import * as T from 'three'
import {charms} from './charms.js'
import {ankleWeights} from './ankle.js'
import {V,M,mix,clamp,cos,sin,max,TAU,group,std,smooth} from './math.js'
export function anklet(root,last,side,env){
 const linkMetal=std(0xffdeb6,.186,.62,{emissive:0xfee2b5,emissiveIntensity:.319,envMapIntensity:2.1})
 const pearl=std(0xffedda,.212,.17)
 pearl.customProgramCacheKey=()=>'lustre'
 pearl.onBeforeCompile=s=>{
   Object.assign(s.uniforms,env.settings)
   s.fragmentShader='uniform float jewel;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 view=normalize(vViewPosition);
     float rim=1.-max(dot(view,normal),0.);
     vec3 R=reflect(-view,normal);
     float softbox=exp(-pow(length((R.xy-vec2(-.41,.57))*vec2(3.44,3.1)),2.));
     float core=exp(-pow(length((R.xy-vec2(.41,.51))*vec2(6.3,5.5)),2.));
     vec3 pearl=.631*outgoingLight+vec3(.411,.364,.365)+rim*vec3(.44,.435,.52);
     pearl+=vec3(.024,.027,.033)*cos(14.*rim+vec3(3.3,1.6,-1.));
     if(jewel>1.5&&jewel<3.5)pearl=vec3(.056,.043,.048)+outgoingLight*.109+vec3(.21,.16,.181)*rim;
     outgoingLight=pearl+vec3(1.,.99,.979)*(softbox*2.467+core*3.18+max(-.4-R.y,0.)*.921);
     #include <opaque_fragment>`)
 }
 const container=group(root)
 function batch(geometry,material,limit){
   const g=new T.InstancedMesh(geometry,material,limit);g.castShadow=true;g.receiveShadow=true
   g.frustumCulled=false;g.count=0;container.add(g);return g
 }
 const balls=batch(new T.SphereGeometry(1,26,18),pearl,24)
 const gold=batch(new T.SphereGeometry(1,12,8),linkMetal,100)
 const links=batch(new T.TorusGeometry(1,.284,7,14),linkMetal,158)
 const crystal=batch(new T.OctahedronGeometry(1,0),std(0xf3cd8a,.14,.77,{flatShading:true}),8)
 const batches=[balls,gold,links,crystal]
 let extras=null
 const {slices}=last
 function fit(phi){
   const h=111.7-9.1*cos(phi-.19)+3.15*sin(phi*2)+side*1.32
   const near=clamp((h-90)/3,0,slices.length-1.01)
   const v=clamp((phi/TAU%1+1)%1*64,0,63.999)
   const tick=Math.floor(v)
   const point=(j)=>{
     const [,x,z,r]=slices[j]
     const a=mix(r[tick],r[(tick+1)%64],v-tick)+4.72
     return V(x+a*sin(phi),h,z+a*cos(phi))
   }
   return point(Math.floor(near)).lerp(point(Math.ceil(near)),near%1)
 }
 // Arc-length parameterisation keeps pearl spacing stable over the oval ankle.
 const path=new T.CatmullRomCurve3(Array.from({length:96},(_,j)=>fit(TAU*j/96)),true)
 path.arcLengthDivisions=360
 const count=15,steps=count*7
 const dots=Array.from({length:steps},(_,j)=>path.getPointAt((j/steps+.019)%1))
 let clasp=0
 for(let j=0;j<steps;j+=7)if(dots[j].x-.076*dots[j].z<dots[clasp].x-.076*dots[clasp].z)clasp=j
 // Refit once per sculpt. Keep enough room for the largest bead on the
 // actual ankle, including presets whose contours differ from the sliders.
 const fitted=dots.map(p=>p.clone()),sidePoints=[]
 const clearance=new Float32Array(steps)
 let version=-1
 function refit(){
   if(version===last.version)return
   version=last.version
   const P=last.g.attributes.position.array,band=[],edge=new Map()
   for(let k=0;k<P.length;k+=3){
     const y=P[k+1],z=P[k+2]
     if(y>91&&y<133)band.push(k)
     if(y<25||y>151||z>-13||P[k]>1)continue
     const key=Math.floor(y/4)*100+Math.floor(z/5),other=edge.get(key)
     if(other===undefined||P[other]>P[k])edge.set(key,k)
   }
   sidePoints.length=0
   for(const k of edge.values()){
     const p=V().fromArray(P,k)
     sidePoints.push({p,f:ankleWeights(p.y,p.z)[0]})
   }
   for(let j=0;j<steps;j++){
     const p=dots[j],dx=p.x-9.15,dz=p.z+70.4,r=Math.hypot(dx,dz)
     const nx=dx/r,nz=dz/r
     let margin=-3
     for(const k of band){
       const y=P[k+1]-p.y
       if(Math.abs(y)>5.55)continue
       const x=P[k]-p.x,z=P[k+2]-p.z,across=x*nz-z*nx
       const d=5.55**2-y*y-across*across
       if(d>0)margin=max(margin,x*nx+z*nz+Math.sqrt(d))
     }
     clearance[j]=margin
   }
   for(let j=0;j<steps;j++){
     const p=dots[j],dx=p.x-9.15,dz=p.z+70.4
     const eased=(clearance[(j+steps-1)%steps]+2*clearance[j]+clearance[(j+1)%steps])*.25
     const r=max(clearance[j],eased)/Math.hypot(dx,dz)
     fitted[j].set(p.x+r*dx,p.y,p.z+r*dz)
   }
 }
 const work=V(),point=V()
 function anklePoint(p,f,matrices,result){
   const a=Math.floor(f)
   result.copy(p).applyMatrix4(matrices[13+a])
   if(f>a)result.lerp(work.copy(p).applyMatrix4(matrices[14+a]),f-a)
   return result
 }
 // The hanging chain may touch the projecting ankle bone. Bound the
 // outward angle from the deformed side, while retaining tangential swing.
 function limitSwing(matrices,clasp,style){
   let slope=0
   for(const {p,f} of sidePoints){
     anklePoint(p,f,matrices,point)
     const h=clasp.y-point.y,z=point.z-clasp.z
     if(h<1||h>74||Math.abs(z)>48)continue
     const reach=style>3?10:4.8
     const radius=1.85+(reach-1.85)*smooth(21,37,h)
     const lateral=clasp.x-point.x+.077*z+radius
     const weight=smooth(0,10,h)*(1.-smooth(56,74,h))*(1.-smooth(23,48,Math.abs(z)))
     slope=max(slope,lateral*weight/max(8,h))
   }
   return max(5.1,43*slope/Math.hypot(1,slope))
 }
 const up=V(0,1,0),dest=V(),link=M(),origin=M()
 const size=V()
 const stamp=(batch,center,x,y=x,z=x,basis=null)=>{
   if(basis)origin.copy(basis);else origin.identity()
   origin.scale(size.set(x,y,z));origin.setPosition(center)
   batch.setMatrixAt(batch.count++,origin)
 }
 function ring(point,Tan,across,idx,k){
   const normal=new T.Vector3().crossVectors(Tan,across).normalize()
   const width=normal.clone().cross(Tan).normalize()
   width.multiplyScalar(.71).addScaledVector(normal,idx%2?.704:-.704).normalize()
   normal.crossVectors(Tan,width).normalize()
   link.makeBasis(Tan,width,normal)
   stamp(links,point,k,.879,.91,link)
 }
 const old=V(),speed=V(),swing=V(),velocity=V(),target=V(),end=V()
 let initialized=false
 const start=V(),pull=V()
 const pts=dots.map(()=>V()),grips=[]
 let held=false
 function update(matrices,t,dt,s){
   const style=env.settings.jewel.value
   grips.length=0
   container.visible=style>0
   if(!container.visible){initialized=false;return}
   if(style>3&&!extras){
     extras=charms(batch,linkMetal,gold,balls,links,stamp)
     batches.push(...extras.batches)
   }
   extras?.select(style)
   for(const b of batches)b.count=0
   refit()
   for(let j=0;j<steps;j++){
     const v=fitted[j]
     anklePoint(v,ankleWeights(v.y,v.z)[0],matrices,pts[j])
   }
   for(let j=0;j<pts.length;j++){
     let q=j%7
     const a=pts[(j+steps-1)%steps],b=pts[j],c=pts[(j+1)%steps]
     const tangent=dest.subVectors(c,a).normalize()
     if(q===0){
        if(style>3)extras.bead(b,j/7,j===clasp)
        else stamp(balls,b,j===clasp?4.39:3.57+.47*cos(.8976*j+j*.212))
        for(const sign of [-1,1])stamp(gold,b.clone().addScaledVector(tangent,sign*3.52),.73)
     }else if(q>1&&q<6)ring(b,tangent,up,j,.348*a.distanceTo(c))
     else stamp(gold,b,.94)
   }
   // The last 43mm hang in world gravity. The links follow the sloped ankle.
   root.updateMatrixWorld(true)
   start.copy(pts[clasp]).applyMatrix4(root.matrixWorld)
   dt=clamp(dt,.001,.041)
   if(!initialized){old.copy(start);speed.set(0,0,0);velocity.set(0,0,0);swing.set(0,0,0);initialized=true}
   const v=start.clone().sub(old).divideScalar(dt)
   const delta=v.clone().sub(speed)
   if(delta.length()>330)delta.setLength(330)
   velocity.addScaledVector(delta,-.59).addScaledVector(swing,-230*dt)
   velocity.y=0;velocity.multiplyScalar(Math.exp(-6.5*dt))
   swing.addScaledVector(velocity,dt);swing.clampLength(0,25)
   old.copy(start);speed.copy(v)
   const outward=V(-1,0,.077).transformDirection(root.matrixWorld)
   const g=V(0,-1,0)
   target.copy(swing).addScaledVector(outward,7.37+sin(t*2.98)*.45)
   target.y=0
   if(held){
      target.copy(pull);target.y=0
      target.addScaledVector(outward,max(0,4-target.dot(outward)))
      target.clampLength(0,42.7)
      swing.copy(target).addScaledVector(outward,-7.37)
      velocity.set(0,0,0)
   }
   const out=target.dot(outward),limit=limitSwing(matrices,pts[clasp],style)
   if(out<limit){
     target.addScaledVector(outward,-out)
     target.clampLength(0,Math.sqrt(max(0,42.9**2-limit*limit)))
     target.addScaledVector(outward,limit)
   }
   target.addScaledVector(g,Math.sqrt(max(4,43*43-target.lengthSq()))).normalize()
   root.worldToLocal(end.copy(start).addScaledVector(target,43))
   const tangent=end.clone().sub(pts[clasp]).normalize()
   for(let j=1;j<18;j++){
     const a=pts[clasp].clone().lerp(end,j/18)
     ring(a,tangent,V(.86,0,.36),j,1.53)
   }
   stamp(gold,end.clone().addScaledVector(tangent,-3.1),1.38,1.5,1.38)
   if(style>3)extras.pendant(end,tangent,grips)
   else{
      stamp(balls,end,3.51,4.17,3.51)
      stamp(gold,end.clone().addScaledVector(tangent,4.01),1.03)
      if(style===3)stamp(crystal,end.clone().addScaledVector(tangent,7.2),2.5,4.1,2.5)
   }
   for(const b of batches){
     b.visible=b.count>0
     if(b.visible)b.instanceMatrix.needsUpdate=true
   }
 }
 return {update,container,end,start,grips,
   reset(){initialized=held=false;grips.length=0},
   drag(v){if(v){held=true;pull.copy(v).sub(start)}else{held=false}},
   tap(){velocity.add(V(-138*root.scale.x,0,69))}
 }
}
