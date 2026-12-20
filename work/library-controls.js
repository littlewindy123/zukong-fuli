const clips=/*MOTION_LIST*/[]
 const takesUI=/*SUMMARY*/[]
 const moveIndex=k=>Math.max(0,clips.findIndex(item=>item[0]===k))
 const library=get('motionLibrary'),cycle=get('moveCycle'),playGroup=get('motionTabs')
 const groupOf=m=>m[3]==='原版'?'编排':m[3]

 const savedKeys=Object.keys(warmScenes).filter(key=>clips.some(s=>s[0]===key))
 for(const row of clips)if(row[3]==='X 书签'&&!savedKeys.includes(row[0]))savedKeys.push(row[0])
 const startSaved=Q.get('saved')==='1'
 app.move=clips[moveIndex(Q.get('move')||(startSaved?savedKeys[0]:''))][0]
 app.savedOnly=startSaved&&savedKeys.includes(app.move)
 app.curated=app.savedOnly&&!Q.has('look')
 if(warmScenes[app.move]&&!Q.has('look'))app.index=warmScenes[app.move].i
 app.cycle=app.savedOnly||Q.get('cycle')==='1'
 const playSaved=get('bookRecital')
 app.clearSaved=()=>{app.savedOnly=false;app.curated=false}

 let filter=groupOf(clips[moveIndex(app.move)])
 function syncChoice(){
  const active=clips[moveIndex(app.move)]
  get('moveName').textContent=app.move==='source'?takesUI[app.index].name:active[1]
  get('chooseMove').setAttribute('aria-label','动作库，当前为'+active[1])
  const labelText=get('chooseMove').querySelector('span')
  const chapter=savedKeys.indexOf(app.move)+1
  labelText.textContent=app.savedOnly&&chapter?'收藏 '+chapter+'/'+savedKeys.length:active[3]==='X 书签'?'收藏':'动作'
  root.dataset.motion=app.move
  root.classList.toggle('recital',app.cycle)
  root.classList.toggle('bookmarked',active[3]==='X 书签')
  cycle.setAttribute('aria-pressed',String(app.cycle))
 }
 app.choose=(key,advance=true)=>{
  const entry=clips[moveIndex(key)]
  if(app.savedOnly&&!savedKeys.includes(entry[0])){app.clearSaved();app.cycle=false}
  if(app.savedOnly&&app.curated&&warmScenes[entry[0]])app.index=warmScenes[entry[0]].i
  app.startDismissed=true;app.resumeSource=null
  app.move=entry[0]
  filter=groupOf(entry)
  app.motion=true
  app.close=false
  app.playing=advance&&!app.failed
  if(app.reference)app.posedView(false)
  syncTiles()
  syncChoice()
  app.engine?.change()
  if(library.open)library.close()
  updateTitle()
 }
 app.stepMove=()=>{
  if(app.savedOnly){
   const n=(savedKeys.indexOf(app.move)+1)%savedKeys.length
   return app.choose(savedKeys[n])
  }
  const n=(moveIndex(app.move)+1)%clips.length
  app.choose(clips[n][0])
 }
 const startRecital=()=>{
  app.savedOnly=true;app.curated=true;app.cycle=true;app.repeat=false
  app.choose(savedKeys[0])
 }
 playSaved.onclick=startRecital
 const drawClips=()=>{
  const tabNames=[...new Set(clips.map(groupOf))]
  playGroup.replaceChildren(...tabNames.map(key=>{
   const el=document.createElement('button')
   el.setAttribute('aria-pressed',String(key===filter))
   el.innerText=key==='编排'?'舒展与编排':key
   el.addEventListener('click',()=>{filter=key;drawClips()})
   return el
  }))
  const inTake=filter==='抖音原片',inSaved=filter==='X 书签'
  playSaved.hidden=!inSaved
  playSaved.querySelector('span').textContent=app.savedOnly?'从头连播收藏':'连播全部收藏'
  const savedClips=savedKeys.map(k=>clips[moveIndex(k)])
  playSaved.querySelector('i').textContent=savedKeys.length+' 段　'+Math.round(savedClips.reduce((sum,r)=>sum+r[2],0))+' 秒'
  cycle.hidden=inSaved

  const take=inTake?takesUI.map((m,j)=>['source',m.name,m.seconds,'抖音原片',items[j].title+' · 原片第 '+(m.start+1)+'–'+(m.end+1)+' 帧']):inSaved?savedClips:clips.filter(c=>groupOf(c)===filter)
  get('motionItems').replaceChildren(...take.map((c,j)=>{
   const el=document.createElement('button')
   el.className='motionPick'
   const on=c[0]===app.move&&(!inTake||j===app.index)
   el.setAttribute('aria-current',String(on))
   el.dataset.move=c[0]
   const badge=c[3]==='原版'?'<em>原版</em>':''
   el.innerHTML='<i>'+String(j+1).padStart(2,'0')+'</i><span><b>'+c[1]+badge+'</b><small>'+c[4]+'</small></span><time>'+c[2].toFixed(1)+' s</time><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-linejoin="round"><path d="'+(on?'M3 9l4 4 8-9':'M5 3l9 6-9 6z')+'"/></svg>'
   if(inSaved&&warmScenes[c[0]]){
     const chip=document.createElement('img')
     chip.alt='';chip.src=warmScenes[c[0]].views[app.index].tile
     el.firstElementChild.replaceWith(chip)
     el.classList.add('hasStill')
   }
   el.onclick=()=>{
     if(inTake){app.index=j;app.cycle=false;app.repeat=true}
     if(inSaved){app.clearSaved();app.cycle=false;app.repeat=true}

     app.choose(c[0])
   }
   return el
  }))
  get('motionItems').scrollTop=0
  get('libNote').textContent=inTake?'根据原片可见位置拟合骨骼，遮挡处按相邻画面推算。点「动作对照」查看同帧原片。':filter==='X 书签'?'按收藏视频中看得清的姿势重建动作。点单段循环，或按 X 键从第一段连播。':'可切换五款造型，也可按住 A 键控制张开与收回。'
 }
 function openLibrary(){
  if(app.failed)return
  filter=groupOf(clips[moveIndex(app.move)])
  drawClips()
  library.showModal()
  const selected=library.querySelector('.motionPick[aria-current=true]')
  selected?.scrollIntoView({block:'nearest'})
 }
 get('chooseMove').onclick=openLibrary
 get('nextMove').onclick=app.stepMove
 get('leaveMotion').onclick=()=>library.close()
 library.addEventListener('click',e=>{
  if(e.target!==library)return
  const r=library.getBoundingClientRect()
  if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)library.close()
 })
 cycle.onclick=()=>{
  app.clearSaved();app.cycle=!app.cycle
  if(app.cycle)app.repeat=false
  syncChoice();updateMode()
 }
 document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.repeat||app.reference||document.querySelector('dialog[open]'))return
  if(e.key.toLowerCase()==='k')openLibrary()
  if(e.key.toLowerCase()==='x')startRecital()
  if(e.key.toLowerCase()==='v')get('openSync').click()
  if(e.key.toLowerCase()==='n')app.stepMove()
 })
 syncChoice()
