// Key poses estimated from the bookmark player. All tracks contain only
// skeleton controls for the local rigs. Each pose has an independent fit.
const savedActions=Object.assign(/*SAVED_TAKES*/{},/*ALCOVE*/{})
function inSavedSequence(id){return Object.hasOwn(savedActions,id)}
function savedScene(i,id){
 const origin=i===2?[220,165]:[161.5,215]
 const subjects=[0,1].map(side=>({side,point:origin,ppm:side?.79:1.18,bearing:85,bend:19,cant:172,axis:true,free:true,posture:{flex:0,ballPitch:0,fan:0,curl:0}}))
 return {i,id,hover:true,freeLens:true,saved:true,F:savedActions[id].f,d:520,e:.28,subjects,center:origin}
}
function sampleSaved(cfg,row,phase){
 const clips=savedActions[cfg.id].takes[cfg.i],values=clips[row]
 const f=clamp(phase,0,1)*(values.length-1),n=Math.floor(f),frac=f-n
 const a=values[n],b=values[Math.min(n+1,values.length-1)]
 return frac?a.map((v,k)=>v+frac*(b[k]-v)):a
}
function applySaved(cfg,row,phase,press,view,eye){
 const {side,key,scale}=row
 const u=sampleSaved(cfg,key,phase),root=side.root
 const hand=handBlend(press)
 const held=press?toeScore(cfg.i,key,0,press,true):null
 const gesture=Array.from({length:5},(_,j)=>{
    const a=[u[j+25],u[j+10],u[j+15],u[j+20]]
    return held?a.map((v,k)=>v*(1-hand)+held[j][k]):a
 })
 if(cfg.id==='poise')loadFolds(gesture,key,u[9])
 side.pose({point:[0,0,0],flex:u[6],twist:u[7],bank:u[8],ballPitch:u[9],fan:0,curl:0,gesture,land:false})
 const r=Math.PI/180
 root.scale.copy(scale)
 root.quaternion.setFromEuler(new T.Euler(u[3]*r,u[4]*r,u[5]*r,'YXZ')).premultiply(view)
 const tibia=rig.tibia.clone().multiply(scale).applyQuaternion(root.quaternion)
 root.position.set((u[0]-143)*u[2]/cfg.F,(253-u[1])*u[2]/cfg.F,-u[2]).applyQuaternion(view).add(eye).sub(tibia)
 root.updateMatrixWorld(true)
}
function loadFolds(gest,side,bend){
  for(const [j,g] of gest.entries()){
     const lift=clamp((-g[2]+6)/23,0,1),curve=clamp((g[3]+1)/(j?26:14),0,1)
     const arch=clamp((bend+17)/27,0,1),fan=clamp(Math.abs(g[1])/13,0,1)
     foldDials.value[5*side+j].set(lift,curve,arch,fan)
  }
}
const savedGates={
 poise:[[196,248,251,323],[227,205,193,216]],
 sweep:[[161,269,433,476],[195,263,355,269]],
 flare:[[121,266,316,551],[137,198,261,395]],
 answer:[[114,268,285,556],[136,174,242,347]]
}
function frameSaved(cfg,fitted,W,H,yaw,pitch,zoom,px,py,close,solo){
 const [cx,cy,bw,bh]=blendOptics(...savedGates[cfg.id],close)
 const a=W/H,live=solo===1,phone=a<=1.001,scale=live?(phone?1.29:1.145):1.04
 const orbit=Math.hypot(2*Math.sin(yaw*.5),pitch),fr=cfg.F,D=cfg.id==='poise'?305:300
 const pos=new T.Vector3((cx-143)/fr,(253-cy)/fr,-1).multiplyScalar(D).applyQuaternion(fitted.initial).add(fitted.position)
 if(cfg.id==='poise'){
    // Ease the aim into the actual 3D space halfway from toe to heel.
    const pivot=new T.Vector3(55+close*8,-24+close*34,-[278,268,285,267,282][cfg.i]+close*46).applyQuaternion(fitted.initial).add(fitted.position)
    pos.lerp(pivot,smooth(.02,.94,orbit))
 }
 const distance=D+(cfg.id==='poise'?smooth(.017,.93,orbit)*532:smooth(.05,1.5,orbit)*190)
 cam.rotation.set(-cfg.e-clamp(pitch,-1.41,1.18),yaw,0,'YXZ')
 if(cfg.id==='poise')alcoveOrbit(fitted,yaw,pitch)
 cam.position.copy(pos).addScaledVector(cam.getWorldDirection(new T.Vector3()),-distance)
 const frame=live&&phone?Math.max(bw*1.067,bh*a*1.315):Math.max(bw,bh*a)*scale
 const width=frame*(1+(cfg.id==='poise'?-.022+.178*close:.26)*smooth(.07,1.35,orbit))/zoom
 cam.focus=distance
 const w=width*D/fr,h=w/a
 const topMargin=cfg.id==='sweep'?25:cfg.id==='answer'?72:76
 const offset=live&&phone?Math.min(-.072,(cy+topMargin)*a/frame-.5):0
 const dx=px+(live&&!phone?.051:0),dy=py+offset
 cam.left=w*(dx-.5);cam.right=w*(dx+.5);cam.top=h*(dy+.5);cam.bottom=h*(dy-.5)
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 if(cfg.id==='poise'){
    portraitLight(0,cfg.e);lightStage(cfg.i,0,cfg.e,0,w,h)
    const cameraChange=cam.quaternion.clone().multiply(fitted.initial.clone().invert())
    for(const lamp of [sun,back,sideLight,portraitKey,beautyFill])lamp.position.applyQuaternion(cameraChange)
    groundDirection.value.set(sun.position.x/1380,sun.position.z/1380)
    renderer.shadowMap.needsUpdate=true
    drift.value=Math.sin(yaw)
 }else{portraitLight(yaw,cfg.e+pitch);lightStage(cfg.i,yaw,cfg.e+pitch,0,w,h)}
 const u=sampleSaved(cfg,cfg.id==='poise'?1:0,fitted.phase),wrinkle=clamp((u[21]+u[22]+u[23])/71,0,1)
 uniforms.plantarResponse.set(cfg.id==='poise'?2:1,wrinkle,0,0)
 backdrop.uniforms.onFloor.value=0
 portraitBalance.value.fromArray([[.717,.675,.672],[.79,.764,.75],[.78,.759,.651],[.735,.686,.666],[.765,.705,.631]][cfg.i])
 sun.intensity=1.57;domeLight.intensity=.596;back.intensity=.48
 sideLight.intensity=.31;beautyFill.intensity=.33;portraitKey.intensity=.41
 for(let j=0;j<5;j++)tintWorld[j].set(worldColors[cfg.id==='flare'?1:cfg.id==='answer'?4:3][j])
 if(cfg.id==='poise'){
    const hues=['#53433c','#b5a098','#fff7ea','#e2d3cb','#ebe3df']
    for(let j=0;j<5;j++)tintWorld[j].set(hues[j])
    portraitBalance.value.set(.745,.705,.655)
    sun.intensity=1.58;sideLight.intensity=.32;back.intensity=.53
 }
 plinth.visible=false
 if(cfg.id==='poise')alcoveFrame(cfg,fitted,orbit,close)
 else renderPoseScene(cfg,fitted,1)
}
