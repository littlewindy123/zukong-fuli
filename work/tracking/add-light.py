from pathlib import Path
def read(p):return Path(p).read_text(encoding='utf-8-sig')
def write(p,s):Path(p).write_text(s,encoding='utf-8')
for f in ('free-pads.js','dermis-portraits.js','motion-library.js','motion-saved.js','pose-viewer.js','bare-ui.js','library-controls.js','library.in','curator.js','prelude.js','library.css','feet.py'):
 b=Path('tracking/history/p1-'+f)
 if not b.exists():write(b,read(f))
def take(p):return read('tracking/history/p1-'+p)
s=take('free-pads.js')+"""
// Analytic near-field ambient occlusion. Spheres follow MTP, phalanges,
// heel and calf in camera space. The clamped response is deliberately soft.
const sphereM=new T.Matrix4(),sphereP=new T.Vector3()
function localOcclusion(i){
 let n=0
 const targets=uniforms.nearTissue
 for(const side of rig.sides){
  const r=side.root
  if(!r.visible)continue
  r.updateMatrixWorld(true)
  sphereM.multiplyMatrices(cam.matrixWorldInverse,r.matrixWorld)
  function sample(bone,x,y,z,radius){
   sphereP.set(x,y,z).applyMatrix4(side.matrices[bone]).applyMatrix4(sphereM)
   targets[n++].set(sphereP.x,sphereP.y,sphereP.z,radius)
  }
  for(const [j,[x,z,s]] of padsPerProfile[i].entries()){
   sample(j*2+4,x,j?6.1:8.3,z+.2,s*.91)
   sample(j*2+3,x*.95,j?9.6:12.2,z-[25,20,19,15.5,12.3][j],s*.87)
  }
  sample(1,4,20,-81,24)
  sample(1,-7,22,-40,22)
  sample(2,21,17,43,18)
  sample(2,-13,16,35,17.9)
  sample(0,0,93,-63,24)
  sample(0,0,176,-59,29)
  sample(0,0,243,-62,37)
  sample(0,0,317,-68,41)
 }
 for(;n<targets.length;n++)targets[n].w=0
}
"""
write('free-pads.js',s)
s=take('dermis-portraits.js').replace('const u={padLandmarks:', 'const u={nearTissue:Array.from({length:36},()=>f(0,0,0,0)),padLandmarks:').replace('uniform vec4 plantarResponse;','uniform vec4 nearTissue[36]; uniform vec4 plantarResponse;')
s=s.replace('   outgoingLight+=rosyPads*vec3(.06,.008,.009);',"""
   if(plantarResponse.x>.5){
    float tissueOcclusion=0.;
    vec3 softNormal=normalize(vNormal);
    for(int t=0;t<36;t++){
     vec4 target=nearTissue[t];
     vec3 toOther=target.xyz+vViewPosition;
     float rr=target.w*target.w;
     float d2=max(.81*rr,dot(toOther,toOther))+.001;
     float cs=dot(toOther,softNormal)*inversesqrt(d2);
     float area=rr/d2;
     tissueOcclusion+=max(0.,cs+.096)*area*smoothstep(.022,.15,area);
    }
    float aoAmount=1.-exp(-1.16*tissueOcclusion);
    float backFade=smoothstep(343.,878.,length(vViewPosition));
    float skinEdge=pow(1.-abs(dot(softNormal,normalize(vViewPosition))),3.);
    outgoingLight*=exp(-vec3(.42,.52,.50)*aoAmount-vec3(.144,.141,.135)*backFade);
    outgoingLight+=vec3(.022,.005,.002)*skinEdge*distal;
   }
   outgoingLight+=rosyPads*vec3(.044,.006,.007);""")
s=s.replace('   vec3 albedo=sampleFoot.pigment', '   vec3 albedo=sampleFoot.pigment')
write('dermis-portraits.js',s)
s=take('pose-viewer.js').replace(' const {uGlass,uGlassMix}', ' if(cfg.freeLens)localOcclusion(cfg.i)\n const {uGlass,uGlassMix}')
write('pose-viewer.js',s)
s=take('motion-library.js').replace("cfg.id==='roll'?[416,272]:[443,255]","cfg.id==='roll'?[362,235]:[405,234]").replace('cy=near?-12:3+close*8',"cy=near?-12:cfg.id==='roll'?27:3+close*8").replace('const cx=near?-11:-10-close*44',"const cx=near?-11:cfg.id==='roll'?-31-close*22:-26-close*30")
s=s.replace('sun.intensity=1.48;domeLight.intensity=.77;back.intensity=.58','sun.intensity=1.58;domeLight.intensity=.58;back.intensity=.59').replace('beautyFill.intensity=.31;portraitKey.intensity=.44','beautyFill.intensity=.255;portraitKey.intensity=.401')
write('motion-library.js',s)
s=take('motion-saved.js').replace('121,248,316,524','121,266,316,551').replace('114,251,285,528','114,268,285,556').replace('sun.intensity=1.45;domeLight.intensity=.69','sun.intensity=1.57;domeLight.intensity=.596')
write('motion-saved.js',s)
