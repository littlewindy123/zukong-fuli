import * as T from 'three'
import {uni,min,max,clamp,smooth} from './math.js'

// Cast the underside of the posed last into the lining's own coordinates.
// The map remains registered to the seat while the whole shoe is lifted.
export function imprint(bed,sole,nodes){
  const w=128,h=256,n=w*h
  const lowest=new Float32Array(n).fill(150.)
  for(let j=0;j<nodes.length;j+=3){
    const x=Math.round(nodes[j])+64,z=Math.round(nodes[j+2])+104
    if(x<2||x>=w-2||z<=2||z>=h-2||nodes[j+1]>109.)continue
    const k=x+w*z
    lowest[k]=min(lowest[k],nodes[j+1])
  }
  const shade=new Float32Array(n)
  for(let z=2;z<h-2;z++)for(let x=2;x<w-2;x++){
    const k=x+w*z
    let y=lowest[k]
    if(y===150.){
      for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++)y=min(y,lowest[k+v*w+u]+.56)
    }
    if(y>109.)continue
    const d=max(0,y-sole.seat(x-64,z-104)-.58)
    shade[k]=.59*Math.exp(-d*.49)+.41*Math.exp(-d*.076)
  }
  const temp=new Float32Array(n)
  function blur(radius){
    const output=new Float32Array(n),inv=1/(2*radius+1)
    for(let y=0;y<h;y++){
      let sum=0
      for(let x=-radius;x<w;x++){
        if(x+radius<w)sum+=shade[y*w+x+radius]
        if(x>radius)sum-=shade[y*w+x-radius-1]
        if(x>=0)temp[y*w+x]=sum*inv
      }
    }
    for(let x=0;x<w;x++){
      let sum=0
      for(let y=-radius;y<h;y++){
         if(y+radius<h)sum+=temp[(y+radius)*w+x]
         if(y>radius)sum-=temp[(y-radius-1)*w+x]
         if(y>=0)output[y*w+x]=sum*inv
      }
    }
    return output
  }
  const fine=blur(2),broad=blur(7)
  const data=Uint8Array.from(shade,(a,k)=>Math.round(255*clamp(.11*a+.49*fine[k]+.4*broad[k])))
  if(!bed.userData.imprint){
    const tex=new T.DataTexture(data,w,h,T.RedFormat,T.UnsignedByteType)
    tex.minFilter=tex.magFilter=T.LinearFilter
    const fade=uni(0)
    bed.userData.imprint={tex,fade}
    bed.customProgramCacheKey=()=>'silk-patent-fitted'
    const previous=bed.onBeforeCompile
    bed.onBeforeCompile=(s,r)=>{
      previous.call(bed,s,r)
      s.uniforms.liner=uni(tex);s.uniforms.raised=fade
      s.fragmentShader=`uniform sampler2D liner;
        uniform float raised;
      `+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 coord=(hideP.xz+vec2(64.5,104.5))/vec2(128.,256.);
        float shade=texture2D(liner,coord).r;
        float arch=smoothstep(76.,103.,hideP.z-.27*hideP.x);
        shade*=1.-.72*raised*arch;
        outgoingLight*=exp(-shade*vec3(1.04,1.26,1.31));
        #include <opaque_fragment>`)
    }
  }else bed.userData.imprint.tex.image.data=data
  bed.userData.imprint.tex.needsUpdate=true
  return bed.userData.imprint.fade
}
