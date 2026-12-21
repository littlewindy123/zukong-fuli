(()=>{
 'use strict'
 const clips=/*SCREEN_DATA*/{}
 const $=s=>document.getElementById(s)
 const body=document.body,stage=$('stage'),film=$('film'),seek=$('seek'),queue=$('queue')
 const q=new URLSearchParams(location.search)
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
 const two=v=>String(v).padStart(2,'0')
 const seconds=v=>v.toFixed(2).padStart(5,'0')
 const pad=n=>String(n).padStart(3,'0')
 const bounded=(v,a,b)=>Math.max(a,Math.min(b,v))
 const pressed=(el,t)=>el.setAttribute('aria-pressed',String(t))
 const visibleDialog=()=>!!document.querySelector('dialog[open]')
 const rates=[1,.5,.25]
 let source=clips.source.some(v=>v.key===q.get('clip'))||q.get('group')==='source'
 let group=source?'source':'book',list=clips[group],pos=0,record=null,idx=0
 let rate=rates.includes(Number(q.get('speed')))?Number(q.get('speed')):1
 let intent=!reduced&&q.get('still')!=='1'&&!q.has('frame'),repeat=q.get('loop')==='1',plain=q.get('plain')==='1'
 let ticket=null,epoch=0,busy=false,failed=false,loadTimer=0,pending=null,ready=false,sliding=false
 let closeup=q.get('detail')==='1',moved=false,grab=null,rect=null
 const zoom=$('closeView'),paint=zoom.getContext('2d',{alpha:false})
 const crops=[[0,44,222,277],[141,197,182,213],[184,14,205,227],[44,220,203,206],[0,38,175,266]]
 function paintDetail(){
   if(!source||!closeup||!rect||film.readyState<2||film.seeking||failed)return
   const [x,y,w,h]=rect
   for(let i=0;i<2;i++)paint.drawImage(film,i*record.width/2+x,y,w,h,i*w,0,w,h)
 }
 function setDetail(reset=false){
   $('macro').hidden=!source
   const enabled=source&&closeup
   stage.classList.toggle('loupe',enabled)
   zoom.hidden=!enabled;pressed($('macro'),enabled)
   $('macro').setAttribute('aria-label',enabled?'查看全景':'同步放大左右画面')
   if(enabled){
     if(reset||!rect)rect=crops[pos].map(x=>x*2)
     zoom.width=rect[2]*2;zoom.height=rect[3]
     paintDetail()
   }
   const w=enabled?zoom.width:record.width,h=enabled?zoom.height:record.height
   stage.style.setProperty('--w',w)
   stage.style.setProperty('--h',h)
   stage.style.setProperty('--aspect',w/h)
 }
 zoom.addEventListener('pointerdown',e=>{
   if(e.button!==0||!source||!closeup)return
   moved=false;grab={x:e.clientX,y:e.clientY,xy:rect.slice(),id:e.pointerId}
   zoom.setPointerCapture(e.pointerId)
 })
 zoom.addEventListener('pointermove',e=>{
   if(!grab||e.pointerId!==grab.id)return
   const dx=e.clientX-grab.x,dy=e.clientY-grab.y
   if(!moved&&Math.hypot(dx,dy)<4)return
   moved=true
   rect[0]=bounded(Math.round(grab.xy[0]-dx*zoom.width/zoom.clientWidth),0,record.width/2-rect[2])
   rect[1]=bounded(Math.round(grab.xy[1]-dy*zoom.height/zoom.clientHeight),0,record.height-rect[3])
   paintDetail()
 })
 zoom.onpointerup=zoom.onlostpointercapture=()=>{grab=null}
 zoom.onpointercancel=()=>{moved=false;grab=null}
 $('macro').onclick=()=>{closeup=!closeup;setDetail();remember()}
 const letters={book:'X 收藏',source:'抖音对照'}
 const remembered={book:0,source:0}
 const isMobile=()=>getComputedStyle($('sidebar')).display==='block'
 const paintPlay=()=>{
   body.classList.toggle('playing',intent&&!failed)
   $('play').setAttribute('aria-label',intent?'暂停':'播放')
 }
 function remember(){
   if(!record)return
   const url=new URL(location.href)
   for(const k of ['group','clip','loop','frame','still','plain','speed','detail'])url.searchParams.delete(k)
   url.searchParams.set('clip',record.key)
   if(!intent)url.searchParams.set('frame',idx+1)
   if(plain&&record.alternate)url.searchParams.set('plain','1')
   if(source&&closeup)url.searchParams.set('detail','1')
   if(rate!==1)url.searchParams.set('speed',rate)
   if(repeat)url.searchParams.set('loop','1')
   try{history.replaceState(null,'',url)}catch{}
 }
 function linkAt(n){
   const link=new URL('forma-feet.html',location.href),p=link.searchParams
   p.set('look',record.look)
   if(source){
    if(plain&&record.alternate)p.set('plain',1)
    p.set('capture',1);p.set('frame',record.offset+n+1);p.set('detail',1);p.set('dots',1)
   }else{
    p.set('move',record.key);p.set('poseFrame',n+1);p.set('still',1)
    if(plain&&record.alternate)p.set('plain',1)
   }
   if(rate!==1)p.set('speed',rate)
   return link.href
 }
 function showFrame(n,force=false){
   n=bounded(Math.round(n)||0,0,record.n-1)
   if(!force&&idx===n)return
   idx=n;paintDetail()
   seek.value=n
   seek.style.setProperty('--time',(100*n/(record.n-1)).toFixed(4)+'%')
   const frame=source?record.offset+n+1:n+1
   const str='第 '+pad(frame)+' 帧'
   $('number').textContent=str
   $('now').textContent=seconds(n/record.fps)
   $('earlier').disabled=!n;$('later').disabled=n===record.n-1
   seek.setAttribute('aria-valuetext',str)
   $('open').href=linkAt(n)
 }
 function stopTracking(){
   if(ticket!=null&&film.cancelVideoFrameCallback)film.cancelVideoFrameCallback(ticket)
   ticket=null
 }
 function track(){
   if(!film.requestVideoFrameCallback||ticket!=null||!intent||busy||sliding)return
   const version=epoch
   ticket=film.requestVideoFrameCallback((_,data)=>{
     ticket=null
     if(epoch!==version||!intent||busy||sliding||failed)return
     if(!film.seeking)showFrame(Math.round(data.mediaTime*record.fps))
     track()
   })
 }
 film.ontimeupdate=()=>{
   if(!film.requestVideoFrameCallback&&!busy&&!sliding&&!film.seeking&&intent)showFrame(Math.floor(film.currentTime*record.fps+1e-4))
 }
 function run(){
   paintPlay()
   if(!intent||document.hidden||visibleDialog()||sliding||failed||busy){film.pause();stopTracking();return}
   const version=epoch
   film.muted=true
   film.playbackRate=rate
   film.play().then(()=>{if(version===epoch)track()}).catch(e=>{
     if(version===epoch&&e.name!=='AbortError'){intent=false;paintPlay();remember()}
   })
 }
 function play(toggle){
   intent=toggle
   if(!intent){stopTracking();film.pause()}
   if(intent&&(film.ended||idx===record.n-1)&&!busy){
    showFrame(0,true);film.currentTime=0
   }
   run();remember()
 }
 function seekTo(n,save=true){
   intent=false;film.pause();stopTracking();paintPlay()
   n=bounded(Math.round(n),0,record.n-1)
   pending=n;showFrame(n,true)
   if(ready&&film.readyState>=1){
    film.currentTime=(n+.19)/record.fps
    if(!film.seeking)finishLoading()
   }
   if(save)remember()
 }
 function finishLoading(){
   if(film.readyState<2||film.seeking||!ready||failed)return
   if(pending!=null&&Math.floor(film.currentTime*record.fps+1e-4)!==pending)return
   pending=null;paintDetail()
   if(!busy)return
   busy=false
   window.clearTimeout(loadTimer)
   $('loading').hidden=true;body.classList.remove('pending')
   run()
 }
 // The local static server can return an entire small movie for a byte range.
 // Blob-backed playback gives Chromium a seekable source in that case too.
 const films=new Map()
 let transfer=null
 async function mount(url,version){
   transfer?.abort()
   transfer=new AbortController()
   let path=url
   if(location.protocol==='http:'||location.protocol==='https:'){
     if(!films.has(url)){
       try{
         const response=await fetch(url,{signal:transfer.signal,mode:'same-origin',credentials:'omit'})
         if(!response.ok)throw Error('Local video unavailable')
         const data=await response.blob()
         if(version!==epoch)return
         films.set(url,URL.createObjectURL(data))
       }catch(e){if(e.name==='AbortError'||version!==epoch)return}
     }
     if(version!==epoch)return
     if(films.has(url)){
       path=films.get(url)
       films.delete(url);films.set(url,path)
       while(films.size>3){
         const first=films.keys().next().value
         URL.revokeObjectURL(films.get(first));films.delete(first)
       }
     }
   }
   if(version!==epoch)return
   film.src=path;film.load()
 }
 function choose(n,options={}){
   const same=pos===n&&record===list[n]
   n=(n+list.length)%list.length
   pos=n;record=list[pos];remembered[group]=pos
   const target=bounded(Number(options.frame)||0,0,record.n-1)
   if(!same&&!options.initial)plain=false
   if(!record.alternate)plain=false
   intent=options.play??intent
   failed=false;busy=true;ready=false;pending=target;sliding=false;epoch++
   const generation=epoch
   stopTracking();film.pause()
   window.clearTimeout(loadTimer)
   $('fault').hidden=true
   $('loading').hidden=true
   body.classList.add('pending')
   loadTimer=setTimeout(()=>{if(busy&&!failed&&epoch===generation)$('loading').hidden=false},450)
   document.title=record.title+' · Forma 放映室'
   $('title').textContent=record.title
   $('collection').textContent=record.profile
   $('count').textContent=two(n+1)+' / '+two(list.length)
   const footwear=source&&!!record.alternate
   $('info').textContent=footwear?(plain?'素足版 · 保持同一帧，观察脚趾与前掌的动作。按 M 查看凉鞋。':record.info):record.info
   $('open').querySelector('span').textContent=source?'同帧对照':'转动模型'
   $('open').title=source?'打开这里的原片帧和三维跟踪点':'在三维展示中打开这个姿势'
   $('clear').hidden=!record.alternate
   const flip=$('clear')
   if(!flip.dataset.drops)flip.dataset.drops=flip.innerHTML
   flip.innerHTML=footwear?`<span>@shoe@凉鞋</span><span>@shoe-off@素足</span>`:flip.dataset.drops
   flip.setAttribute('aria-label',footwear?(plain?'换上凉鞋':'切换到素足'):(plain?'显示水珠':'去除水珠'))
   pressed($('clear'),plain)
   $('clear').title=footwear?(plain?'点击换上凉鞋（M）':'点击切换到素足（M）'):plain?'当前是清晰画面，点击显示水珠（M）':'当前是雾窗，点击去除水珠（M）'
   $('length').textContent=seconds(record.n/record.fps)
   $('preview').style.backgroundImage=$('spill').style.backgroundImage='url("'+record.tile+'")'
   rect=null;grab=null;moved=false;setDetail(true)
   seek.max=record.n-1
   $('cues').hidden=!record.cues?.length
   $('cues').replaceChildren();$('marks').replaceChildren()
   for(const [frame,label] of record.cues||[]){
    const marker=document.createElement('i')
    marker.style.left=100*frame/(record.n-1)+'%';$('marks').append(marker)
    const b=document.createElement('button'),txt=document.createElement('i')
    txt.textContent=pad(record.offset+frame+1)
    b.append(label,txt);b.title='定位到第 '+(record.offset+frame+1)+' 帧'
    b.onclick=()=>seekTo(frame)
    $('cues').append(b)
   }
   for(const [j,el] of Array.from(queue.children).entries())el.firstChild.setAttribute('aria-current',String(j===pos))
   const active=queue.children[pos]
   if(isMobile()){
     if(!options.auto&&!same)$('sidebar').scrollTop=0
   }else{
     const a=active.getBoundingClientRect(),b=queue.getBoundingClientRect()
     if(a.top<b.top)queue.scrollTop+=a.top-b.top
     if(a.bottom>b.bottom)queue.scrollTop+=a.bottom-b.bottom
   }
   showFrame(target,true);paintPlay()
   film.muted=film.defaultMuted=true
   film.loop=repeat
   film.defaultPlaybackRate=film.playbackRate=rate
   const variant=plain&&record.alternate
   const url='forma-clips/'+record.key+(variant?'-clear':'')+'.mp4?v='+(variant||record.version)
   film.onloadedmetadata=()=>{
     if(generation!==epoch)return
     ready=true
     if(pending>0)film.currentTime=(pending+.19)/record.fps
     finishLoading()
   }
   film.onloadeddata=film.oncanplay=film.onseeked=()=>{if(generation===epoch)finishLoading()}
   film.onended=()=>{
     if(generation!==epoch||!intent||busy)return
     if(repeat){film.currentTime=0;run()}else choose(pos+1,{play:true,auto:true})
   }
   film.onerror=()=>{
     if(epoch!==generation||!film.error)return
     failed=true;busy=false;intent=false;stopTracking();paintPlay()
     $('loading').hidden=true;$('fault').hidden=false
     $('original').href=url
   }
   mount(url,generation)
   remember()
 }
 function setGroup(key,initial=false){
   group=key;source=key==='source';list=clips[key]
   body.classList.toggle('compare',source);$('match').hidden=!source
   for(const name of ['book','source'])pressed($(name),name===key)
   $('origin').textContent=source?'单机位跟踪 · 遮挡处为推算':'按关键姿势重建 · 三维渲染'
   $('byline').textContent=source?'原片帧率 · 静音':'60 帧 / 秒 · 静音'
   $('queue').replaceChildren()
   list.forEach((v,j)=>{
    const div=document.createElement('div')
    div.setAttribute('role','listitem')
    const b=document.createElement('button'),num=document.createElement('i'),img=document.createElement('img')
    const l=document.createElement('span'),title=document.createElement('strong'),s=document.createElement('small'),dur=document.createElement('i')
    num.textContent=two(j+1)
    title.textContent=v.title;s.textContent=v.profile+(source?'  ·  '+v.fps+' 帧 / 秒':'')
    dur.textContent=(v.n/v.fps).toFixed(2)+' s'
    img.src=v.tile;img.alt='';img.decoding='async'
    l.append(title,s);b.append(num,img,l,dur);b.className='row'
    b.onclick=()=>choose(j,{play:!reduced})
    div.append(b);queue.append(div)
   })
   queue.scrollTop=0
   if(initial){
    const start=list.findIndex(v=>v.key===q.get('clip'))
    choose(Math.max(0,start),{initial:true,frame:(Number(q.get('frame'))||1)-1})
   }else choose(remembered[group],{play:!reduced})
 }

 const setSpeed=()=>{
   film.defaultPlaybackRate=film.playbackRate=rate
   $('rate').textContent=rate+'×'
   $('rate').classList.toggle('slow',rate<1)
   $('rate').setAttribute('aria-label','播放速度 '+rate+' 倍，点击切换')
   if(record){$('open').href=linkAt(idx);remember()}
 }
 const selectRepeat=()=>{
   film.loop=repeat;pressed($('repeat'),repeat)
   $('repeat').title=repeat?'切换到顺序连播（L）':'单段循环（L）'
   if(record)remember()
 }
 const toggleFocus=()=>{
   const x=body.classList.toggle('immersed')
   pressed($('focus'),x)
   $('back').hidden=!x
   if(!x)window.requestAnimationFrame(()=>$('focus').focus({preventScroll:true}))
 }
 async function complete(){
   try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else if($('theater').requestFullscreen)await $('theater').requestFullscreen()
    else if(film.webkitEnterFullscreen)film.webkitEnterFullscreen()
    else toggleFocus()
   }catch{toggleFocus()}
 }
 document.onfullscreenchange=()=>{
   const x=!!document.fullscreenElement
   body.classList.toggle('max',x)
   $('full').setAttribute('aria-label',x?'退出全屏':'全屏')
   $('full').title=x?'退出全屏（F）':'全屏（F）'
 }
 for(const name of ['book','source']){
   $(name).querySelector('i').textContent=two(clips[name].length)
   $(name).onclick=()=>{if(name!==group)setGroup(name)}
 }
 $('focus').onclick=$('back').onclick=toggleFocus
 $('clear').onclick=()=>{if(!record.alternate)return;plain=!plain;choose(pos,{frame:idx,play:intent})}
 $('full').onclick=complete
 $('rate').onclick=()=>{rate=rates[(rates.indexOf(rate)+1)%rates.length];setSpeed()}
 $('repeat').onclick=()=>{repeat=!repeat;selectRepeat()}
 $('play').onclick=()=>{if(failed)$('retry').click();else play(!intent)}
 $('next').onclick=()=>choose(pos+1,{play:!reduced})
 $('prev').onclick=()=>choose(pos-1,{play:!reduced})
 $('earlier').onclick=()=>seekTo(idx-1)
 $('later').onclick=()=>seekTo(idx+1)
 $('retry').onclick=()=>choose(pos,{play:true,frame:idx})
 $('open').addEventListener('click',()=>{play(false)})
 stage.onclick=e=>{if(moved&&e.target===zoom){moved=false;return}if(!e.composedPath().some(el=>el.matches?.('a,button,#fault')))$('play').click()}
 seek.addEventListener('pointerdown',()=>{sliding=true;play(false)})
 const endSlide=()=>{if(!sliding)return;sliding=false;remember()}
 window.addEventListener('pointerup',endSlide)
 window.addEventListener('pointercancel',endSlide)
 seek.oninput=()=>seekTo(Number(seek.value),!sliding)
 seek.onchange=remember
 for(const [id,trigger] of [['about','detail'],['help','keys']]){
   const d=$(id)
   $(trigger).onclick=()=>{if(!d.open){d.showModal();run()}}
   d.querySelector('button').onclick=()=>d.close()
   d.onclose=run
   d.addEventListener('click',e=>{if(e.target===d){const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close()}})
 }
 document.onvisibilitychange=run
 window.addEventListener('pageshow',e=>{if(e.persisted)run()})
 window.addEventListener('pagehide',()=>{stopTracking();film.pause()})
 document.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||visibleDialog())return
   const key=e.key.toLowerCase()
   if(key==='escape'&&body.classList.contains('immersed')&&!document.fullscreenElement){toggleFocus();return}
   if(key==='?'&&!document.fullscreenElement){$('keys').click();return}
   if(key==='h'&&document.fullscreenElement)return
   if(key==='m'&&!record.alternate||key==='c'&&!source)return
   const id={' ':'play',arrowleft:'earlier',arrowright:'later',l:'repeat',s:'rate',m:'clear',c:'macro',n:'next',p:'prev',h:'focus',f:'full'}[key]
   if(!id)return
   if(e.repeat&&id!=='earlier'&&id!=='later')return
   e.preventDefault();$(id).click()
 })
 setSpeed();selectRepeat();setGroup(group,true)
})()
