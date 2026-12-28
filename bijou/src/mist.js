import * as T from 'three'

// A seamless sweep, with a tall diffused light on the left. Floor and
// background share an angular radiance field all the way to the horizon.
export const mist=`
vec3 pearlSweep(vec3 ray){
   float u=ray.x-.32*ray.y;
   float v=ray.y+.06*ray.x;
   vec3 a=mix(vec3(.468,.557,.662),vec3(.165,.237,.346),smoothstep(-.29,.224,v));
   float pane=exp(-pow(abs((u+.148)*5.2),2.));
   float cold=exp(-pow(abs((u-.323)*7.1),2.));
   a+=vec3(.326,.334,.336)*pane+vec3(.082,.103,.135)*cold;
   a+=vec3(.101,.087,.088)*exp(-pow(abs(8.2*(u-.29*v+.42)),2.));
   a+=vec3(.112,.119,.141)*exp(-pow(abs(v+.035)*10.,2.));
   return a;
}
`
export function infinityWall(scene){
   const mat=new T.ShaderMaterial({
      depthWrite:false,side:T.BackSide,
      vertexShader:`varying vec3 direction;
      void main(){direction=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
      fragmentShader:mist+`varying vec3 direction;
      void main(){gl_FragColor=vec4(pearlSweep(normalize(direction)),1.);}`
   })
   const wall=new T.Mesh(new T.SphereGeometry(4300,48,32),mat)
   wall.frustumCulled=false;wall.renderOrder=-9;wall.visible=false
   scene.add(wall);return wall
}
