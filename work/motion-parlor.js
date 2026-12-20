const loungeActions=/*PARLOR_TAKES*/{}
const isParlorScene=id=>Object.hasOwn(loungeActions,id)
const parlorGates={
 velvet:[[230,129,402,287],[301,154,253,248]],
 unison:[[257,138,264,297],[257,185,232,163]]
}
let pairedReflection=null
const mirrorStock=new WeakMap()
function mirrorForShow(rig){
 let pair=mirrorStock.get(rig)
 if(!pair){
  pair=new T.Group()
  pair.scale.z=-1
  for(const s of rig.sides){
   const limb=s.root.clone(true)
   limb.traverse(o=>{o.castShadow=false;o.receiveShadow=false;o.layers.disable(3)})
   pair.add(limb)
  }
  mirrorStock.set(rig,pair)
 }
 pairedReflection=pair
 scene.add(pair)
 syncDressing()
}
function syncDressing(){
 if(!pairedReflection)return
 const sync=(a,b)=>{
    b.position.copy(a.position);b.quaternion.copy(a.quaternion);b.scale.copy(a.scale)
    b.matrix.copy(a.matrix);b.matrixWorldNeedsUpdate=true
    b.visible=a.visible
    if(a.geometry)b.geometry=a.geometry
    for(let j=0;j<a.children.length;j++){
       if(!b.children[j]){
          const c=a.children[j].clone(true);c.traverse(n=>{n.castShadow=n.receiveShadow=false;n.layers.disable(3)})
          b.add(c)
       }
       sync(a.children[j],b.children[j])
    }
 }
 for(let j=0;j<2;j++)sync(rig.sides[j].root,pairedReflection.children[j])
 pairedReflection.updateMatrixWorld(true)
}
function parlorScene(i,id){
 const origin=i===2?[220,165]:[161.5,215]
 const subjects=[1,0].map(side=>({side,point:origin,ppm:1,bearing:80,bend:14,cant:120,axis:true,free:true,posture:{flex:0,ballPitch:0,fan:0,curl:0}}))
 return {i,id,freeLens:true,hover:false,parlor:true,F:544,d:492.48,e:.556,subjects,center:origin}
}
function parlorAt(cfg,row,phase){
 const take=loungeActions[cfg.id].takes[cfg.i][row.first?0:1]
 const f=clamp(phase,0,1)*(take.length-1),j=Math.floor(f),a=take[j],b=take[Math.min(j+1,take.length-1)]
 return f===j?a:a.map((v,k)=>v+(b[k]-v)*(f-j))
}
function moveParlor(cfg,row,phase,press){
 const {side,first}=row
 const u=parlorAt(cfg,row,phase)
 const gesture=Array.from({length:5},(_,j)=>{
    const a=[u[j+25],u[j+10],u[j+15],u[j+20]]
    if(!press)return a
    const [go,stay,bend]=manualCurve(press,first,j)
    const active=go*stay*(first?1:.83)
    const paired=cfg.id==='unison'
    a[0]+=[-1.,-.6,0,.7,1][j]*active
    a[1]+=((paired?[-6.7,-3.2,.35,7.8,15.8]:[-11.3,-4.4,1,7.6,16.8])[j]-a[1])*active
    a[2]+=[9,6,5.6,5,3.6][j]*active+1.5*bend
    a[3]+=(-1.7*active+[3.4,5.1,6,6.8,6.1][j]*bend)
    return a
 })
 side.pose({point:u.slice(0,3),pitch:u[3],yaw:u[4],roll:u[5],flex:u[6],twist:u[7],bank:u[8],ballPitch:u[9],gesture,fan:0,curl:0,land:false})
 const root=side.root
 root.updateMatrixWorld(true)
 if(press){
   const h=floorAltitude(side)
   const edge=floorAltitude(side,false,2)
   root.position.y+=Math.max(.1-h,0);root.position.z+=Math.max(.54-edge,0)
   root.updateMatrixWorld(true)
 }
}
function frameParlor(cfg,fitted,W,H,yaw,pitch,zoom,px,py,close,solo){
 const pair=cfg.id==='unison'
 const [cx,cy,bw,bh]=blendOptics(...parlorGates[cfg.id],close)
 const live=solo===1,ratio=W/H,phone=ratio<=1.001,F=cfg.F
 const turn=Math.hypot(2*Math.sin(yaw*.5),pitch)
 const framing=live?(phone?Math.max(bw*1.09,bh*ratio*1.35):Math.max(bw,bh*ratio)*1.15):Math.max(bw,bh*ratio)*1.04
 const h0=335,z0=361,phi=.026
 const e0=Math.atan2(h0,z0)-Math.atan((252-144.5)/F)
 const parked=new T.Quaternion().setFromEuler(new T.Euler(-e0,phi,0,'YXZ'))
 const D=pair?544:442
 const eye=new T.Vector3(Math.sin(phi)*z0,h0,Math.cos(phi)*z0)
 const centre=new T.Vector3((cx-256.5)/F,(144.5-cy)/F,-1).multiplyScalar(D).applyQuaternion(parked).add(eye)
 const orbit=smooth(.013,1.33,turn),az=yaw+phi
 const elevation=clamp(e0+pitch,.054,1.45)
 centre.lerp(new T.Vector3(pair?0:-12,62,-117),smooth(.03,1.25,turn)*.93)
 const distance=D+orbit*238
 cam.rotation.set(-elevation,az,0,'YXZ')
 cam.position.copy(centre).addScaledVector(cam.getWorldDirection(new T.Vector3()),-distance)
 cam.focus=distance
 const width=framing*(1+.33*orbit)/zoom,w=width*D/F,h=w/ratio
 const dx=px+(live&&!phone?(pair?.0:-.044)*(1-close):0),dy=py+(live&&phone?-.079:0)
 cam.left=w*(dx-.5);cam.right=cam.left+w;cam.top=h*(dy+.5);cam.bottom=cam.top-h
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 portraitLight(az,elevation);lightStage(2,az,elevation,0,w,h)
 uniforms.plantarResponse.set(1,.18,2,1-bareNail.value)
 backdrop.uniforms.onFloor.value=.25;plinth.visible=true
 portraitBalance.value.fromArray([[.827,.832,.807],[.836,.846,.806],[.895,.816,.773],[.829,.803,.763],[.839,.81,.818]][cfg.i])
 floorMat.color.set(0x5c504e)
 sun.intensity=1.71;domeLight.intensity=.63;back.intensity=.47
 sideLight.intensity=.253;beautyFill.intensity=.39;portraitKey.intensity=.48
 for(let j=0;j<5;j++)tintWorld[j].set(['#211c1a','#302e30','#867068','#584640','#443838'][j])
 // The real and reflected feet share a single skeleton. Leave the mirror
 // view gently as the camera moves through its plane.
 const reveal=pair?0:1-smooth(.08,.36,turn)
 const actual=display
 const paint=(show,amount)=>{
    actual.visible=show
    glassFade.value=.77*amount
    reflectionPlane.value.set(0,0,1,0)
    parlorGlass.value=amount
 }
 localOcclusion(cfg.i)
 paint(reveal>.5,reveal)
 const {uGlass,uGlassMix}=textile.uniforms
 uGlassMix.value=0
 if(highQuality&&reveal>.0001&&reveal<.9999){
   if(!mirrorPass)mirrorPass=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:true})
   mirrorPass.setSize(canvas.width,canvas.height)
   paint(true,reveal)
   renderer.setRenderTarget(mirrorPass)
   studioRender(scene,cam)
   renderer.setRenderTarget(null)
   uGlass.value=mirrorPass.texture;uGlassMix.value=reveal
   paint(false,reveal)
 }
 if(highQuality)studioFrame();else studioRender(scene,cam)
 uGlassMix.value=0;actual.visible=true
}
