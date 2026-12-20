let frameId,last
function stop(){spin=false;anim=null;$('#spin').classList.remove('active');cancelAnimationFrame(frameId)}
function frame(now){
 if(spin)az+=Math.min(.04,(now-last)*.00047)
 if(anim){
  let t=clamp((now-anim.start)/330,0,1),w=smooth(0,1,t)
  ;[az,el,dx,dy,zoom]=anim.from.map((v,i)=>v+(anim.to[i]-v)*w)
  if(t>=1)anim=null
 }
 last=now;render()
 if(anim||spin)frameId=requestAnimationFrame(frame)
}
function setView(i){
 stop();view=i;select('#views button',i)
 const half=Math.PI/2-.0001
 const [a,e]=[[.82,.625],[0,half],[state.side*half,.045],[-state.side*half,.045],[0,-half]][i]
 anim={start:performance.now(),from:[az,el,dx,dy,zoom],to:[az+Math.atan2(Math.sin(a-az),Math.cos(a-az)),e,0,0,(i===1||i===4)?Math.min(1,span()*zoom*height/(365*width)):1]}
 frameId=requestAnimationFrame(frame)
}
all('#views button').forEach((b,i)=>b.onclick=()=>setView(i))
function setMode(m){mode=m;select('#orbit,#pan',m);canvas.style.cursor=m?'move':'grab'}
$('#orbit').onclick=()=>setMode(0);$('#pan').onclick=()=>setMode(1)
$('#fit').onclick=()=>setView(view)
$('#wire').onclick=e=>{lines.visible=!lines.visible;e.currentTarget.classList.toggle('active',lines.visible);render()}
$('#spin').onclick=e=>{if(spin)return stop();stop();view=0;select('#views button',0);spin=true;last=performance.now();e.currentTarget.classList.add('active');frameId=requestAnimationFrame(frame)}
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
 if(e.key.toLowerCase()==='f')setView(view)
 if(e.ctrlKey||e.metaKey){
 if(e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'#redo':'#undo').click()}
 if(e.key.toLowerCase()==='y'){e.preventDefault();$('#redo').click()}
 }
}
$('#save').onclick=()=>{
 render()
 const c=document.createElement('canvas'),ct=c.getContext('2d')
 c.width=canvas.width;c.height=canvas.height;ct.fillStyle='#f2f3f5';ct.fillRect(0,0,c.width,c.height);ct.drawImage(canvas,0,0)
 const a=document.createElement('a');a.download='Forma-'+Date.now()+'.png';a.href=c.toDataURL('image/png');a.click()
}
thumbnails();resize();panel();sync();new ResizeObserver(resize).observe(stage)
