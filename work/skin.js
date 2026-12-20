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
  footFinish:f(.04,.11,.04,.11),toeMatte:v(.1),studySkin:v(),footLayer:-1,toeJoints:[v(.95),v(.92),v(.88),v(.84),v(.83)],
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
   struct MicroSample {vec3 slope;float fade;float cavity;};
   struct SkinSample {vec3 pigment;float rough;float oil;float height;MicroSample relief;vec2 variation;};
   float skinMask(){return 1.;}
   `+libraryGLSL+fields+shader.fragmentShader
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec3 p=vReference;
   vec2 st=vec2(p.x+.25*p.y,p.z+.82*p.y);
   vec4 patchA=texture(skinSampleMap,vec3(st*3.5,0.));
   vec4 patchB=texture(skinSampleMap,vec3(st*8.9+.25,0.));
   vec2 variation=clamp(vec2(patchA.g-skinSampleMean.g,patchB.b-skinSampleMean.b)*2.8,vec2(-.27),vec2(.27));
   SkinSample sampleFoot=SkinSample(diffuseColor.rgb,roughnessFactor,.24,0.,MicroSample(vec3(0.),1.,1.),variation);
   libraryDetail(p,1.,1.,sampleFoot.relief,sampleFoot.pigment,sampleFoot.rough);
   float specFoot=1.,recess=0.;
   footSkin(sampleFoot,p,specFoot,recess);
   float pad=1.-smoothstep(.002,.02,p.y);
   float distal=smoothstep(.137,.196,p.z+.51*(-p.x-.14));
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
   float cavity=clamp(vShade.x*1.43+vShade.y*.82+recess*.48,0.,.89);
   diffuseColor.rgb=sampleFoot.pigment*exp(tint)*(1.-cavity*vec3(.86,1.,1.));
   roughnessFactor=clamp(sampleFoot.rough+.04*pad+.14*cavity,.29,.83);
   vec3 slope=normalMatrix*sampleFoot.relief.slope;
   normal=normalize(normal-(slope-normal*dot(slope,normal))*.87);
   `.replace('normalMatrix*sampleFoot.relief.slope','uRelief*sampleFoot.relief.slope'))
  shader.fragmentShader='uniform mat3 uRelief;\n'+shader.fragmentShader
  shader.uniforms.uRelief={value:mat.userData.relief}
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*vec3(.081,.036,.032)*(.52+.48*(1.-abs(dot(normal,normalize(vViewPosition)))));
   #include <opaque_fragment>`)
 }
 mat.userData.relief=new T.Matrix3()
 return mat
}
