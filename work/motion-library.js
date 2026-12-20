// All clips use the same 13-joint palette per foot. A positive phase never
// reuses the previous transform. This makes scrubbing and loops deterministic.
const repertory=/*REPERTOIRE*/[]
const clipFor=key=>repertory.find(row=>row[0]===key)||repertory[0]
const isBookmarked=k=>['roll','cross','near'].includes(k)
const playKey=()=>window.portraitUI?.reference?'bloom':window.portraitUI?.move||window.trialMove||'bloom'
function bookFrame(i,id){
 const c=i===2?[220,165]:[161.5,215]
 const pose=(side,dx,dy,ppm,bearing,bend,cant,flex,ballPitch=-4)=>({
   side,point:[c[0]+dx,c[1]+dy],ppm,bearing,bend,cant,axis:true,free:true,
   posture:{flex,ballPitch,fan:-1,curl:1,rays:[.2,.3,.6,1,2],spreads:[-.5,.1,.2,1,2]}
 })
 const both=id==='roll'?[
   pose(1,-87,6,1.21,-166,8,164,43,-2),
   pose(0,-70,85,.87,-154,3,152,39,-3)
 ]:id==='cross'?[
   pose(0,-62,41,1.23,169,1,-177,43,-5),
   pose(1,-101,-37,1.06,-170,-3,162,42,-4)
 ]:[pose(0,-11,-24,2.21,77,39,160,46,-3)]
 return {i,id,hover:true,freeLens:true,F:720,d:630,e:.39,subjects:both,center:c}
}
function fingerMotion(i,row,phase,press,id){
 const primary=row.key===(i===0?0:1),book=isBookmarked(id)
 const first=book?row.first:primary
 const duration=clipFor(id)[2],time=phase*duration
 const lead=first?0:1,air=book||!grounded(i)
 const power=first?1:id==='duet'||id==='cross'?.94:book?.29:.53
 const t=time-(book||id==='duet'?0:lead*.31)
 const beat=(a,u,p,v,x=t)=>breatheDigit(x,a,u,p,v)
 const end=easeDigit((duration-time)/.43)*easeDigit(time/.24)
 const manual=handBlend(press)
 const f=end*(1-manual)
 const a=f*power
 let pitch=0,bank=0,turn=0,flexion=0,raise=0,forward=0,lateral=0,arm=0
 const r1=beat(.1,1.84,.31,1.79),r2=beat(3.87,1.22,.36,1.84)
 const phaseA=2*Math.PI*(phase-.025),large=beat(.04,1.32,3.27,1.52)
 if(id==='arc'){
  const q=phaseA*1.28
  pitch=9.5*Math.sin(q+.44)*large;turn=10.2*Math.cos(q)*large;bank=5.7*Math.sin(q-.6)*large
  flexion=-1.85*Math.sin(q+.57)*large
 }else if(id==='roll'){
  const reach=beat(.36,1.89,1.23,2.33)
  const retreat=beat(4.69,1.58,.37,1.33)
  pitch=-12.4*reach+6.4*retreat;bank=-13*reach+6*retreat;turn=8*reach-8.3*retreat
  flexion=4.2*reach-2.5*retreat;arm=6.2*reach-5.2*retreat
  forward=54*reach-16*retreat;lateral=-6*reach+15*retreat;raise=1*reach+8*retreat
 }else if(id==='cross'){
  const advance=beat(.4,2.15,.66,2.54)
  const fold=beat(4.28,1.83,1.05,2.13)
  const open=beat(8.28,1.41,.99,1.18)
  const shift=(advance-open*.51)*.95
  pitch=first?6*shift-7*fold:-8.5*advance+4*fold
  turn=first?-5*shift+9*fold:4.4*advance-6.3*fold
  bank=first?7*shift+6.6*fold:-7.5*advance-4.8*fold
  arm=(first?1:-1)*(6.7*advance+8.2*fold-1.7*open)
  forward=first?39*advance+22*fold-9*open:-5*advance-18*fold
  raise=(first?1:-1)*(12*advance+8.5*fold-2.8*open)
  lateral=(first?1:-1)*(15*advance-23*fold+10*open)
  flexion=first?3.6*fold-2.1*open:-2*advance+2.8*fold
 }else if(id==='near'){
  const reach=beat(.02,1.26,.28,1.56),sway=beat(2.6,1,.22,1.3)
  pitch=-5.9*reach+3.2*sway;bank=3.4*reach-4*sway;turn=-3.1*reach+5.1*sway
  forward=36*reach+18*sway;raise=1*reach-4*sway;lateral=3*reach-7*sway
  flexion=1.7*reach-2*sway
 }else if(id==='duet'){
  const w=first?beat(.07,1.13,.12,1.71):beat(1.86,1.28,.08,1.69)
  pitch=-5.8*w+2.2*r2;turn=3.2*w;bank=2.8*w
 }else if(id==='curl'){
  pitch=5.5*r1-4.15*r2;bank=-3.14*r1+2*r2;flexion=2.6*r1-2*r2
 }else if(id==='tap'){
  pitch=-3.6*(beat(.08,.38,.02,.57)+.8*beat(.93,.27,.036,.47)+.71*beat(2.37,.57,.09,.81))
  bank=-.38*pitch
 }else{
  pitch=-3.6*r1+2.27*r2;bank=1.8*r1-1.3*r2;turn=1.7*r1-2.6*r2
 }
 const base=press?toeScore(i,row.key,0,press,true):null
 const gesture=[]
 for(let j=0;j<5;j++){
  let open=0,up=0,grip=0
  const tap=(at,r,h,d)=>beat(at,r,h,d)
  const later=j*.067,back=(4-j)*.071
  switch(id){
   case 'ripple':
    up=tap(.19+.374*j,.63,.08,.99)+.87*tap(3.14+.32*(4-j),.78,.05,.89)
    open=.54*up+.25*tap(.32+later,1.66,.21,1.4)
    grip=.64*tap(1.09+.34*j,.54,0,.92)+.49*tap(4.23+.29*(4-j),.47,.04,.68)
    break
   case 'solo': {
    const big=tap(.28,.84,.24,.89)+.75*tap(3.07,.62,.18,.97)
    const rest=tap(1.34+back,.84,.12,1.15)
    up=j===0?1.2*big:.11*big+.64*rest
    open=j===0?.92*big:.46*rest+.13*big
    grip=j===0?.26*rest:.64*big
    break}
   case 'curl':
    grip=(j===0?.64:1.08)*tap(.19+back,1.06,.51,1.5)+.58*tap(4.14+later,.87,.08,.94)
    open=.69*tap(2.32+later,1.16,.21,1.16)+.29*tap(5.4+later,.68,.04,.66)
    up=.58*open+.29*tap(1.95+later,.65,.03,1.2);break
   case 'tap':
    up=(j===0?1.02:.68-j*.064)*(tap(.1+later*.48,.31,.07,.55)+.8*tap(.95+later*.34,.28,.05,.51)+tap(2.46+later,.6,.06,.96))
    open=.27*up;grip=.31*tap(1.64+back,.46,.07,.7);break
   case 'arc':
    open=.55*tap(1.1+later,1.56,.29,1.44)+.66*tap(4.57+back,1.11,.21,1.43)
    up=open*.71;grip=.57*tap(.12+back,.74,.06,1.17)+.49*tap(3.47+back,.67,.07,1.07);break
   case 'duet':
    open=tap((first?.16:1.85)+(first?later:back),1.28,.23,1.53)+.8*tap(4.42+lead*.26+later,1.26,.36,1.64)
    up=.85*open;grip=.62*tap((first?2.17:.49)+later,.86,.1,1.19);break
   case 'fan':
    open=tap(.08+j*.195,2.03-j*.13,1.53-j*.1,.68+j*.03)
    up=.86*open;grip=.81*tap(3.95+back,.6,.09,.98);break
   case 'roll':
    grip=(j===0?.32:1)*tap(.05+later,1.12,.26,1.64)+.63*tap(3.45+back,.89,.32,1.06)
    open=.6*tap(1.66+later,.91,.43,1.01)+1.06*tap(5.13+later,1.05,.48,.89)
    up=.52*open+.3*tap(2.05+back,1,.12,1.36);break
   case 'cross':
    if(first){
     grip=.74*tap(.15+back,1.07,.59,1.6)+1.13*tap(4.4+back,1.56,1.18,1.74)
     open=.52*tap(2.05+later,1.08,.29,1.13)+1.16*tap(8.06+later,1.57,.8,1.02)
    }else{
     open=1.03*tap(.15+later,1.28,.75,1.94)+.52*tap(5.46+back,1.56,.37,1.37)
     grip=.83*tap(3.04+back,.9,.37,1.06)+.56*tap(8.43+later,1.02,.28,1.27)
    }
    up=.67*open;grip*=j===0?.56:1;break
   case 'near':
    open=.67*tap(.13+later,.51,.05,.81)+.49*tap(2.02+back,.71,.21,1.04)
    up=.82*open+.28*tap(3.85+later,.38,.05,.61)
    grip=.6*tap(.95+back,.48,.03,.75)+.51*tap(3.15+later,.6,.02,.63);break
  }
  const spread=([-10.3,-3.7,1.28,6.35,13.27][j]*open)
  const lift=[15.6,12.7,11,10.6,9.9][j]*up
  const fold=[8.1,14,15.6,16.1,14.6][j]*grip
  const tip=[13.2,22,23.7,26.1,23][j]*grip
  const rot=[(j-2)*.9*open,spread,lift+(air?-1:.49)*fold,tip*(air?1:.57)-[4,3.4,1.9,1,1][j]*up]
  gesture.push(rot.map((x,b)=>x*a+(base?base[j][b]:0)))
 }
 const damp=air?1:.21
 return {gesture,flex:pitch*a*damp,twist:turn*a*(air?1:.38),bank:bank*a*damp,ballPitch:flexion*a*damp,dx:lateral*a,dy:raise*a,dz:forward*a,roll:arm*a}
}
function applyBodyMotion(row,m,rotation){
 const {rest,side,rotation:base,position,scale}=row,root=side.root
 side.pose({...rest,gesture:m.gesture,flex:rest.flex+m.flex,twist:(rest.twist||0)+m.twist,bank:(rest.bank||0)+m.bank,ballPitch:(rest.ballPitch||0)+m.ballPitch,stabilize:m.unlocked?null:rest.stabilize})
 root.quaternion.copy(base);root.position.copy(position);root.scale.copy(scale)
 if(m.roll||m.sway||m.rock||m.turn){
   const pivot=rig.tibia.clone().multiply(scale).applyQuaternion(base)
   const r=Math.PI/180
   const s=new T.Quaternion().setFromEuler(new T.Euler((m.rock||0)*r,(m.sway||0)*r,(m.roll||0)*r,'YXZ'))
   if(m.turn)s.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3().fromArray(m.axis).normalize(),m.turn*r))
   const spin=rotation.clone().multiply(s).multiply(rotation.clone().invert())
   root.quaternion.premultiply(spin)
   root.position.add(pivot).sub(pivot.clone().applyQuaternion(spin))
 }
 if(m.dx||m.dy||m.dz)root.position.add(new T.Vector3(m.dx,m.dy,m.dz).applyQuaternion(rotation))
 root.updateMatrixWorld(true)
}
function watchRehearsal(cfg,fitted,W,H,yaw,pitch,zoom,px,py,close,solo){
 const aspect=W/H,interactive=solo===1,portrait=aspect<=1.001
 const near=cfg.id==='near'
 const size=near?[319,276]:cfg.id==='roll'?[395,249]:[427,237]
 const trim=interactive?(portrait?1.16:1.145):1.035
 const tol=1+.28*smooth(.12,1.5,Math.hypot(yaw,pitch))
 const wide=Math.max(size[0],size[1]*aspect)*trim*tol*(1-close*.256)/zoom
 const cx=near?-11:cfg.id==='roll'?-10-close*25:-14-close*30,cy=near?-12:cfg.id==='roll'?43:3+close*8
 const range=fitted.frontDepth
 const pivot=new T.Vector3(cx/cfg.F,-cy/cfg.F,-1).applyQuaternion(fitted.initial).multiplyScalar(range).add(fitted.position)
 cam.rotation.set(-cfg.e-clamp(pitch,-1.32,1.32),yaw,0,'YXZ')
 cam.position.copy(pivot).addScaledVector(cam.getWorldDirection(new T.Vector3()),-range)
 cam.focus=range
 const w=wide*range/cfg.F,h=w/aspect
 const dx=px+(interactive&&!portrait?.039:0),dy=py-(interactive&&portrait?.12:0)
 cam.left=w*(dx-.5);cam.right=w*(dx+.5);cam.top=h*(dy+.5);cam.bottom=h*(dy-.5)
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 portraitLight(yaw,cfg.e+pitch);lightStage(cfg.i,yaw,cfg.e+pitch,0,w,h)
 const cycle=fitted.phase
 const fold=cfg.id==='cross'?breatheDigit(cycle,.39,.11,.12,.13):breatheDigit(cycle,.23,.13,.12,.16)
 uniforms.plantarResponse.set(1,fold,0,0)
 backdrop.uniforms.onFloor.value=0
 portraitBalance.value.fromArray([[.732,.697,.687],[.81,.799,.767],[.815,.785,.674],[.738,.72,.683],[.786,.728,.644]][cfg.i])
 sun.intensity=1.58;domeLight.intensity=.58;back.intensity=.59
 sideLight.intensity=.32;beautyFill.intensity=.255;portraitKey.intensity=.401
 const cast=cfg.id==='roll'?0:cfg.id==='cross'?4:3
 for(let j=0;j<5;j++)tintWorld[j].set(worldColors[cast][j])
 plinth.visible=false;renderPoseScene(cfg,fitted,1)
}
