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
 // Blend out high, distant casters, retaining the contact with the ground.
 float under=mix(.0,.28,smoothstep(130.,450.,length(q)));
 outgoingLight=mix(outgoingLight,diffuseColor.rgb*.93,under);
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
const highQuality=renderer.extensions.has('EXT_color_buffer_float')
const gpu=renderer.getContext()
const support=gpu.getInternalformatParameter(gpu.RENDERBUFFER,gpu.RGBA16F,gpu.SAMPLES)
const sampleCount=support?.length?Math.min(2,support[0]):0
const capture=new T.WebGLRenderTarget(4,4,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,samples:sampleCount,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)})
const textile=new T.ShaderMaterial({
 uniforms:{uDew:{value:new T.Vector4()},uPaneWindow:{value:new T.Vector4()},uPaneEye:{value:new T.Vector3()},uPaneRotation:{value:new T.Matrix3()},uGlass:{value:null},uGlassMix:{value:0},uBase:{value:capture.texture},uDepth:{value:capture.depthTexture},uStep:{value:new T.Vector2()},uScale:{value:1.},uRange:{value:1100.}},
 depthWrite:false,depthTest:false,
 vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 varying vec2 st;
 uniform sampler2D uBase,uGlass;
 uniform float uGlassMix;
 uniform highp sampler2D uDepth;
 uniform vec2 uStep;
 uniform float uScale,uRange;
 float z(vec2 p){return (25.*6500.)/(6500.-6475.*texture2D(uDepth,clamp(p,uStep,1.-uStep)).x);}
 float rand(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 /*WINDOW_FILM*/
 float contact(float Z,float random){
 float pixelSize=uScale*Z/uRange;
 vec2 dx=vec2(uStep.x,0.),dy=vec2(0.,uStep.y);
 float x0=Z-z(st-dx),x1=z(st+dx)-Z,y0=Z-z(st-dy),y1=z(st+dy)-Z;
 vec3 n=normalize(vec3(abs(x0)<abs(x1)?x0:x1,abs(y0)<abs(y1)?y0:y1,pixelSize));
 vec2 dir=vec2(cos(random*6.28318),sin(random*6.28318));
 const mat2 turn=mat2(-.737369,.675490,-.675490,-.737369);
 float ao=0.;
 for(int i=0;i<16;i++){
  float t=(float(i)+random)/16.;
  float radius=1.5+t*t*min(88.,22./pixelSize);
  vec2 pixel=round(radius*dir);
  vec3 diff=vec3(pixel*pixelSize,Z-z(st+pixel*uStep));
  float d2=dot(diff,diff)+.001;
  float t1=dot(n,diff)*inversesqrt(d2);
  ao+=max(0.,t1-.135)*max(0.,1.-d2/690.);
  dir=turn*dir;
 }
 return clamp(ao*.13,0.,.55);
 }
 void main(){
 float randVal=rand(gl_FragCoord.xy);
 vec4 incoming=texture2D(uBase,st);
 vec3 c=incoming.rgb;

 float Z=z(st);
 float skinMask=1.-smoothstep(.08,.27,abs(incoming.a-.64));
 // Red light diffuses farther than blue. A depth gate keeps silhouettes,
 // bright enamel and the gaps between toes sharp in macro shots.
 if(skinMask>.3){
  float px=max(.06,uScale*Z/uRange);
  vec3 blurColor=c,wt=vec3(1.);
  vec2 v=vec2(.53,.84);
  const mat2 turn=mat2(-.737369,.67549,-.67549,-.737369);
  for(int j=0;j<10;j++){
   float r=.35+.227*float(j);
   vec2 q=st+v*uStep*min(14.,r/px);
   vec4 pixel=texture2D(uBase,q);
   float gap=z(q)-Z;
   vec3 gain=exp(-vec3(.298,.623,1.17)*r*r)*
   (1.-smoothstep(.085,.25,abs(pixel.a-.64)))*(1.-smoothstep(1.4,4.6,abs(gap)));
   blurColor+=pixel.rgb*gain;wt+=gain;
   v=turn*v;
  }
  c=mix(c,blurColor/wt,vec3(.37,.24,.19)*skinMask);
 }
 float occ=contact(Z,randVal)*mix(.331,.185,skinMask)*(1.-smoothstep(410.,1050.,Z-uRange))*smoothstep(0.,17.,min(min(st.x,1.-st.x)/uStep.x,min(st.y,1.-st.y)/uStep.y));
 c*=1.-vec3(.74,1.,.97)*occ;
 if(uDew.x>.0001)c=wetPane(c,Z);
 if(uGlassMix>0.)c=mix(c,texture2D(uGlass,st).rgb,uGlassMix);
 vec2 r=st-.5;
 c*=1.027-.129*dot(r,r);
 c=pow(max(vec3(.001),c),vec3(1.006))*1.009;
 vec3 shoulder=max(vec3(0.),c-.72);
 c=min(c,vec3(.72))+shoulder/(1.+shoulder*3.16);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=.007*(rand(gl_FragCoord.yx+.47)-.5);
 }`
})
const post=new T.Mesh(new T.PlaneGeometry(2,2),textile)
post.frustumCulled=false;postScene.add(post)
function studioFrame(){
 const w=canvas.width,h=canvas.height
 const target=capture

 textile.uniforms.uBase.value=target.texture
 target.setSize(w,h);textile.uniforms.uRange.value=cam.focus;
 textile.uniforms.uStep.value.set(1/w,1/h);textile.uniforms.uScale.value=(cam.right-cam.left)/w
 renderer.setRenderTarget(target);studioRender(scene,cam)
 renderer.setRenderTarget(null);studioRender(postScene,flatCam)
}
