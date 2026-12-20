// Variable filter width from blocker distance. Light space dimensions are millimetres.
const softKernel=`
 vec2 xy=shadowCoord.xy;
 vec2 unitTexel=1./shadowMapSize;
 float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float phase=6.283185*seed;
 vec2 ray2=vec2(sin(phase),cos(phase));
 const mat2 spiral=mat2(-.737369,.675490,-.675490,-.737369);
 float blocker=0.,total=0.;
 for(int i=0;i<8;i++){
  float rad=1.+float(i)*1.2;
  float dz=(shadowCoord.z-unpackRGBAToDepth(texture2D(shadowMap,xy+unitTexel*rad*ray2)))*2890.;
  if(dz>rad*.36){blocker+=min(dz,120.);total+=1.;}
  ray2=spiral*ray2;
 }
 float radius=clamp(1.35+.43*blocker/max(total,1.),1.35,39.);
 float occ=0.;
 for(int i=0;i<20;i++){
  float rad=sqrt((float(i)+seed)*.05)*radius;
  float dz=(shadowCoord.z-unpackRGBAToDepth(texture2D(shadowMap,xy+unitTexel*rad*ray2)))*2890.;
  occ+=smoothstep(.05, .53+rad*.69,dz);
  ray2=spiral*ray2;
 }
 shadow=1.-occ*.05;
`
const chunk=T.ShaderChunk.shadowmap_pars_fragment
T.ShaderChunk.shadowmap_pars_fragment=chunk.replace(/(#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \))[^]*?(?=#elif defined\( SHADOWMAP_TYPE_VSM \))/, '$1\n'+softKernel+'\n')
const floorMat=new T.MeshStandardMaterial({color:0xe1dcd3,roughness:.81})
floorMat.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 floorAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloorAt=(modelMatrix*vec4(position,1.)).xyz;')
 s.fragmentShader=`
 varying vec3 floorAt;
 float rhash(vec2 c){
 vec3 p=fract(c.xyx*vec3(.1013,.1027,.1031));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
 }
 float stone(vec2 p){
 vec2 f=fract(p);f=f*f*(3.-2.*f);
 vec2 i=floor(p);
 return mix(mix(rhash(i),rhash(i+vec2(1.,0.)),f.x),mix(rhash(i+vec2(0.,1.)),rhash(i+1.),f.x),f.y)-.5;
 }
 `+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec2 q=floorAt.xz;
 float shade=.925+stone(q*.007)*.060+stone(q*.04)*.043+stone(q*.18)*.038+stone(q*1.1)*.037;
 float sidePath=q.x-q.y*.48;
 float veil=smoothstep(130.,430.,sidePath)+1.-smoothstep(-490.,-240.,sidePath);
 float strip=1.-smoothstep(0.,70.,abs(sidePath+208.));
 outgoingLight*=shade*mix(vec3(1.,1.,1.),vec3(.77,.805,.84),min(1.,veil+.35*strip));
 outgoingLight=mix(outgoingLight, vec3(.64,.614,.576),smoothstep(420.,2000.,length(q)));
 #include <opaque_fragment>
 `)
}
const plinth=new T.Mesh(new T.PlaneGeometry(60000,60000),floorMat)
plinth.rotation.x=-Math.PI/2;plinth.position.y=-.6;plinth.receiveShadow=true;scene.add(plinth)
scene.background=new T.Color(0xd3cec6)
const studioRender=renderer.render.bind(renderer)
const postScene=new T.Scene(),flatCam=new T.OrthographicCamera(-1,1,1,-1,-1,1)
const capture=new T.WebGLRenderTarget(4,4,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,samples:4,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)})
const textile=new T.ShaderMaterial({
 uniforms:{uBase:{value:capture.texture},uDepth:{value:capture.depthTexture},uStep:{value:new T.Vector2()},uScale:{value:1.},uRange:{value:4199.}},
 depthWrite:false,depthTest:false,
 vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 varying vec2 st;
 uniform sampler2D uBase;
 uniform highp sampler2D uDepth;
 uniform vec2 uStep;
 uniform float uScale,uRange;
 float z(vec2 p){return texture2D(uDepth,clamp(p,uStep,1.-uStep)).x*uRange;}
 float rand(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 float contact(float Z,float random){
 vec2 dx=vec2(uStep.x,0.),dy=vec2(0.,uStep.y);
 float x0=Z-z(st-dx),x1=z(st+dx)-Z,y0=Z-z(st-dy),y1=z(st+dy)-Z;
 vec3 n=normalize(vec3(abs(x0)<abs(x1)?x0:x1,abs(y0)<abs(y1)?y0:y1,uScale));
 vec2 dir=vec2(cos(random*6.28318),sin(random*6.28318));
 const mat2 turn=mat2(-.737369,.675490,-.675490,-.737369);
 float ao=0.;
 for(int i=0;i<28;i++){
  float t=(float(i)+random)/28.;
  float radius=1.5+t*t*min(88.,29./uScale);
  vec2 pixel=round(radius*dir);
  vec3 diff=vec3(pixel*uScale,Z-z(st+pixel*uStep));
  float d2=dot(diff,diff)+.001;
  float t1=dot(n,diff)*inversesqrt(d2);
  ao+=max(0.,t1-.065)*max(0.,1.-d2/1270.);
  dir=turn*dir;
 }
 return clamp(ao*.095,0.,.88);
 }
 void main(){
 float randVal=rand(gl_FragCoord.xy);
 vec3 c=texture2D(uBase,st).rgb;
 float Z=z(st);
 float occ=contact(Z,randVal)*.77;
 c*=1.-vec3(.90,1.,1.)*occ;
 vec2 r=st-.5;
 c*=1.033-.24*dot(r,r);
 c=pow(max(vec3(.001),c),vec3(1.055))*1.031;
 vec3 shoulder=max(vec3(0.),c-.69);
 c=min(c,vec3(.69))+shoulder/(1.+shoulder*2.77);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=.011*(rand(gl_FragCoord.yx+.47)-.5);
 }`
})
const post=new T.Mesh(new T.PlaneGeometry(2,2),textile)
post.frustumCulled=false;postScene.add(post)
function studioFrame(){
 const w=canvas.width,h=canvas.height
 capture.setSize(w,h)
 textile.uniforms.uStep.value.set(1/w,1/h);textile.uniforms.uScale.value=(cam.right-cam.left)/w
 renderer.setRenderTarget(capture);studioRender(scene,cam)
 renderer.setRenderTarget(null);studioRender(postScene,flatCam)
}
