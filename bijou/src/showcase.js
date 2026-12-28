import {clamp,mix,min,max,smooth} from './math.js'
import {manual} from './motion.js'

const $=s=>document.querySelector(s)
// [azimuth, elevation, width, aim height, aim depth, distance, pan, focal bias].
// Use actual studio motion tracks and materials. The timeline is seekable,
// independent of the refresh rate and requires no downloaded video.
const story=[
 {from:0,name:'珠光',mode:'fan',at:.12,rate:.92,shoe:0,silk:0,room:0,art:6,jewel:1,view:0,
    a:[42.7,11.1,506,34,3,921,0,-12],b:[28.2,13.4,417,31,13,862,2,-23]},
 {from:3.45,name:'红丝绒',mode:'wave',at:.41,rate:.82,shoe:0,silk:0,room:0,art:0,jewel:1,view:3,
    a:[17.2,28.9,251,22,69,804,8,-17],b:[36.1,20.8,204,25,80,778,28,-22]},
 {from:6.05,name:'雪纱',mode:'cross',at:.06,rate:.91,shoe:0,silk:1,room:0,art:2,jewel:1,view:4,
    a:[-.1,6.3,809,103,-1,1250,10,24],b:[10.2,8.4,673,117,4,1138,21,4]},
 {from:10.05,name:'夜宴',mode:'step',at:.02,rate:.97,shoe:1,silk:0,room:0,art:0,jewel:0,view:9,
    a:[42.5,11.7,528,68,22,974,2,9],b:[18.7,14.5,477,65,30,942,3,-8]},
 {from:13.15,name:'香槟',mode:'step',at:3.83,rate:.97,shoe:2,silk:3,room:2,art:5,jewel:0,view:9,
    a:[-19.,13.9,502,76,31,982,0,-7],b:[-47.,10.2,551,71,13,920,-9,-11]},
 {from:15.4,name:'归位',mode:'rise',at:3.29,rate:1.,shoe:0,silk:0,room:0,art:6,jewel:1,view:0,
    a:[26.,15.9,478,51,3,937,1,-17],b:[39.,11.85,467,32,0,899,0,-8]}
]
const total=18
export function showcase(env,feet,ctrl,cam,ui,lab,tape,wake){
 let enabled=false,playing=false,t=0,shot=-1,source=null,fade=0
 const v=cam.view,controls=$('#screen-controls'),seek=$('#screen-time')
 const open=$('#screening'),pauseButton=$('#screen-pause')
 function reveal(){
    controls.classList.remove('fade-out');clearTimeout(fade)
    if(playing)fade=setTimeout(()=>controls.classList.add('fade-out'),1840)
 }
 function sync(){
   pauseButton.classList.toggle('paused',!playing)
   pauseButton.setAttribute('aria-label',playing?'暂停展映':'继续展映')
   seek.value=Math.round(100*t);seek.style.setProperty('--hi',(100*t/total)+'%')
 }
 function select(seconds){
    t=clamp(seconds,0,total)
    const i=story.findLastIndex(x=>t>=x.from),q=story[i]
    if(shot!==i){
       shot=i
       ui.selectRoom(q.room);ui.bare(q.silk);ui.wear(q.shoe,false);ui.color(q.art);ui.jewel(q.jewel)
       feet.forEach(f=>f.rings.reset())
       ctrl.setMode(q.mode,q.at,true);ctrl.playing=false
       $('#screen-name').textContent=q.name
    }
    const f=(t-q.from)/((story[i+1]?.from??total)-q.from)
    const k=mix(f,smooth(0,1,f),.58)
    const [yaw,elev,width,h,z,dist,x,focus]=q.a.map((n,j)=>mix(n,q.b[j],k))
    const ratio=innerWidth/Math.max(1,innerHeight)
    const portrait=mix(q.view===4?.59:q.view===3?.82:.685,1.,smooth(.66,1.59,ratio))
    const span=width*portrait*max(1,ratio/1.82)
    Object.assign(v,{yaw,elev,span,dist:max(dist,span),offset:0,offsetY:0,focusBias:focus,blur:q.view===3?.039:q.view===4?.036:.027})
    v.focus.set(x,h,z)
    ctrl.time=q.at+(t-q.from)*q.rate
    ctrl.update(0);sync()
 }
 function begin(){
    if(enabled||lab.round)return false
    if(tape.tracking){ui.notice('请先完成动作录制');return false}
    source=ui.capture();lab.clear()
    document.body.classList.add('screening')
    ui.overlay(false);ui.defaults();ui.fullView(true);ui.advanceTempo(1)
    ctrl.state[0]=manual();ctrl.state[1]=manual()
    enabled=playing=true;shot=-1;controls.hidden=false
    select(0);reveal();wake()
    return true
 }
 function leave(keep=false){
    if(!enabled)return
    const data=source;source=null
    enabled=playing=false;controls.hidden=true
    clearTimeout(fade);document.body.classList.remove('screening')
    v.focusBias=0
    if(keep){
        const q=story[shot]
        ui.fullView(false);ui.setTab(null);ui.selectSide(2);ui.go(q.view)
        cam.frame(q.view);ui.defaults()
        ctrl.playing=false;ui.hold();ui.motionButtons();ui.refresh()
        ui.notice('已保留这一刻，空格继续播放',1920)
    }else ui.recall(data)
    wake(1.6)
 }
 function pause(){
    playing=!playing
    if(playing&&t>=total)select(0)
    reveal();sync();wake()
 }
 function tick(dt){
    if(!playing)return false
    if(t+dt>=total){leave();return true}
    select(t+dt);return true
 }
 function intercept(e){
    if(!enabled)return
    e.stopImmediatePropagation();e.preventDefault()
    if(e.type==='pointerdown')leave(true)
 }
 open.onclick=begin;pauseButton.onclick=pause
 $('#screen-take').onclick=()=>leave(true)
 $('#screen-close').onclick=()=>leave()
 seek.addEventListener('input',()=>{
    playing=false;select(+seek.value/100);reveal();wake()
 })
 document.addEventListener('pointermove',()=>{if(enabled)reveal()},{passive:true})
 const canvas=env.renderer.domElement
 for(const name of ['pointerdown','wheel'])window.addEventListener(name,e=>{if(e.target===canvas)intercept(e)},{capture:true,passive:false})
 window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||lab.round||$('#collection')?.open)return
    if(e.code==='KeyC'){
      e.preventDefault();e.stopImmediatePropagation()
      if(!e.repeat){if(enabled)leave();else begin()}
      return
    }
    if(!enabled)return
    if(['KeyV','KeyF','KeyP','Tab','Enter'].includes(e.code))return
    e.preventDefault();e.stopImmediatePropagation()
    if(e.code==='Escape'){leave();return}
    if(e.code==='Space'&&!e.repeat)pause()
    if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
      playing=false;select(t+(e.code==='ArrowLeft'?-.125:.125));reveal();wake()
    }
 },true)
 return {begin,leave,pause,select,tick,total,story,get active(){return enabled},get playing(){return playing},get time(){return t},get index(){return shot}}
}
