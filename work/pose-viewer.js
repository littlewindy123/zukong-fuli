// Record a small cloud of the currently posed foreground, including toe pads.
// Framing operates in camera space. The original registration stays unchanged
// at rest and the optical correction eases in as the camera moves away.
function visibleFeet(cfg){
 const anchors=[],v=new T.Vector3(),projected=new T.Vector3()
 for(const [n,subject] of cfg.subjects.entries()){
  if(subject.mirrored)continue
  const limb=rig.sides[subject.side].root.children[0]
  const p=limb.geometry.attributes.position
  const stride=Math.max(1,Math.floor(p.count/3400))
  limb.updateMatrixWorld(true)
  for(let j=0;j<p.count;j+=stride){
   if(p.getY(j)>75)continue
   v.fromBufferAttribute(p,j)
   limb.applyBoneTransform(j,v).applyMatrix4(limb.matrixWorld)
   projected.copy(v).project(cam)
   const tips=p.getZ(j)>61
   if((Math.abs(projected.x)<1.008&&Math.abs(projected.y)<1.008)||tips)
     anchors.push([v.x,v.y,v.z,n,tips])
  }
 }
 return anchors
}
function guardFrame(fitted,W,H,turn,closing){
 const m=cam.matrixWorldInverse.elements
 let loX=1e4,loY=1e4,hiX=-1e4,hiY=-1e4
 let fx=0,fy=0,count=0
 for(const [x,y,z,n,tip] of fitted.samples){
  const zEye=-(m[2]*x+m[6]*y+m[10]*z+m[14])
  if(zEye<cam.near+4)continue
  const scale=cam.focus/zEye
  const px=scale*(m[0]*x+m[4]*y+m[8]*z+m[12])
  const py=scale*(m[1]*x+m[5]*y+m[9]*z+m[13])
  loX=Math.min(loX,px);loY=Math.min(loY,py)
  hiX=Math.max(hiX,px);hiY=Math.max(hiY,py)
  if(tip&&!n){fx+=px;fy+=py;count++}
 }
 if(!(hiX>loX&&hiY>loY))return
 const ratio=Math.max(1,(hiX-loX)/(.94*W),(hiY-loY)/(.925*H))
 const factor=1+(ratio-1)*turn*(1-closing)
 const width=(cam.right-cam.left)*factor,height=(cam.top-cam.bottom)*factor
 const ax=(cam.left+cam.right)*.5,ay=(cam.top+cam.bottom)*.5
 let cx=clamp(0,hiX-W*ratio*.47,loX+W*ratio*.47)
 let cy=clamp(0,hiY-H*ratio*.4625,loY+H*ratio*.4625)
 if(closing>0&&count){
   const mix=closing*.78
   cx+=(fx/count-ax-cx)*mix;cy+=(fy/count-ay-cy)*mix
 }
 cam.left=ax+turn*cx-width*.5;cam.right=cam.left+width
 cam.bottom=ay+turn*cy-height*.5;cam.top=cam.bottom+height
 cam.updateProjectionMatrix()
}

// The proof exports and the interactive camera call the very same pose
// routine. Only the view changes while a visitor orbits around the subject.
let referenceReady=null,mirrorPass=null
// The virtual reflections belong to the source view only. Dissolve to
// the real, posed geometry before the camera can move behind the glass.
function renderPoseScene(cfg,fitted,departure){
 if(cfg.freeLens)localOcclusion(cfg.i)
 const {uGlass,uGlassMix}=textile.uniforms
 uGlassMix.value=0
 if(cfg.mirror&&reflectedRoot){
  const orbit=1-smooth(.22,.61,departure)
  // In the silver portrait the virtual tips meet the real ones. Fade the
  // near reflection at the onset of movement while keeping the distant foot.
  const t=fitted.phase,p=fitted.press
  const manual=p&&typeof p==='object'?smooth(0,.33,p.elapsed)*(1-smooth(1.36,1.8,p.release)):Number(p)||0
  const depthLimit=cfg.i===2&&fitted.routine!=='source'?Math.max(manual,smooth(0,.045,t)*(1-smooth(.955,1,t))):0
  const showingFar=depthLimit>0&&orbit>.5
  const visibility=orbit*(1-depthLimit)
  function mirror(on){
    reflectedRoot.visible=on
    for(const s of cfg.subjects)if(s.mirrored)rig.sides[s.side].root.visible=on||showingFar
    if(on||showingFar){
      reflectionPlane.value.copy(fitted.plane)
      if(!on)reflectionPlane.value.w+=12
    }
    else reflectionPlane.value.set(0,0,0,1)
  }
  mirror(visibility>.5)
  if(highQuality&&visibility>.0001&&visibility<.9999){
    mirror(true)
    if(!mirrorPass)mirrorPass=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:true})
    mirrorPass.setSize(canvas.width,canvas.height)
    renderer.setRenderTarget(mirrorPass)
    studioRender(scene,cam)
    renderer.setRenderTarget(null)
    uGlass.value=mirrorPass.texture
    uGlassMix.value=visibility
    mirror(false)
  }
 }
 if(highQuality)studioFrame();else studioRender(scene,cam)
 uGlassMix.value=0
}
function clearPhotoPose(){
 if(!referenceReady)return
 if(rig){useFreePads(rig,current,false);showGlaze(rig,false)}
 ledgeFloor.value=0;plinth.position.y=-.6;uniforms.plantarResponse.set(0,0,0,0);gelTint.value=current
 dressBeach(false)
 clearReflection()
 referenceReady=null
}
function viewPhotoPose(i,plain,W,H,yaw,pitch,zoom,px,py,close,phase=0,press=0,solo=0){
 const routine=solo===4?'source':solo?playKey():'bloom'
 uniforms.plantarResponse.set(0,0,0,0)
 const cfg=isPaneScene(routine)?paneScene(i,routine):isParlorScene(routine)?parlorScene(i,routine):isFloorSequence(routine)?floorScene(i,routine):inSavedSequence(routine)?savedScene(i,routine):isBookmarked(routine)?bookFrame(i,routine):photoPostures[i]
 if(!referenceReady||referenceReady.routine!==routine||referenceReady.i!==i||referenceReady.plain!==plain||current!==i){
  const state=window.alignPhoto({...cfg,plain,displayWidth:W,displayHeight:H,live:true})
  dressBeach(trackedSandal(i)&&routine==='source'&&!plain,i)
  const ray=state.result[0].ppm
  const depth=i===0||i===2?cfg.F/ray+18:cfg.d
  const pivot=cam.position.clone().addScaledVector(cam.getWorldDirection(new T.Vector3()),depth)
  const shin=new T.Vector3()
  for(const subject of cfg.subjects)if(!subject.mirrored)shin.add(new T.Vector3(0,1,0).applyQuaternion(rig.sides[subject.side].root.quaternion))
  shin.normalize()
  if(shin.clone().applyQuaternion(cam.quaternion.clone().invert()).y<-.25)shin.negate()
  const tiltAxis=new T.Vector3().crossVectors(shin,cam.getWorldDirection(new T.Vector3())).normalize()
  referenceReady={i,routine,plain,pivot,shin,tiltAxis,frontDepth:cfg.F/ray,stance:captureStance(cfg),phase:routine==='source'||cfg.saved||cfg.floor||cfg.pane||cfg.parlor?-1:0,press:0,plane:reflectionPlane.value.clone(),samples:visibleFeet(cfg),depth,initial:cam.quaternion.clone(),position:cam.position.clone(),reflection:!!cfg.mirror}
  if(grounded(i)&&!cfg.freeLens)contactPass()
 }
 sizePortrait(W,H)
 const fitted=referenceReady
 if(fitted.phase!==phase||fitted.press!==press){
   playStance(cfg,fitted.stance,phase,press,routine,fitted.initial,fitted.position)
   fitted.phase=phase;fitted.press=press
   if(cfg.floor||cfg.pane||cfg.parlor||(grounded(i)&&!cfg.freeLens))contactPass()
 }
 const {e,d,F,roll=0}=cfg
 if(cfg.pane){framePane(cfg,fitted,W,H,yaw,pitch,zoom,px,py,close,solo);return}
 if(cfg.parlor){frameParlor(cfg,fitted,W,H,yaw,pitch,zoom,px,py,close,solo);return}
 if(cfg.floor){frameFloor(cfg,fitted,W,H,yaw,pitch,zoom,px,py,close,solo);return}
 if(cfg.saved){frameSaved(cfg,fitted,W,H,yaw,pitch,zoom,px,py,close,solo);return}
 if(cfg.freeLens){watchRehearsal(cfg,fitted,W,H,yaw,pitch,zoom,px,py,close,solo);return}
 if(solo&&solo!==4){
   toeCamera(cfg,fitted,W,H,yaw,pitch,zoom,px,py,close,solo)
   return
 }
 const {width,height,crop}=ui.proofFrame(i)
 const [x0,y0,wc,hc]=crop
 const ratio=W/H
 const coverage=Math.min(width/wc,height/hc)
 const z=zoom*(1+close*(Math.min(1.93,Math.max(coverage,1.14))-1))
 const offX=px+close*z*((x0+wc/2)/width-.5)
 const offY=py+close*z*(.5-(y0+hc/2)/height)
 const correction=routine==='source'?measuredCamera(i,phase,width,height):{scale:1,roll:0,dx:0,dy:0}
 const w=d*width/F/z/correction.scale,h=d*height/F/z/correction.scale
 // Keep both images in registration through zoom and panning.
 ui.moveProof(z,offX,offY,yaw,pitch)
 const y=grounded(i)?clamp(e+pitch,-.90,1.44):clamp(e+pitch,-1.22,1.44)
 const departure=Math.hypot(2*Math.sin(yaw*.5),pitch)
 // Ease out of close perspective during an orbit. At the reference
 // angle the camera is exactly the measured lens without a dolly offset.
 const dolly=smooth(0.,1.38,departure)*clamp(1070-fitted.depth,0,682)
 const range=fitted.depth+dolly
 cam.focus=d*(range/fitted.depth)
 cam.left=w*(offX-.5-z*correction.dx);cam.right=cam.left+w
 cam.top=h*(offY+.5+z*correction.dy);cam.bottom=cam.top-h
 cam.rotation.set(-y,yaw,roll,'YXZ')
 if(i===0){
  // The two feet cross in mid-air. Use their common shank direction
  // as the orbit axis to keep the eye out of the open leg ends.
  const around=new T.Quaternion().setFromAxisAngle(fitted.shin,yaw)
  const tilt=new T.Quaternion().setFromAxisAngle(fitted.tiltAxis,clamp(pitch,-.49,.78))
  cam.quaternion.copy(around).multiply(tilt).multiply(fitted.initial)
 }
 cam.position.copy(fitted.pivot).addScaledVector(cam.getWorldDirection(new T.Vector3()),-range)
 if(grounded(i)&&cam.position.y<18){
   const actual=Math.asin(clamp((18-fitted.pivot.y)/range,-1,1))
   cam.rotation.set(-actual,yaw,roll,'YXZ')
   cam.position.copy(fitted.pivot).addScaledVector(cam.getWorldDirection(new T.Vector3()),-range)
 }
 if(correction.roll)cam.rotateZ(correction.roll)
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 const turn=smooth(.001,.32,departure)
 if(turn>.0001)guardFrame(fitted,w*z,h*z,turn,close)
 portraitLight(yaw,y);lightStage(i,yaw,y,0,cam.right-cam.left,cam.top-cam.bottom)
 if(i===3&&routine==='source')beachLight()
 plinth.visible=grounded(i)
 renderPoseScene(cfg,fitted,departure)
}
