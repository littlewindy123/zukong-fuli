import * as T from 'three'
import {V,M,C,uni,clamp,sin,cos,PI,abs,min,max,pow,exp,sqrt,TAU,rad,group,mesh,std} from './math.js'
import {createMirror} from './mirror.js'
import {wood} from './surface.js'
import {setDressing} from './room.js'
import {contactsPass,resolveContact} from './optics.js'

function studioLight(renderer){
 const w=512,h=256,buffer=new Uint16Array(4*w*h)
 const cards=[
   [-.64,.47,.56, .22,.39,3.42, .96,.968],
   [.62,.63,.394,.32,.19, 2.35,.877,.705],
   [.11,.52,-.845,.43,.19,1.69,.79,.651],
   [-.92,.16,-.21,.075,.52,2.54,.932,.884],
   [.4,.3,.85,.066,.47,1.68,.836,.71],
   [-.15,.944,.025,.39,.19,1.21,.973,.946],
   [-.42,.467,.765,.026,.22,2.78,.937,.861]
 ].map(([x,y,z,a,b,e,g,k])=>{
   const d=V(x,y,z).normalize(),u=V(0,1,0).cross(d).normalize(),v=d.clone().cross(u)
   return {d,u,v,a,b,e,g,k}
 })
 let n=0
 for(let j=0;j<h;j++){
    const y=sin(PI*((j+.5)/h-.5)),r=sqrt(1-y*y)
    for(let i=0;i<w;i++){
       const a=TAU*((i+.5)/w-.5),p=V(r*cos(a),y,r*sin(a))
       let R=.033+.042*max(y,0)+max(0,-y)*.15,G=R*.71,B=R*.56
       for(const c of cards){
          const d=p.dot(c.d)
          if(d<.6)continue
          const x=abs(p.dot(c.u)/d/c.a),y=abs(p.dot(c.v)/d/c.b)
          const pane=(x<1&&y<1&&x>.045&&abs(y-.477)>.022)?1:0
          const z=c.e*(pane*6.31+.059*exp(-x*x*.5-y*y*.46))
          R+=z;G+=z*c.g;B+=z*c.k
       }
       for(const f of [R,G,B,1])buffer[n++]=T.DataUtils.toHalfFloat(f)
    }
 }
 const data=new T.DataTexture(buffer,w,h,T.RGBAFormat,T.HalfFloatType)
 data.mapping=T.EquirectangularReflectionMapping
 data.needsUpdate=true
 const builder=new T.PMREMGenerator(renderer)
 const target=builder.fromEquirectangular(data)
 data.dispose();builder.dispose()
 return target.texture
}
function post(renderer,target){
 const ao=contactsPass(renderer,target)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={
   viewFrame:uni(target.texture),depth:uni(target.depthTexture),lens:uni(V()),px:uni(new T.Vector2()),
   ratio:uni(1),aperture:uni(1),exposure:uni(1),season:uni(0),
   occlusion:ao.value.tex,occSize:ao.value.size,occlusionGain:uni(1),bloomGain:uni(1)
 }
 const mat=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
   vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`
    varying vec2 st;
    uniform sampler2D viewFrame,depth;
    uniform vec3 lens;
    uniform float aperture,ratio,exposure,season;
    uniform vec2 px;
    ${resolveContact}
    float zAt(vec2 p){
       float d=texture2D(depth,p).r;
       return lens.x*lens.y/max(.000001,lens.y-d*(lens.y-lens.x));
    }
    float hash(vec2 n){return fract(52.982*fract(dot(n,vec2(.06711056,.00583715))));}
    vec3 film(vec3 f){
      vec3 c=max(vec3(.0),f);
      vec3 v=max(c-.545,vec3(0.));
      c=min(c,vec3(.545))+.475*(1.-exp(-v*2.04));
      return c;
    }
    void main(){
       float z=zAt(st);
       float coc=clamp((z-lens.z)/max(z,1.)-.117,0.,.69);
       coc+=max((lens.z-z)/max(1.,lens.z)-.237,0.)*.66;
       vec4 centre=textureLod(viewFrame,st,0.);
       // A sheer toe box can span a gap with the wall many metres
       // behind it. Use its coverage for focus only, leaving the
       // underlying depth uninterrupted for the contact pass.
       float radius=coc*px.y*aperture*mix(.064,1.,smoothstep(.81,.987,centre.a));
       vec3 c=centre.rgb;
       if(radius>.48){
          vec3 avg=c;float sum=1.;
          float a=6.28318*hash(floor(gl_FragCoord.xy));
          vec2 d=vec2(cos(a),sin(a));mat2 rot=mat2(-.737368,.67549,-.67549,-.737368);
          for(int j=0;j<22;j++){
             vec2 offs=d*(radius*sqrt((float(j)+.47)/22.))/px;
             float zo=zAt(st+offs);
             float w=smoothstep(.55,.94,(zo+.12*lens.z)/z);
             vec3 f=textureLod(viewFrame,st+offs,clamp(log2(radius*.219),0.,3.7)).rgb;
             avg+=f*w;sum+=w;d=rot*d;
          }
          c=mix(c,avg/sum,smoothstep(.41,1.1,radius));
       }
       float ao=resolveShadow(z);
       c*=1.-vec3(.763,.89,.925)*ao;
       c+=haloLight(st);
       vec2 frame=st*2.-1.;
       c*=1.014-.151*pow(dot(frame,frame)*.69,1.34);
       c=film(c*exposure*(1.-.57*smoothstep(.15,.58,coc)*(1.-step(.5,season))));
       float l=dot(c,vec3(.2126,.7152,.0722));
       c=mix(vec3(l),c,1.036);
       c=max(vec3(0.),c*.998+vec3(.0016,.0013,.0014));
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
       gl_FragColor.rgb+=(hash(gl_FragCoord.xy)-.5)*.0053;
    }`})
 const plane=mesh(scene,new T.PlaneGeometry(2,2),mat,0,0,0,false)
 plane.frustumCulled=false
 return {uniforms,ao,draw(){renderer.render(scene,camera)}}
}
export async function studio(canvas){
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(18,1,14,5500)
 scene.background=C(0x35241f)
 const footprint=new T.Scene()
 footprint.background=C(0x000000)
 const floorCam=new T.OrthographicCamera(-430,430,430,-430,10,670)
 floorCam.position.set(0,-35,0);floorCam.up.set(0,0,1);floorCam.lookAt(0,0,0)
 const ground=new T.WebGLRenderTarget(1024,1024,{generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter,magFilter:T.LinearFilter})
 const loader=new T.TextureLoader()
 const [grain,walnut]=await Promise.all(['@@GRAIN@@','@@WALNUT@@'].map(async d=>{
    const img=new Image();img.src='data:image/webp;base64,'+d;await img.decode()
    const texture=new T.Texture(img);texture.needsUpdate=true;return texture
 }))
 for(const tex of [grain,walnut]){
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=min(8,renderer.capabilities.getMaxAnisotropy())
 }
 scene.environment=studioLight(renderer);scene.environmentIntensity=.219
 const settings={room:uni(0),linen:uni(0),textile:uni(0),density:uni(.56),jewel:uni(1),detailMode:uni(0),veinAmount:uni(.324),baseTone:uni(C(0xe6c9b8)),skinGrain:uni(1.78),flush:uni(.935),coat:uni(.48),
   colorA:uni(C(0x850922)),colorB:uni(C(0xd4b49b)),artwork:uni(0),time:uni(0),
   ballCount:uni(0),footwear:uni(0),marbles:uni(Array.from({length:4},()=>new T.Vector4())),
   pressP:uni(new T.Vector4(0,0,0,0)),pressAxis:uni(V(0,-1,0)),pressRadius:uni(14.)}
 const key=new T.DirectionalLight(0xfff3f0,1.89)
 key.position.set(-212,757,911);key.target.position.set(0,68,-20);key.castShadow=true
 Object.assign(key.shadow.camera,{left:-512,right:512,top:548,bottom:-476,near:95,far:2070})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.23;key.shadow.bias=-.000065;key.shadow.radius=2.05;key.shadow.intensity=.91
 const fill=new T.DirectionalLight(0xe3eeff,.52);fill.position.set(872,473,343)
 const rim=new T.DirectionalLight(0xffddc7,.42);rim.position.set(-238,446,-744)
 const dome=new T.HemisphereLight(0xfff7fa,0xedceb9,.815)
 scene.add(key,key.target,fill,rim,dome)
 const env={scene,renderer,camera,settings,ground,footprint,grain,wood:walnut,key,fill,rim,dome}
 const type=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
 const mirror=createMirror(env,type)
 env.mirror=mirror
 const floor=mesh(scene,new T.PlaneGeometry(10000,10000),wood(env))
 floor.rotation.x=-Math.PI/2;floor.castShadow=false
 const target=new T.WebGLRenderTarget(2,2,{type,
   samples:Math.min(renderer.capabilities.maxSamples,4),generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 target.depthTexture=new T.DepthTexture(2,2)
 const finishing=post(renderer,target)
 env.optics=finishing.uniforms;env.buffer=target
 const dressing=setDressing(env)
 let aspect,w,h
 // Keep the top of the local lower-leg scan outside the aperture. Near
 // portrait edges, a small shift protects the crop before any zoom is applied.
 function fitting(view,az,el) {
   let span=view.span,offsetY=view.offsetY||0
   const tops=env.apertureLimits
   if(!tops)return {span,offsetY}
   let safe=Infinity
   const distance=view.dist||766,u=sin(az),v=cos(az),a=sin(el),b=cos(el)
   const {focus}=view
   for(const pos of tops){
      const x=pos.x-focus.x,y=pos.y-focus.y,z=pos.z-focus.z,d=u*x+v*z
      const inv=distance/Math.max(50,distance-(y*a+d*b))
      const h=(y*b-d*a)*inv
      const projectedX=(v*x-u*z)*inv
      const side=Math.abs(projectedX)/(.53+Math.sign(projectedX)*(view.offset||0))
      if(side>span)continue
      safe=min(safe,max(side*.5,h*aspect))
   }
   const needed=.525-safe/span
   if(needed>offsetY){
      offsetY=min(needed,max(offsetY,.135))
      span=max(98,Math.min(span,safe/(.525-offsetY)))
   }
   return {span,offsetY}
 }
 function size(width,height,dpr=1){
   w=Math.max(2,Math.round(width*dpr));h=Math.max(2,Math.round(height*dpr))
   aspect=w/h;camera.aspect=aspect
   renderer.setSize(w,h,false)
   target.setSize(w,h)
   finishing.ao.size(w,h);mirror.size(w,h)
   finishing.uniforms.px.value.set(w,h)
 }
 function frame(view,t,change){
   const {yaw,elev,span,focus,offset=0,blur=.024,exposure=.572}=view
   const a=yaw*rad,e=elev*rad
   const {span:width,offsetY}=fitting(view,a,e)
   const distance=view.dist||766
   camera.position.set(distance*cos(e)*sin(a),distance*sin(e),distance*cos(e)*cos(a)).add(focus)
   camera.position.y=max(8,camera.position.y)
   camera.fov=2*Math.atan(width/aspect/(distance*2))/rad
   camera.lookAt(focus)
   camera.setViewOffset(w,h,offset*w,offsetY*h,w,h)
   camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
   settings.time.value=t
   dressing.update(t,view)
   if(change){
     renderer.setRenderTarget(ground);renderer.render(footprint,floorCam)
     renderer.shadowMap.needsUpdate=true
   }
   mirror.draw(floor,view,width)
   renderer.setRenderTarget(target);renderer.render(scene,camera)
   if(finishing.uniforms.occlusionGain.value>.01)finishing.ao.draw(camera)
   finishing.uniforms.lens.value.set(camera.near,camera.far,distance+(view.focusBias||0))
   finishing.uniforms.aperture.value=blur
   finishing.uniforms.exposure.value=exposure;finishing.uniforms.season.value=settings.room.value
   renderer.setRenderTarget(null);finishing.draw()
 }
 Object.assign(env,{size,frame,dressing})
 return env
}
