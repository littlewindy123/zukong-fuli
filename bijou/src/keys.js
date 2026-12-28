import {clamp} from './math.js'
const $=s=>document.querySelector(s)
const labels=['拇趾','二趾','三趾','四趾','小趾','张开','提踵']
export function liveKeys(ui,ctrl,tape,cinema,lab,catalog,wake){
 const sources=new Map()
 const states=Array.from({length:2},()=>Array.from({length:7},()=>({x:0,v:0,to:0})))
 let direction=1,live=false
 const setDirection=d=>{
    direction=d
    for(const b of document.querySelectorAll('[data-keydir]'))b.setAttribute('aria-pressed',String(+b.dataset.keydir===d))
 }
 for(const b of document.querySelectorAll('[data-keydir]'))b.onclick=()=>setDirection(+b.dataset.keydir)
 setDirection(1)
 const enabled=()=>ui.pads&&ui.tab==='pose'&&!cinema.active&&!lab.round&&!catalog.active&&!$('#hud').hidden
 function sync(){
    for(const row of states)for(const p of row)p.to=0
    for(const {j,s,amp} of sources.values()){
       if(s!==1)states[0][j].to=amp
       if(s!==0)states[1][j].to=amp
    }
    live=true;wake(1.04)
 }
 function press(key,j,amp,side=ui.side){
    sources.set(key,{j,s:side,amp});sync()
 }
 function release(key){if(sources.delete(key))sync()}
 const pads=labels.map((label,j)=>{
    const node=document.createElement('button')
    node.className='finger-key';node.dataset.note=j
    node.setAttribute('aria-label',label+'，数字键 '+(j+1))
    node.innerHTML='<i></i><kbd>'+(j+1)+'</kbd><span>'+label+'</span>'
    $(j<5?'#toe-keys':'#foot-keys').append(node)
    node.oncontextmenu=e=>e.preventDefault()
    const id=e=>'p'+e.pointerId
    function bend(e){
       const b=node.getBoundingClientRect(),side=sources.get(id(e))?.s??ui.side
       const zone=(e.clientY-b.y)/b.height
       const mag=j>=5?1:clamp(1.39-zone*.98,.28,1)
       press(id(e),j,mag*(e.shiftKey?-1:1)*(j<5?direction:1),side)
    }
    node.onpointerdown=e=>{
       if(e.button>0)return
       e.preventDefault();node.setPointerCapture(e.pointerId);bend(e)
    }
    node.onpointermove=e=>{if(node.hasPointerCapture(e.pointerId)&&sources.has(id(e)))bend(e)}
    for(const event of ['pointerup','pointercancel','lostpointercapture'])node.addEventListener(event,e=>release(id(e)))
    node.onclick=e=>{
       if(e.detail===0){press('assist'+j,j,j<5?direction:1);setTimeout(()=>release('assist'+j),260)}
    }
    return node
 })
 function clean(){
    for(const row of states)for(const p of row)p.x=p.v=p.to=0
    sources.clear();live=false
    for(const node of pads){
       node.style.setProperty('--press','0%');node.classList.remove('pressed','downward','strong')
    }
    wake(.7)
 }
 const amounts=[65,68,69,65,57,96,23]
 function step(dt){
    if(!live)return
    if(!enabled()){clean();return}
    const n=Math.max(1,Math.ceil(dt*240)),h=dt/n
    let next=false
    for(let i=0;i<2;i++){
       const p=ctrl.poses[i]
       for(let j=0;j<7;j++){
          const q=states[i][j],w=j===6?17.4:j===5?21.3:30-j*1.41
          for(let k=0;k<n;k++){
             q.v+=((q.to-q.x)*w*w-1.51*w*q.v)*h
             q.x+=q.v*h
          }
          if(Math.abs(q.to-q.x)<.00052&&Math.abs(q.v)<.018){q.x=q.to;q.v=0}
          next=next||q.x!==0||q.to!==0||q.v!==0
          const u=amounts[j]*q.x
          if(j<5)p.digits[j]=clamp(p.digits[j]+u,-80,80)
          if(j===5)p.fan=clamp(p.fan+u,-19,100)
          if(j===6){
             const amount=clamp(p.heel+u,0,25)-p.heel
             p.heel+=amount;p.shin+=.448*amount;p.sway-=.061*amount
          }
       }
    }
    for(let k=0;k<7;k++){
       const a=states[0][k].x,b=states[1][k].x,v=Math.abs(a)>Math.abs(b)?a:b
       const node=pads[k]
       node.classList.toggle('downward',v<-.01)
       node.classList.toggle('pressed',Math.abs(v)>.2)
       node.classList.toggle('strong',Math.abs(v)>.59)
       node.style.setProperty('--press',Math.round(clamp(Math.abs(v))*100)+'%')
    }
    live=next
 }
 function pin(){
    const p=structuredClone(ctrl.poses)
    ui.hold()
    for(let i=0;i<2;i++){
       if(ui.side!==2&&i!==ui.side)continue
       const dest=ctrl.edits[i]
       dest.digits=p[i].digits.map(v=>clamp(Math.round(v),-80,80))
       dest.heel=clamp(Math.round(p[i].heel),0,25);dest.fan=clamp(Math.round(p[i].fan),-19,100)
    }
    clean();ctrl.mark();ui.refresh();ui.notice('已保留当前姿态')
 }
 const id=e=>/^(Digit|Numpad)[1-7]$/.test(e.code)?Number(e.code.slice(-1))-1:-1
 window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||cinema.active||lab.round||catalog.active)return
    if(e.code==='KeyK'&&!e.repeat){
       e.stopImmediatePropagation();e.preventDefault()
       if(enabled()){clean();ui.joint(0,false)}
       else {ui.fullView(false);ui.setTab('pose');ui.joint(2,false);wake()}
       return
    }
    if(!enabled())return
    if(e.code==='Enter'&&!e.target.matches('button:focus-visible')){
       e.preventDefault();e.stopImmediatePropagation()
       if(!e.repeat)pin();return
    }
    const j=id(e)
    if(j<0)return
    e.preventDefault();e.stopImmediatePropagation()
    if(!e.repeat)press(e.code,j,(j<5?direction:1)*(e.shiftKey?-1:1))
 },true)
 window.addEventListener('keyup',e=>release(e.code),true)
 window.addEventListener('blur',()=>{if(live)clean()})
 document.addEventListener('visibilitychange',()=>{if(live&&document.hidden)clean()})
 $('#keys-hold').onclick=pin
 $('#keys-record').onclick=()=>tape.begin()
 return {step,clean,get active(){return live}}
}
