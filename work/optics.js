const portraitShift=[.03,.19,.93,.30,.095]
const duration=9.6
function macroTrack(i,t){
 const b=Math.sin(t*2*Math.PI)
 return [
  [.06+b*.157,.164,256,-10,-99,97],
  [.052+b*.229,.826,232,55,30,111],
  [-.042+b*.113,.369,234,24,-86,100],
  [.566+b*.171,.403,228,63,44,85],
  [.36+b*.134,.729,228,65,46,79]
 ][i]
}
const blendOptics=(a,b,m)=>a.map((v,j)=>v+(b[j]-v)*m)
function lensFor(track,aspect,zoom=1,panX=0,panY=0,ui=false){
 let [a,e,base,x,y,z]=track
 const compact=ui&&aspect<=1
 const w=Math.max(base*(compact?1.465:1.218)*aspect,base*.990)/zoom,h=w/aspect
 const shift=compact?h*clamp(.090+.145*(aspect-.46),.087,.127):0
 const dx=panX*w,dy=panY*h-shift
 const cs=Math.cos(a),sn=Math.sin(a),sy=Math.sin(e),cy=Math.cos(e)
 x+=dx*cs-dy*sn*sy;y+=dy*cy;z-=dx*sn+dy*cs*sy
 return [a,e,w,h,x,y,z]
}
let portraitHeight=0,portraitWidth=0
function sizePortrait(width,height){
 if(portraitWidth===width&&portraitHeight===height)return
 portraitWidth=width;portraitHeight=height
 renderer.setPixelRatio(1);renderer.setSize(width,height,false)
}
function showPortrait(i,t,optics,plain,clock){
 uniforms.plantarResponse.set(0,0,0,0)
 if(!rig||current!==i)prepareProfile(i)
 bareNail.value=plain?1:0
 rig.jewels.show(!plain)
 applyPortrait(t)
 paintStudio(i,...optics,clock)
}
function fixedShot(i,u,width,height,plain=false,mode='cover'){
 const phase=portraitShift[i],t=phase+u
 let track=viewTrack(i,t),zoom=1
 if(mode==='film'){
  const blend=.5-.5*Math.cos(u*Math.PI)
  track=blendOptics(track,macroTrack(i,t),.47*blend)
  // Follow the leading foot through the change of weight.
  track[1]+=Math.sin(u*Math.PI*2)*.016
 }
 if(mode==='detail')track=macroTrack(i,t)
 if(mode==='tile'){
  track=blendOptics(track,macroTrack(i,t),.71)
  zoom=1.065
 }
 sizePortrait(width,height)
 const optics=lensFor(track,width/height,zoom,0,0,mode==='poster')
 showPortrait(i,t,optics,plain,u*duration)
}
