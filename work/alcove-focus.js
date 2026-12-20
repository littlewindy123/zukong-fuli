// A second camera exposure of the *same*, moving rear ankle. It is seen
// through the circle of confusion of the near focus, never superimposed
// onto the near skin. The inspection orbit isolates the active foot.
let farAnkle=null
function alcoveFrame(cfg,fitted,departure,cl){
 const {underlay,defocus}=backdrop.uniforms
 const base=rig.sides[0].root,main=rig.sides[1].root
 const nails=base.children[1],keep=nails.visible,tone=uniforms.plantarResponse
 const mix=(1-smooth(.025,.353,departure))*(1-smooth(.4,.96,cl))
 try{
  if(mix>.0001){
    const w=Math.ceil(canvas.width*.315),h=Math.ceil(canvas.height*.315)
    if(!farAnkle)farAnkle=new T.WebGLRenderTarget(w,h,{type:highQuality?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true})
    farAnkle.setSize(w,h)
    underlay.value=null;defocus.value.set(0,0,0,0)
    tone.w=fitted.plain?0:1
    nails.visible=keep&&fitted.plain
    main.visible=false;base.visible=true;localOcclusion(cfg.i)
    renderer.setRenderTarget(farAnkle)
    studioRender(scene,cam)
    renderer.setRenderTarget(null)
    main.visible=true;nails.visible=keep;tone.w=0
    underlay.value=farAnkle.texture
    const blur=2.31+4.64*smooth(.03,.34,departure)
    defocus.value.set(mix,blur/(cam.right-cam.left),blur/(cam.top-cam.bottom),1)
  }
  base.visible=false
  renderPoseScene(cfg,fitted,departure)
 }finally{
  tone.w=0;base.visible=true;main.visible=true;nails.visible=keep
  defocus.value.set(0,0,0,0);underlay.value=null
  if(renderer.getRenderTarget()===farAnkle)renderer.setRenderTarget(null)
 }
}
function alcoveOrbit(fitted,yaw,pitch){
 // Rotate about a stable approximation of the calf direction in the
 // source view. Restrict the tilt around the cross axis to keep the open
 // end of the fitted leg outside a normal inspection view.
 const axis=new T.Vector3(.507,.802,-.315).normalize().applyQuaternion(fitted.initial)
 const cross=new T.Vector3(1,-.632,0).normalize().applyQuaternion(fitted.initial)
 const pan=new T.Quaternion().setFromAxisAngle(axis,yaw)
 const raise=new T.Quaternion().setFromAxisAngle(cross,-.502*Math.tanh(pitch*1.79))
 cam.quaternion.copy(pan).multiply(raise).multiply(fitted.initial)
}
