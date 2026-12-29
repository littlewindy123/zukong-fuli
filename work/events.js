const timeline=$('#timeline'),play=$('#play')
let frameId=null,last=0,playStart=0
function toggle(button,on){
 button.classList.toggle('active',on)
 button.setAttribute('aria-pressed',String(on))
}
function clockUI(){
 const ticks=Math.round(time*100),value=(ticks/100).toFixed(2)
 timeline.value=ticks
 timeline.style.setProperty('--v',ticks/duration+'%')
 timeline.setAttribute('aria-valuetext',value+' '+t('seconds'))
 $('#elapsed').textContent=value
}
function setWire(on){lines.visible=on;toggle($('#wire'),on)}
function setRig(on){showJoints=on;rig.show(on);toggle($('#rig'),on)}
function schedule(){
 if(frameId===null)frameId=requestAnimationFrame(frame)
}
function setPlaying(on){
 playing=on;toggle(play,on)
 play.dataset.label=on?'pause':'play'
 play.title=t(play.dataset.label)
 play.setAttribute('aria-label',play.title)
 if(on){playStart=performance.now()-1000*time;schedule()}
}
play.onclick=()=>setPlaying(!playing)
timeline.oninput=()=>{
 setPlaying(false)
 time=Number(timeline.value)/100
 clockUI();applyPose();render()
}
$('#rig').onclick=()=>{setRig(!showJoints);render()}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){setPlaying(false);stop()}
})
function stop(){
 if(anim)focus=Number(detail)
 spin=false;anim=null;toggle($('#spin'),false)
 if(!playing){cancelAnimationFrame(frameId);frameId=null}
}
function frame(now){
 frameId=null
 if(playing){
  time=Math.max(0,now-playStart)/1000%duration
  applyPose();clockUI()
 }
 if(spin)az+=Math.min(.04,(now-last)*.00047)
 if(anim){
  let t=clamp((now-anim.start)/330,0,1),w=smooth(0,1,t)
  ;[az,el,dx,dy,zoom,focus]=anim.from.map((v,i)=>v+(anim.to[i]-v)*w)
  if(t>=1)anim=null
 }
 last=now;render()
 if(anim||spin||playing)schedule()
}
function setView(i,keepFraming=false){
 stop();view=i;select('#views button',i)
 const half=Math.PI/2-.0001
 const [a,e]=[[.82,.625],[0,half],[state.side*half,.045],[-state.side*half,.045],[0,-half]][i]
 transition(az+Math.atan2(Math.sin(a-az),Math.cos(a-az)),e,keepFraming)
}
function transition(a,e,keepFraming=false){
 const framing=keepFraming?[dx,dy,zoom]:[0,0,1]
 const instant=matchMedia('(prefers-reduced-motion:reduce)').matches
 anim={start:performance.now()-(instant?360:0),from:[az,el,dx,dy,zoom,focus],to:[a,e,...framing,Number(detail)]}
 schedule()
}
$('#detail').onclick=()=>{
 stop();detail=!detail;toggle($('#detail'),detail)
 stage.classList.toggle('detail',detail)
 transition(az,el)
}
all('#views button').forEach((b,i)=>b.onclick=()=>setView(i))
function setMode(m){mode=m;select('#orbit,#pan',m);canvas.style.cursor=m?'move':'grab'}
$('#orbit').onclick=()=>setMode(0);$('#pan').onclick=()=>setMode(1)
$('#fit').onclick=()=>setView(view)
$('#wire').onclick=()=>{setWire(!lines.visible);render()}
$('#spin').onclick=e=>{if(spin)return stop();stop();view=0;select('#views button',0);spin=true;last=performance.now();toggle(e.currentTarget,true);schedule()}
const touches=new Map()
function pinch(){const [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 stop();canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button!==0||mode||e.shiftKey})
}
canvas.onpointermove=e=>{
 const p=touches.get(e.pointerId);if(!p)return
 const x=e.clientX-p.x,y=e.clientY-p.y
 const d=touches.size===2?pinch():0
 p.x=e.clientX;p.y=e.clientY
 if(d){zoom=clamp(zoom*pinch()/d,.48,4);dx+=x*.5;dy-=y*.5}
 else if(p.pan){dx+=x;dy-=y}
 else{az-=x*.009;el=clamp(el+y*.009,-1.5707,1.5707);view=0;select('#views button',0)}
 render()
}
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>touches.delete(e.pointerId)
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0012),.48,4);render()},{passive:false})
window.onkeydown=e=>{
 if(e.key===' '&&e.target===document.body){e.preventDefault();if(!e.repeat)play.click()}
 if(e.key.toLowerCase()==='g'&&!e.ctrlKey&&!e.metaKey&&!e.repeat)$('#detail').click()
 if(e.key.toLowerCase()==='f'&&!e.ctrlKey&&!e.metaKey)setView(view)
 if(e.ctrlKey||e.metaKey){
 if(e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'#redo':'#undo').click()}
 if(e.key.toLowerCase()==='y'){e.preventDefault();$('#redo').click()}
 }
}
$('#save').onclick=()=>{
 render()
 const c=document.createElement('canvas'),ct=c.getContext('2d')
 c.width=canvas.width;c.height=canvas.height
 ct.save()
 ct.scale(c.width,c.height)
 const gradient=ct.createRadialGradient(.48,.42,0,.48,.42,.78)
 backdrops[state.scene].forEach((color,i)=>gradient.addColorStop([0,.67,1][i],color))
 ct.fillStyle=gradient;ct.fillRect(0,0,1,1)
 ct.restore();ct.drawImage(canvas,0,0)
 const a=document.createElement('a');a.download='Forma-'+Date.now()+'.png';a.href=c.toDataURL('image/png');a.click()
}
// Open the same inspection pose as the README without replacing the user's
// dimensions, proportions or foot selection. Material edits remain undoable.
function showCurl(onLoad=false){
 setPlaying(false)
 stop()
 time=3.20
 detail=true
 stage.classList.add('detail')
 toggle($('#detail'),true)
 clockUI()
 setRig(true)
 setWire(false)
 setMode(0)
 view=0
 select('#views button',view)
 az=.82;el=.625;focus=zoom=1;dx=dy=0
 tab=2
 panel()
 const look=()=>{state.scene=1;state.nail=5;state.pattern=2}
 if(onLoad){look();sync()}else change(look)
 $('aside').scrollTop=0
}
setupLanguage(()=>{clockUI();materialControls()})
timeline.max=duration*100
$('.total').textContent=' / '+duration.toFixed(2)
select('#views button',0);setMode(0);setWire(false);setRig(false);setPlaying(false);clockUI()
thumbnails()
resize()
if(new URLSearchParams(location.search).get('study')==='curl')showCurl(true)
else{panel();sync()}
new ResizeObserver(resize).observe(stage)
