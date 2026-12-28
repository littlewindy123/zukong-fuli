import * as T from 'three'
import {V,M,uni,min,max} from './math.js'

// The virtual lens lives below y=0; the user camera never changes sides.
// Render just the reflected scene once, then broaden the lobe by measured
// height and the local grain of the receivers in the floor material.
export function createMirror(env,type){
 const {renderer,scene,settings}=env
 const reflected=new T.PerspectiveCamera(),aim=V()
 const target=new T.WebGLRenderTarget(2,2,{type,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
 target.depthTexture=new T.DepthTexture(2,2)
 Object.assign(settings,{
    reflection:uni(target.texture),refDepth:uni(target.depthTexture),
    mirrorVP:uni(M()),refLens:uni(V()),reflectionGain:uni(1.)
 })
 function size(w,h){
    const r=min(.6,Math.sqrt(635000/(w*h)))
    target.setSize(max(2,Math.round(r*w)),max(2,Math.round(r*h)))
 }
 function draw(floor,view,width){
    if(settings.reflectionGain.value<.001)return
    const cam=env.camera
    reflected.copy(cam,false)
    reflected.position.y*=-1
    reflected.up.set(0,1,0)
    aim.copy(view.focus);aim.y*=-1
    reflected.lookAt(aim)
    if(reflected.view)reflected.view.offsetY*=-1
    reflected.updateProjectionMatrix();reflected.updateMatrixWorld(true)
    settings.mirrorVP.value.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse)
    settings.refLens.value.set(reflected.near,reflected.far,target.width/width)
    const guide=env.guides?.root,was=guide?.visible
    if(guide)guide.visible=false
    floor.visible=false
    try{
       renderer.setRenderTarget(target);renderer.render(scene,reflected)
    }finally{
       floor.visible=true
       if(guide)guide.visible=was
    }
 }
 return {size,draw,target}
}
export const reflectionUniforms=`
   uniform float reflectionGain;
   uniform sampler2D reflection,refDepth;
   uniform mat4 mirrorVP;
   uniform vec3 refLens;
`
export const varnish=`
  if(reflectionGain>.001){
    vec4 mirrored=mirrorVP*vec4(plank,1.);
    vec2 uv=mirrored.xy/max(mirrored.w,.01)*.5+.5;
    float d=texture2D(refDepth,uv).r;
    float z=refLens.x*refLens.y/max(.0001,refLens.y-d*(refLens.y-refLens.x));
    float height=max(0.,cameraPosition.y*(z/max(1.,mirrored.w)-1.));
    float coat=room>1.5?1.:0.;
    float burr=room>1.5?.0:(fibre-.5);
    // An out-of-focus silhouette must not use one blur radius on the
    // subject and a completely different one one pixel to its side.
    float forward=dot(plank.xz,normalize(cameraPosition.xz+vec2(.0001)));
    float angle=abs(dot(normal,normalize(vViewPosition)));
    float cone=clamp((forward+21.)*angle+9.,0.,224.);
    float blendHeight=mix(min(height,37.),cone,.83);
    float radius=(1.14+blendHeight*mix(.367,.139,coat))*refLens.z;
    float lod=clamp(log2(max(1.,radius))+1.02-.74*burr,.2,6.12);
    uv+=burr*vec2(.0012,.0084);
    vec3 reflectionColor=textureLod(reflection,uv,lod).rgb;
    reflectionColor=mix(reflectionColor,textureLod(reflection,uv,min(6.,lod+1.22)).rgb,.29);
    float dotV=angle;
    float eye=pow(1.-clamp(dotV,0.,1.),3.2);
    float amount=(room>1.5?.233+.159*eye:room>.5?.047+.084*eye:.047+.113*eye);
    amount*=1.-.43*smoothstep(91.,290.,length(plank.xz)*.57);
    float intact=room>1.5?1.:crevice*.82+.18;
    vec3 tint=room>1.5?vec3(.98,.98,1.):vec3(1.,.88,.751);
    outgoingLight=mix(outgoingLight,min(vec3(2.),reflectionColor)*tint,reflectionGain*amount*intact);
  }
`
