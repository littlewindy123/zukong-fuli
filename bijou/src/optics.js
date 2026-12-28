import * as T from 'three'
import {V,uni,mesh,max,min} from './math.js'
// Estimate contact occlusion from the resolved scene depth. The sampling radius
// is in scene millimetres, independent of orbit, monitor resolution and zoom.
export function contactsPass(renderer,target){
   const output=new T.WebGLRenderTarget(2,2,{depthBuffer:false,stencilBuffer:false})
   const uniforms={
     zframe:uni(target.depthTexture),frustum:uni(new T.Vector4()),
     lens:uni(new T.Vector2()),px:uni(new T.Vector2())
   }
   const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
   const shader=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms,
     vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
     fragmentShader:`
       uniform sampler2D zframe;
       uniform vec4 frustum;
       uniform vec2 lens,px;
       varying vec2 st;
       vec3 unprojectUV(vec2 at){
          // AO runs at a fractional size. Reconstruct the sampled texel
          // at its own centre. Sampling on an even depth buffer's half
          // boundary produced a cross through the frame on odd AO grids.
          vec2 pixel=clamp(floor(at*px),vec2(0.),px-1.);
          at=(pixel+.5)/px;
          float d=texelFetch(zframe,ivec2(pixel),0).r;
          float z=lens.x*lens.y/max(.000001,lens.y-d*(lens.y-lens.x));
          return vec3((at*2.-1.+frustum.zw)*frustum.xy,-1.)*z;
       }
       vec3 derivative(vec3 p,vec2 centre,vec2 dir){
          vec3 f=unprojectUV(centre+dir)-p;
          vec3 b=p-unprojectUV(centre-dir);
          return abs(f.z)<abs(b.z)?f:b;
       }
       void main(){
          vec2 centre=(floor(st*px)+.5)/px;
          vec3 p=unprojectUV(centre);
          if(p.z < -2400.){gl_FragColor=vec4(0.);return;}
          vec2 pix=1./px;
          vec3 ddx=derivative(p,centre,vec2(pix.x,0.));
          vec3 ddy=derivative(p,centre,vec2(0.,pix.y));
          vec3 n=normalize(cross(ddx,ddy));
          float seed=fract(52.98207*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          float spin=6.283185*seed;
          vec2 d=vec2(cos(spin),sin(spin));
          mat2 rot=mat2(-.737368,.67549,-.67549,-.737368);
          vec2 invSpan=.5/(-p.z*frustum.xy);
          float worldPixel=max(.02,-p.z*2.*frustum.x*pix.x);
          float occ=0.;
          for(int i=0;i<32;i++){
            float u=(float(i)+.53+seed*.4)/32.;
            float radius=.6+23.*u*u;
            vec2 at=centre+d*max(radius,worldPixel*1.63)*invSpan;
            vec3 v=unprojectUV(at)-p;
            float vv=dot(v,v)+.0005;
            float depthBias=.054+min(.3,.124*worldPixel);
            float w=max(0.,(dot(n,v)-depthBias)*inversesqrt(vv)-.048);
            float occluder=w/(1.+vv*.00141);
            occ+=occluder;
            d=rot*d;
          }
          float a=clamp(occ*.0706,0.,.81);
          float z=clamp(-p.z/2820.,0.,1.);
          gl_FragColor=vec4(a,floor(z*255.)/255.,fract(z*255.),1.);
       }`})
   const q=mesh(scene,new T.PlaneGeometry(2,2),shader,0,0,0,false);q.frustumCulled=false
   const value={tex:uni(output.texture),size:uni(new T.Vector2())}
   return {value,size(w,h){
      const ratio=Math.min(.86,Math.sqrt(2200000/(w*h)))
      output.setSize(Math.max(1,Math.ceil(w*ratio)),Math.max(1,Math.ceil(h*ratio)))
      value.size.value.set(output.width,output.height)
      uniforms.px.value.set(w,h)
   },draw(view){
      const mat=view.projectionMatrix.elements
      uniforms.frustum.value.set(1/mat[0],1/mat[5],mat[8],mat[9])
      uniforms.lens.value.set(view.near,view.far)
      renderer.setRenderTarget(output)
      renderer.render(scene,camera)
   }}
}
export const resolveContact=`
 uniform sampler2D occlusion;
 uniform vec2 occSize;
 uniform float occlusionGain,bloomGain;
 float resolveShadow(float z){
   if(occlusionGain<.01||z>2399.)return 0.;
   vec2 radius=1./occSize;
   vec2 centre=floor(st*occSize)+.5;
   float ao=0.,ws=0.;
   for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
      vec2 look=centre+vec2(float(x),float(y));
      vec4 v=texture2D(occlusion,look*radius);
      float d=(v.g+v.b/255.)*2820.;
      float dist=abs(z-d);
      vec2 dq=look-st*occSize;
      float w=1./(1.+dist*dist*.18+dot(dq,dq)*.79);
      ao+=v.r*w;ws+=w;
   }
   return min(.69,occlusionGain*ao/max(.0001,ws));
 }
 vec3 haloLight(vec2 uv){
   vec3 near=textureLod(viewFrame,uv,3.17).rgb;
   vec3 mid=textureLod(viewFrame,uv,4.61).rgb;
   vec3 far=textureLod(viewFrame,uv,5.84).rgb;
   return bloomGain*vec3(1.,.975,.954)*(
       .196*max(near-.978,vec3(.0))+.158*max(mid-.793,vec3(.0))+.094*max(far-.624,vec3(.0)));
 }
`
