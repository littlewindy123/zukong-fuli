from pathlib import Path as P
def s(x):return P(x).read_text(encoding='utf-8-sig')
def w(x,t):P(x).write_text(t,encoding="utf8")
b=s('boutique.py').replace("a+=read('softstudio.js')", """a=a.replace('40-c.toeGapScale*.4','66-c.toeGapScale*.59').replace('toePlateContact:61','toePlateContact:68').replace('toeOcclusion:88','toeOcclusion:56').replace('footRelief:','footRelief:')
a+=read('scattering.js')+'\\n'+read('softstudio.js')""")
w('boutique.py',b)
r=s('runway.js').replace('let originalPoints,','''function pressInsole(a) {
 for(let k=1;k<a.length;k+=3) {
 const y=a[k],z=a[k+1]
 if(y<24) a[k]=Math.max(-1.03, y-(1-smooth(3,23,y))*(1.33+.52*smooth(52,92,z)))
 }
}
let originalPoints,''').replace(' bodyCache=key',' pressInsole(originalPoints);bodyCache=key').replace('clone.geometry.applyMatrix4(m.matrixWorld)','clone.geometry.applyMatrix4(m.matrixWorld);pressInsole(clone.geometry.attributes.position.array)').replace('#db5451','#c43a35').replace('#208bbb','#1678a8').replace('0xe4edff,0xf9d4bd,.52','0xedf3ff,0xffdacb,.61').replace('0xfff8f1,2.44','0xfff8f1,2.24')
w('runway.js',r)
d=s('dermis-v1.js').replace('float cavity=clamp(vShade.x*1.43+vShade.y*.82+recess*.48,0.,.89);','''
   float cavity=clamp(vShade.x*1.23+vShade.y*.72+recess*.46,0.,.81);
   // Colour changes around shallow bony and vascular regions.
   float dorsal=footTop*smoothstep(19.,87.,local.z)*(1.-distal);
   float sheathing=exp(-pow(abs((local.y-316.)/118.),2.))*smoothstep(-4.,37.,local.z);
   float flush1=skinTone.y*(.82*distal+.85*joint+.43*ankleBand+.66*heel);
   float capillaries=texture(skinSampleMap,vec3(mm*.0029+.7,0.)).r-skinSampleMean.r;
   vec3 absorption=vec3(.064,-.075,-.099)*flush1+vec3(-.008,.025,.036)*dorsal;
   absorption+=vec3(.55,.91,1.12)*clamp(capillaries,-.098,.098);
   absorption+=vec3(.047,-.007,-.023)*exp(-pow(abs((local.y-455.)/29.),2.));
   sampleFoot.pigment*=exp(absorption*detailGain);
   sampleFoot.rough-=.051*dorsal+.039*sheathing+.015*ankleBand;
   ''').replace('vec3(.055,.027,.022)','vec3(.026,.012,.007)').replace('vec3(.40,.71,.62)','vec3(.33,.55,.47)').replace('local.y*.83','local.y*.89')
w('dermis.js',d)
w('bake-hook.js',s('first-bake.js'))
t=s('softstudio.js').replace('float occ=contact(Z,randVal);','float occ=contact(Z,randVal)*.77;').replace('float radius=clamp(1.35+.33*blocker/max(total,1.),1.35,32.);','float radius=clamp(1.35+.43*blocker/max(total,1.),1.35,39.);').replace('float z(vec2 p){return texture2D(uDepth,p).x*uRange;}','float z(vec2 p){return texture2D(uDepth,clamp(p,uStep,1.-uStep)).x*uRange;}').replace('vec3 shoulder=max(vec3(0.),c-.63);','vec3 shoulder=max(vec3(0.),c-.69);').replace('min(c,vec3(.63))','min(c,vec3(.69))').replace('shoulder*2.13','shoulder*2.77')
w('softstudio.js',t)
u=s('shop.js')
u=u[:u.index("window.take=")]+u[u.index("album()\n})()"):]
u=u.replace("k==='shoe'&&i===1&&state.style!==2?'玫红夹趾':label","label").replace(',-.24,1.53)',',.035,1.49)').replace('cam.updateProjectionMatrix();renderer.render(scene,cam)','cam.updateProjectionMatrix();if(low){renderer.render(scene, cam)}else{studioFrame()}').replace('const density=low?.6:1.35','const density=low?Math.min(.67,810/Math.max(W,H)):Math.min(1.55,1970/Math.max(W,H))')
w('shop.js',u)
