const ui=window.portraitUI
const $view=id=>document.getElementById(id)
const layer=$view('dissolve'),transition=layer.getContext('2d',{alpha:false})
const indicator=$view('sweep'),details=$view('about')
const waitPaint=()=>new Promise(done=>requestAnimationFrame(done))
let W=0,H=0,paused=false,appTime=0,lifeTime=0,stamp=0,dirty=true,pendingResize=true,task=0
let transitionAnim=null
let firstStart=true
let manual=null,nowTrack=null
let posX=0,posY=0,zoomAt=1,moveX=0,moveY=0,zoomGoal=1
let closing=ui.close?1:0,returning=0
const gl=renderer.getContext()
const areaLimit=matchMedia('(pointer:coarse)').matches?2.1e6:3.56e6
const touches=new Map()
let pinchDistance=0,pinchMid=null
function updateSize(){
 pendingResize=false
 const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight)
 const dpr=Math.min(Math.max(1.05,devicePixelRatio)*1.15,2.5,Math.sqrt(areaLimit/(w*h)),4880/Math.max(w,h))
 W=Math.round(w*dpr);H=Math.round(h*dpr)
 sizePortrait(W,H);dirty=true
}
const dancing=()=>ui.reference||ui.motion
const interval=()=>ui.reference?movementLength:ui.motion?(ui.move==='source'?videoTakes[ui.index].seconds:clipFor(ui.move)[2]):duration
const tOf=()=>portraitShift[ui.index]+appTime/interval()
let cue=null,wasPair=ui.reference
function rewind(){
 cue=null;appTime=0;dirty=true
 ui.handState('idle')
}
function holdSpread(state){
 if(!dancing())return
 if(state){
  if(!cue||cue.release>=0)cue={elapsed:0,release:-1,down:true,from:cue?.release??-1}
  else cue.down=true
  ui.handState('down')
 }else if(cue){
  cue.down=false
  ui.handState(cue.release<0?'open':'return')
 }
 dirty=true
}
function playHand(dt){
 if(!cue)return
 if(cue.down&&cue.elapsed>=1.36)return
 const delta=dt*ui.rate
 cue.elapsed+=delta
 if(!cue.down&&cue.elapsed>=1.36){
  cue.release=Math.max(cue.release,0)+delta
  ui.handState('return')
  if(cue.release>=1.81){
   cue=null;ui.handState('idle')
  }
 }
 dirty=true
}
const limitElevation=(e)=>ui.motion&&!ui.reference&&isParlorScene(ui.move)?clamp(e,-.492,.858):ui.motion&&!ui.reference&&isFloorSequence(ui.move)?clamp(e,-.163,1.497):dancing()?clamp(e,grounded(ui.index)?-photoPostures[ui.index].e-.09:-1.59,1.43-photoPostures[ui.index].e):clamp(e,grounded(ui.index)?.084:-.9,1.31)
function useHand(){
 if(!manual||returning>0){
  const [a,e,w,x,y,z]=nowTrack||(dancing()?[0,0,1,0,0,0]:viewTrack(ui.index,tOf()))
  manual={a,e,yaw:a,pitch:e,w,x,y,z};returning=0
 }
 ui.hold();dirty=true
}
function restartCamera(){
 manual=null;zoomGoal=zoomAt=1;posX=posY=moveX=moveY=0
 closing=ui.close?1:0;nowTrack=null;returning=0;touches.clear();pinchMid=null
 canvas.classList.remove('held')
}
function cut(){
 const dissolve=!ui.reference&&!wasPair
 wasPair=ui.reference
 if(!dissolve){transitionAnim?.cancel();layer.style.opacity='0'}
 else if(!ui.reduced&&W&&H){
  transitionAnim?.cancel()
  if(layer.width!==W||layer.height!==H){layer.width=W;layer.height=H}
  transition.drawImage(canvas,0,0,W,H)
  layer.style.opacity='1'
 }
 rewind();pendingResize=true
 restartCamera()
 if(!ui.reduced&&dissolve){
  transitionAnim=layer.animate([{opacity:1},{opacity:0}],{duration:390,easing:'cubic-bezier(.33,.1,.35,1)',fill:'forwards'})
  transitionAnim.onfinish=()=>{layer.style.opacity='0';transitionAnim?.cancel();transitionAnim=null}
 }
}
function automatic(){
 if(manual){returning=1}
 zoomGoal=1;moveX=0;moveY=0
 dirty=true
}
function updatePose(dt){
 const t=tOf(),i=ui.index
 const smoothStep=1-Math.exp(-dt*18),ratio=W/H
 closing+=((ui.close?1:0)-closing)*(ui.reduced?1:1-Math.exp(-dt*9.4))
 if(Math.abs((ui.close?1:0)-closing)<.0003)closing=ui.close?1:0
 const intended=dancing()?[0,0,1,0,0,0]:blendOptics(viewTrack(i,t),macroTrack(i,t),closing)
 if(manual){
  manual.a+=(manual.yaw-manual.a)*smoothStep
  manual.e+=(manual.pitch-manual.e)*smoothStep
  const m=manual
  if(returning>0){
   const a=m.a+Math.atan2(Math.sin(intended[0]-m.a),Math.cos(intended[0]-m.a))
   const q=1-returning
   nowTrack=blendOptics([m.a,m.e,m.w,m.x,m.y,m.z],[a,...intended.slice(1)],q*q*(3-2*q))
   returning=Math.max(0,returning-dt*2.22)
   if(returning===0){manual=null;nowTrack=intended}
  }else{
   // On manual orbit the same follow light and post-process stay active.
   nowTrack=[m.a,m.e,m.w,m.x,m.y,m.z]
  }
 }else nowTrack=intended
 zoomAt+=(zoomGoal-zoomAt)*smoothStep
 posX+=(moveX-posX)*smoothStep;posY+=(moveY-posY)*smoothStep
 document.body.classList.toggle('performing',!!(dancing()&&(cue||appTime>.01||ui.playing)))
 if(dancing()){
  const control=cue?{elapsed:cue.elapsed,release:cue.release,from:cue.from}:0
  viewPhotoPose(i,ui.plain,W,H,nowTrack[0],nowTrack[1],zoomAt,posX,posY,closing,appTime/interval(),control,ui.reference?0:1)
 }else{
  clearPhotoPose()
  const optics=lensFor(nowTrack,ratio,zoomAt,posX,posY,true)
  showPortrait(i,t,optics,ui.plain,lifeTime)
 }
 indicator.style.strokeDashoffset=String(1-appTime/interval())
 dirty=manual&&(Math.abs(manual.a-manual.yaw)>.00005||Math.abs(manual.e-manual.pitch)>.00005)||returning>0||Math.abs(zoomGoal-zoomAt)>.00005||Math.abs(moveX-posX)+Math.abs(moveY-posY)>.00005||Math.abs(closing-(ui.close?1:0))>.00001
}
function invoke(time){
 if(paused||ui.failed)return
 task=requestAnimationFrame(invoke)
 if(stamp&&time-stamp<(touches.size?7:10.45)&&!pendingResize&&!firstStart)return
 const dt=stamp?Math.max(0,Math.min(.064,(time-stamp)*.001)):1/60
 stamp=time
 if(document.hidden)return
 if(pendingResize)updateSize()
 const modal=details.open||document.getElementById('syncDialog').open||document.getElementById('motionLibrary').open||document.getElementById('sideBySide').open||document.getElementById('proofs').open
 if(modal&&!dirty)return
 if(cue&&!modal&&!firstStart)playHand(dt)
 else if(ui.playing&&!modal&&!firstStart){
  const tick=dt*ui.rate
  lifeTime+=tick;appTime+=tick
  if(appTime>=interval()){
   if(ui.cycle&&ui.motion&&!ui.reference)ui.stepMove()
   else if(ui.repeat||ui.reference)appTime-=interval()
   else ui.change((ui.index+1)%5,false)
  }
  dirty=true
 }
 if(dirty||firstStart)updatePose(dt)
 firstStart=false
}
const toXY=e=>({x:e.clientX,y:e.clientY})
function doPinch(){
 if(touches.size!==2)return
 const [a,b]=[...touches.values()]
 const d=Math.max(20,Math.hypot(a.x-b.x,a.y-b.y))
 const center={x:(a.x+b.x)/2,y:(a.y+b.y)/2}
 if(pinchMid){
  zoomGoal=clamp(zoomGoal*d/pinchDistance,.78,2.56)
  translate(center.x-pinchMid.x,center.y-pinchMid.y)
 }
 pinchMid=center;pinchDistance=d;dirty=true
}
function translate(dx,dy){
 moveX=clamp(moveX-dx/stage.clientWidth,-.5,.5)
 moveY=clamp(moveY+dy/stage.clientHeight,-.54,.47)
}
canvas.addEventListener('pointerdown',e=>{
 if(ui.failed||!ui.engine||e.button>2)return
 if(touches.size>=2)return
 canvas.setPointerCapture(e.pointerId);canvas.classList.add('held')
 touches.set(e.pointerId,toXY(e))
 if(touches.size===2)doPinch()
})
canvas.addEventListener('pointermove',e=>{
 if(!touches.has(e.pointerId))return
 const old=touches.get(e.pointerId),dx=e.clientX-old.x,dy=e.clientY-old.y
 if(!dx&&!dy)return
 useHand();touches.set(e.pointerId,toXY(e))
 if(touches.size>1){doPinch();return}
 if(e.shiftKey||e.buttons===2||e.buttons===4)translate(dx,dy)
 else{
  manual.yaw-=dx*4.55/Math.min(stage.clientWidth,stage.clientHeight)
  manual.pitch=limitElevation(manual.pitch+dy*2.34/stage.clientHeight)
 }
})
function released(e){
 touches.delete(e.pointerId);pinchMid=null
 if(touches.size===0)canvas.classList.remove('held')
}
for(const id of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(id,released)
canvas.addEventListener('contextmenu',e=>e.preventDefault())
canvas.addEventListener('wheel',e=>{
 if(ui.failed||!ui.engine)return
 e.preventDefault()
 useHand()
 const units=e.deltaMode===1?14:1
 const ratio=zoomGoal
 zoomGoal=clamp(zoomGoal*Math.exp(-.00125*clamp(e.deltaY*units,-410,410)),.78,2.56)
 const z=zoomGoal/ratio
 const rect=stage.getBoundingClientRect()
 moveX=clamp(moveX*z+((e.clientX-rect.left)/stage.clientWidth-.5)*(z-1),-.55,.55)
 moveY=clamp(moveY*z+(.5-(e.clientY-rect.top)/stage.clientHeight)*(z-1),-.54,.48)
 if(zoomGoal<1.01)moveX=moveY=0
 dirty=true
},{passive:false})
canvas.addEventListener('dblclick',()=>{ui.reset()})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();paused=true;cancelAnimationFrame(task);ui.fallback()})
canvas.addEventListener('webglcontextrestored',()=>location.reload())
document.addEventListener('visibilitychange',()=>{stamp=0;dirty=true})
new ResizeObserver(()=>{pendingResize=true}).observe(stage)
/*RECORD*/
async function openExhibition(){
 // Fit the rest of the cast while ANGLE compiles the skin. The intro
 // remains on the compositor so these jobs never block a live transition.
 const initial=ui.index
 prepareProfile(initial)
 if(renderer.compileAsync&&renderer.extensions.has('KHR_parallel_shader_compile')){
  const old=renderer.getRenderTarget()
  if(highQuality)renderer.setRenderTarget(capture)
  const compiled=renderer.compileAsync(display.children[0].children[0],cam,scene)
  const currentLook=ui.motion&&!ui.reference
  rig.jewels.show(!ui.plain,currentLook&&isFloorSequence(ui.move),currentLook&&isParlorScene(ui.move))
  // Submit auxiliary programs without holding the warmup on transient nail
  // materials which are released while another profile is being fitted.
  renderer.compile(display.children[0].children[2],cam,scene)
  renderer.compile(display.children[0].children[1],cam,scene)
  renderer.compile(plinth,cam,scene)
  renderer.compile(skyPlane,cam,scene)
  renderer.setRenderTarget(old)
  if(highQuality)renderer.compile(postScene,flatCam)
  const waiting=[...new Set([ui.index,2,1,0,3,4])]
  for(const k of waiting){
   if(ui.failed)return
   if(k===initial)continue
   await waitPaint()
   prepareProfile(k)
   useFreePads(rig,k,true);useFreePads(rig,k,false)
  }
  prepareProfile(ui.index)
  await compiled
 }
 if(ui.failed)return
 await waitPaint()
 const moment=ui.startMoment()
 appTime=moment??ui.previewTime()
 if(moment==null&&appTime>interval()-.08)appTime=0
 if(ui.move==='source'&&ui.resumeSource!=null){appTime=clamp(ui.resumeSource,0,interval()-.0001);ui.resumeSource=null}
 updateSize()
 updatePose(1/60)
 await waitPaint()
 const preview=ui.previewTime()
 if(ui.startMoment()==null&&!ui.reference&&preview>0&&Math.abs(preview-appTime)>.04){appTime=preview;updatePose(1/60)}

 ui.ready({change:cut,reset:automatic,press:holdSpread,rewind,elapsed:()=>appTime,seek:seconds=>{appTime=clamp(seconds,0,interval()-.0001);dirty=true},touch(){dirty=true}})
 task=requestAnimationFrame(invoke)
}
await openExhibition()
}
const bootPortrait=()=>start().catch(err=>{console.error(err);window.portraitUI.fallback()})
const compareDialog=document.getElementById('proofs')
const launchWhenVisible=()=>compareDialog.open?compareDialog.addEventListener('close',launchWhenVisible,{once:true}):bootPortrait()
requestAnimationFrame(()=>setTimeout(launchWhenVisible,60))
