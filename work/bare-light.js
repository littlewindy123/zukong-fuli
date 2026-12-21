// Low courtyard daylight, studio portrait lighting, and a neutral reference booth.
poses[0]=[[-60,64,-.098,3,4],[60,72,.12,-3,3]]
const photograph=[
 ['柔光影棚',-964,1610,767,1.40,0xfff8f6,.55,.88,.48,.40,.30,0xefd9df,0xded3d3,0xfff7f0],
 ['深色影棚',-920,1340,590,1.05,0xfff5ed,.63,.46,.56,.27,.23,0xe9e6ff,0xbb9faf,0xffe9ef],
 ['自然日光',-470,1980,790,1.44,0xfffaf6,.55,.96,.44,.46,.26,0xfffeff,0xf0dace,0xfffaf7]
]
moods.splice(0,moods.length,...photograph)
const studioTone={value:0},underColor={value:null},groundDirection={value:new T.Vector2(1,0)}
const shadowSize=640
const contactTarget=new T.WebGLRenderTarget(1024,1024,{minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,depthBuffer:true})
contactTarget.texture.generateMipmaps=true
const bottomView=new T.OrthographicCamera(-shadowSize/2,shadowSize/2,shadowSize/2,-shadowSize/2,1,300)
bottomView.layers.set(3)
bottomView.up.set(0,0,1);bottomView.position.set(0,-80,12);bottomView.lookAt(0,0,12)
const ledgeFloor={value:0},parlorGlass={value:0}
const beachOrigin={value:0}
const beachBends={value:Array.from({length:30},()=>new T.Vector4())}
const footprintMat=new T.ShaderMaterial({
 uniforms:{ledgeFloor,beachOrigin},
 side:T.DoubleSide,
 vertexShader:`varying float altitude; uniform float ledgeFloor,beachOrigin;
 #include <common>
 #include <skinning_pars_vertex>
 void main(){
  #include <skinbase_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 world=modelMatrix*vec4(transformed,1.);
  if(ledgeFloor>.5)world.y-=((1.-exp(-max(0.,world.y)*.487))*1.328+clamp(world.y*.32,0.,.04))*(1.-smoothstep(2.1,8.9,world.y));
  altitude=world.y-beachOrigin-.58*min(ledgeFloor,1.);
  gl_Position=projectionMatrix*viewMatrix*world;
 }`,
 fragmentShader:`varying float altitude;void main(){
  float d=max(0.,altitude+.58);
  gl_FragColor=vec4(exp(-d/vec3(2.5,10.5,42.)),1.);
 }`
})
const blackBackdrop=new T.Color(0)
function contactPass(){
 const target=renderer.getRenderTarget(),bg=scene.background,mat=scene.overrideMaterial
 scene.background=blackBackdrop
 scene.overrideMaterial=footprintMat
 const shadow=renderer.shadowMap.enabled
 renderer.shadowMap.enabled=false
 renderer.setRenderTarget(contactTarget)
 studioRender(scene,bottomView)
 renderer.setRenderTarget(target)
 renderer.shadowMap.enabled=shadow
 scene.overrideMaterial=mat;scene.background=bg
}
underColor.value=contactTarget.texture
plinth.receiveShadow=false
const floorOriginal=floorMat.onBeforeCompile
floorMat.customProgramCacheKey=()=> 'foot-contact-v3'
floorMat.onBeforeCompile=(s,r)=>{
 floorOriginal.call(floorMat,s,r)
 s.uniforms.beachOrigin=beachOrigin
 s.uniforms.planeClipping=reflectionPlane
 s.uniforms.underMap=underColor
 s.uniforms.ledgeFloor=ledgeFloor
 s.uniforms.parlorGlass=parlorGlass
 s.uniforms.studioTone=studioTone
 s.uniforms.lightOffset=groundDirection
 s.fragmentShader=`
 uniform float studioTone;
 uniform float beachOrigin; uniform sampler2D underMap; uniform float ledgeFloor,parlorGlass;
 uniform vec4 planeClipping;
 uniform vec2 lightOffset;
 vec3 gatherContact(vec2 p,float level) {
  float sx=exp2(level)*.49/1024.;
  vec2 t=vec2(sx,.387*sx);
  return (textureLod(underMap,p+t,level).rgb+textureLod(underMap,p-t,level).rgb+
    textureLod(underMap,p+vec2(-t.y,t.x),level).rgb+textureLod(underMap,p+vec2(t.y,-t.x),level).rgb)*.25;
 }
 `+s.fragmentShader.replace('#include <opaque_fragment>',`
  float mirrorEdge=dot(planeClipping,vec4(floorAt.xyz,1.));
  if(ledgeFloor<1.5&&mirrorEdge<0.)discard;
  vec2 localFoot=floorAt.xz-vec2(0.,12.);
  // Film the physical pressure map once. Behind the mirror, sample it
  // through the mirror plane. A virtual-only view has no duplicate shadow.
  float useMat=ledgeFloor>1.5&&ledgeFloor<2.5?mix(1.-smoothstep(-1.,.0,floorAt.z),1.,parlorGlass):1.;
  vec2 pressure=ledgeFloor>1.5&&ledgeFloor<2.5?vec2(floorAt.x,abs(floorAt.z)-12.):localFoot;
  vec2 puv=pressure/640.+.5;
  vec2 shift=lightOffset/640.;
  float fade=1.-smoothstep(246.,315.,max(abs(pressure.x),abs(pressure.y)));
  float occ0=gatherContact(puv,1.33).r;
  float occ1=gatherContact(puv+shift*2.65,3.22).g;
  float occ2=gatherContact(puv+shift*11.,5.48).b;
  float occ3=gatherContact(puv+shift*32.,6.64).b;
  float dark=studioTone;
  float pool=exp(-.82*dot(localFoot,localFoot)/(292.*292.));
  float tintNoise=stone(floorAt.xz*.026)*.105+stone(floorAt.xz*.12)*.07+stone(floorAt.xz*.53)*.078;
  vec3 matte=mix(diffuseColor.rgb*.51,diffuseColor.rgb*1.07,pool);
  vec2 windows=vec2(dot(localFoot,vec2(.84,.46)),dot(localFoot,vec2(-.46,.84)));
  float edge=smoothstep(-258.,-100.,windows.x+.21*windows.y)*(1.-smoothstep(177.,274.,windows.x+.21*windows.y));
  float pane=1.-smoothstep(2.,57.,abs(windows.y-112.));
  float band=1.-smoothstep(2.,56.,abs(windows.x+194.));
  float lightPool=.78+.34*edge-.22*pane-.13*band;
  float focus=1.-smoothstep(180.,525.,length(localFoot));
  float linen=stone(localFoot*vec2(1.085,.48))*.09+stone(localFoot*vec2(.716,1.19))*.054;
  float grain=stone(localFoot*.248)*.043;
  vec3 color=matte*lightPool*(1.+tintNoise*.63+focus*(linen+grain));
  float dim=1.-exp(-fade*(occ0*1.09+occ1*.94+occ2*.71+occ3*.35));
  color*=1.-vec3(.92,.963,.984)*dim;
  float distanceFold=smoothstep(435.,1650.,length(localFoot));
  color=mix(color,diffuseColor.rgb*.37,distanceFold);
  if(ledgeFloor>.5){
   // Long oak grain runs across the image. Derivative attenuation removes
   // the high bands in the distance and under low viewing angles.
   vec2 plank=vec2(.969*localFoot.x-.248*localFoot.y,.969*localFoot.y+.248*localFoot.x);
   float plankID=floor((plank.y+62.)/117.);
   float board=rhash(vec2(plankID+.066,5.11));
   float fibrePhase=plank.y+.84*stone(plank*vec2(.046,.024))+6.8*stone(plank*.0076)+4.6*stone(plank*vec2(.0174,.012));
   float px=length(fwidth(fibrePhase));
   float filterGrain=1.-smoothstep(.52,4.,px);
   float fold=.068*stone(vec2(plank.x*.0047,fibrePhase*.15))+.11*stone(vec2(plank.x*.003,fibrePhase*.047));
   fold+=(.072*stone(vec2(plank.x*.008,fibrePhase*.369))+.077*stone(vec2(plank.x*.037,fibrePhase*1.19)))*filterGrain;
   float joint=abs(mod(plank.y+62.,117.)-58.5);
   float gap=1.-smoothstep(.16,1.45+px*.46,58.5-joint);
   float burn=1.-smoothstep(125.,672.,length(plank));
   float variance=.86+board*.154+fold*(.54+.6*burn);
   vec3 oak=diffuseColor.rgb*variance*(.83+.21*pool-.07*pane-.073*band);
   float shadowCore=1.65*occ0+.85*occ1+.82*occ2+.48*occ3;
   vec3 shadeRing=exp(-fade*shadowCore*vec3(.9,.98,1.08));
   float nearWall=smoothstep(259.,1208.,length(localFoot));
   color=mix(oak*(1.-.31*gap*burn)*shadeRing,diffuseColor.rgb*.376,nearWall);
  }
  if(ledgeFloor>1.5&&ledgeFloor<2.5){
    vec2 pad=vec2(floorAt.x,mix(floorAt.z,abs(floorAt.z),parlorGlass));
    float plush=stone(pad*.012)+.54*stone(pad*.035)+.41*stone(pad*.076);
    vec2 fibres=vec2(.83*pad.x+.43*pad.y,.83*pad.y-.43*pad.x);
    fibres.x+=4.6*plush;
    float detail=stone(fibres*vec2(.76,.195))+.64*stone(fibres*vec2(1.56,.427));
    vec3 carpet=diffuseColor.rgb*(.9+.26*plush+.29*detail+.24*stone(pad*.42));
    float nearEdge=1.-smoothstep(.2,2.6,abs(floorAt.z));
    float backWall=smoothstep(270.,870.,length(floorAt.xz));
    float lightSide=clamp(.86-.00094*pad.x+.00034*pad.y,.48,1.19);
    carpet*=vec3(1.125,1.132,1.17)*lightSide;
    // High pile is groomed by the foot. A close, dark contact and wider
    // occlusion from a raised pad give the toes a sense of height.
    float underToe=gatherContact(puv+shift*.67,2.25).g;
    float rimToe=gatherContact(puv+shift*5.5,4.7).b;
    carpet*=exp(-fade*useMat*vec3(.745,.839,.89)*(.67*underToe+.42*rimToe));
    carpet+=vec3(.0031,.0028,.0026)*max(0.,rimToe-underToe)*fade*useMat;
    vec3 shadowR=exp(-vec3(.84,.91,1.02)*fade*useMat*(1.24*occ0+1.11*occ1+1.23*occ2+.89*occ3));
    color=mix(carpet,vec3(.025,.021,.024),backWall)*shadowR;
    color*=1.-(.43*nearEdge+.156*(1.-step(0.,floorAt.z)))*parlorGlass;
   }
   if(ledgeFloor<1.5&&planeClipping.w!=1.){
   float rimShade=1.-smoothstep(.0,5.,mirrorEdge);
   color=mix(color,vec3(.112,.143,.184),rimShade*.79);
   color+=vec3(.163,.196,.218)*exp(-pow(abs(mirrorEdge-3.6)*1.48,2.));
  }
  if(ledgeFloor>2.5){
    vec2 xy=floorAt.xz;
    float cloud=stone(xy*.016)+.72*stone(xy*.045)+.65*stone(xy*.17);
    float grain=stone(xy*.74);
    float z0=exp(-abs(xy.y)*.048),wallEdge=exp(-abs(xy.y)*.74);
    float outside=smoothstep(-5.,15.,xy.y);
    vec3 tile=diffuseColor.rgb*vec3(1.011,1.035,1.045)*(.72+.082*cloud+.048*grain-.13*outside);
    float join=abs(mod(xy.x+171.,260.)-130.);
    float line=1.-smoothstep(.59,1.91+fwidth(join),join);
    tile*=.74+.37*smoothstep(-150.,102.,-xy.x-.16*xy.y)-.047*line;
    tile*=exp(-fade*vec3(.91,.96,1.)*(1.52*occ0+.95*occ1+.86*occ2+.52*occ3));
    color=mix(tile,vec3(.127,.134,.141),smoothstep(380.,1420.,-xy.y));
    color*=1.-.23*z0-.51*wallEdge;
  }
  if(beachOrigin<-26.&&beachOrigin>-35.){
    vec2 fgr=localFoot*vec2(.025,.71);
    float wood0=stone(fgr*.541)+.54*stone(fgr*.19)+.17*stone(fgr*2.41);
    vec3 ash=vec3(.593,.549,.49)*(.966+.052*wood0+.41*tintNoise);
    ash*=1.025-.43*smoothstep(128.,696.,length(localFoot))-.13*smoothstep(31.,257.,localFoot.x);
    ash*=exp(-fade*vec3(.92,.98,1.03)*(1.61*occ0+1.01*occ1+.74*occ2+.71*occ3));
    color=mix(color,ash,.77);
  }
  if(beachOrigin<-.5&&beachOrigin>-26.){
    vec2 rock=localFoot;
    vec2 section=mat2(.618,.786,-.786,.618)*rock;
    float fine=stone(rock*.77)+.47*stone(rock*1.61);
    float eddy=stone(rock*.019)+.42*stone(rock*.045)+.28*stone(rock*.099);
    float vein=section.x*.12+.95*eddy+1.31*stone(section*vec2(.066,.039));
    float thread=exp(-abs(sin(vein+.61*stone(section*.26)))*12.)*.126;
    vec3 slate=mix(vec3(.26,.327,.383),vec3(.515,.503,.463),smoothstep(-86.,118.,-rock.y));
    slate*=1.+eddy*.21+fine*.126+thread+.068*stone(section*vec2(.063,.491));
    slate*=.81+.24*smoothstep(-172.,36.,rock.x-rock.y*.87);
    slate*=exp(-fade*vec3(.82,.94,1.)*(1.49*occ0+.96*occ1+.84*occ2+.91*occ3));
    float inset=1.-smoothstep(1.31,3.44,mirrorEdge);
    if(planeClipping.w!=1.)slate=slate*(1.-.89*inset)+vec3(.31,.4,.47)*exp(-abs(mirrorEdge-3.66)*1.42);
    color=slate;
  }
  if(beachOrigin<-35.){
    vec2 cloth=localFoot+vec2(.61,1.5);
    vec2 cord=mat2(.88,.474,-.474,.88)*cloth;
    vec2 weave=cord*.374+vec2(stone(cord*.26),stone(cord.yx*.22))*.34;
    vec2 micro=fract(weave)-.5;
    float noise0=rhash(floor(weave));
    float grain=stone(vec2(1.1,2.5)*cord)+.58*stone(cord*.874)+.21*stone(cord*.07);
    float yarn=1.-smoothstep(.21,.50,length(micro*vec2(1.,1.24)));
    float fine=1.-smoothstep(.12,.54,length(fwidth(weave)));
    vec3 tan=vec3(.474,.36,.29);
    tan*=.86+(.23*(yarn-.51)+.32*(noise0-.5)+.34*grain)*fine+.13*stone(cord*.025);
    tan*=clamp(.95+localFoot.y*.001-.00025*localFoot.x,.56,1.18);
    tan*=exp(-fade*vec3(.84,.91,.99)*(1.63*occ0+1.28*occ1+.95*occ2+.82*occ3));
    color=tan;
  }
  outgoingLight=color;
  #include <opaque_fragment>`)
}
const portraitBalance={value:new T.Vector3(1,1,1)}
const foldDials={value:Array.from({length:10},()=>new T.Vector4(0,0,0,.5))}
const barefootSet=skin.onBeforeCompile
skin.onBeforeCompile=(s,r)=>{
 barefootSet.call(skin,s,r)
 s.uniforms.studioTone=studioTone
 s.uniforms.portraitBalance=portraitBalance
 s.uniforms.beachOrigin=beachOrigin;s.uniforms.beachBends=beachBends
 s.vertexShader='varying vec3 beachPos;\n'+s.vertexShader.replace('#include <project_vertex>','beachPos=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
 s.fragmentShader='varying vec3 beachPos;uniform float beachOrigin;uniform vec4 beachBends[30];\n'+s.fragmentShader
 s.uniforms.foldState=foldDials;s.uniforms.rimField=rimSource;s.uniforms.rimFrame=rimFrame
 s.fragmentShader='uniform vec4 foldState[10]; uniform highp sampler2D rimField; uniform vec4 rimFrame[15];\n'+s.fragmentShader.replace('vec3 albedo=sampleFoot.pigment',`
/*CUTICLE*/
/*PLANTAR_BEND*/
   vec3 albedo=sampleFoot.pigment`)
 s.fragmentShader='uniform vec3 portraitBalance;uniform float studioTone;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
  float glancing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
  float grazing=glancing*glancing;
  float tip=smoothstep(123.,175.,local.z+.52*(local.x-150.))*(1.-smoothstep(48.,70.,local.y));
  float softPad=1.-smoothstep(2.,20.,local.y);
  float crestAmount=pow(max(0.,1.-glancing),4.);
  vec3 transmission=mix(vec3(1.,.90,.876),vec3(1.04,.93,1.03),max(0.,studioTone));
  // Wide, coloured fill on the underside mimics the translucent toe pads.
  // Keep the shadow at a real contact outside of the pigment calculation.
  vec3 fillBack=diffuseColor.rgb*transmission*(.044+.052*tip+.072*softPad+.081*grazing);
  outgoingLight+=fillBack;
  float nearGap=clamp(cavity*1.72+grazing*.44,0.,1.);
  float localY=dot(outgoingLight,vec3(.213,.715,.072));
  vec3 glow=diffuseColor.rgb*vec3(1.,.83,.84);
  outgoingLight+=glow*(.036+nearGap*.069)*tip*(1.-smoothstep(.15,.51,localY));
  outgoingLight*=mix(vec3(.99,.98,.981),vec3(.984,1.,1.039),max(0.,studioTone));
  vec3 pink=mix(vec3(1.),vec3(1.018,.955,.939),tip*.6);
  // Modelled sunlight rolls off across the contour while retaining warm bounce.
  float contour=glancing*glancing*(.82+.18*glancing);
  float fold=smoothstep(.075,.33,cavity);
  outgoingLight*=portraitBalance*pink*(1.-vec3(.165,.225,.238)*contour-vec3(.022,.042,.037)*fold);
  outgoingLight+=vec3(.019,.011,.009)*crestAmount*tip;
/*TOE_COLOUR*/
/*PLANTAR_LIGHT*/
/*BLACKWORK*/
  if(beachOrigin<-.5&&beachOrigin>-25.){
    // The shadow side sees the sky. A wide source on the left rolls over
    // the raised toe without a sharp cut-off while the viewpoint turns.
    vec3 lit=normalize(vec3(-.737,.672,.204));
    vec3 eye=normalize(vViewPosition);
    float incidence=dot(lit,normal);
    float line=smoothstep(-.18,.845,incidence);
    float beam=smoothstep(.348,.839,incidence);
    float roll=clamp(dot(eye,normal),0.,1.);
    float lower=1.-smoothstep(2.,23.,vFitted.y);
    float toes=smoothstep(44.,83.,vFitted.z);
    float handwarm=clamp((.99-lower)*.51+.45*toes,0.,1.);
    vec3 shadow=mix(vec3(.691,.762,.912),vec3(.913,.942,1.054),toes);
    vec3 daylight=vec3(1.192,1.167,1.015);
    float hard=pow(max(0.,dot(normalize(eye+lit),normal)),30.);
    float edge=pow(1.-roll,2.54);
    vec2 skinUV=(vFitted.xz+vFitted.y*vec2(.416,.571))*.031;
    vec3 micro=texture(skinSampleMap,vec3(skinUV,0.)).rgb-textureLod(skinSampleMap,vec3(skinUV,0.),5.4).rgb;
    float scale=clamp(1.+dot(micro,vec3(.61,.93,.67)),.87,1.11);
    vec3 modulation=mix(shadow,daylight,.48*line+.51*beam);
    outgoingLight*=modulation*scale;
    outgoingLight+=vec3(.032,.019,.011)*beam+vec3(.049,.037,.035)*hard*scale*handwarm;
    float raised=smoothstep(12.,33.,beachPos.y)*toes;
    float skyside=smoothstep(-.4,.47,dot(normal,normalize(vec3(-.32,.95,.28))));
    outgoingLight+=vec3(.027,.022,.026)*edge*toes;
    outgoingLight+=vec3(.065,.077,.097)*raised*skyside;
    outgoingLight+=vec3(.032,.027,.019)*handwarm*line;
    outgoingLight*=1.-vec3(.125,.073,.026)*smoothstep(98.,183.,vFitted.y)*(1.-beam);
    outgoingLight+=vec3(.023,.009,.005)*smoothstep(.32,.67,incidence)*edge;
  }
  if(beachOrigin<-.5){
    float bandShade=0.,plush=0.;
    for(int j=0;j<28;j++){
      if(j==6||j==13||j==20||j==27)continue;
      vec3 d=beachPos-beachBends[j].xyz;
      vec3 seg=beachBends[j+1].xyz-beachBends[j].xyz;
      vec3 gap=d-seg*clamp(dot(d,seg)/max(.001,dot(seg,seg)),0.,1.);
      float nd=dot(gap,gap);
      bandShade=max(bandShade,.64*exp(-nd*.013)+.22*exp(-nd*.002));
    }
    for(int j=28;j<30;j++){
      vec3 d=beachPos-beachBends[j].xyz;
      plush=max(plush,beachOrigin>-25.?.35*exp(-dot(d,d)*.008):.55*exp(-dot(d,d)*.0018));
    }
    float base=(1.-smoothstep(.2,12.,vFitted.y))*(1.-smoothstep(-5.,34.,beachPos.y));
    outgoingLight*=exp(-vec3(1.4,1.62,1.67)*(bandShade+plush+.82*base));
  }
  #include <opaque_fragment>
  ${highQuality?'gl_FragColor.a=.64;':''}`)
 reflectTint(s)
}
function bareLight(i){
 setLights(i)
 const q=photograph[i],tone=i===1?1:i===2?-1:0
 studioTone.value=tone
 domeLight.color.setHex(q[11]);domeLight.groundColor.setHex(q[12])
 back.color.setHex(i===1?0xd2dcff:0xe7efff)
 sideLight.color.setHex(i===1?0xffcac0:0xffefe6)
 beautyFill.color.setHex(q[13]);scene.environmentIntensity=i===1?.104:.18
 scene.background.setHex(i===1?0x060508:i===2?0xc6c0b9:0xaa9f97)
}
function portraitLight(a,e){
 const c=Math.cos(a),s=Math.sin(a),q=photograph[lighting]
 const [name,x,y,z]=q
 const A=x*c+z*s,B=z*c-x*s
 sun.position.set(A,y,B)
 groundDirection.value.set(A/1380,B/1380)
 back.position.set(5*c-2.25*s,3,-2.25*c-5*s)
 sideLight.position.set(-4*c-6*s,1,-6*c+4*s)
 beautyFill.position.set(Math.sin(a+.26),.10+.26*Math.sin(e),Math.cos(a+.26))
 if(Math.abs(a-lastPortraitAngle)>.000001)renderer.shadowMap.needsUpdate=true
 lastPortraitAngle=a
}
let lastPortraitAngle=-100
bareLight(0)
function showBare(){
 contactPass()
 if(highQuality)studioFrame()
 else studioRender(scene,cam)
}
