import * as T from 'three'
import {V,M,C,uni,clamp,sin,cos,rad,min,max,PI,TAU,group,mesh,std,random,smooth} from './math.js'
export const sets=[
 {name:'月白',r:15.4,color:0xffdcd1,base:.26,metal:.22,bounce:.54,mass:1,line:0xdabc75},
 {name:'石榴',r:19.6,color:0x9b0a26,base:.19,metal:.32,bounce:.809,mass:.84,line:0xffdf94},
 {name:'夜蓝',r:13.7,color:0x17354c,base:.214,metal:.68,bounce:.32,mass:2.31,line:0xffe1a0}
]
function insignia(){
 const a=new T.Shape()
 for(let i=0;i<8;i++){
    const theta=i*TAU/8,d=i%2?.245:1
    a[i?'lineTo':'moveTo'](cos(theta)*d,sin(theta)*d)
 }
 a.closePath()
 return new T.ShapeGeometry(a)
}
export function orrery(env){
 const {scene}=env,stage=group(scene),pool=[]
 const fill=new T.SphereGeometry(1,54,36)
 const gem=insignia(),parallel=new T.TorusGeometry(1,.013,6,80)
 const gold=std(0xeec974,.15,.757,{emissive:0xeea74f,emissiveIntensity:.19,envMapIntensity:2.32,side:T.DoubleSide})
 const colors=sets.map((o,i)=>{
    const mat=std(o.color,o.base,o.metal,{envMapIntensity:2.42})
    mat.customProgramCacheKey=()=>'bauble'+i
    mat.onBeforeCompile=s=>{
      s.fragmentShader='uniform float opal;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 E=normalize(vViewPosition);
        vec3 dir=reflect(-E,normal);
        float graz=pow(1.-clamp(dot(normal,E),.0,1.),1.8);
        float edge=exp(-pow(4.74*abs(dir.y+.74),2.));
        vec3 beam=exp(-dot(dir.xy-vec2(-.32,.69),dir.xy-vec2(-.32,.69))*24.)*vec3(1.,.93,.81);
        vec3 ivory=.82*outgoingLight+vec3(.314,.26,.27)+.52*vec3(.92,.93,1.)*graz;
        ivory+=vec3(.074,.061,.089)*cos((1.+dir.z)*5.+vec3(-1.3,.64,1.2));
        outgoingLight=mix(outgoingLight+diffuseColor.rgb*(.14+.43*edge)+vec3(.147,.099,.067)*graz,ivory,opal);
        outgoingLight+=1.46*beam+edge*vec3(.21,.124,.085);
        #include <opaque_fragment>`)
      s.uniforms.opal=uni(i===0?1:0)
    }
    return mat
 })
 const shadow=new T.PlaneGeometry(1,1)
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{},vertexShader:`
  varying vec2 tc;void main(){tc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 tc;uniform float amount;void main(){
    vec2 v=tc-.5;gl_FragColor=vec4(.021,.004,.003,amount*exp(-23.*dot(v,v)));}`})
 function newBall(){
   const obj=group(stage),shell=mesh(obj,fill,colors[0])
   const belt=group(obj)
   belt.rotation.z=.22
   for(const s of [-1,1]){
      const b=mesh(belt,parallel,gold,0,s*.066,0,false)
      b.rotation.x=PI*.5;b.scale.setScalar(.996)
   }
   for(let j=0;j<8;j++){
      const t=j*TAU/8
      const a=group(belt);a.rotation.y=t
      const b=mesh(a,gem,gold,0,0,1.012,false)
      b.scale.set(.14,.21,.18)
   }
   const shadowMat=material.clone();shadowMat.uniforms.amount=uni(.69)
   const ground=mesh(stage,shadow,shadowMat,0,.27,0,false);ground.rotation.x=-PI*.5;ground.renderOrder=-1
   return {obj,shell,ground,pos:V(),vel:V(),goal:null,prev:V(),spin:V(),r:0,mass:1,bounce:0}
 }
 const axis=V(),k=V()
 function create(type,pos,vel=V()){
    const ball=pool.pop()||newBall(),q=sets[type]
    Object.assign(ball,{kind:type,r:q.r,bounce:q.bounce,mass:q.mass,goal:null})
    ball.obj.visible=ball.ground.visible=true
    ball.obj.scale.setScalar(q.r)
    ball.shell.material=colors[type]
    ball.obj.rotation.set(.49,.24+type,.31)
    ball.pos.copy(pos);ball.vel.copy(vel);ball.prev.copy(pos)
    return ball
 }
 function release(ball){
    ball.obj.visible=ball.ground.visible=false;ball.goal=null;pool.push(ball)
 }
 function render(list,dt){
    const {settings:s}=env
    s.ballCount.value=list.length
    for(let i=0;i<list.length;i++){
       const ball=list[i],{pos,prev,obj,ground,vel,r}=ball
       obj.position.copy(pos)
       k.subVectors(pos,prev)
       axis.set(k.z,clamp(vel.x*.003,-.6,.6)*dt,-k.x)
       const d=axis.length()
       if(d>.000001)obj.rotateOnWorldAxis(axis.normalize(),min(.31,d/r))
       prev.copy(pos)
       ground.position.set(pos.x,.38,pos.z)
       ground.scale.setScalar(r*3.95+.33*(pos.y-r))
       ground.material.uniforms.amount.value=.71/(1+max(0.,pos.y-r)*.045)
       s.marbles.value[i].set(pos.x,pos.y,pos.z,r)
    }
 }
 const sparkle=mesh(stage,new T.RingGeometry(.985,1.,72),new T.MeshBasicMaterial({color:0xffdf94,transparent:true,depthWrite:false,opacity:.91,side:T.DoubleSide}),0,0,0,false)
 sparkle.visible=false
 const halo=mesh(stage,new T.RingGeometry(.977,1.,72),new T.MeshBasicMaterial({color:0xfff4de,transparent:true,depthWrite:false,opacity:.67,side:T.DoubleSide}),0,0,0,false)
 halo.visible=false
 const pulse=mesh(stage,new T.RingGeometry(.951,1.,80),new T.MeshBasicMaterial({color:0xfec267,transparent:true,depthWrite:false,opacity:.81,side:T.DoubleSide}),0,.45,0,false)
 pulse.rotation.x=-PI*.5;pulse.visible=false
 function target(obj,center,progress,good=false,t=0){
   halo.visible=sparkle.visible=pulse.visible=!!obj
   if(!obj)return
   const r=obj.r
   for(const m of [halo,sparkle]){
     m.position.copy(obj.pos);m.quaternion.copy(env.camera.quaternion)
     m.material.color.set(good?0xffdf75:0xffefca).multiplyScalar(good?2.13:1.36)
   }
   halo.scale.setScalar(r+3.4)
   sparkle.scale.setScalar(r+3.74+min(27,max(0,progress)*22))
   pulse.position.set(center.x,.44,center.z+4)
   pulse.scale.setScalar(59+4*sin(t*10))
 }
 const particles=new T.InstancedMesh(gem,new T.MeshBasicMaterial({color:0xffdf94,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),96)
 particles.frustumCulled=false;stage.add(particles);particles.count=0
 const stars=[],random01=random(23851),rotation=new T.Quaternion(),spin=new T.Quaternion(),Z=V(0,0,1),scale=V(),m=M()
 function burst(at,n=16,dim=1){
   for(let i=0;i<n;i++){
     const a=random01()*TAU,r=38+random01()*156
     stars.push({age:0,duration:.4+.24*random01(),size:(1.6+3.6*random01())*dim,
       p:at.clone(),vel:V(sin(a)*r,58+random01()*162,cos(a)*r*.68),phase:a})
   }
   if(stars.length>96)stars.splice(0,stars.length-96)
 }
 function update(dt){
   particles.count=0
   for(let i=stars.length-1;i>=0;i--){
     const a=stars[i];a.age+=dt
     if(a.age>=a.duration){stars.splice(i,1);continue}
     const q=a.age/a.duration
     a.vel.y-=390*dt;a.p.addScaledVector(a.vel,dt)
     const h=a.size*(1.-q*q)
     scale.set(h,h*1.48,h)
     rotation.copy(env.camera.quaternion).multiply(spin.setFromAxisAngle(Z,a.phase+q*2.44))
     m.compose(a.p,rotation,scale);particles.setMatrixAt(particles.count++,m)
   }
   if(particles.count)particles.instanceMatrix.needsUpdate=true
 }
 return {stage,create,release,render,update,target,burst}
}
