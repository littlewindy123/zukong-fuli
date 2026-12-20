from pathlib import Path as P
from shutil import copyfile
backup=P('before-stable')
backup.mkdir(exist_ok=True)
def s(name):
 if not (backup/name).exists():copyfile(name,backup/name)
 return (backup/name).read_text('utf-8-sig')
def w(n,t):P(n).write_text(t,encoding='utf8')
u=s('runway.js')
u=u.replace('let originalPoints,','let activeJoints,activeRotations,originalPoints,').replace('clone.userData.nails=true','clone.userData.nails=true;clone.userData.toeJoint=m.userData.toeJoint')
u='\n'.join(l for l in u.splitlines() if 'leg.onBeforeRender' not in l)
u=u.replace('renderer.shadowMap.needsUpdate=true\n}', 'renderer.shadowMap.needsUpdate=true\n}')
u=u.replace('m.receiveShadow=true;m.castShadow=!m.material?.transparent','m.receiveShadow=true;m.castShadow=!m.material?.transparent').replace(' })\n renderer.shadowMap.needsUpdate=true',' })\n groupDress.traverse(m=>{if(m.isMesh)m.castShadow=false})\n renderer.shadowMap.needsUpdate=true')
u=u.replace('sun.shadow.mapSize.set(2048,2048)','sun.shadow.mapSize.set(1536,1536)').replace('-.00018','-.00023').replace('sun.shadow.normalBias=.47','sun.shadow.normalBias=.68')
u=u.replace("['顶部柔光',-392,1976,493,1.55,0xfff9f4,.69,1.08,.51,.67,.26]", "['跟随柔光',-575,1910,708,1.48,0xfffaf8,.66,1.09,.36,.63,.26]")
w('runway.js',u)
u=s("camera.js").replace(' if(e>.87)cam.focus+=135',' cam.focus+=135*smooth(.64,1.17,e)')
u=u.replace(' beautyFill.position.set', ''' // Main softbox follows the view around the vertical axis. Its height stays steady.
 if(lighting===0){
  const c=Math.cos(a),s=Math.sin(a)
  if(Math.abs(sun.position.x-(-575*c+708*s))>.001||Math.abs(sun.position.z-(708*c+575*s))>.001)renderer.shadowMap.needsUpdate=true
  sun.position.set(-575*c+708*s,1910,708*c+575*s)
  back.position.set(6*c-4*s,2,-4*c-6*s)
  sideLight.position.set(c-8*s,4,-8*c-s)
 }else{back.position.set(6,2,-4);sideLight.position.set(1,4,-8)}
 beautyFill.position.set''')
w("camera.js",u)
u=s("dermis.js")
u=u.replace('vec3 p=vReference;', '''vec3 p=vReference;
   float legMask=smoothstep(.078,.185,p.y);
   vec3 originalTint=diffuseColor.rgb;''')
u=u.replace('float cavity=clamp','float cavity=clamp').replace('diffuseColor.rgb=sampleFoot.pigment*exp(tint)', '''// The foot skin sample contains baked broad-scale tonal changes. Retain only its
   // fine detail on long limbs to avoid repeating patches along the leg.
   vec2 limbUV=vec2(p.x*.79+p.z*.47,p.y+.14*p.z)/.137;
   vec3 microGrain=texture(skinSampleMap,vec3(limbUV,0.)).rgb-textureLod(skinSampleMap,vec3(limbUV,0.),6.).rgb;
   float kneeColor=exp(-pow(abs((local.y-447.)/43.),2.));
   vec3 limbPigment=originalTint*exp((clamp(microGrain,vec3(-.09),vec3(.09))*1.62+vec3(.018,-.08,-.058)*kneeColor*skinTone.y)*detailGain);
   sampleFoot.pigment=mix(sampleFoot.pigment,limbPigment,legMask*.93);
   sampleFoot.rough=mix(sampleFoot.rough,roughnessFactor+.028,legMask*.8);
   sampleFoot.relief.slope*=1.-legMask*.66;
   cavity*=1.-legMask*.95;
   diffuseColor.rgb=sampleFoot.pigment*exp(tint)''')
u=u.replace("`.replace('normalMatrix*sampleFoot.relief.slope','uRelief*sampleFoot.relief.slope'))","`)").replace("uniform mat3 uRelief;","uniform mat3 normalMatrix;").replace('  shader.uniforms.uRelief={value:mat.userData.relief}','')
u=u.replace('   #include <opaque_fragment>`)', '''   #include <opaque_fragment>`)''')
w('dermis.js',u)
u=s('scattering.js').replace('float cosT=dot(n0,directLight.direction);','float cosT=clamp(dot(n0,directLight.direction),-1.,1.);')
u=u.replace("shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_pars_fragment>'","""shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('directionalLightShadow.shadowIntensity,','directionalLightShadow.shadowIntensity * (1.-.96*legMask),'))
 shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_pars_fragment>'""")
w('scattering.js',u)
u=s('softstudio.js')
u=u[u.index('const floorMat='):]
u=u.replace('Math.min(4,support[0])','Math.min(2,support[0])')
u='\n'.join(l for l in u.splitlines() if 'const previewBuffer' not in l)
u=u.replace('quick:{value:false},','').replace('uniform bool quick;','').replace('uRange:{value:4199.}','uRange:{value:1100.}')
u=u.replace('float contact(float Z,float random){','float contact(float Z,float random){\n float pixelSize=uScale*Z/uRange;')
u=u.replace(',uScale));',',pixelSize));').replace('i<28','i<16').replace('random)/28.','random)/16.').replace('29./uScale','22./pixelSize').replace('pixel*uScale','pixel*pixelSize').replace('max(0.,t1-.065)','max(0.,t1-.135)').replace('d2/1270.','d2/690.').replace('ao*.095,0.,.88','ao*.13,0.,.55')
u=u.replace(' if(!quick){','').replace('contact(Z,randVal)*.76','contact(Z,randVal)*.58')
u=u[:u.index(' float defocus=')]+u[u.index(' c*=1.-vec3(.90'):]
u=u.replace('*occ;\n }','*occ;').replace('function studioFrame(quick=false)','function studioFrame()').replace('const target=quick?previewBuffer:capture','const target=capture').replace(' textile.uniforms.quick.value=quick','').replace('cam.focus-44','cam.focus')
w('softstudio.js',u)
u=s('shop.js')
u=u.replace('const density=low?Math.min(.76,720/Math.max(W,H)):Math.min(W<680?2:1.4,1810/Math.max(W,H))','const density=Math.min(W<680?1.65:1.2,1512/Math.max(W,H))').replace('studioFrame(low)','studioFrame()')
u=u.replace('clearTimeout(settle);settle=setTimeout(()=>{if(!spinning&&!touches.size)render()},170)','clearTimeout(settle)')
u=u.replace('pose[0]-=x*.009;pose[1]=clamp(pose[1]+y*.007','pose[0]-=x*.006;pose[1]=clamp(pose[1]+y*.0048')
u=u.replace('let motionFrame=0','let motionFrame=0')
w('shop.js',u)
w('shop.in',s('shop.in').replace('顶部柔光','跟随柔光').replace('拖动时降低采样，松开后恢复高画质。','默认主灯随水平视角转动，拖动和静止时使用相同的照明与画质。'))
s('shop.css')
u=s('boutique.py').replace("'./shoes.js'","'./arch-fix.js'").replace("a=a.replace('const p=frame.positions.slice()', 'const p=frame.positions.slice()')","""a="import {digitAngles} from './upstream/src/extremities/angles.js'\\n"+a.replace('const p=frame.positions.slice()', 'activeJoints=frame.joints.slice();activeRotations=frame.rotations.slice();const p=frame.positions.slice()')""")
u=u.replace("read('camera.js')+","read('camera.js')+'\\n'+read('foot-exercise.js')+").replace("exec(tail[tail.index(\"licenses=\"):])","""if 'dev' in sys.argv:tail=tail.replace('../outputs/forma-looks.html','candidate.html')
exec(tail[tail.index("licenses="):])""")
w('boutique.py',u)
