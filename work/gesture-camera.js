// Film gate in the coordinates of the original fitted pictures. The eye
// rotates about a fixed point at the leading forefoot, never a moving toe.
const movementFraming=[
 [[.0,0,150,211,249,320],[.0,0,134,184,205,208]],
 [[.0,0,240,287,233,254],[.0,0,240,318,205,181]],
 [[.0,0,291,140,234,234],[.0,0,290,120,200,170]],
 [[-.37,.356,86,343,217,214],[-.59,.477,74,370,163,165]],
 [[-.15,.166,126,243,226,222],[-.28,.244,134,271,159,164]]
]
const recordedFraming=[
 [[0,0,141,212,273,361],[0,0,123,164,243,224]],
 [[0,0,171,206,314,371],[0,0,231,291,207,184]],
 [[0,0,227,163,447,299],[0,0,294,104,205,178]],
 [[0,0,156,300,321,272],[0,0,109,363,224,145]],
 [[0,0,155,198,323,294],[0,0,93,207,194,237]]
]
function toeCamera(cfg,fitted,W,H,turn,tilt,zoom,px,py,close,solo){
 const {i,e,F,roll=0}=cfg,aspect=W/H,interactive=solo===1
 const portrait=interactive&&aspect<=1.001
 const tracked=fitted.routine==='source'
 const [h0,v0,cx,cy,wide,high]=blendOptics(...(tracked?recordedFraming:movementFraming)[i],close)
 const yaw=h0+turn,pitch=v0+tilt
 const y=grounded(i)?clamp(e+pitch,-.85,1.46):clamp(e+pitch,-1.22,1.44)
 const departure=Math.hypot(2*Math.sin(yaw*.5),pitch)
 const away=Math.hypot(2*Math.sin(turn*.5),tilt)
 const dolly=smooth(0,1.38,departure)*clamp(1070-fitted.frontDepth,0,682)
 const depth=fitted.frontDepth,range=depth+dolly
 const pivot=new T.Vector3((cx-(i===2?220:161.5))/F,((i===2?165:215)-cy)/F,-1).applyQuaternion(fitted.initial).multiplyScalar(depth).add(fitted.position)
 cam.rotation.set(-y,yaw,roll,'YXZ')
 if(i===0){
  const around=new T.Quaternion().setFromAxisAngle(fitted.shin,yaw)
  const up=new T.Quaternion().setFromAxisAngle(fitted.tiltAxis,clamp(pitch,-.49,.78))
  cam.quaternion.copy(around).multiply(up).multiply(fitted.initial)
 }
 cam.position.copy(pivot).addScaledVector(cam.getWorldDirection(new T.Vector3()),-range)
 if(grounded(i)&&cam.position.y<18){
   const actual=Math.asin(clamp((18-pivot.y)/range,-1,1))
   cam.rotation.set(-actual,yaw,roll,'YXZ')
   cam.position.copy(pivot).addScaledVector(cam.getWorldDirection(new T.Vector3()),-range)
 }
 const adjust=interactive?(portrait?1.48:1.24):1
 const g=solo===3?high*2.5*aspect:Math.max(wide,high*aspect*adjust)*(1+smooth(.18,1.42,away)*.28)
 const w=g*depth/F/zoom,h=w/aspect
 cam.focus=range
 const offX=px-(interactive&&!portrait?.037:0)
 const offY=py-(portrait?.103:solo===3?.095:0)
 cam.left=w*(offX-.5);cam.right=w*(offX+.5)
 cam.top=h*(offY+.5);cam.bottom=h*(offY-.5)
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 portraitLight(yaw,y);lightStage(i,yaw,y,0,w,h)
 if(i===3&&tracked)beachLight()
 plinth.visible=grounded(i)
 renderPoseScene(cfg,fitted,cfg.mirror&&!tracked?1:departure)
}
