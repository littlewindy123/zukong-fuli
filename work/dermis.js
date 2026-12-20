import * as T from 'three'
import {packSample,libraryGLSL} from './library.js'
import {footSkinGLSL} from './upstream/src/extremities/foot-skin.js'

export async function material(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=2048
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 const pixels=await Promise.all(['MAP_COLOR','MAP_GRAY','MAP_NORMAL'].map(async encoded=>{
  const decoded=await createImageBitmap(new Blob([Uint8Array.from(atob(encoded),v=>v.charCodeAt(0))],{type:'image/png'}),{colorSpaceConversion:'none'})
  ctx.drawImage(decoded,0,0);decoded.close();return ctx.getImageData(0,0,2048,2048).data
 }))
 const {data,width,mean}=packSample(...pixels,2048,144)
 const tile=new T.DataArrayTexture(data,width,width,2)
 tile.wrapS=tile.wrapT=T.RepeatWrapping
 tile.generateMipmaps=true;tile.minFilter=T.LinearMipmapLinearFilter;tile.magFilter=T.LinearFilter
 tile.needsUpdate=true
 const f=(...x)=>new T.Vector4(...x),v=(x=0,y=x)=>new T.Vector2(x,y)
 const u={
  skinSampleMap:tile,skinSample:f(.112,.76,.56,1.1),skinSampleMean:f(...mean),skinSampleMode:f(mean[4],mean[5],.34,.06),
  footFinish:f(.04,.11,.04,.11),toeMatte:v(.1),studySkin:v(),skinTone:f(.55,.65,1.,0.),footLayer:-1,toeJoints:[v(.95),v(.92),v(.88),v(.84),v(.83)],
  ankleGain:v(.48),dorsalLeft:f(.50,.19,.61,.56),dorsalRight:f(.50,.19,.61,.56),crestLeft:f(.29,.7,.31,.23),crestRight:f(.29,.7,.31,.23)
 }
 const mat=new T.MeshStandardMaterial({color:0xe7beac,roughness:.51})
 mat.userData.settings=u
 mat.onBeforeCompile=shader=>{
  Object.entries(u).forEach(([k,value])=>shader.uniforms[k]={value})
  const vary='varying vec3 vReference; varying vec2 vShade;'
  shader.vertexShader=vary+`
   attribute vec3 anchor;
   attribute vec4 footField,footRelief,footVein,footStyle,shade;
   varying vec4 vFootField,vFootRelief,vFootVein,vFootStyle;
   `+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vReference=anchor;
   vFootField=footField;vFootRelief=footRelief;vFootVein=footVein;vFootStyle=footStyle;vShade=shade.zw;
   `)
  const fields=footSkinGLSL.replace('texture(customLayers,','texture(skinSampleMap,').replace('vTileUV.x','0.').replace('vTileUV.y','0.')
  shader.fragmentShader=vary+`
   uniform vec4 skinTone;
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
   vec3 tint=vec3(.025,-.042,-.026)*distal+vec3(.09,.025,.024)*pad;
   vec3 local=vec3(abs(p.x),p.yz)*1000.;
   vec2 jointCenter=local.x<153.?vec2(137.,182.):local.x<175.?vec2(166.,183.):local.x<189.?vec2(182.5,171.):local.x<201.?vec2(195.,156.):vec2(205.5,138.);
   vec2 d=local.xz-jointCenter;
   float band=exp(-pow(abs(d.x)/(local.x<153.?8.:5.),2.))*smoothstep(10.,19.,local.y);
   float t=d.y+.23*d.x+.028*d.x*d.x+.34*variation.x;
   float folds=exp(-t*t*4.)+.69*exp(-pow(abs(t-1.6),2.)*5.)+.41*exp(-pow(abs(t+1.48),2.)*4.);
   float tissue=band*folds*(1.-smoothstep(.52,1.35,length(fwidth(local))))*skinSample.y;
   sampleFoot.pigment*=1.-tissue*vec3(.10,.16,.13);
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
   vec3 shift=vec3(.016,-.158,-.112)*warmth+vec3(.33,.55,.47)*clamp(blotch,-.16,.16)+vec3(.32,.52,.48)*fine;
   float knuckle=t+.23*sin(1.5*d.x+3.*variation.y);
   float crinkle=joint*pow(.5+.5*cos(knuckle*5.+.67*sin(d.x*1.1)),8.)*crease;
   float ridgeLine=sin(local.y*2.5+.055*local.z+.24*sin(local.x*.68)+1.5*variation.x);
   float wrinkle=heel*(1.-pad)*pow(.5+.5*ridgeLine,6.)*crease;
   shift-=vec3(.095,.14,.119)*(crinkle+wrinkle+pores*.81);
   sampleFoot.pigment*=exp(shift*detailGain);
   sampleFoot.rough+=.04*heel+.037*ankleBand-.03*joint+.06*fine;
   sampleFoot.relief.slope.y+=detailGain*.085*wrinkle;
   sampleFoot.relief.slope.z+=detailGain*.062*crinkle;
   sampleFoot.relief.slope+=vec3(.15,.14,.11)*detailGain*pores;
   sampleFoot.pigment*=exp(vec3(.032,-.015,-.06)*pad);


   
   float cavity=clamp(vShade.x*1.23+vShade.y*.72+recess*.46,0.,.81);
   // Colour changes around shallow bony and vascular regions.
   float dorsal=footTop*smoothstep(19.,87.,local.z)*(1.-distal);
   float sheathing=exp(-pow(abs((local.y-316.)/118.),2.))*smoothstep(-4.,37.,local.z);
   float flush1=skinTone.y*(.82*distal+.85*joint+.43*ankleBand+.66*heel);
   float capillaries=texture(skinSampleMap,vec3(mm*.0029+.7,0.)).r-skinSampleMean.r;
   vec3 absorption=vec3(.064,-.075,-.099)*flush1+vec3(-.008,.025,.036)*dorsal;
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
   sampleFoot.relief.slope*=1.-legMask*.52;
   cavity*=1.-legMask*.95;
   diffuseColor.rgb=sampleFoot.pigment*exp(tint)*(1.-cavity*vec3(.86,1.,1.));
   roughnessFactor=clamp(sampleFoot.rough+.04*pad+.14*cavity,.29,.83);
   vec3 slope=normalMatrix*sampleFoot.relief.slope;
   normal=normalize(normal-(slope-normal*dot(slope,normal))*1.18);
   `)
  shader.fragmentShader='uniform mat3 normalMatrix;\n'+shader.fragmentShader

  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*vec3(.026,.012,.007)*(.52+.48*(1.-abs(dot(normal,normalize(vViewPosition)))));
   #include <opaque_fragment>`)
 }
 mat.userData.relief=new T.Matrix3()
 return mat
}
