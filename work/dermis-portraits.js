import * as T from 'three'
import {packSample,libraryGLSL} from './library.js'
import {tubeProgram} from './tissue-program.js'
import {footSkinGLSL} from './upstream/src/extremities/foot-skin.js'

export async function material(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=2048
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 const asBytes=encoded=>{
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(encoded)
  const text=atob(encoded),a=new Uint8Array(text.length)
  for(let k=0;k<a.length;k++)a[k]=text.charCodeAt(k)
  return a
 }
 const pixels=await Promise.all(['MAP_COLOR','MAP_GRAY','MAP_NORMAL'].map(async encoded=>{
  const decoded=await createImageBitmap(new Blob([asBytes(encoded)],{type:'image/png'}),{colorSpaceConversion:'none'})
  ctx.drawImage(decoded,0,0);decoded.close();return ctx.getImageData(0,0,2048,2048).data
 }))
 const {data,width,mean}=packSample(...pixels,2048,144)
 const tile=new T.DataArrayTexture(data,width,width,2)
 tile.wrapS=tile.wrapT=T.RepeatWrapping
 tile.generateMipmaps=true;tile.minFilter=T.LinearMipmapLinearFilter;tile.magFilter=T.LinearFilter
 tile.needsUpdate=true
 const f=(...x)=>new T.Vector4(...x),v=(x=0,y=x)=>new T.Vector2(x,y)
 const u={nearTissue:Array.from({length:36},()=>f(0,0,0,0)),padLandmarks:Array.from({length:5},()=>f(0,0,0,0)),plantarResponse:f(0,0,0,0),paneDensity:v(0,0),
  skinSampleMap:tile,skinSample:f(.112,.76,.56,1.1),skinSampleMean:f(...mean),skinSampleMode:f(mean[4],mean[5],.34,.06),
  footFinish:f(.04,.11,.04,.11),toeMatte:v(.1),studySkin:v(),skinTone:f(.55,.65,1.,0.),footLayer:-1,toeJoints:[v(.95),v(.92),v(.88),v(.84),v(.83)],
  ankleGain:v(.48),dorsalLeft:f(.50,.19,.61,.56),dorsalRight:f(.50,.19,.61,.56),crestLeft:f(.29,.7,.31,.23),crestRight:f(.29,.7,.31,.23)
 }
 const mat=new T.MeshStandardMaterial({color:0xe7beac,roughness:.51})
 const skinProgram=tubeProgram(footSkinGLSL,u)
 mat.userData.settings=u
 mat.onBeforeCompile=shader=>{
  Object.entries(u).forEach(([k,value])=>shader.uniforms[k]={value})
  const vary='uniform vec2 paneDensity; varying float vPaneDistance; varying vec3 vFitted; varying vec3 vReference; varying vec2 vShade; varying float vStudioHeight; varying float vWithShell;'
  shader.vertexShader=vary+`
   uniform vec4 plantarResponse;
   attribute vec3 anchor;
   attribute vec4 footField,footRelief,footVein,footStyle,shade;
   varying vec4 vFootField,vFootRelief,vFootVein,vFootStyle;
   `+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vFitted=position;vReference=anchor;
   vFootField=footField;vFootRelief=footRelief;vFootVein=footVein;vFootStyle=footStyle;vShade=shade.zw;
   `)
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
   vStudioHeight=200.;vPaneDistance=180.;
   vWithShell=determinant(mat3(modelMatrix))<0.?1.:0.;
   if(plantarResponse.z>2.5&&abs(vWithShell+2.-plantarResponse.w)<.5){
     vec3 gN=vec3(modelMatrix[0].z,modelMatrix[1].z,modelMatrix[2].z);
     float dz=max(0.,-dot(transformed,gN)-modelMatrix[3].z);
     float p=clamp(paneDensity.x,0.,1.);
     float reach=p*(1.-smoothstep(3.4,11.6,dz));
     float delta=max(0.,dz-.022);
     float dist=dz-reach*min(delta*(1.-exp(-2.48*p)),2.31*p);
     vec3 skinN=normalize(objectNormal);
     vec3 lateral=skinN-dot(skinN,gN)*gN;
     float nearPlane=sin(3.1415926*clamp((dz-.11)/9.5,0.,1.));
     transformed+=(dz-dist)*gN+.39*reach*nearPlane*lateral;
     vPaneDistance=dist;
   }
   else if(plantarResponse.z>.5){
    // The load is carried by the underside of the skin. Flatten the
    // contact patch and return a little volume to the rim of the pad.
    vec3 upLocal=vec3(modelMatrix[0].y,modelMatrix[1].y,modelMatrix[2].y);
    float above=max(0.,dot(transformed,upLocal)+modelMatrix[3].y);
    float footprint=1.-smoothstep(2.1,8.9,above);
    float squeeze=(1.-exp(-above*.487))*1.328*footprint+min(.04,above*.32)*footprint;
    vec3 surfaceN=normalize(objectNormal);
    vec3 sideN=surfaceN-dot(surfaceN,upLocal)*upLocal;
    float cushion=sin(3.14159*clamp(above/8.5,0.,1.));
    transformed+=.443*sideN*cushion-squeeze*upLocal;
    vStudioHeight=above-squeeze;
   }
   #include <project_vertex>
  `)
  const fields=skinProgram.replace('texture(customLayers,','texture(skinSampleMap,').replace('vTileUV.x','0.').replace('vTileUV.y','0.')
  shader.fragmentShader=vary+`
   uniform vec4 skinTone;
   uniform vec4 nearTissue[36]; uniform vec4 plantarResponse;uniform vec4 padLandmarks[5];
   struct MicroSample {vec3 slope;float fade;float cavity;};
   struct SkinSample {vec3 pigment;float rough;float oil;float height;MicroSample relief;vec2 variation;};
   float skinMask(){return 1.;}
   `+libraryGLSL+fields+shader.fragmentShader
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec3 p=vReference;
   float legMask=smoothstep(.078,.185,p.y);
   vec3 originalTint=diffuseColor.rgb;
   vec2 st=vec2(p.x+.25*p.y,p.z+.82*p.y);
   vec4 patchA=texture(skinSampleMap,vec3(st*3.5,0.));
   vec4 patchB=texture(skinSampleMap,vec3(st*8.9+.25,0.));
   vec2 variation=clamp(vec2(patchA.g-skinSampleMean.g,patchB.b-skinSampleMean.b)*2.8,vec2(-.27),vec2(.27));
   SkinSample sampleFoot=SkinSample(diffuseColor.rgb,roughnessFactor,.24,0.,MicroSample(vec3(0.),1.,1.),variation);
   libraryDetail(p+vec3(.041,.007,.032)*skinTone.z,1.,1.,sampleFoot.relief,sampleFoot.pigment,sampleFoot.rough);
   float specFoot=1.,recess=0.;
   footSkin(sampleFoot,p,specFoot,recess);
   float pad=1.-smoothstep(.002,.02,p.y);
   float distal=smoothstep(.137,.196,p.z+.51*(abs(p.x)-.14));
   vec3 tint=vec3(.041,-.025,-.011)*distal+vec3(.059,.045,.032)*pad;
   vec3 local=vec3(abs(p.x),p.yz)*1000.;
   vec2 jointCenter=local.x<153.?vec2(137.,182.):local.x<175.?vec2(166.,183.):local.x<189.?vec2(182.5,171.):local.x<201.?vec2(195.,156.):vec2(205.5,138.);
   vec2 d=local.xz-jointCenter;
   float band=exp(-pow(abs(d.x)/(local.x<153.?8.:5.),2.))*smoothstep(10.,19.,local.y);
   float t=d.y+.23*d.x+.028*d.x*d.x+.34*variation.x;
   float folds=exp(-t*t*4.)+.69*exp(-pow(abs(t-1.6),2.)*5.)+.41*exp(-pow(abs(t+1.48),2.)*4.);
   float tissue=band*folds*(1.-smoothstep(.52,1.35,length(fwidth(local))))*skinSample.y;
   sampleFoot.pigment*=1.-tissue*vec3(.115,.175,.153);
   sampleFoot.relief.slope.z+=.14*band*(t*exp(-t*t*4.)*4.+(t-1.6)*exp(-pow(abs(t-1.6),2.)*5.)*3.)*skinSample.y;
      float detailGain=skinSample.y;
   float ankleBand=exp(-pow(abs((local.y-78.)/32.),2.))*exp(-pow(abs(local.z/43.),2.));
   float heel=(1.-smoothstep(-12.,23.,local.z))*(1.-smoothstep(23.,63.,local.y));
   float footTop=(1.-smoothstep(66.,113.,local.y))*smoothstep(8.,28.,local.y);
   float crease=1.-smoothstep(.3,1.6,length(fwidth(local)));
   float joint=band*exp(-.034*t*t);
   float warmth=skinTone.y*(.78*joint+.52*heel+.31*ankleBand+.47*distal+.23*pad+.39*exp(-pow(abs((local.y-466.)/41.),2.)));
   vec2 broad=vec2(local.x+local.y*.18,local.z+local.y*.89);
   vec2 mm=broad+skinTone.z*vec2(83.,57.);
   float blotch=(texture(skinSampleMap,vec3(mm*.006,0.)).g-skinSampleMean.g)*2.8;
   float fine=(texture(skinSampleMap,vec3(mm*.013,0.)).a-skinSampleMean.a);
   float dots=fract(sin(dot(floor(mm*1.7),vec2(75.13,32.753)))*397.31);
   float pores=exp(-55.*dot(fract(mm*1.7)-.5,fract(mm*1.7)-.5))*smoothstep(.56,.98,dots)*crease;
   vec3 shift=vec3(.032,-.125,-.084)*warmth+vec3(.33,.55,.47)*clamp(blotch,-.16,.16)+vec3(.32,.52,.48)*fine;
   float knuckle=t+.23*sin(1.5*d.x+3.*variation.y);
   float crinkle=joint*pow(.5+.5*cos(knuckle*5.+.67*sin(d.x*1.1)),8.)*crease;
   float ridgeLine=sin(local.y*2.68+.32*local.z+.85*sin(local.x*.24)+3.7*variation.x+.06*local.y*sin(local.z*.183));
   float wrinkle=.62*heel*(1.-pad)*pow(.5+.5*ridgeLine,7.)*crease*(.77+2.*variation.y);
   shift-=vec3(.119,.172,.152)*(crinkle+wrinkle+pores*.95);
   sampleFoot.pigment*=exp(shift*detailGain);
   sampleFoot.rough+=.04*heel+.037*ankleBand-.03*joint+.06*fine;
   sampleFoot.relief.slope.y+=detailGain*.085*wrinkle;
   sampleFoot.relief.slope.z+=detailGain*.062*crinkle;
   sampleFoot.relief.slope+=vec3(.15,.14,.11)*detailGain*pores;
   sampleFoot.pigment*=exp(vec3(.032,-.015,-.06)*pad);


   
   float cavity=clamp(vShade.x*.77+vShade.y*.46+recess*.178,0.,.34);
   // Colour changes around shallow bony and vascular regions.
   float dorsal=footTop*smoothstep(19.,87.,local.z)*(1.-distal);
   float sheathing=exp(-pow(abs((local.y-316.)/118.),2.))*smoothstep(-4.,37.,local.z);
   float flush1=skinTone.y*(.73*distal+.89*joint+.39*ankleBand+.57*heel);
   float capillaries=texture(skinSampleMap,vec3(mm*.0029+.7,0.)).r-skinSampleMean.r;
   vec3 absorption=vec3(.059,-.061,-.068)*flush1+vec3(-.008,.025,.036)*dorsal;
   absorption+=vec3(.55,.91,1.12)*clamp(capillaries,-.098,.098);
   absorption+=vec3(.047,-.007,-.023)*exp(-pow(abs((local.y-455.)/29.),2.));
   sampleFoot.pigment*=exp(absorption*detailGain);
   sampleFoot.rough-=.051*dorsal+.039*sheathing+.015*ankleBand;
   
   // The foot skin sample contains baked broad-scale tonal changes. Retain only its
   // fine detail on long limbs to avoid repeating patches along the leg.
   vec2 limbUV=vec2(p.x*.79+p.z*.47,p.y+.14*p.z)/.137;
   vec3 microGrain=texture(skinSampleMap,vec3(limbUV,0.)).rgb-textureLod(skinSampleMap,vec3(limbUV,0.),6.).rgb;
   float kneeColor=exp(-pow(abs((local.y-447.)/43.),2.));
   vec3 limbPigment=originalTint*exp((clamp(microGrain,vec3(-.09),vec3(.09))*2.2+vec3(.018,-.08,-.058)*kneeColor*skinTone.y)*detailGain);
   sampleFoot.pigment=mix(sampleFoot.pigment,limbPigment,legMask*.79);
   sampleFoot.rough=mix(sampleFoot.rough,roughnessFactor+.028,legMask*.8);
   sampleFoot.relief.slope*=.93-legMask*.39;
   cavity*=1.-legMask*.95;
   // Keep capillary red in the tips; do not multiply green out of them
   // a second time. Subsurface attenuation tints shallow inter-digital folds.
   // Curved transverse flex lines in the rest skin coordinates. Their depth
   // responds to the actual distal flexion. Derivatives attenuate at distance.
   float rosyPads=0.;
   float reliefMM=0.;
   float lower=(1.-smoothstep(4.,24.,vFitted.y))*(plantarResponse.x>2.5?1.82:plantarResponse.x);
   vec2 uvSole=vFitted.xz;
   // Rest-space curvature follows the same five distal joints as the mesh.
   // Avoid a screen-fixed pattern when the foot or camera rotates.
   if(plantarResponse.x>0.){
    float u=vFitted.x;
    float v=vFitted.z;
    float compress=clamp(plantarResponse.y,0.,1.);
    float angleFoot=length(fwidth(uvSole));
    float ridgeAA=1.-smoothstep(.67,2.38,angleFoot);
    vec2 trackS=vec2(u+.07*v,v-.16*u);
    float noise1=texture(skinSampleMap,vec3(trackS*.021+.18,0.)).b-skinSampleMean.b;
    float noise2=texture(skinSampleMap,vec3(trackS*.006+skinTone.z*.09,0.)).g-skinSampleMean.g;
    float cloud=clamp(.26*variation.x+noise1*1.4+noise2*1.93,-.155,.155);
    float heelVol=exp(-pow(abs((u-4.)/25.),2.)-pow(abs((v+80.)/29.),2.));
    float ballVol=exp(-pow(abs((v-43.-u*.3)/24.),2.)-pow(abs(u/42.),4.));
    float inner=exp(-pow(abs((v-52.)/23.),2.)-pow(abs((u-26.)/17.),2.));
    float outer=exp(-pow(abs((v-36.)/22.),2.)-pow(abs((u+24.)/18.),2.));
    float waistVol=exp(-pow(abs((v+17.)/41.),2.)-pow(abs((u-5.)/38.),2.));
    float digit=0.,shadeFold=0.,microSkin=0.,roll=0.;
    for(int j=0;j<5;j++){
      vec4 focus=padLandmarks[j];
      vec2 q=(uvSole-focus.xy)/focus.zw;
      float h=q.x,k=q.y;
      float dist=dot(q,q);
      float cushion=exp(-.71*dist);
      digit=max(digit,cushion);
      float t0=(k+1.08-.13*h+.13*h*h)*focus.w+.38*cloud;
      float band0=exp(-t0*t0*.65)+.57*exp(-pow(abs(t0-2.17),2.)*1.7);
      shadeFold+=band0*exp(-h*h*1.44);
      float ripple=length(vec2(q.x*.88-.13,q.y-.12))+noise1*.067;
      microSkin+=pow(.5+.5*sin(ripple*89.+(.55*sin(3.*h)+.5*cos(7.*k))),3.)*cushion;
    }
    float d1=v-65.-.32*u+.0045*u*u+1.65*sin(u*.1+.4)+cloud*.94;
    float d2=v-36.-.22*u-.0052*u*u+cloud*.68;
    float m1=(exp(-d1*d1*.23)+.43*exp(-pow(abs(d1-3.52),2.)*.54))*exp(-pow(abs(u/35.),4.));
    float m2=exp(-pow(abs(d2),2.)*.34)*exp(-pow(abs((u+11.)/24.),2.));
    float transition=v+3.-.44*u-.0048*u*u+1.5*noise1+.45*sin(.27*u+.09*v);
    float arch=0.;
    for(int n=0;n<9;n++){
      float j=float(n);
      float cut=transition+(j-3.8)*6.3+2.05*sin(j*2.85+.061*u)+.0017*(j-4.)*u*u;
      float lane=exp(-cut*cut*(.64+.17*cos(3.1*j)));
      float fade=exp(-pow(abs((u+cos(8.*j)*9.+3.)/21.),2.));
      arch+=lane*fade*(.32+.74*(.5+.5*sin(1.65*j+.94)));
    }
    float flexLine=(shadeFold*1.18+m1*.72+m2*.28+arch*.54*waistVol)*ridgeAA;
    float fingerprint=(1.-smoothstep(.17,.66,angleFoot))*microSkin;
    float warmed=clamp(digit*1.2+.74*ballVol+.67*inner+.37*outer+heelVol*1.06,0.,1.1);
    float spreadRosy=.15+.4*ballVol+.69*digit+.54*heelVol+.38*inner+.23*outer;
    float factor=lower*(.81+.47*compress);
    float groove=flexLine*factor;
    vec3 flushColor=vec3(.165,-.304,-.185)*warmed+vec3(.008,.052,.076)*waistVol;
    sampleFoot.pigment*=exp(lower*(flushColor+vec3(.27,.48,.46)*cloud)-groove*vec3(.241,.367,.29));
    sampleFoot.rough+=lower*(.023-.121*warmed+.05*cloud);
    reliefMM=lower*(cloud*.17+fingerprint*.02)-groove*.18;
    rosyPads=lower*spreadRosy;
   }
   vec3 albedo=sampleFoot.pigment*exp(tint);
   vec3 tissueBase=originalTint*(1.+vec3(.022,-.060,-.027)*distal);
   float smoothness=smoothstep(.10,.40,cavity);
   float topUp=(.112+.15*distal+.09*pad)*(1.-.76*legMask);
   albedo=mix(albedo,tissueBase,topUp);
   diffuseColor.rgb=albedo*exp(-cavity*vec3(.73,1.,.98));
   roughnessFactor=clamp(sampleFoot.rough+.04*pad+.14*cavity,.29,.83);
   vec3 slope=normalMatrix*sampleFoot.relief.slope;
   normal=normalize(normal-(slope-normal*dot(slope,normal))*1.18);
   vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
   vec3 ca=cross(sy,normal),cb=cross(normal,sx);
   float faceDir=dot(sx,ca);
   vec3 bump=sign(faceDir)*(dFdx(reliefMM)*ca+dFdy(reliefMM)*cb);
   normal=normalize(normal-clamp(bump/max(abs(faceDir),.00001),vec3(-.22),vec3(.22)));
   `)
  shader.fragmentShader='uniform mat3 normalMatrix;\n'+shader.fragmentShader

  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`

   if(plantarResponse.x>.5){
    float tissueOcclusion=0.;
    vec3 softNormal=normalize(vNormal);
    vec3 sourcePoint=-vViewPosition;
    // The 36 tissue samples live at the physical positions. For a mirror
    // bounce reflect the query into that same space, preserving the distance
    // and incidence angle at every fingertip-sized contact.
    if(plantarResponse.z>1.5&&plantarResponse.z<2.5){
      vec3 planeN=viewMatrix[2].xyz;
      float depth=dot(sourcePoint,planeN)+cameraPosition.z;
      if(depth<0.){
        sourcePoint-=2.*depth*planeN;
        softNormal=reflect(softNormal,planeN);
      }
    }
    for(int t=0;t<36;t++){
     vec4 target=nearTissue[t];
     vec3 toOther=target.xyz-sourcePoint;
     float rr=target.w*target.w;
     float d2=max(.81*rr,dot(toOther,toOther))+.001;
     float cs=dot(toOther,softNormal)*inversesqrt(d2);
     float area=rr/d2;
     tissueOcclusion+=max(0.,cs+.096)*area*smoothstep(.022,.15,area);
    }
    float aoAmount=1.-exp(-1.16*tissueOcclusion);
    float backFade=smoothstep(343.,878.,length(vViewPosition));
    float skinEdge=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.);
    outgoingLight*=exp(-vec3(.42,.52,.50)*aoAmount-vec3(.144,.141,.135)*backFade);
    outgoingLight+=vec3(.022,.005,.002)*skinEdge*distal;
   }
   if(plantarResponse.z>.5){
    float padH=max(0.,vStudioHeight);
    float inset=1.-smoothstep(.01,7.7,padH);
    vec3 card=vec3(.21,.34,.36)*inset;
    float edgePulse=exp(-pow(abs(padH-3.67)*.37,2.))*smoothstep(33.,76.,vFitted.z);
    // Cuff shade and a contact line beneath the fitted shell strand.
    float cuff=(1.-step(1.5,plantarResponse.z))*smoothstep(125.,164.,vFitted.y+4.5*sin(.067*vFitted.x));
    float shellRadius=length(vFitted.xz-vec2(9.,-68.));
    float shellDepth=113.-6.4*(vFitted.z+68.)/max(1.,shellRadius)+1.7*(vFitted.x-10.)/max(1.,shellRadius);
    float shadowShell=exp(-pow(abs(vFitted.y-shellDepth+1.2)/4.1,2.))*(1.-step(1.5,plantarResponse.z))*plantarResponse.w*vWithShell;
    float jewellery=0.;
    for(int j=1;j<5;j++){
      if(j==3)continue;
      vec4 mark=padLandmarks[j];
      float yd=vFitted.z-mark.y+(j==1?13.4:j==2?10.8:9.35);
      float dx=(vFitted.x-mark.x)/(mark.z*1.27);
      jewellery+=exp(-pow(abs(yd)/1.86,2.)-pow(abs(dx),4.))*smoothstep(5.,11.,vFitted.y);
    }
    shadowShell+=jewellery*.92*(1.-step(1.5,plantarResponse.z))*plantarResponse.w*vWithShell;
    vec3 skinShadow=vec3(.245,.317,.318)*shadowShell+vec3(.65,.73,.74)*cuff;
    outgoingLight*=exp(-card-skinShadow+vec3(.065,-.047,-.05)*edgePulse);
    outgoingLight+=vec3(.004,.002,.001)*edgePulse;
   }
   outgoingLight+=rosyPads*vec3(.044,.006,.007);
   outgoingLight+=diffuseColor.rgb*vec3(.026,.012,.007)*(.52+.48*(1.-abs(dot(normal,normalize(vViewPosition)))));
   #include <opaque_fragment>`)
 }
 mat.userData.relief=new T.Matrix3()
 return mat
}
