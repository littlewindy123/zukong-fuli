// Soft, defocused daylight in a studio.
const worldColors=[
 ['#2e2830','#645963','#b2a09d','#807875','#574748'],
 ['#ae715a','#d7b695','#ffebdf','#efbfaa','#eed7c6'],
 ['#7c756c','#bdb1a6','#fff9e8','#ded5c6','#e2dad7'],
 ['#74574e','#aa887d','#fff3d6','#c5a988','#cbb09a'],
 ['#4e5968','#859192','#e0ece9','#afcace','#bbc3bd']
]
const moment={value:0},frameAspect={value:1},drift={value:0},tintWorld=worldColors[0].map(c=>new T.Color(c))
const paper=Array.from({length:5},()=>new T.Color())
const backdrop=new T.ShaderMaterial({
 depthWrite:false,depthTest:false,toneMapped:false,
 uniforms:{underlay:{value:null},defocus:{value:new T.Vector4()},wall:{value:floorMat.color},onFloor:{value:0},time:moment,aspect:frameAspect,drift,tint:{value:tintWorld}},
 vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,.99999,1.);}`,
 fragmentShader:`
 varying vec2 st;
 uniform float time,aspect,drift,onFloor;uniform vec3 wall;
 uniform vec3 tint[5]; uniform sampler2D underlay; uniform vec4 defocus;
 float h(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.114,.197,.311));
  q+=dot(q,q.yzx+45.31);return fract((q.x+q.y)*q.z);
 }
 float valueNoise(vec2 p){
  vec2 u=fract(p); u=u*u*(3.-2.*u);
  vec2 i=floor(p);
  return mix(mix(h(i),h(i+vec2(1.,0.)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);
 }
 float gauze(vec2 p){
  return .50*valueNoise(p)+.28*valueNoise(2.05*p+23.)+.16*valueNoise(4.1*p)+.06*valueNoise(8.*p);
 }
 float glimmer(vec2 p,float t,float scale){
  vec2 q=(p+vec2(.0009*t,.002*t))*scale;
  vec2 cell=floor(q);
  float star=h(cell);
  vec2 point=fract(q)-.25-.5*vec2(h(cell+.471),h(cell+132.));
  float light=sin(star*89.+time*.91)*.5+.5;
  float blur=.023+.21*pow(star,9.);
  float core=dot(point,point)/(blur*blur);
  return smoothstep(.47,.96,star)*(.018+.35*light*light)*(.76*exp(-core)+.28*exp(-core*.17));
 }
 void main(){
  vec2 p=vec2((st.x-.5)*aspect,st.y);
  vec2 air=p+vec2(.11*drift,.0);
  float v=p.y,dist=abs(p.x);
  float cloth=gauze(air*vec2(6.,2.8)+.03);
  float folds=gauze(air*vec2(10.,1.2)+.14*cloth+2.);
  float sidelight=smoothstep(-.07,.31,-air.x-.146+.21*(v-.5)+.21*(cloth-.5));
  vec3 col=mix(tint[0],tint[1],.61*cloth+.19*folds);
  col=mix(col,tint[3],.58*smoothstep(.25,1.06,v-.27*p.x)*max(0.,.82-air.x));
  col=mix(col,tint[2],sidelight*clamp(1.1*folds+.12,0.,1.));
  float lightpath=air.y-air.x*.28;
  float glow=smoothstep(.13,.43,lightpath)-smoothstep(.42,.69,lightpath);
  float streak=1.-smoothstep(.0,.083,abs(lightpath-.16));
  col=mix(col,tint[2],glow*(.09+.38*cloth)+.085*streak);
  col=mix(col,tint[4],.33*pow(max(0.,1.-v),2.));
  col*=.83+.31*folds;
  col+=glimmer(air,time,4.9)*tint[2]*(.68*sidelight+.08);
  col*=1.-min(.49,p.x*p.x*.36+.11*(1.-v));
  if(defocus.x>.001){
    vec3 farTone=texture2D(underlay,st).rgb;
    vec2 off=vec2(.714,.7);
    const mat2 golden=mat2(-.737369,.67549,-.67549,-.737369);
    for(int j=0;j<18;j++){
     vec2 v=off*sqrt(float(j)+.56)*.357;
     farTone+=texture2D(underlay,clamp(st+v*defocus.yz,vec2(.0),vec2(1.))).rgb;
     off=golden*off;
    }
    col=mix(col,farTone/19.,defocus.x);
  }
  gl_FragColor=vec4(mix(col,wall*.37,onFloor),1.);
  #include <colorspace_fragment>
 }
`
})
const skyPlane=new T.Mesh(new T.PlaneGeometry(2,2),backdrop)
skyPlane.renderOrder=-500;skyPlane.frustumCulled=false;skyPlane.castShadow=false
scene.add(skyPlane);plinth.visible=false
const portraitKey=new T.DirectionalLight(0xd1e5fc,.72)
scene.add(portraitKey)
function lightStage(i,a,e,t,w,h){
 backdrop.uniforms.onFloor.value=grounded(i)?1:0
 moment.value=t;drift.value=Math.sin(a);frameAspect.value=w/h
 for(let j=0;j<5;j++)tintWorld[j].set(worldColors[i][j])
 portraitKey.position.set(Math.cos(a)*-4-Math.sin(a)*3,.44,Math.sin(a)*4-Math.cos(a)*3)
 // Exposure and colour response in linear light.
 const calibration=[
  [.954,.797,.821],[.682,.695,.676],[.715,.705,.65],[.86,.759,.793],[.69,.677,.584]
 ]
 portraitBalance.value.fromArray(calibration[i])
 const cool=i===2||i===4
 // Light is attached to a broad camera-facing rig; pose shadows still turn with the mesh.
 const [beam,sky,bounce,rim,side,shadow]=[
  [1.89,1.17,.62,.86,.39,.27],
  [1.11,.778,.274,.345,.22,.37],
  [1.22,1.03,.45,.59,.34,.29],
  [1.53,1.073,.478,.653,.244,.335],
  [1.32,.729,.252,.423,.19,.46]
 ][i]
 portraitKey.color.setHex(cool?0xe4eeff:0xffecd9)
 portraitKey.intensity=[.83,.49,.65,.57,.47][i]
 domeLight.color.setHex([0xfff7f2,0xfff5ee,0xfffbff,0xfffcfa,0xe2ecff][i])
 domeLight.groundColor.setHex([0xffe8dc,0xffdfdf,0xf0e8f7,0xfbe7e0,0xe7e8ff][i])
 domeLight.intensity=sky
 back.color.setHex(cool?0xe1eeff:0xfff5ee);back.intensity=rim
 sideLight.color.setHex(cool?0xf5edff:0xffdfd4);sideLight.intensity=side
 sun.color.setHex([0xfff9f7,0xfff6ed,0xfff8f8,0xfff9f5,0xffede0][i])
 sun.intensity=beam;sun.shadow.intensity=shadow
 beautyFill.position.set(Math.sin(a+.17)*Math.cos(.72*e),Math.sin(.72*e),Math.cos(a+.17)*Math.cos(.72*e))
 beautyFill.color.setHex(cool?0xf7f5ff:0xfff9f6);beautyFill.intensity=bounce
 studioTone.value=[.02,.13,.57,.13,.76][i]
}
function paintStudio(i,a,e,w,h,x,y,z,t){
 studioCamera(cam,a,e,w,h,x,y,z)
 lightStage(i,a,e,t,w,h)
 plinth.visible=grounded(i)
 if(plinth.visible)contactPass()
 if(highQuality)studioFrame()
 else studioRender(scene,cam)
}
