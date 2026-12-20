from pathlib import Path as P
def s(x):return P(x).read_text(encoding='utf-8-sig')
def w(x,t):P(x).write_text(t,encoding="utf8")
w("boutique.py",s("boutique.py").replace("a=a.replace('1,3200','1,4200')","a=a.replace('new T.OrthographicCamera(-1,1,1,-1,1,3200)','new T.PerspectiveCamera(32,1,25,6500)')"))
w('camera-ortho.js',s('camera.js'))
w('camera.js',s("camera.js").replace("function studioCamera", """cam.updateProjectionMatrix=function(){
 const k=this.near/this.focus
 this.projectionMatrix.makePerspective(k*this.left,k*this.right,k*this.top,k*this.bottom,this.near,this.far)
 this.projectionMatrixInverse.copy(this.projectionMatrix).invert()
}
function studioCamera""").replace(' cam.left=', ''' cam.focus=clamp(945+cy*1.86,1050,2480)
 if(e>.87)cam.focus+=135
 cam.left=''').replace('+2050*','+cam.focus*').replace('A,.60,405,0,98+H,71','A,[.60,.58,.70,.47,.62][i],405,0,94+H,72').replace('.09,1.14,386,0,50,82','.09,1.09,386,0,38,82').replace('j===0?392:400','j===0?421:426').replace('1.31,.21,454','1.31,.21,489'))
w('softstudio-ortho.js',s('softstudio.js'))
w("softstudio.js",s('softstudio.js').replace('return texture2D(uDepth,clamp(p,uStep,1.-uStep)).x*uRange;', 'return (25.*6500.)/(6500.-6475.*texture2D(uDepth,clamp(p,uStep,1.-uStep)).x);').replace('vec3 c=texture2D(uBase,st).rgb;','vec3 c=texture2D(uBase,st).rgb;').replace('float occ=contact(Z,randVal)*.77;', '''float occ=contact(Z,randVal)*.76;
 float defocus=clamp(abs(Z-uRange)/580.-.17,0.,1.);
 if(defocus>.035){
  vec2 d=vec2(cos(randVal*6.28),sin(randVal*6.28));
  vec3 blurred=c;
  for(int k=0;k<8;k++){
   d=mat2(-.737369,.675490,-.675490,-.737369)*d;
   blurred+=texture2D(uBase,st+d*uStep*defocus*(.65+float(k)*.34)).rgb;
  }
  c=mix(c,blurred/9.,smoothstep(.01,.52,defocus));
 }''').replace('capture.setSize(w,h)','capture.setSize(w,h);textile.uniforms.uRange.value=cam.focus-44;'))
w('runway.js',s('runway.js').replace('const uniforms=skin', '''defaults[0].nailWidth=7;defaults[0].rounding=24;defaults[0].indextoeLength=6
defaults[1].nailWidth=8;defaults[1].rounding=24;defaults[1].ankleSize=-4
defaults[2].nailWidth=9;defaults[2].rounding=22;defaults[2].middletoeLength=15
defaults[3].nailWidth=8;defaults[3].rounding=13;defaults[3].bigtoeLength=11
defaults[4].nailWidth=7;defaults[4].rounding=26
const uniforms=skin'''))
