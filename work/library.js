export function packSample(color,gray,normal,size,overlap){
  if(!Number.isInteger(size)||!Number.isInteger(overlap)||overlap<2||2*overlap>=size||
      [color,gray,normal].some(a=>a.length!==size*size*4))throw Error('Invalid skin sample dimensions.')
  const width=size-overlap,plane=width*width*4
  const pixels=new Uint8ClampedArray(plane*2)
  const blend=Float32Array.from({length:width},(_,i)=>i<overlap?.5-.5*Math.cos(Math.PI*i/overlap):1)
  const sums=new Float64Array(6)
  const maps=[color,color,color,gray,normal,normal],channels=[0,1,2,1,0,1]
  for(let y=0;y<width;y++)for(let x=0;x<width;x++){
    const a=blend[x],b=blend[y],o=(x+y*width)*4
    const i=(x+y*size)*4,j=x<overlap?i+4*width:i,k=y<overlap?i+4*width*size:i,l=k+j-i
    for(let u=0;u<6;u++){
      const t=maps[u],h=channels[u]
      const dest=o+(u<4?u:plane+u-4)
      pixels[dest]=b*(a*t[i+h]+(1-a)*t[j+h])+(1-b)*(a*t[k+h]+(1-a)*t[l+h])
      sums[u]+=pixels[dest]
    }
  }
  const mean=Array.from(sums,s=>s/(width*width*255))
  // Differentiate after tiling so the gradient wraps at the boundary.
  for(let y=0;y<width;y++)for(let x=0;x<width;x++){
    const i=(y*width+x)*4+3
    const right=x===width-1?i+4-4*width:i+4,left=x===0?i+4*width-4:i-4
    const down=y===width-1?i+4*width-plane:i+4*width,up=y===0?i+plane-4*width:i-4*width
    pixels[i-1+plane]=128+2*(pixels[right]-pixels[left])
    pixels[i+plane]=128+2*(pixels[down]-pixels[up])
  }
  return {data:new Uint8Array(pixels.buffer),width,mean}
}

export const libraryGLSL=`
uniform highp sampler2DArray skinSampleMap;
uniform vec4 skinSample,skinSampleMean,skinSampleMode;
vec2 sampleSlope(vec2 uv){
  vec4 pair=texture(skinSampleMap,vec3(uv,1.));
  vec2 normal=(pair.rg-skinSampleMode.xy)*vec2(-2.,2.);
  vec2 gray=(pair.ba-128./255.)*(255./180.);
  return mix(normal,gray,skinSampleMode.z);
}
void libraryDetail(vec3 p,float zone,float region,inout MicroSample relief,inout vec3 color,inout float rough){
  if(skinSample.x<=0.)return;
  vec3 uv=p/skinSample.x;
  vec3 weights=abs(cross(dFdx(p),dFdy(p)));
  weights/=max(max(weights.x,weights.y),max(weights.z,1.e-16));
  weights*=weights;weights*=weights;weights/=max(dot(weights,vec3(1.)),.00001);
  vec2 u=uv.zy+vec2(.231,.417),v=uv.xz+.617,w=uv.xy+vec2(.384,.766);
  vec4 tile=weights.x*texture(skinSampleMap,vec3(u,0.))+weights.y*texture(skinSampleMap,vec3(v,0.))+weights.z*texture(skinSampleMap,vec3(w,0.));
  vec2 a=sampleSlope(u),b=sampleSlope(v),c=sampleSlope(w);
  vec3 slope=vec3(0.,a.yx)*weights.x+vec3(b.x,0.,b.y)*weights.y+vec3(c,0.)*weights.z;
  relief.slope=mix(relief.slope,clamp(slope,vec3(-.29),vec3(.29))*relief.fade*region,skinSample.y*zone);
  relief.cavity*=1.-.55*skinSample.y;
  rough=clamp(rough+skinSample.z*zone*(tile.a-skinSampleMean.a),.22,.92);
  vec3 mean=max(skinSampleMean.rgb,vec3(.01));
  color*=exp(skinSample.w*2.25*clamp((tile.rgb-mean)/mean,vec3(-.19),vec3(.19)));
  // Calibrate tint relative to the default Petite swatch in linear light.
  color*=mix(vec3(1.),pow(mean/(vec3(231.,187.,170.)/255.),vec3(2.2)),skinSampleMode.w);
}
`
