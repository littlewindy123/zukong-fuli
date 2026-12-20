// Matte glazed wall behind the supporting ankle. Texture coordinates are
// in the same millimetres as the feet, so the grid stays put on an orbit.
const paneWallMaterial=new T.ShaderMaterial({
 vertexShader:`varying vec2 wallPos;
 void main(){
   vec4 w=modelMatrix*vec4(position,1.);
   wallPos=vec2(position.x,w.y);
   gl_Position=projectionMatrix*viewMatrix*w;
 }`,
 fragmentShader:`varying vec2 wallPos;
 float wallSeed(vec2 v){
   vec3 a=fract(v.xyx*vec3(.1731,.1349,.1021));
   a+=dot(a,a.zxy+36.14);return fract(a.x*(a.y+a.z));
 }
 float haze(vec2 v){
   vec2 o=floor(v);vec2 f=fract(v);f=f*f*(3.-2.*f);
   return mix(mix(wallSeed(o),wallSeed(o+vec2(1.,0.)),f.x),
      mix(wallSeed(o+vec2(0.,1.)),wallSeed(o+1.),f.x),f.y)-.5;
 }
 void main(){
   vec2 p=wallPos;
   vec2 coords=(p+vec2(87.,-9.))/vec2(234.,276.);
   vec2 local=fract(coords);
   vec2 dist=abs(local-.5);
   vec2 joint=(.5-dist)*vec2(234.,276.);
   float d=min(joint.x,joint.y);
   float tile=.85+.16*wallSeed(floor(coords)+.22);
   float granule=.051*haze(p*.026)+.033*haze(p*.089)+.036*haze(p*.284);
   float x=p.x-.096*p.y;
   float beam=smoothstep(125.,539.,-x);
   float linen=exp(-pow(abs((x+228.)/72.),2.))+.64*exp(-pow(abs((x+195.)/51.),2.));
   float edge=1.-smoothstep(.3,4.5,d);
   float rim=exp(-pow(abs((d-4.9)/2.5),2.));
   float face=pow(1.-.17*dist.x,.99);
   vec3 tone=mix(vec3(.071,.079,.087),vec3(.179,.188,.197),smoothstep(-63.,419.,p.y-x*.074));
   tone+=vec3(.083,.081,.077)*beam+.023*linen;
   tone*=face*(tile+granule)*(1.-.38*edge+.083*rim)*(.83+.19*smoothstep(-333.,534.,-p.x));
   tone*=1.-.35*exp(-max(0.,p.y)/62.)-.41*exp(-max(0.,p.y)/8.);
   gl_FragColor=vec4(tone,1.);
   #include <colorspace_fragment>
 }`
})
const paneWall=new T.Group()
paneWall.visible=false
for(let j=0;j<4;j++){
 const wall=new T.Mesh(new T.PlaneGeometry(1882.01,2100),paneWallMaterial)
 wall.rotation.y=j*Math.PI/2
 wall.position.set(-941*Math.sin(wall.rotation.y),1050,-941*Math.cos(wall.rotation.y))
 paneWall.add(wall)
}
scene.add(paneWall)
function openWetPane(cue,turn){
 const {uDew,uPaneRotation,uPaneWindow,uPaneEye}=textile.uniforms
 const on=1-smooth(.059,.394,turn)
 uDew.value.set(on,cue.blur,cue.time,panePressure.value)
 uPaneEye.value.copy(cam.position)
 uPaneRotation.value.setFromMatrix4(cam.matrixWorld)
 uPaneWindow.value.set(cam.left,cam.bottom,cam.right-cam.left,cam.top-cam.bottom).multiplyScalar(1/cam.focus)
}
