;(function(){
 const $=id=>document.getElementById(id),app=window.portraitUI,names=window.credit
 const table=/*SUMMARY*/[],raw=/*PAIRED*/[],points=/*TRACKED*/[]
 const wedgeMarks=/*WEDGE_MARKS*/[]
 const variants=/*SHOE_LOOKS*/{}
 const hasFootwear=i=>Object.hasOwn(variants,i)
 const panel=$('syncDialog'),board=$('syncBoard'),video=$('syncVideo'),range=$('syncRange')
 const canvases=[$('syncLeft'),$('syncRight')]
 const ctx=canvases.map(c=>c.getContext('2d',{alpha:false}))
 const params=new URLSearchParams(location.search)
 const cues=[
  [[6,'内收'],[30,'翻转'],[60,'回正']],
  [[178,'起始'],[210,'轻压'],[242,'回落']],
  [[137,'上抬'],[162,'贴近'],[218,'再抬']],
  [[150,'提跟'],[168,'抬掌'],[230,'再抬']],
  [[8,'起始'],[58,'抬趾'],[67,'收回']]
 ]
 const cuts=[[0,42,262,274],[140,208,183,181],[193,10,211,189],[0,242,304,186],[0,89,229,236]]
 const bands=[1,.5,.25]
 let i=app.index,meta=table[i],index=0,playing=false,speed=app.rate,repeat=false,dots=false,macro=false,offset=[0,0]
 let ticket=0,loop=0,cursor=null,drag=null,ready=false,token=0
 let pausedByTab=false,initialView=false
 const fixed=n=>String(n).padStart(2,'0'),hold=(v,a,b)=>Math.max(a,Math.min(v,b))
 const show=(id,yes)=>$(id).setAttribute('aria-pressed',String(yes))
 const controls=$('syncTabs')
 const title=()=>document.title='Forma 动作对照 · '+names[i].title
 function decorate(){
  const beat=meta.start+index
  range.value=index
  range.style.setProperty('--at',100*index/Math.max(meta.n-1,1)+'%')
  range.setAttribute('aria-valuetext','原片第 '+(beat+1)+' 帧')
  $('syncFrame').textContent='第 '+(beat+1)+' 帧'
  $('syncTime').textContent=(beat/meta.fps).toFixed(2)+' s  ·  '+meta.fps+' fps'
  $('syncClock').textContent=(index/meta.fps).toFixed(2)+'  /  '+meta.seconds.toFixed(2)+' s'
  Array.from($('cueMarks').children).forEach((b,j)=>b.classList.toggle('active',Math.abs(cues[i][j][0]-beat)<=1))
 }
 function takeBox(){
  const [w,h]=meta.size
  if(!macro)return [0,0,w,h]
  const [x,y,cw,ch]=cuts[i]
  return [hold(x+offset[0],0,w-cw),hold(y+offset[1],0,h-ch),cw,ch]
 }
 function draw(){
  if(video.readyState<2||!panel.open||!ready)return
  const [x,y,w,h]=takeBox(),srcW=video.videoWidth/2,z=srcW/meta.size[0],r=video.videoHeight/meta.size[1]
  for(let side=0;side<2;side++){
    const c=canvases[side],g=ctx[side]
    g.drawImage(video,side*srcW+x*z,y*r,w*z,h*r,0,0,c.width,c.height)
    if(!dots)continue
    const cw=c.width/w,ch=c.height/h,unit=Math.max(.78,c.width/Math.max(1,c.clientWidth))
    const data=i===3?wedgeMarks[app.plain?1:0]:points[i]
    for(let row=0;row<2;row++){
     const marks=data[row][index]
     for(let m=0;m<marks.length;m++){
       const p=marks[m]
       if(!p[4])continue
       const tx=(p[side*2]-x)*cw,ty=(p[side*2+1]-y)*ch
       if(tx<0||ty<0||tx>c.width||ty>c.height)continue
       g.beginPath();g.arc(tx,ty,unit*4.4,0,Math.PI*2)
       g.strokeStyle='rgba(42,20,24,.76)';g.lineWidth=unit*3.3;g.stroke()
       g.strokeStyle=row?'#fff0b6':'#dcfff8';g.lineWidth=unit*1.65;g.stroke()
       g.beginPath();g.arc(tx,ty,unit*1.2,0,Math.PI*2);g.fillStyle='#2b2422';g.fill()
     }
    }
  }
 }
 function fit(){
  if(!panel.open)return
  const rect=board.getBoundingClientRect()
  const column=getComputedStyle(board.querySelector('.syncSet')).flexDirection==='column'
  const label=board.querySelector('.syncLabel').getBoundingClientRect().height
  const gap=parseFloat(getComputedStyle(board.querySelector('.syncSet')).gap)
  const [x,y,w,h]=takeBox(),ratio=w/h
  const maxWidth=column?rect.width:(rect.width-gap)/2
  const maxHeight=(column?(rect.height-gap)/2:rect.height)-label
  const width=Math.max(1,Math.floor(Math.min(maxWidth,maxHeight*ratio))),height=Math.max(1,Math.round(width/ratio))
  board.style.setProperty('--panelW',width+'px');board.style.setProperty('--panelH',height+'px')
  const scale=Math.min(4,Math.max(2,window.devicePixelRatio*width/w))
  canvases.forEach(c=>{c.width=Math.round(w*scale);c.height=Math.round(h*scale)})
  draw()
 }
 function playState(on){
  playing=on
  const b=$('syncPlay')
  b.dataset.play=String(on)
  b.setAttribute('aria-label',on?'暂停':'播放')
 }
 function pause(){
  video.pause();playState(false)
  pausedByTab=false
 }
 function resume(){
  if(!panel.open)return
  pausedByTab=false;playState(true)
  if(!ready)return
  if(video.ended||index===meta.n-1){index=0;video.currentTime=0;decorate()}
  video.playbackRate=speed
  const current=token
  video.play().catch(e=>{if(current===token&&e.name!=='AbortError')playState(false)})
 }
 function toggle(){if(playing)pause();else resume()}
 function seek(k,stop=true){
  if(stop)pause()
  index=hold(Math.round(k),0,meta.n-1)
  cursor=index
  decorate()
  if(ready)video.currentTime=(index+.28)/meta.fps
 }
 function redraw(time){
  if(!ready||video.seeking||!panel.open)return
  const frame=hold(Math.floor(time*meta.fps+.0002),0,meta.n-1)
  if(cursor!==null&&cursor!==frame)return
  cursor=null
  if(playing&&index!==frame){index=frame;decorate()}
  draw()
 }
 function stopCallbacks(){
  if(ticket&&video.cancelVideoFrameCallback)video.cancelVideoFrameCallback(ticket)
  cancelAnimationFrame(loop);loop=ticket=0
 }
 function watch(){
  stopCallbacks()
  const cycle=token
  function render(now,info){
    if(!panel.open||cycle!==token)return
    if(info)redraw(info.mediaTime)
    else if(playing)redraw(video.currentTime)
    if(video.requestVideoFrameCallback)ticket=video.requestVideoFrameCallback(render)
    else loop=requestAnimationFrame(render)
  }
  render()
 }
 function choose(k,play=playing,start=0){
  token++;pause();stopCallbacks();cursor=null;ready=false
  i=(k+table.length)%table.length;meta=table[i]
  index=hold(Math.round(start),0,meta.n-1);offset=[0,0]
  $('syncStatus').hidden=false;$('syncStatus').textContent='载入片段'
  range.max=String(meta.n-1)
  $('syncName').textContent=meta.name
  $('syncNote').textContent=dots?'标记可辨认的趾甲中心，暗处与遮挡处省略。':meta.note
  title()
  Array.from(controls.children).forEach((b,j)=>b.setAttribute('aria-current',String(j===i)))
  $('cueMarks').replaceChildren(...cues[i].map(([f,word])=>{
    const b=document.createElement('button');b.textContent=word;b.title='查看原片第 '+(f+1)+' 帧'
    b.onclick=()=>seek(f-meta.start);return b
  }))
  $('syncMarks').replaceChildren(...cues[i].map(([f])=>{
    const b=document.createElement('i');b.style.left=100*(f-meta.start)/(meta.n-1)+'%';return b
  }))
  playState(!!play);decorate();fit()
  video.defaultMuted=video.muted=true
  $('syncWedge').hidden=!hasFootwear(i)
  $('syncKind').textContent=hasFootwear(i)?(app.plain?'素足':'凉鞋'):'三维复现'
  $('syncWedge').textContent=app.plain?'换凉鞋':'看素足'
  $('syncNote').textContent=dots?'标记可辨认的趾甲中心，暗处与遮挡处省略。':i===3&&app.plain?'素足按地面支撑调整，动作时机取自原片。':meta.note
  video.src='data:video/mp4;base64,'+raw[hasFootwear(i)&&app.plain?variants[i]:i]
  video.load()
 }
 video.addEventListener('loadeddata',()=>{
  if(!panel.open||video.readyState<2)return
  ready=true
  $('syncStatus').hidden=true
  video.playbackRate=speed
  if(index>0){cursor=index;video.currentTime=(index+.28)/meta.fps}
  else draw()
  watch()
  if(playing&&!document.hidden)resume()
 })
 video.addEventListener('seeked',()=>{redraw(video.currentTime)})
 video.addEventListener('ended',()=>{
  if(!panel.open||!playing)return
  if(repeat){index=0;video.currentTime=0;resume()}
  else choose(i+1,true)
 })
 video.addEventListener('error',()=>{
  if(!panel.open||!video.hasAttribute('src'))return
  $('syncStatus').textContent='片段加载失败，可以切换款式或进入三维'
  $('syncStatus').hidden=false;playState(false)
 })
 function open(k=app.index){
  if(!panel.open){panel.showModal();panel.focus({preventScroll:true})}
  const q=app.move==='source'&&app.motion&&!app.reference&&app.engine?Math.round(app.engine.elapsed()*table[k].fps):0
  let start=q
  if(initialView&&params.has('frame'))start=(Number(params.get('frame'))||1)-1-table[k].start
  const auto=initialView?params.get('still')!=='1'&&!params.has('frame')&&!app.reduced:app.playing
  initialView=false
  choose(k,auto,start)
 }
 window.addEventListener('resize',fit)
 new ResizeObserver(fit).observe(board)
 for(const [k,n] of names.entries()){
   const b=document.createElement('button')
   b.innerHTML='<i>'+fixed(k+1)+'</i><span>'+n.title+'</span>'
   b.setAttribute('aria-label',n.title+' · '+table[k].name)
   b.onclick=()=>choose(k,playing)
   controls.appendChild(b)
 }
 function close(){
  token++;pause();stopCallbacks()
  video.removeAttribute('src');video.load()
  ready=false
  document.title='Forma 光影集 · '+names[app.index].title
 }
 panel.addEventListener('close',close)
 $('syncWedge').onclick=()=>{
    if(!hasFootwear(i))return
    const oldOffset=offset.slice()
    app.plainView(!app.plain)
    choose(i,playing,index)
    offset=oldOffset
 }
 $('syncExit').onclick=()=>panel.close()
 $('openSync').onclick=()=>open()
 $('syncTo3d').onclick=()=>{
  const start=index/meta.fps,go=playing
  let snapshot=null
  if(!app.engine&&ready&&video.readyState>=2){
    const temp=document.createElement('canvas')
    temp.width=video.videoWidth/2;temp.height=video.videoHeight
    temp.getContext('2d').drawImage(video,temp.width,0,temp.width,temp.height,0,0,temp.width,temp.height)
    snapshot=temp.toDataURL('image/jpeg',.98)
  }
  panel.close()
  app.cycle=false;app.repeat=true;app.rate=speed
  app.index=i
  app.choose('source',go)
  if(app.engine)app.engine.seek(start)
  else {
    app.resumeSource=start
    if(snapshot){
      $('plate').className='matching'
      $('poster').src=snapshot
      $('echo').style.backgroundImage='url("'+snapshot+'")'
    }
  }
 }
 $('syncPlay').onclick=toggle
 $('syncPrev').onclick=()=>seek(index-1)
 $('syncNext').onclick=()=>seek(index+1)
 range.oninput=()=>seek(+range.value)
 $('syncLoop').onclick=()=>{repeat=!repeat;show('syncLoop',repeat)}
 $('syncSpeed').onclick=()=>{
  speed=bands[(bands.indexOf(speed)+1)%bands.length]
  video.playbackRate=speed;$('syncSpeed').textContent=speed+'×'
 }
 $('syncDots').onclick=()=>{
   dots=!dots;show('syncDots',dots)
   $('syncNote').textContent=dots?'标记可辨认的趾甲中心，暗处与遮挡处省略。':meta.note
   draw()
 }
 function zoom(enable){
  macro=enable;show('syncZoom',macro);board.classList.toggle('macroTake',macro)
  $('syncZoom').lastElementChild.textContent=macro?'全景':'特写'
  offset=[0,0];fit()
 }
 $('syncZoom').onclick=()=>zoom(!macro)
 for(const canvas of canvases){
  canvas.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary)return
   canvas.setPointerCapture(e.pointerId)
   drag={x:e.clientX,y:e.clientY,from:takeBox(),moved:false}
  }
  canvas.onpointermove=e=>{
   if(!drag||!e.isPrimary||!macro)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(Math.hypot(dx,dy)<3&&!drag.moved)return
   drag.moved=true
   const [x,y,w,h]=drag.from
   offset=[x-cuts[i][0]-dx*w/canvas.clientWidth,y-cuts[i][1]-dy*h/canvas.clientHeight]
   draw()
  }
  canvas.onpointerup=e=>{if(drag&&!drag.moved)toggle();drag=null}
  canvas.onpointercancel=()=>drag=null
 }
 panel.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  const act={' ':toggle,ArrowLeft:()=>seek(index-1),ArrowRight:()=>seek(index+1),ArrowUp:()=>choose(i-1),ArrowDown:()=>choose(i+1),Home:()=>seek(0),End:()=>seek(meta.n-1),s:()=>$('syncSpeed').click(),c:()=>$('syncZoom').click(),t:()=>$('syncDots').click(),m:()=>{if(hasFootwear(i))$('syncWedge').click()}}
  const task=act[e.key]||act[e.key.toLowerCase()]||(/^[1-5]$/.test(e.key)?()=>choose(+e.key-1):null)
  if(task){e.preventDefault();e.stopPropagation();if(e.key!==' '||!e.repeat)task()}
 })
 document.addEventListener('visibilitychange',()=>{
  if(!panel.open)return
  if(document.hidden&&playing){pausedByTab=true;video.pause()}
  else if(!document.hidden&&playing&&pausedByTab)resume()
 })
 if(params.get('speed')==='0.25')speed=.25
 $('syncSpeed').textContent=speed+'×'
 zoom(params.get('detail')==='1'||(params.get('detail')!=='0'&&matchMedia('(max-width:690px) and (orientation:portrait)').matches))
 if(params.get('capture')==='1'){
   initialView=true
   if(params.get('loop')==='1')$('syncLoop').click()
   if(params.get('dots')==='1')$('syncDots').click()
   open()
 }
})();
