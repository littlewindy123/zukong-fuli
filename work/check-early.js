;(()=>{
 const get=id=>document.getElementById(id),root=document.body,sheets=window.lookShots,items=window.credit
 const Q=new URLSearchParams(location.search)
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
 const texts=['珍珠白花 · 墨蓝法式','桃粉渐变 · 蝴蝶细链','银灰猫眼 · 细金链','裸粉珠光 · 微提足跟','湖蓝亮片 · 金色圆牌']
 const shapes=['修长前掌 · 双足轻垂','圆润趾尖 · 前后错步','第二趾修长 · 轻绷脚背','趾尖渐短 · 提踵侧影','舒展前掌 · 斜向落脚']
 const app=window.portraitUI={
  index:Math.max(0,Math.min(items.length-1,(parseInt(Q.get('look'))||1)-1)),plain:Q.get('plain')==='1',playing:!reduced&&Q.get('still')!=='1',repeat:false,close:false,
  engine:null,failed:false,reduced
 }
 const label=(o,t)=>{o.title=t;o.setAttribute('aria-label',t)}
 const buttons=[]
 let hideTimer
 app.park=()=>{clearTimeout(hideTimer);root.classList.add('quiet')}
 function updateViewer(){
  const s=sheets[app.index],r=innerWidth/innerHeight
  let which=app.plain?'natural':r>1.31?'wide':r<.7?'tall':'image'
  if(!s)return
  get('plate').className=which
  get('poster').src=s[which]
  get('echo').style.backgroundImage='url("'+s[which]+'")'
 }
 function updateMode(){
  root.classList.toggle('stopped',!app.playing)
  label(get('play'),app.playing?'暂停':'播放')
  get('loop').setAttribute('aria-pressed',app.repeat)
  get('loop').title=app.repeat?'恢复五款连播':'切换到单款循环'
  get('plain').setAttribute('aria-pressed',app.plain)
  get('styled').setAttribute('aria-pressed',!app.plain)
  get('description').textContent=(app.plain?shapes:texts)[app.index]
  get('closeup').setAttribute('aria-pressed',app.close)
  get('closeup').lastElementChild.textContent=app.close?'全景':'特写'
  get('closeup').title=app.close?'返回全景':'切换特写'
 }
 function updateTitle(){
  const i=app.index,sel=items[i]
  document.title='Forma 光影集 · '+sel.title
  get('order').textContent='0'+(i+1)
  get('name').textContent=sel.title
  buttons.forEach((b,j)=>b.setAttribute('aria-current',String(j===i)))
  updateMode()
  if(!app.engine)updateViewer()
 }
 function change(i,manual=true){
  const n=(i+items.length)%items.length
  if(n===app.index){if(manual)app.reset();return}
  if(manual)app.park()
  app.index=n
  if(app.engine)app.engine.change()
  updateTitle()
  if(!reduced)get('caption').animate([{opacity:.2,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'})
 }
 app.change=change
 app.reset=()=>{
  app.close=false
  app.engine?.reset()
  updateMode()
 }
 app.hold=()=>{app.repeat=true;updateMode();app.park()}
 const setPlain=plain=>{
  if(plain===app.plain)return
  app.plain=plain;updateMode()
  if(app.engine){app.engine.touch();app.hold()}else updateViewer()
  const thumbs=buttons
  thumbs.forEach((b,i)=>{b.firstChild.src=plain?sheets[i].natural:sheets[i].tile})
 }
 const keys={
  ArrowLeft:()=>change(app.index-1),ArrowRight:()=>change(app.index+1),
  ' ':()=>get('play').click(),Home:()=>change(0),End:()=>change(4),
  h:()=>root.classList.toggle('clean'),r:app.reset,f:()=>get('expand').click(),m:()=>setPlain(!app.plain),c:()=>get('closeup').click()
 }
 document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||get('about').open)return
  if(e.key==='Escape'){root.classList.remove('clean');return}
  if(e.key===' '&&e.target.closest('button,a')&&e.target.matches(':focus-visible'))return
  const key=e.key in keys?e.key:e.key.toLowerCase()
  if(keys[key]){e.preventDefault();keys[key]()}
  else if(/^[1-5]$/.test(key))change(+key-1)
 })
 items.forEach((it,i)=>{
  const b=document.createElement('button')
  b.className='tile';label(b,'0'+(i+1)+' '+it.title)
  b.setAttribute('aria-label','查看'+it.title)
  const icon=new Image()
  icon.alt='';icon.draggable=false;icon.src=app.plain?sheets[i].natural:sheets[i].tile
  b.append(icon);buttons.push(b);get('volumes').append(b)
  b.onclick=()=>change(i)
  const link=document.createElement('a')
  link.href='https://www.douyin.com/video/'+it.id
  link.rel='noreferrer';link.title='在此页查看抖音原作'
  link.innerHTML='<img alt="" draggable="false"><div><strong></strong><small></small></div><span></span><svg
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  class="icon icon-tabler icons-tabler-outline icon-tabler-arrow-up-right"
>
  <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
  <path d="M17 7l-10 10" />
  <path d="M8 7l9 0l0 9" />
</svg>'
  link.querySelector('img').src=sheets[i].tile
  link.querySelector('strong').textContent=it.title+' · @'+it.author
  link.querySelector('small').textContent=it.note
  link.querySelector('span').textContent=it.likes+' 万赞'
  get('sources').append(link)
 })
 get('styled').onclick=()=>setPlain(false)
 get('plain').onclick=()=>setPlain(true)
 get('play').onclick=()=>{app.playing=!app.playing;app.engine?.touch();updateMode()}
 get('prev').onclick=()=>change(app.index-1)
 get('next').onclick=()=>change(app.index+1)
 get('loop').onclick=()=>{app.repeat=!app.repeat;updateMode()}
 get('closeup').onclick=()=>{
  if(!app.engine)return
  app.close=!app.close;app.engine.reset();app.hold()
 }
 get('reset').onclick=app.reset
 get('info').onclick=()=>get('about').showModal()
 get('dismiss').onclick=()=>get('about').close()
 get('about').onclick=e=>{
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
  for(const id of ['closeup','reset'])get(id).disabled=false
  root.classList.add('ready')
  hideTimer=setTimeout(app.park,5600)
  setTimeout(()=>{if(root.classList.contains('ready'))get('plate').hidden=true},880)
  updateTitle()
 }
 app.fallback=()=>{
  root.classList.remove('ready','quiet');root.classList.add('fallback')
  get('plate').hidden=false
  app.engine=null;app.failed=true
  get('loading').textContent='静帧展示 · 启用 WebGL 2 可观看动画'
  for(const id of ['closeup','reset','play','loop'])get(id).disabled=true
  app.playing=false;updateTitle()
 }
 for(const id of ['closeup','reset'])get(id).disabled=true
 window.addEventListener('resize',()=>{if(!app.engine)updateViewer()})
 updateTitle()
})();
