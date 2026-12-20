// Each cut has an independently solved pair of feet. Do not interpolate
// from the right skeleton to the left across the four source cuts.
const paneScenes=/*MIST_TAKES*/{}
const isPaneScene=id=>Object.hasOwn(paneScenes,id)
const paneGates={mist:[[142,232,235,417],[141,171,191,217]]}
function paneScene(i,id){
 const origin=i===2?[220,165]:[161.5,215]
 const subjects=[0,1].map(side=>({side,point:origin,ppm:1,bearing:82,bend:12,cant:164,axis:true,free:true,posture:{flex:0,ballPitch:0,fan:0,curl:0}}))
 const a=paneScenes[id]
 return {i,id,pane:true,freeLens:true,hover:false,F:a.F,d:a.Z,e:0,subjects,center:origin}
}
function paneEdit(id,phase){
 const {duration,slices}=paneScenes[id],s=phase>=1||!Number.isFinite(phase)?0:clamp(phase,0,1)*duration
 const k=Math.max(0,slices.findIndex(([_,to],n)=>s<to||n===slices.length-1))
 const [start,end]=slices[k]
 const delta=Math.min(k===0?1:s-start,end-s)
 const blur=1-smooth(0,.073,delta)
 return {k,when:clamp((s-start)/(end-start),0,1),time:s,blur}
}
function paneAt(cfg,edit,near){
 const rows=paneScenes[cfg.id].takes[cfg.i][edit.k][near?'a':'b']
 const f=clamp(edit.when,0,1)*(rows.length-1),j=Math.floor(f),a=rows[j],b=rows[Math.min(j+1,rows.length-1)]
 return f===j?a:a.map((v,k)=>v+(b[k]-v)*(f-j))
}
function poseAtPane(cfg,row,edit,press){
 const {side,key}=row,near=key===(edit.k&1),root=side.root
 const mesh=root.children[0],rest=pressureMeshes.get(mesh)
 mesh.geometry=near?relaxedSurface(rest,cfg.i):rest
 const u=paneAt(cfg,edit,near)
 const gesture=Array.from({length:5},(_,j)=>{
   const a=[u[25+j],u[10+j],u[15+j],u[20+j]]
   if(press&&near){
     const [rise,stay,bend]=manualCurve(press,true,j)
     const active=rise*stay
     a[0]+=active*[-1.,-.47,0,.76,1.23][j]
     a[1]+=([-11.2,-3.88,1.74,8.47,16.3][j]-a[1])*active
     a[2]+=active*[7.6,5.4,4.5,3.6,2.9][j]-bend*2.4
     a[3]+=(-3.1*active+bend*[3.2,6.1,6.3,5.7,4.4][j])
   }
   return a
 })
 loadFolds(gesture,key,u[9])
 side.pose({point:u.slice(0,3),pitch:u[3],yaw:u[4],roll:u[5],flex:u[6],twist:u[7],bank:u[8],ballPitch:u[9],fan:0,curl:0,gesture,land:false})
 root.updateMatrixWorld(true)
 if(press&&near){
    const edge=-floorAltitude(side,true,2,-1)
    if(edge>-.051){root.position.z-=edge+.051;root.updateMatrixWorld(true)}
 }
 if(near){
   panePressure.value=clamp(u[30]||0,0,1)
   const wrinkle=clamp((gesture[1][3]+gesture[2][3]+gesture[3][3]+3.)/53,0,1)
   paneWrinkle.value=wrinkle
 }
}
const panePressure={value:0},paneWrinkle={value:0}
function paneSkin(edit){
 const near=edit.k&1
 uniforms.plantarResponse.set(3,paneWrinkle.value,3,near+2)
 uniforms.paneDensity.set(panePressure.value,near)
}

// For each visible leg cap, solve the perspective top plane inequality
// in the vertical circle through the camera. It adjusts smoothly as the
// field of view changes, and leaves the measured resting shot unchanged.
const paneEnds=new WeakMap()
function paneTilt(root,yaw,aim,D,over,request){
 const geometry=root.children[0].geometry
 let ids=paneEnds.get(geometry)
 const p=geometry.attributes.position
 if(!ids){
   ids=[]
   for(let k=0;k<p.count;k++)if(p.getY(k)>688)ids.push(k)
   paneEnds.set(geometry,ids)
 }
 const sx=Math.sin(yaw),sz=Math.cos(yaw)
 const e=root.matrixWorld.elements,top=Math.max(.026,over/D)
 let safe=-1.58
 for(const i of ids){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const u=e[0]*x+e[4]*y+e[8]*z+e[12]-aim.x
   const v=e[1]*x+e[5]*y+e[9]*z+e[13]-aim.y
   const w=e[2]*x+e[6]*y+e[10]*z+e[14]-aim.z
   const along=u*sx+w*sz
   if(along>0)continue
   const a=v+along*top,b=v*top-along
   const limit=(over+4)/Math.sqrt(a*a+b*b)
   if(limit>=1)continue
   safe=Math.max(safe,Math.asin(limit)-Math.atan2(a,b))
 }
 const bound=Math.min(.289,safe)
 const t=clamp(.5+.5*(bound-request)/.062,0,1)
 return request+(bound-request)*t+.062*t*(1-t)
}
function framePane(cfg,fitted,W,H,yaw,pitch,zoom,px,py,close,solo){
 const edit=paneEdit(cfg.id,fitted.phase)
 const [cx,cy,bw,bh]=blendOptics(...paneGates[cfg.id],close)
 const {F,Z,H:eyeY}=paneScenes[cfg.id]
 const a=W/H,phone=a<=1.001,live=solo===1
 const extent=live?(phone?Math.max(bw*1.067,bh*a*1.315):Math.max(bw,bh*a)*1.145):Math.max(bw,bh*a)*1.04
 const turn=Math.hypot(2*Math.sin(yaw*.5),pitch)
 const travel=smooth(.028,1.09,turn)
 const backView=smooth(.08,.93,-Math.cos(yaw))
 const pivot=new T.Vector3((cx-142)*Z/F,eyeY+(251.5-cy)*Z/F,0)
 // Aim at the near foot's own ball and calcaneus when it is inspected.
 const near=rig.sides[edit.k&1],far=rig.sides[1-(edit.k&1)].root
 const heel=new T.Vector3(5,12,-89).applyMatrix4(near.matrices[1]).applyMatrix4(near.root.matrixWorld)
 const tip=new T.Vector3(-3,8,96).applyMatrix4(near.matrices[6]).applyMatrix4(near.root.matrixWorld)
 const middle=heel.lerp(tip,.506+.217*close)
 pivot.lerp(middle,travel)
 const distance=Z+travel*362
 // Narrow the elevation cone when the shin is between camera and sole.
 const floorLimit=Math.asin(clamp((21-pivot.y)/distance,-.83,.6))
 const lower=Math.max(floorLimit,-.66)
 let el=pitch>0?Math.max(lower,(.97-.87*backView)*Math.tanh(pitch*1.12)-.21*backView):Math.max(lower,.72*Math.tanh(1.35*pitch)-.21*backView)
 const frame=extent*(1+travel*(.083+.181*close))/zoom,w=frame*Z/F,h=w/a
 const dx=px+(live&&!phone?.012:0),dy=py+(live&&phone?-.064:0)
 if(live||zoom>=.735){
    el=paneTilt(near.root,yaw,pivot,distance,h*(dy+.5),el)
    if(turn<1.01)el=paneTilt(far,yaw,pivot,distance,h*(dy+.5),el)
 }
 cam.rotation.set(-el,yaw,0,'YXZ')
 cam.position.copy(pivot).addScaledVector(cam.getWorldDirection(new T.Vector3()),-distance)
 cam.focus=distance
 cam.left=w*(dx-.5);cam.right=cam.left+w;cam.top=h*(dy+.5);cam.bottom=cam.top-h
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 portraitLight(0,0);lightStage(cfg.i,0,0,0,w,h)
 for(const lamp of [sun,back,sideLight,portraitKey,beautyFill])lamp.position.applyQuaternion(cam.quaternion)
 drift.value=Math.sin(yaw)
 groundDirection.value.set(sun.position.x/1380,sun.position.z/1380)
 renderer.shadowMap.needsUpdate=true
 plinth.visible=true
 floorMat.color.set('#aea49a')
 const palette=['#393b3c','#777570','#ebe3d9','#9a9289','#aea29b']
 for(let j=0;j<5;j++)tintWorld[j].set(palette[j])
 backdrop.uniforms.onFloor.value=.18
 portraitBalance.value.fromArray([
  [.685,.645,.62],[.705,.657,.632],[.721,.665,.541],[.678,.639,.619],[.701,.671,.607]
 ][cfg.i])
 const upperSide=clamp(.78*backView+.22*travel,0,1)
 portraitBalance.value.multiplyScalar(1.+.089*travel+.094*upperSide)
 if(cfg.i===2){
    sun.color.setHex(0xfff8f0)
    domeLight.color.setHex(0xfff8f1);domeLight.groundColor.setHex(0xffebdd)
    sideLight.color.setHex(0xffe9e3);portraitKey.color.setHex(0xfff5e8)
    studioTone.value=.16
 }
 sun.intensity=1.36;domeLight.intensity=.636+.13*upperSide;back.intensity=.47
 sideLight.intensity=.24;beautyFill.intensity=.344+.126*upperSide;portraitKey.intensity=.36
 textile.uniforms.uGlassMix.value=0
 paneSkin(edit)
 paneWall.visible=true
 const inspection=smooth(.393,.998,turn)
 const {uGlass,uGlassMix}=textile.uniforms
 if(!fitted.plain)openWetPane(edit,turn)
 else textile.uniforms.uDew.value.set(0,0,0,0)
 try{
    if(highQuality&&inspection>.0001&&inspection<.9999){
       localOcclusion(cfg.i)
       contactPass()
       if(!mirrorPass)mirrorPass=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:true})
       mirrorPass.setSize(canvas.width,canvas.height)
       renderer.setRenderTarget(mirrorPass);studioRender(scene,cam);renderer.setRenderTarget(null)
       uGlass.value=mirrorPass.texture;uGlassMix.value=1-inspection
    }
    const alone=inspection>(highQuality?.0001:.5)
    far.visible=!alone
    localOcclusion(cfg.i)
    if(alone||fitted.paneSingle)contactPass()
    fitted.paneSingle=alone
    if(highQuality)studioFrame();else studioRender(scene,cam)
 }finally{
    uGlassMix.value=0;far.visible=true
    textile.uniforms.uDew.value.set(0,0,0,0)
    paneWall.visible=false
 }
}
