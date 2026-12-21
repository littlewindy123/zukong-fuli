;(()=>{
 const get=id=>document.getElementById(id),root=document.body,sheets=window.lookShots,items=window.credit
 const Q=new URLSearchParams(location.search)
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
 const texts=['珍珠白花 · 墨蓝法式','桃粉渐变 · 蝴蝶细链','银灰猫眼 · 细金链','裸粉珠光 · 微提足跟','湖蓝亮片 · 金色圆牌']
 const shapes=['修长前掌 · 双足轻垂','圆润趾尖 · 前后错步','修长趾列 · 轻绷脚背','趾尖渐短 · 提踵侧影','舒展前掌 · 斜向落脚']
 const app=window.portraitUI={
  index:Math.max(0,Math.min(items.length-1,(parseInt(Q.get('look'))||1)-1)),plain:Q.get('plain')==='1',playing:!reduced&&Q.get('still')!=='1',repeat:false,close:false,
  engine:null,failed:false,reduced,reference:false,
  motion:Q.get('motion')!=='0',rate:Q.get('speed')==='0.25'?.25:Q.get('speed')==='0.5'?.5:1
 }
 const label=(o,t)=>{o.title=t;o.setAttribute('aria-label',t)}
 const buttons=[]
/*PRELUDE*/
/*MOVE_UI*/
 let hideTimer
 app.park=()=>{clearTimeout(hideTimer);root.classList.add('quiet')}
 function updateViewer(){
  const s=sheets[app.index],r=innerWidth/innerHeight
  let which=app.plain?'natural':r>1.31?'wide':r<.54?'phone':r<.71?'tall':'image'
  if(!s)return
  beginIntro()
  if(app.reference){
   const frame=app.proofFrame(app.index)
   get('plate').className='matching'
   get('poster').style.visibility=''
   get('poster').src=frame.right
   return
  }
  get('plate').className=which
  const scene=app.motion&&warmScenes[app.move]
  get('poster').style.visibility=scene?'hidden':''
  get('poster').src=scene?scene.views[app.index][app.plain?'bare':'styled']:s[which]
  get('echo').style.backgroundImage='url("'+get('poster').src+'")'
 }
 function updateMode(){
  if(!app.engine)previewPlayback()
  root.classList.toggle('stopped',!app.playing)
  root.classList.toggle('toe-show',app.motion)
  const speed=get('tempo')
  speed.textContent=app.rate+'×'
  speed.setAttribute('aria-pressed',String(app.rate<1))
  label(speed,app.rate===1?'切换到半速（S）':'恢复原速（S）')
  get('trackStyle').lastElementChild.textContent=app.motion?'运镜':'趾动'
  label(get('trackStyle'),app.motion?'切换为自由运镜':'切换为脚趾动作')
  get('poseSwitch').setAttribute('aria-pressed',String(app.reference))
  label(get('poseSwitch'),app.reference?'返回动态展示':'原图姿势')
  get('poseSwitch').firstElementChild.textContent=app.reference?'动态展示':'原图姿势'
  get('tip').textContent=app.reference?'拖动模型旋转　·　双击复位':'拖动旋转　·　滚轮缩放'
  label(get('reset'),app.reference?'回到原图姿势':app.motion?'重播当前动作并恢复视角':'恢复视角')
  label(get('play'),app.playing?'暂停':'播放')
  get('loop').setAttribute('aria-pressed',app.repeat)
  get('loop').title=app.cycle?'关闭连续换动作，单款循环':app.repeat?'恢复五款连播':'切换到单款循环'
  const paneToggle=app.motion&&!app.reference&&app.move==='mist'
  const wedgeToggle=app.motion&&!app.reference&&[1,3,4].includes(app.index)&&app.move==='source'
  get('styled').textContent=paneToggle?'雾窗':wedgeToggle?'凉鞋':'造型'
  get('plain').textContent=paneToggle?'清晰':'素足'
  get('styled').parentElement.setAttribute('aria-label',paneToggle?'玻璃效果':'造型对照')
  get('styled').title=paneToggle?'显示玻璃上的水珠和柔焦（M）':wedgeToggle?'穿上当前造型的凉鞋（M）':'显示原造型（M）'
  get('plain').title=paneToggle?'去除玻璃水珠，保持动作和机位（M）':wedgeToggle?'切至素足落地，保持当前帧（M）':'查看素足（M）'
  const bookMode=app.motion&&!app.reference&&savedKeys.includes(app.move)
  const syncLink=get('openSync')
  syncLink.querySelector('span').textContent=bookMode?'抖音对照':'动作对照'
  label(syncLink,bookMode?'打开五组抖音原片与三维对照（V）':'动作对照（V）')
  get('plain').setAttribute('aria-pressed',app.plain)
  get('styled').setAttribute('aria-pressed',!app.plain)
  get('description').textContent=app.motion&&app.move!=='bloom'&&savedKeys.includes(app.move)?clips[moveIndex(app.move)][4]:(app.plain?shapes:texts)[app.index]
  get('closeup').setAttribute('aria-pressed',app.close)
  get('closeup').lastElementChild.textContent=app.close?'全景':'特写'
  get('closeup').title=app.close?'返回全景':'切换特写'
 }
 function updateTitle(){
  const i=app.index,sel=items[i]
  if(app.move==='source')syncChoice()
  if(app.reference)showSource()
  document.title='Forma 光影集 · '+sel.title
  get('order').textContent='0'+(i+1)
  get('name').textContent=sel.title
  buttons.forEach((b,j)=>b.setAttribute('aria-current',String(j===i)))
  updateMode()
  if(!app.engine||app.failed)updateViewer()
  if(get('syncDialog')?.open)document.title='Forma 动作对照 · '+get('syncTabs').querySelector('[aria-current=true] span')?.textContent
  if(app.failed){
   const canWatch=opening?.tagName==='VIDEO'
   get('loading').textContent=canWatch?'动画预览 · 启用 WebGL 2 可自由旋转':'静帧展示 · 启用 WebGL 2 可自由旋转'
   get('play').disabled=get('tempo').disabled=!canWatch
  }
 }
 function change(i,manual=true){
  const n=(i+items.length)%items.length
  if(n===app.index){if(manual)app.reset();return}
  if(manual)app.park()
  if(manual)app.curated=false
  app.index=n
  if(app.reference){app.close=false;app.playing=false}
  if(app.engine)app.engine.change()
  updateTitle()
  if(!reduced)get('caption').animate([{opacity:.2,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'})
 }
 app.change=change
 function sizePair(){
  if(!app.reference)return
  const {width,height}=app.proofFrame(app.index)
  const W=innerWidth,H=innerHeight,aspect=width/height
  const narrow=W/H<=1.001||W<680&&W/H<1.68&&aspect>1
  const flat=H<530
  const trayX=get('volumes').getBoundingClientRect().left
  const available=W-(W/H<=1.001?24:Math.max(W<680?128:170,(W-trayX+18)*2))
  const top=Math.max(43,get('openProofs').getBoundingClientRect().bottom)+(flat?26:41)
  const bars=['player','camera','unfurl']
  if(W/H<=1.001)bars.push('volumes')
  const floor=Math.max(60,Math.min(...bars.map(k=>get(k).getBoundingClientRect()).filter(b=>b.height>0).map(b=>b.top)))
  const gap=narrow?0:Math.min(23,Math.max(11,W*.012))
  const h=Math.min((available-gap)/(narrow?aspect:2*aspect),Math.max(108,floor-top-(flat?7:17)))
  const w=Math.round(h*aspect),y=Math.round((floor+top-h-(flat?7:17))/2)
  root.classList.toggle('solo-pose',narrow)
  const style=get('gallery').style
  for(const [name,p] of Object.entries({'--pose-h':Math.round(h),'--pose-w':w,'--pose-y':y,'--pose-gap':gap*.5,'--pose-x':narrow?-w*.5:gap*.5}))style.setProperty(name,p+'px')
 }
 function peek(b){
  root.classList.toggle('peeking',b)
  get('peek').setAttribute('aria-pressed',String(b));get('peek').textContent=b?'回到模型':'查看原图'
 }
 get('peek').onclick=()=>peek(!root.classList.contains('peeking'))
 function showSource(){
  const frame=app.proofFrame(app.index)
  const orig=get('originalPhoto')
  if(orig.getAttribute('src')!==frame.left)orig.src=frame.left
  get('referenceName').textContent=items[app.index].title+'　·　抖音原图'
  get('angleName').textContent=app.failed?'静帧预览 · 当前无法启用三维':app.engine?'三维模型　·　原图角度':'正在加载三维 · 静帧预览'
  sizePair()
  peek(false)
 }
 app.moveProof=(z,dx,dy,yaw,pitch)=>{
  get('originalPhoto').style.transform='translate('+(-100*dx)+'%,'+(100*dy)+'%) scale('+z+')'
  const rotated=Math.hypot(pitch,2*Math.sin(yaw/2))
  const mirrorOff=(app.index===2||app.index===4)&&rotated>.61
  const txt='三维模型　·　'+(root.classList.contains('performing')?'脚趾动作':mirrorOff?'已隐藏倒影':rotated>.005?'自由视角':'原图角度')
  if(app.engine&&get('angleName').textContent!==txt)get('angleName').textContent=txt
 }
 app.posedView=(enabled,index=app.index,live=false)=>{
  app.reference=enabled
  if(enabled)app.plainView(false)
  app.index=index;app.close=false
  app.playing=(!enabled||live)&&!app.failed&&!app.reduced
  root.classList.toggle('refpose',enabled)
  syncTiles()
  if(!enabled){root.classList.remove('solo-pose','peeking')}
  updateTitle()
  if(app.engine)app.engine.change()
  if(enabled){requestAnimationFrame(sizePair);if(app.engine)app.park()}
 }
 window.addEventListener('resize',sizePair)

 app.reset=()=>{
  app.close=false
  if(app.reference){app.playing=false;peek(false)}
  if(app.reference||app.motion)app.engine?.rewind()
  app.engine?.reset()
  updateMode()
 }
 app.hold=()=>{if(!app.reference&&!app.cycle)app.repeat=true;updateMode();app.park()}
 app.plainView=plain=>{
  if(plain===app.plain)return
  app.plain=plain;updateMode()
  if(app.engine){app.engine.touch();app.park()}else updateViewer()
  syncTiles()
  if(app.failed)updateTitle()
 }
 const keys={
  ArrowLeft:()=>change(app.index-1),ArrowRight:()=>change(app.index+1),
  ' ':()=>get('play').click(),Home:()=>change(0),End:()=>change(4),
  s:()=>get('tempo').click(),h:()=>root.classList.toggle('clean'),r:app.reset,f:()=>get('expand').click(),m:()=>app.plainView(!app.plain),c:()=>get('closeup').click()
 }
 document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return
  if(e.key.toLowerCase()==='a'||(e.key===' '||e.key==='Enter')&&e.target===get('unfurl')){
   if((app.motion||app.reference)&&app.engine){
    e.preventDefault();if(!e.repeat)stretch()
   }
   return
  }
  if(e.key==='Escape'){root.classList.remove('clean');return}
  if(e.key===' '&&e.repeat){e.preventDefault();return}
  const key=e.key in keys?e.key:e.key.toLowerCase()
  if(keys[key]){e.preventDefault();keys[key]()}
  else if(/^[1-5]$/.test(key))change(+key-1)
 })
 items.forEach((it,i)=>{
  const b=document.createElement('button')
  b.className='tile';label(b,'0'+(i+1)+' '+it.title)
  b.setAttribute('aria-label','查看'+it.title)
  const icon=new Image()
  icon.alt='';icon.draggable=false;icon.src=thumbnail(i)
  b.append(icon);buttons.push(b);get('volumes').append(b)
  b.onclick=()=>change(i)
  const link=document.createElement('a')
  if(it.id)link.href='https://www.douyin.com/video/'+it.id
  link.rel='noreferrer';link.title=it.id?'在此页查看抖音原作':it.title
  link.innerHTML=`<img alt="" draggable="false"><div><strong></strong><small></small></div><span></span>@arrow-up-right@`
  link.querySelector('img').src=sheets[i].tile
  link.querySelector('strong').textContent=it.title+(it.author?' · @'+it.author:'')
  link.querySelector('small').textContent=it.note
  link.querySelector('span').textContent=it.likes+' 万赞'
  get('sources').append(link)
  const alt=document.createElement('button')
  alt.className='study'
  alt.innerHTML='<img alt=""><strong><i></i><span></span></strong><small></small>'
  alt.querySelector('img').src=sheets[i].still
  alt.querySelector('i').textContent='0'+(i+1)
  alt.querySelector('span').textContent=it.title
  alt.querySelector('small').textContent=['前掌偏窄，趾列平缓递减','脚型偏短，趾垫圆润','大趾与第二趾接近等长','大趾更长，其余四趾渐短','前掌展开，外侧趾稍长'][i]
  alt.onclick=()=>{get('sideBySide').close();change(i)}
  get('compareList').append(alt)
 })
 get('styled').onclick=()=>app.plainView(false)
 get('plain').onclick=()=>app.plainView(true)
 get('play').onclick=()=>{
  if(app.reference)peek(false)
  app.startDismissed=true;app.playing=!app.playing;app.engine?.touch();updateMode()
 }
 get('trackStyle').onclick=()=>{
  app.motion=!app.motion;app.close=false;syncTiles()
  app.engine?.change();updateTitle()
 }
 get('tempo').onclick=()=>{app.rate=app.rate===1?.5:1;updateMode()}
 const spread=get('unfurl')
 const stretch=()=>{
  if(!app.engine||!(app.motion||app.reference)||app.failed)return
  peek(false)
  app.engine.press(true);app.park()
 }
 const release=()=>app.engine?.press(false)
 spread.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return
  e.preventDefault()
  spread.setPointerCapture(e.pointerId);stretch()
 })
 for(const event of ['pointerup','pointercancel','lostpointercapture'])spread.addEventListener(event,release)
 spread.addEventListener('contextmenu',e=>e.preventDefault())
 spread.addEventListener('click',e=>{if(e.detail===0){stretch();release()}})
 document.addEventListener('keyup',e=>{if(['a',' ','enter'].includes(e.key.toLowerCase()))release()})
 window.addEventListener('blur',release)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)release()})
 app.handState=(mode)=>{
  if(spread.dataset.mode===mode)return
  spread.dataset.mode=mode
  spread.setAttribute('aria-pressed',String(mode==='down'))
  spread.lastElementChild.textContent=mode==='down'?'松开收回':mode==='open'?'舒展中':mode==='return'?'收拢中':'按住张开'
 }
 get('poseSwitch').onclick=()=>app.posedView(!app.reference)
 get('prev').onclick=()=>change(app.index-1)
 get('next').onclick=()=>change(app.index+1)
 get('loop').onclick=()=>{app.clearSaved();app.cycle=false;syncChoice();if(app.reference)app.posedView(false);app.repeat=!app.repeat;if(!app.repeat)app.reset();updateMode()}
 get('closeup').onclick=()=>{
  if(!app.engine)return
  app.close=!app.close;app.engine.reset();if(app.close)app.hold();else updateMode()
 }
 get('reset').onclick=app.reset
 get('info').onclick=()=>get('about').showModal()
 get('compare').onclick=()=>{
  const panel=get('sideBySide')
  Array.from(get('compareList').children).forEach((c,i)=>c.setAttribute('aria-current',String(i===app.index)))
  panel.showModal();panel.scrollTop=0
 }
 get('leaveCompare').onclick=()=>get('sideBySide').close()
 get('dismiss').onclick=()=>get('about').close()
 get('sideBySide').onclick=get('about').onclick=e=>{
  const r=e.currentTarget.getBoundingClientRect()
  if(e.target===e.currentTarget&&(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom))e.currentTarget.close()
 }
 get('return').onclick=()=>root.classList.remove('clean')
 get('expand').onclick=async()=>{
  try{
   if(!document.fullscreenElement){
    if(!document.documentElement.requestFullscreen)throw new Error('Canvas mode')
    await document.documentElement.requestFullscreen()
   }else await document.exitFullscreen()
  }catch{root.classList.toggle('clean')}
 }
 document.addEventListener('fullscreenchange',()=>{
  const active=!!document.fullscreenElement
  root.classList.toggle('fs',active);label(get('expand'),active?'退出全屏':'全屏')
 })
 app.ready=handler=>{
  app.engine=handler
  for(const id of ['closeup','reset','trackStyle','unfurl'])get(id).disabled=false
  root.classList.add('ready')
  hideTimer=setTimeout(app.park,5600)
  setTimeout(()=>{if(root.classList.contains('ready')){get('plate').hidden=true;clearIntro()}},880)
  updateTitle()
 }
 app.fallback=()=>{
  root.classList.remove('ready','quiet');root.classList.add('fallback')
  get('plate').hidden=false
  app.engine=null;app.failed=true
  get('loading').textContent='静帧展示 · 启用 WebGL 2 可自由旋转'
  for(const id of ['closeup','reset','trackStyle','unfurl','play','loop','tempo'])get(id).disabled=true
  app.playing=app.playing&&!!intros[app.index]&&!app.reference&&app.motion&&!app.plain
  updateTitle()
 }
 for(const id of ['closeup','reset','trackStyle','unfurl'])get(id).disabled=true
 window.addEventListener('resize',()=>{if(!app.engine)updateViewer()})
 updateTitle()
})();
