from pathlib import Path
def read(p):return Path(p).read_text(encoding='utf-8-sig')
def write(p,s):Path(p).write_text(s,encoding='utf-8')
def take(p):return read('tracking/history/p1-'+p)

s=take('library.in').replace('<div id="motionItems"></div>','''<button id="bookRecital" hidden><svg viewBox="0 0 26 26" stroke="currentColor" fill="none" stroke-width="1.5" stroke-linejoin="round"><circle cx="13" cy="13" r="10.8"/><path d="M11 8.6 17.6 13 11 17.4z" fill="currentColor" stroke-width=".9"/></svg>
<span>连播收藏</span><i></i></button>
 <div id="motionItems"></div>''')
write('library.in',s)
s=take('library-controls.js')
s=s.replace(" app.move=clips[moveIndex(Q.get('move'))][0]\n app.cycle=Q.get('cycle')==='1'", """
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
""")
s=s.replace("  root.dataset.motion=app.move", """  const labelText=get('chooseMove').querySelector('span')
  const chapter=savedKeys.indexOf(app.move)+1
  labelText.textContent=app.savedOnly&&chapter?'收藏 '+chapter+'/'+savedKeys.length:active[3]==='X 书签'?'收藏':'动作'
  root.dataset.motion=app.move""")
s=s.replace("  app.resumeSource=null","""  if(app.savedOnly&&!savedKeys.includes(entry[0])){app.clearSaved();app.cycle=false}
  if(app.savedOnly&&app.curated&&warmScenes[entry[0]])app.index=warmScenes[entry[0]].i
  app.resumeSource=null""")
s=s.replace("  const n=(moveIndex(app.move)+1)%clips.length","""  if(app.savedOnly){
   const n=(savedKeys.indexOf(app.move)+1)%savedKeys.length
   return app.choose(savedKeys[n])
  }
  const n=(moveIndex(app.move)+1)%clips.length""")
s=s.replace(' const drawClips=()=>{',""" const startRecital=()=>{
  app.savedOnly=true;app.curated=true;app.cycle=true;app.repeat=false
  app.choose(savedKeys[0])
 }
 playSaved.onclick=startRecital
 const drawClips=()=>{""")
s=s.replace("  const inTake=filter==='抖音原片'","""  const inTake=filter==='抖音原片',inSaved=filter==='X 书签'
  playSaved.hidden=!inSaved
  playSaved.querySelector('span').textContent=app.savedOnly?'从头连播收藏':'连播全部收藏'
  const savedClips=savedKeys.map(k=>clips[moveIndex(k)])
  playSaved.querySelector('i').textContent=savedKeys.length+' 段　'+Math.round(savedClips.reduce((sum,r)=>sum+r[2],0))+' 秒'
  cycle.hidden=inSaved
""")
s=s.replace(']):clips.filter(c=>groupOf(c)===filter)',']):inSaved?savedClips:clips.filter(c=>groupOf(c)===filter)')
s=s.replace("   el.onclick=()=>{","""   if(inSaved&&warmScenes[c[0]]){
     const chip=document.createElement('img')
     chip.alt='';chip.src=warmScenes[c[0]].views[app.index].tile
     el.firstElementChild.replaceWith(chip)
     el.classList.add('hasStill')
   }
   el.onclick=()=>{""")
s=s.replace("     if(inTake){app.index=j;app.cycle=false;app.repeat=true}","""     if(inTake){app.index=j;app.cycle=false;app.repeat=true}
     if(inSaved){app.clearSaved();app.cycle=false;app.repeat=true}
""")
s=s.replace("  app.cycle=!app.cycle","  app.clearSaved();app.cycle=!app.cycle")
s=s.replace("  if(e.key.toLowerCase()==='k')openLibrary()","  if(e.key.toLowerCase()==='k')openLibrary()\n  if(e.key.toLowerCase()==='x')startRecital()")
s=s.replace("根据收藏画面的关键姿态编排。仅复现足部动作，使用本地三维模型。","按收藏视频中看得清的姿势重建动作。点单段循环，或按 X 键从第一段连播。")
write('library-controls.js',s)
s=take('library.css')+"""
#bookRecital[hidden],#moveCycle[hidden]{display:none}
#bookRecital{color:#fffcf7;padding:0 14px 0 12px;height:44px;min-height:44px;font-size:14px;letter-spacing:1px;justify-content:flex-start;gap:9px;background:#74483e;border-radius:13px;margin-bottom:10px}
#motionLibrary #bookRecital:hover{background:#63392f}
#bookRecital svg{width:21px}
#bookRecital i{margin-left:auto;font:12px/1.2 var(--serif);opacity:.84}
.motionPick.hasStill{grid-template-columns:44px 1fr auto 19px;padding:6px 8px;gap:9px;height:63px}
.motionPick img{width:43px;height:47px;object-fit:cover;border-radius:7px}
.motionPick.hasStill small{line-height:1.4;letter-spacing:.1px}
.bookmarked #chooseMove span{font-variant-numeric:tabular-nums;letter-spacing:.5px}
@media(max-width:520px),(max-height:610px){
 .motionPick.hasStill{grid-template-columns:38px 1fr auto 17px;gap:8px;height:57px}
 .motionPick img{width:36px;height:40px;border-radius:6px}
 #bookRecital{min-height:37px;height:37px;border-radius:10px;font-size:13px}
}
@media(max-width:370px){
 .motionPick.hasStill{height:61px;grid-template-columns:34px 1fr auto;gap:8px;padding:5px 4px}
 .motionPick.hasStill svg{display:none}
 .motionPick.hasStill small{font-size:10px}
 .motionPick.hasStill b{font-size:14px}
 .bookmarked #chooseMove span{display:none}
}
@media(max-height:440px){
 #bookRecital{min-height:33px;height:33px;margin-bottom:4px}
}
"""
write('library.css',s)
s=take('curator.js').replace("  app.index=n","  if(manual)app.curated=false\n  app.index=n")
s=s.replace("app.hold=()=>{if(!app.reference)app.repeat=true;", "app.hold=()=>{if(!app.reference&&!app.cycle)app.repeat=true;")
s=s.replace("get('loop').onclick=()=>{app.cycle=false;", "get('loop').onclick=()=>{app.clearSaved();app.cycle=false;")
s=s.replace("   const canWatch=!!opening&&!app.plain","   const canWatch=opening?.tagName==='VIDEO'")
s=s.replace("  get('poster').src=s[which]","  const scene=app.motion&&warmScenes[app.move]\n  get('poster').style.visibility=scene?'hidden':''\n  get('poster').src=scene?scene.views[app.index][app.plain?'bare':'styled']:s[which]").replace("'+s[which]+'","'+get('poster').src+'")
s=s.replace("   get('poster').src=frame.right","   get('poster').style.visibility=''\n   get('poster').src=frame.right")
s=s.replace("  get('description').textContent=(app.plain?shapes:texts)[app.index]", "  get('description').textContent=app.motion&&app.move!=='bloom'&&savedKeys.includes(app.move)?clips[moveIndex(app.move)][4]:(app.plain?shapes:texts)[app.index]")
write('curator.js',s)
s=take('feet.py').replace("read('prelude.js').replace('/*INTRO_DATA*/[]',", "read('prelude.js').replace('/*WARM_SCENES*/{}',read('tracking/first-frames.json') if Path('tracking/first-frames.json').exists() else '{}').replace('/*INTRO_DATA*/[]',")
write("feet.py",s)
