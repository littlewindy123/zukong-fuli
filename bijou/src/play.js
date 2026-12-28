import * as T from 'three'
import {contacts} from './contact.js'
import {orrery,sets} from './orbs.js'
import {V,smooth,mix,clamp,min,max,sin,cos,exp,sqrt} from './math.js'
import {initial} from './motion.js'
const $=selector=>document.querySelector(selector)
const $$=selector=>Array.from(document.querySelectorAll(selector))
const GOAL=8,GRAVITY=1280
const hint=['A','D']
const prompts=['画面左侧','画面右侧']
export function playground(env,feet,ctrl,cam,ui,wake){
 const phys=contacts(feet)
 let fx=null,balls=[],sample=0,kind=0,age=0
 let ready=false,round=null,saved=null,drag=null,dragID=null,clock=0,playing=false
 let best=0
 let touch=false,pressId=null,pressure=0,pressureRate=0,power=3.7,pressed=false
 const finger=V(),next=V(),push=V(),pen=new T.Ray()
 try{best=clamp(Number(localStorage.getItem('forma.star.record')||0),0,999)}catch(e){}
 const canvas=env.renderer.domElement,ray=new T.Raycaster(),point=new T.Vector2(),plane=new T.Plane()
 const offset=V(),hitPoint=V(),axis=V(),controls=choose=>$$('[data-ball="'+choose+'"]')
 const target=[V(-55,0,61),V(43,0,74)]
 const stats={contacts:[0,0],floor:0,pairs:0}
 const cold=()=>{if(!fx){fx=orrery(env);phys.reset()}}
 const display=()=>{
   $('#ball-total').textContent=balls.length+' / 4'
   $('#clear-balls').disabled=balls.length===0
   $('#best-score').textContent=best?best+' 连击':'目标 8 连击'
   for(const b of $$('[data-ball]'))b.setAttribute('aria-pressed',String(Number(b.dataset.ball)===kind))
 }
 function clear(){
    touchMode(false)
    if(!fx)return
    for(const ball of balls)fx.release(ball)
    balls=[];drag=null;dragID=null;age=0;phys.reset()
    fx.target(null);fx.render(balls,0);fx.update(2)
    playing=false;display();wake()
 }
 function add(){
    if(round)return
    if(env.settings.footwear.value)ui.wear(0,false)
    cold()
    if(balls.length===4)fx.release(balls.shift())
    const i=sample++%2
    const f=feet[i],n=sample%3
    const pt=f.pickPos[1].clone().lerp(f.ankle,.29+.053*n)
    pt.y+=96+13*n
    const v=V((i?1:-1)*(8+n*5),-2,11+n*1.2)
    balls.push(fx.create(kind,pt,v))
    if(balls.length===1)phys.reset()
    if(balls.length===1&&![4,5,7].includes(cam.selected))ui.go(7)
    playing=true;age=0;display();wake(1.1)
 }
 const rayAt=e=>{
    point.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight)
    ray.setFromCamera(point,env.camera)
    return ray.ray
 }
 function hit(e){
    if(!balls.length||round)return null
    const r=rayAt(e)
    let found=null,best=Infinity
    for(const ball of balls){
       const d=r.distanceSqToPoint(ball.pos)
       const gap=r.origin.distanceTo(ball.pos)
       if(d<(ball.r+2.)**2&&gap<best){found=ball;best=gap}
    }
    return found
 }
 function touchMode(v){
    touch=!!v;pressId=null;pressed=false;pressure=pressureRate=0;env.settings.pressP.value.w=0
    if(touch&&env.settings.textile.value)ui.bare(0)
    if(touch&&env.settings.footwear.value)ui.wear(0,false)
    $('#touch-mode').setAttribute('aria-pressed',String(touch))
    $('#touch-speed').hidden=!touch
    $('#tactile').hidden=!touch
    if(touch)ui.notice('按住脚面或足底，拖动查看形变')
    canvas.style.cursor='grab'
    wake(.65)
 }
 function updatePressure(dt,fields){
    const s=env.settings
    let load=0
    if(pressId!=null){
       const d=min(fields[0].trace(pen),fields[1].trace(pen))
       if(Number.isFinite(d)){
          pen.at(d,next)
          if(!pressed||finger.distanceToSquared(next)>2800)finger.copy(next)
          else finger.lerp(next,1.-exp(-58*dt))
          load=power;pressed=true
          s.pressAxis.value.copy(pen.direction)
       }
    }
    const sub=max(1,Math.ceil(155*dt))
    for(let i=0;i<sub;i++){
       pressureRate+=((load-pressure)*674-pressureRate*34)*dt/sub
       pressure=clamp(pressure+pressureRate*dt/sub,-.68,5.35)
    }
    if(load===0&&Math.abs(pressure)<.001&&Math.abs(pressureRate)<.012){pressure=0;pressureRate=0;pressed=false}
    s.pressP.value.set(finger.x,finger.y,finger.z,pressure)
 }
 $('#touch-mode').onclick=()=>touchMode(!touch)
 $('#tactile').onclick=()=>touchMode(false)
 $('#touch-power').oninput=e=>{power=+e.target.value/20;$('#touch-value').textContent=e.target.value+'%'}
 function eat(e){e.stopImmediatePropagation();e.preventDefault()}
 canvas.addEventListener('pointerdown',e=>{
    if(round){eat(e);tap(e.clientX<innerWidth/2?0:1);return}
    const a=hit(e)
    if(touch&&!a&&e.button===0){
       const fields=phys.update()
       pen.copy(rayAt(e))
       if(min(fields[0].trace(pen),fields[1].trace(pen))<Infinity){
          pressId=e.pointerId;canvas.setPointerCapture(e.pointerId)
          pressed=false
          eat(e);wake();return
       }
    }
    if(!a||e.button!==0)return
    eat(e);drag=a;dragID=e.pointerId
    env.camera.getWorldDirection(axis)
    plane.setFromNormalAndCoplanarPoint(axis,drag.pos)
    rayAt(e).intersectPlane(plane,hitPoint);offset.subVectors(drag.pos,hitPoint)
    canvas.setPointerCapture(e.pointerId)
    drag.goal=drag.pos.clone();playing=true;age=0;wake(.7)
 },true)
 canvas.addEventListener('pointermove',e=>{
    if(round){eat(e);canvas.style.cursor='pointer';return}
    if(pressId!==null&&e.pointerId===pressId){
       eat(e);pen.copy(rayAt(e));canvas.style.cursor='pointer';wake(.61);return
    }
    if(drag){
       if(e.pointerId!==dragID)return
       eat(e)
       if(rayAt(e).intersectPlane(plane,hitPoint)){
          const p=drag.goal.copy(hitPoint).add(offset)
          p.y=clamp(p.y,drag.r*.88,244)
          p.x=clamp(p.x,-201,196);p.z=clamp(p.z,-139,185)
       }
       canvas.style.cursor='grabbing'
       wake();return
    }
    if(!e.buttons&&hit(e)){
       canvas.style.cursor='grab';canvas.title='按住投掷，松开落下';e.stopImmediatePropagation()
    }
 },true)
 function release(e){
   if(e.pointerId===pressId){eat(e);pressId=null;wake(.79);return}
   if(!drag||dragID!==e.pointerId)return
   eat(e);drag.goal=null;drag.vel.clampLength(0,800)
   drag=null;dragID=null;playing=true;age=0;wake(1)
 }
 for(const s of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(s,release,true)
 canvas.addEventListener('wheel',e=>{if(round)eat(e)},{capture:true,passive:false})
 function freeHit(ball,side,strength,c){
    if(side<0){if(strength>45)stats.floor++;return false}
    if(strength>18)stats.contacts[side]++
    if(strength>137&&clock-(ball.hitAt??-1)>.16){fx.burst(c.point,6,.59);ball.hitAt=clock}
    return false
 }
 function free(dt){
    const steps=Math.max(1,Math.ceil(dt*185)),slice=dt/steps
    for(let i=0;i<steps;i++){
       for(const ball of balls)phys.advance(ball,slice,dt,freeHit)
       phys.pairs(balls)
    }
    const settled=balls.every(b=>b.pos.y<b.r+.15&&b.vel.lengthSq()<5.1)
    if(!drag&&settled)age+=dt;else age=0
    if(age>1.2&&!ctrl.moving)playing=false
    else if(age===0)playing=true
 }
 function message(a,b=''){
   $('#signal').textContent=a;$('#description').textContent=b
 }
 function scoreboard(){
    $('#count').textContent=String(round.points).padStart(2,'0')
    $('#target-count').textContent=round.endless?'∞':String(GOAL).padStart(2,'0')
    $('#max-text').textContent=(round.auto?'自动演示':('最佳 '+best))
 }
 function buttons(timing=false){
    for(let i=0;i<2;i++){
       const b=$('#hit-'+i)
       b.classList.toggle('cue',round.side===i)
       b.classList.toggle('good',round.side===i&&timing)
       b.classList.toggle('down',clock<round.last[i]+.18)
    }
 }
 function configure(v){
   if(!v)return
   const rec=$('#response')
   rec.textContent=v;rec.classList.remove('pulse')
   void rec.offsetWidth;rec.classList.add('pulse')
 }
 function beginRound(auto=false,endless=false){
    if(!round){
       saved={mode:ctrl.mode,time:ctrl.time,playing:ctrl.playing,hold:ctrl.archive(),framing:cam.capture(),cam:cam.selected,lay:ui.tab,states:structuredClone(ctrl.state),shoe:env.settings.footwear.value,guides:env.guides.root.visible}
    }
    clear();cold()
    ui.wear(0,false);ui.overlay(false)
    ui.fullView(false)
    ui.setTab(null)
    document.body.classList.add('game')
    $('#match').hidden=false;$('#summary').hidden=true
    $('#response').classList.remove('pulse');$('#response').textContent=''
    const source=initial()
    ctrl.setMode('still',0,true)
    ctrl.poses.forEach((_,i)=>{
       ctrl.state[i]={digits:[0,0,0,0,0],fan:0,heel:0}
       ctrl.poses[i]=source[i]
    })
    ui.motionButtons();ui.refresh()
    cam.select(6);cam.layout();cam.advance(0,true)
    round={auto,endless,status:'ready',points:0,side:0,perfect:0,started:clock,last:[-100,-100],delay:0,landing:0,hold:0,used:false,event:0,timing:false,just:0}
    balls.push(fx.create(1,V(target[0].x,163,target[0].z)))
    playing=true;age=0
    scoreboard();buttons()
    message(auto?'自动演示':'按 A 发球','看圆环收拢，按亮起的那一侧')
    $('#auto-control').textContent=auto?'自己玩':'看演示'
    wake(.9)
 }
 function endRound(){
    if(!round)return
    clear();round=null
    document.body.classList.remove('game')
    $('#match').hidden=true
    for(let i=0;i<2;i++)ctrl.state[i]=saved.states[i]
    ui.wear(saved.shoe,false);ui.overlay(saved.guides)
    ctrl.setMode(saved.mode,saved.time,true);ctrl.playing=saved.playing
    if(saved.hold)ctrl.latch(saved.hold)
    ui.motionButtons();ui.refresh();ui.go(saved.cam===6?0:saved.cam)
    cam.restore(saved.framing);ui.setTab(saved.lay);cam.advance(0,true)
    canvas.style.cursor='grab';display();wake(.7)
 }
 function launch(){
    const r=round
    r.status='play'
    const ball=balls[0]
    ball.vel.set(0,-9,0)
    r.hold=clock+.08
    r.just=clock
    message('接住第一颗','球落近脚背时按 A')
 }
 function tap(side){
    if(!round)return
    const r=round
    if(r.auto){beginRound(false);return}
    if(r.status==='ready'){
       if(side===0)launch()
       else{message('按 A 发球','先从画面左侧开始');buttons()}
       return
    }
    if(r.status==='over'||r.status==='win')return
    if(clock<r.hold||clock<r.last[side]+.282)return
    if(side!==r.side){
       r.last[side]=clock;configure('另一侧');return
    }
    if(!r.timing){configure('稍早');r.last[side]=clock;return}
    r.last[side]=clock
 }
 function finish(win,reason=''){
   const r=round
   if(!r||!['ready','play'].includes(r.status))return
   r.status=win?'win':'over'
   r.event=clock;r.just=clock
   if(!r.auto&&r.points>best){
      best=r.points
      try{localStorage.setItem('forma.star.record',String(best))}catch(e){}
   }
   if(win)fx.burst(balls[0].pos,66,1.7)
   $('#result-title').textContent=r.auto?'演示结束':win?'星珠满贯':r.points?'再来一拍':'差一点'
   $('#result-line').textContent=r.points+' 连击  ·  '+r.perfect+' 次精准'
   $('#result-help').textContent=reason||(r.auto?'跟着两侧的光圈试一次':'继续挑战更快的节奏')
   $('#continue').hidden=!win||r.auto
   $('#again').textContent=r.auto?'自己玩':'再来一局'
   $('#match-message').hidden=true
   scoreboard()
 }
 function impact(ball,side,strength,c){
    const r=round
    if(r.status!=='play'||clock<r.just+.108)return false
    if(side===-1){finish(false,'光圈变金时就可以按下');return false}
    if(side!==r.side)return false
    const dt=clock-r.last[side]
    if(dt>.267||dt<0){
       finish(false,dt<.6?'上一拍按得早了，等光圈变金':'落到脚面之前按亮起的那侧')
       return false
    }
    const perfect=dt<.161&&dt>.04
    r.points++;if(perfect)r.perfect++
    fx.burst(c.point,perfect?32:19,perfect?1.24:.85)
    scoreboard()
    if(!r.endless&&r.points===GOAL){finish(true);return true}
    configure(perfect?'精准  ×'+r.points:'接住  ×'+r.points)
    r.side=(r.points%6===3||r.points%9===5)?side:1-side
    const dest=target[r.side]
    const rise=clamp(127-r.points*3+(perfect?11:0),62,139)
    const finalHeight=phys.fields[r.side].roof(dest.x,dest.z,ball.r)
    const v=sqrt(2*GRAVITY*rise)
    const sec=(v+sqrt(max(.01,v*v+2*GRAVITY*(ball.pos.y-finalHeight))))/GRAVITY
    ball.vel.set((dest.x-ball.pos.x)/sec,v,(dest.z-ball.pos.z)/sec)
    ball.pos.y+=.45
    r.hold=clock+.18;r.just=clock;r.timing=false
    message(r.side===side?'同侧再来':'换到'+prompts[r.side],'落下时按 '+hint[r.side])
    return true
 }
 function challenge(dt){
    const r=round,ball=balls[0]
    $('#match-message').hidden=false
    if(r.status==='ready'){
       ball.pos.y=173+6*sin((clock-r.started)*3.2)
       fx.target(ball,target[r.side],.68,false,clock)
       if(r.auto&&clock-r.started>.66)launch()
    }else if(r.status==='play'){
       const dest=target[r.side]
       const floor=phys.fields[r.side].roof(dest.x,dest.z,ball.r)
       const time=(ball.vel.y+sqrt(max(0,ball.vel.y**2+2*GRAVITY*max(0,ball.pos.y-floor))))/GRAVITY
       r.landing=time
       r.timing=ball.vel.y<0&&time<.258&&clock>r.hold
       if(r.auto&&time<.174&&clock-r.last[r.side]>.38&&r.timing)r.last[r.side]=clock
       if(r.timing)message('现在按 '+hint[r.side],prompts[r.side])
       const steps=max(1,Math.ceil(dt*210)),step=dt/steps
       for(let j=0;j<steps;j++)phys.advance(ball,step,dt,impact,GRAVITY,false)
       if(ball.pos.y<ball.r+.5&&clock-r.just>.18)finish(false,'圆环变金时，按下亮起的那一侧')
       fx.target(ball,target[r.side],time*1.41,r.timing,clock)
    }else{
       $('#match-message').hidden=true
       fx.target(null)
       if(clock-r.event<.8){
          ball.vel.x*=.81;ball.vel.z*=.81
          phys.advance(ball,dt,dt,undefined,GRAVITY)
       }
       if(clock-r.event>.37)$('#summary').hidden=false
       if(clock-r.event>1.55)playing=false
    }
    buttons(r.timing)
 }
 function before(dt,poses){
    clock+=dt
    if(!round)return
    const r=round
    for(let i=0;i<2;i++){
       const p=poses[i]
       const t=clock-r.last[i]
       let amount=t<.40?smooth(0,.113,t)*(1-smooth(.126,.389,t)):0
       p.base=5.6*amount;p.bend=-7.1*amount
       p.shin=-.54-3.6*amount;p.bank=amount*(i?2:-2)
       p.fan=7+12*amount
       p.digits=p.digits.map((_,j)=>(27-j*3)*amount)
    }
 }
 function after(dt){
    if(touch&&env.settings.textile.value)touchMode(false)
    const live=touch&&(pressId!==null||pressed)
    if(!live&&(!fx||!balls.length))return
    const collision=phys.update()
    if(live)updatePressure(dt,collision)
    if(!fx||!balls.length)return
    if(round)challenge(dt);else free(dt)
    fx.render(balls,dt);fx.update(dt)
 }
 for(const b of $$('[data-ball]'))b.onclick=()=>{kind=+b.dataset.ball;display()}
 $('#drop').onclick=add
 $('#clear-balls').onclick=clear
 $('#juggle').onclick=()=>beginRound(false)
 $('#watch').onclick=()=>beginRound(true)
 $('#leave').onclick=endRound;$('#back-to-room').onclick=endRound
 $('#again').onclick=()=>beginRound(false)
 $('#continue').onclick=()=>beginRound(false,true)
 $('#auto-control').onclick=()=>beginRound(!round.auto)
 for(let i=0;i<2;i++){
    const b=$('#hit-'+i)
    b.onpointerdown=e=>{e.preventDefault();tap(i)}
    b.onclick=e=>{if(e.detail===0)tap(i)}
 }
 document.addEventListener('keydown',e=>{
   if(!round||e.ctrlKey||e.altKey||e.metaKey)return
   if(e.code==='KeyV'||e.code==='KeyF')return
   eat(e);if(e.repeat)return
   if(e.code==='Escape'){endRound();return}
   if(e.code==='KeyR'||e.code==='Space'&&['win','over'].includes(round.status)){beginRound();return}
   if(['KeyA','ArrowLeft'].includes(e.code))tap(0)
   if(['KeyD','ArrowRight'].includes(e.code))tap(1)
 },true)
 display()
 return {before,after,add,clear,beginRound,endRound,tap,stats,touchMode,
   get balls(){return balls},get clouds(){return phys.fields},get active(){return playing||pressId!==null||pressed},get round(){return round}}
}
