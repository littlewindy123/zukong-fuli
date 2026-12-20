import * as T from 'three'
import {footVeinPaths,veinSpan} from './upstream/src/extremities/foot-veins.js'

// The reference program emits dozens of copies of one Hermite section.
// Keep its actual 5-decimal coefficients and coverage function. A compact
// float table is sufficient to parameterise the original function body.
function tubeData(){
 const data=new Float32Array((footVeinPaths.length+footVeinPaths.reduce((n,r)=>n+r.points.length-1,0))*16)
 let next=footVeinPaths.length
 for(const [row,path] of footVeinPaths.entries()){
  data.set(path.visibility.map(c=>+c.toFixed(2)),16*row)
  data.set([next,path.points.length-1,+path.fine],16*row+4)
  for(let k=0;k<path.points.length-1;k++){
    const span=veinSpan(path.points,k)
    for(let j=0;j<4;j++)data.set(span[j].map(t=>+t.toFixed(5)),16*next+4*j)
    next++
  }
 }
 const tex=new T.DataTexture(data,4,next,T.RGBAFormat,T.FloatType)
 tex.magFilter=tex.minFilter=T.NearestFilter
 tex.generateMipmaps=false;tex.needsUpdate=true
 return tex
}
const instruction=`
  for(int route=0;route<footRouteCount;route++){
    vec4 masks=texelFetch(footNetwork,ivec2(0,route),0);
    vec3 addr=texelFetch(footNetwork,ivec2(1,route),0).xyz;
    float gain=dot(blend,masks);
    if(addr.z>.5)gain*=style.y;
    if(gain>.001){
       vec4 path=vec4(0.);
       int row=int(addr.x);
       int end=row+int(addr.y);
       for(;row<end;row++){
          vec4 basis=texelFetch(footNetwork,ivec2(0,row),0);
          vec3 curve=texelFetch(footNetwork,ivec2(1,row),0).xyz;
          vec4 shape=texelFetch(footNetwork,ivec2(2,row),0);
          vec4 rates=texelFetch(footNetwork,ivec2(3,row),0);
          footSpan(path,uv,pixel,w,branch,basis,curve,shape,rates);
       }
       path*=gain;
       field+=vec4(path.x,path.y*path.yzw);
    }
  }
`
export function tubeProgram(source,u){
 const head=source.indexOf('  float gain;',source.indexOf('vec3 footVessels('))
 const tail=source.indexOf('  field.y=sqrt(field.y);',head)
 if(head<0||tail<=head)throw Error('Unexpected foot skin source')
 u.footNetwork=tubeData()
 u.footRouteCount=footVeinPaths.length
 return 'uniform sampler2D footNetwork; uniform int footRouteCount;\n'+source.slice(0,head)+instruction+source.slice(tail)
}
