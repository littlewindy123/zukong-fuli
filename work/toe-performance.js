// Radians are only introduced at the joint matrices. Offsets below are
// degrees in the local rest frame of each subject, never screen offsets.
const movementLength=7.6
const scores=[
 // travel, lead sequence, return, echo, strength, delay on the other foot
 {open:1.50,lead:[0,.15,.24,.32,.40],hold:.47,relax:1.57,echo:.68,reach:1.03,lag:.70},
 {open:1.28,lead:[0,.18,.24,.31,.4],hold:.54,relax:1.43,echo:.78,reach:1.02,lag:.94},
 {open:1.68,lead:[.05,0,.11,.24,.35],hold:.52,relax:1.52,echo:.68,reach:1.07,lag:.50},
 {open:1.32,lead:[.35,.26,.16,.07,0],hold:.38,relax:1.52,echo:.81,reach:1,lag:.79},
 {open:1.48,lead:[0,.07,.15,.31,.49],hold:.56,relax:1.4,echo:.69,reach:1.08,lag:.64}
]
const easeDigit=x=>x<=0?0:x>=1?1:x*x*x*(10+x*(-15+6*x))
function breatheDigit(t,at,rise,stay,fall){
 return easeDigit((t-at)/rise)*(1-easeDigit((t-at-rise-stay)/fall))
}
function handBlend(cue){
 if(typeof cue==='number')return cue
 const tail=t=>1-easeDigit((t-.54)/1.22)
 const start=cue.from>=0?tail(cue.from):0
 return (start+(1-start)*easeDigit(cue.elapsed/.93))*tail(cue.release)
}
function manualCurve(cue,first,j){
 if(typeof cue==='number')return [cue,1,0]
 const lag=first?0:.155
 const open=easeDigit((cue.elapsed-lag-j*.065)/.91)
 const time=cue.release<0?0:cue.release-lag-(4-j)*.06
 const close=easeDigit(time/1.04)
 const gather=breatheDigit(time,.27,.54,.01,.58)
 if(cue.from>=0){
   const oldTime=cue.from-lag-(4-j)*.06
   const rebounding=1-easeDigit(oldTime/1.04)*(1-open)
   return [1,rebounding*(1-close),gather+breatheDigit(oldTime,.27,.54,.01,.58)*(1-open)]
 }
 return [open,1-close,gather]
}
function toeScore(i,side,phase,cue=0,matched=true){
 const a=scores[i],free=!grounded(i),first=side===(i===0?0:1)
 const secondary=first?0:1
 const response=first?1:[.88,.64,.72,.69,.54][i]
 const scale=matched&&i===4&&secondary?.65:1
 const t=phase*movementLength
 const finish=easeDigit((movementLength-t)/.44)
 const lag=secondary*a.lag
 const behindGlass=matched&&i===2&&first
 const curve=[]
 for(let j=0;j<5;j++){
  // A separate wave arrives at each ray. Release the outside first.
  const [press,strength,returnBend]=manualCurve(cue,first,j)
  const offset=a.lead[j]
  const lead=lag+.17+offset
  const rise=a.open-.26*offset
  const wait=a.hold+.18+.1*(4-j)-.35*offset
  const firstOpen=breatheDigit(t,lead,rise,wait,a.relax)
  const follow=(first?.15:.0)+[.27,.11,.06,0,.03][j]
  const secondAt=4.41+follow+secondary*.33+(i===1?-.24:i===2?.09:0)
  const echo=breatheDigit(t,secondAt,1.05-.08*(j/4),.22,1.29)
  const open=((firstOpen+echo*a.echo*(j===0?.87:1))*(1-press)+press)*strength
  const intro=free?breatheDigit(t,lag+.043+.046*j,.457,0,.738):0
  const after=breatheDigit(t,lead+rise+wait+.12,1.05,.05,1.08)
  const end=breatheDigit(t,secondAt+1.31,.68,0,.73)
  const bend=(.45*intro+after+.62*end)*(1-press)*strength+.74*returnBend
  const glide=breatheDigit(t,Math.max(0,lead-.15),rise*.86,.05,1.05)
  const ripple=breatheDigit(t,secondAt-.18,.78,.04,1.17)
  const leading=(glide+ripple*.86)*(1-press)*strength
  const mass=response*scale*(finish*(1-press)+press)
  const arc=mass*a.reach*[.98,.89,.87,.98,.90][i]
  const splay=[-11.05,-3.35,1.65,7.45,14.65][j]*open*arc
  const roll=[-1.25,-.67,.28,.82,1.55][j]*open*mass
  let lift,bendTip
  if(free){
   // Counterpoint the extension of the first toe with softer distal flexion.
   lift=([10.7,6.2,5.8,5.6,5.3][j]*open+[5.3,5.7,4.6,3.9,3.2][j]*leading-[5.4,8.5,9.7,10.2,9.2][j]*bend)*mass
   bendTip=([-6,-3.7,-2.1,-1.2,-.7][j]*open+[6.1,13.2,15.2,16.3,15.3][j]*bend+leading*1.6)*mass
   if(behindGlass){lift*=.72;bendTip*=.78}
  }else{
   const high=i===3?1.24:i===4?.96:1
   lift=([9.4,6.3,4.95,4.6,4][j]*open*high+[5.2,5,4.2,3.1,2.1][j]*leading+[1.3,3.3,4.2,4.6,4.35][j]*bend)*mass
   bendTip=([-1.2,-1.8,-.75,0,1.3][j]*open+[2,5.9,7.8,8.7,8.6][j]*bend+1.15*leading)*mass
  }
  curve.push([roll,splay,lift,bendTip])
 }
 return curve
}
// Take one registration, including handedness and camera-space rotation.
// In subsequent frames only the bones move, never the nail anchors.
function captureStance(cfg){
 return cfg.subjects.map((s,j)=>{
   const side=rig.sides[s.side]
   const root=side.root
   const rest={point:[0,0,0],flex:0,twist:0,bank:0,yaw:s.yaw||0,fan:-3,...s.posture,land:false}
   if(s.stand)rest.stabilize=plantForefoot(side)
   return {side,rest,first:j===0,key:s.side,position:root.position.clone(),rotation:root.quaternion.clone(),scale:root.scale.clone()}
 })
}
function playStance(cfg,stance,phase,press=0,routine='bloom',cameraRotation=cam.quaternion,cameraEye=cam.position){
 for(const row of stance){
   const {side,key,rest,position,rotation,scale}=row
   if(cfg.pane){poseAtPane(cfg,row,paneEdit(cfg.id,phase),press);continue}
   if(cfg.parlor){moveParlor(cfg,row,phase,press);continue}
   if(cfg.floor){applyFloor(cfg,row,phase,press);continue}
   if(cfg.saved){
     applySaved(cfg,row,phase,press,cameraRotation,cameraEye)
     continue
   }
   if(routine!=='bloom'){
     const movement=routine==='source'?performTake(cfg.i,row,phase,press):fingerMotion(cfg.i,row,phase,press,routine)
     if(cfg.i===3&&routine==='source')transferPose(movement,row,phase)
     applyBodyMotion(row,movement,cameraRotation)
     if(trackedSandal(cfg.i)&&routine==='source'&&(beachActive||cfg.i===3))seatBeach(row,phase)
     continue
   }
   // Keep the underlying phase under a manual gesture. Blend back into
   // the same articulated pose, including a stopped source frame.
   let gesture=toeScore(cfg.i,key,phase,0,true)
   if(press){
     const own=handBlend(press)
     const sample=toeScore(cfg.i,key,0,press,true)
     gesture=gesture.map((toe,j)=>toe.map((v,b)=>v*(1-own)+sample[j][b]))
   }
   const time=phase*movementLength
   const q=time-(key===0?.02:.39)
   const sweep=.89*breatheDigit(q,.12,2.02,.09,1.94)+.65*breatheDigit(q,4.01,1.67,.03,1.37)
   const flexRest=1.34*breatheDigit(q,2.48,1.25,.08,1.88)
   const breath=(!grounded(cfg.i)&&cfg.i===0?(flexRest-1.81*sweep):0)*(1-handBlend(press))
   side.pose({...rest,gesture,flex:rest.flex+breath,bank:(rest.bank||0)+.56*breath,twist:(rest.twist||0)+.6*breath})
   const root=side.root
   root.quaternion.copy(rotation);root.position.copy(position);root.scale.copy(scale)
   root.updateMatrixWorld(true)
 }
 rig.jewels.move(phase)
 if(cfg.mirror)copyReflection()
 if(cfg.parlor)syncDressing()
 renderer.shadowMap.needsUpdate=true
}
