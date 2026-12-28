import * as T from 'three'
import {mesh,uni} from './math.js'

// Sparks and overlapping tongues of light stay inside the firebox. Their
// luminance drives the same highlight roll-off as the polished foreground.
export function hearth(back,timer){
 const shader=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{time:timer},
    vertexShader:`varying vec2 tc;void main(){tc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 tc;
    uniform float time;
    float hash(vec2 a){vec3 q=fract(a.xyx*.1031);q+=dot(q,q.yzx+29.2);return fract((q.x+q.y)*q.z);}
    float n(vec2 x){
       vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
       return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
       vec2 uv=tc*vec2(2.,1.)-vec2(1.,0.);
       float t=time*.94;
       float h=uv.y;
       float a=n(uv*vec2(5.8,4.)+vec2(.63*t,-t*2.81));
       float b=n(uv*vec2(10.,5.)+vec2(a*1.2,-3.5*t));
       float f=n(uv*vec2(16.4,12.5)+vec2(.48*t+1.86*b,-5.6*t));
       float logEdge=max(.0,1.-uv.x*uv.x*1.44);
       float column=.86*logEdge*(.46*a+.42*b+.12*f)+.07;
       float crest=column-h;
       float body=smoothstep(-.133,.21,crest);
       float d=length(uv*vec2(.78,1.26)+vec2(0.,-.21));
       vec3 fire=vec3(1.23,.14,.012)*body+vec3(3.14,.714,.047)*pow(body,4.);
       fire+=vec3(.694,.135,.021)*exp(-5.2*d*d);
       float hot=smoothstep(.15,.52,crest)*(.6+.4*f);
       fire+=vec3(2.4,1.86,.22)*hot;
       float guard=smoothstep(0.,.12,h)*(1.-smoothstep(.76,1.,h))*(1.-smoothstep(.68,.95,abs(uv.x)));
       gl_FragColor=vec4(fire*guard,.86);
    }`})
 const screen=mesh(back,new T.PlaneGeometry(742,312),shader,-24,204,238,false)
 screen.renderOrder=1
 return screen
}
