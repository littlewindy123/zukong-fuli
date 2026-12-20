from pathlib import Path
def read(p):return Path(p).read_text(encoding='utf-8-sig')
def write(p,s):Path(p).write_text(s,encoding='utf-8')
def take(p):return read('tracking/history/p1-'+p)
s=take('prelude.js').replace(' const artStills=', ' const warmScenes=/*WARM_SCENES*/{}\n const artStills=')
s=s.replace(':app.motion&&artStills[i]?',':app.motion&&!app.plain&&warmScenes[app.move]?warmScenes[app.move].views[i].tile:app.motion&&artStills[i]?')
s=s.replace(" let opening=null,openingLook=-1"," let opening=null,openingLook=-1,openingName='',openingSeconds=7.6")
s=s.replace("  const [w,h]=filmGates[app.index]", """  const plate=warmScenes[openingName]
  if(plate){
   const r=innerWidth/innerHeight,phone=r<=1.001
   const {bw,bh,sw,sh,saved}=plate
   const trim=saved?(phone?1.29:1.145):(phone?1.16:1.145)
   const dx=phone?0:saved?.051:.039,dy=phone?(saved?-.096:-.12):0
   const width=Math.max(bw,bh*r)*trim
   const w=sw/width*innerWidth,h=sh/width*innerWidth
   const left=(.5-dx)*innerWidth-.5*w,top=(.5+dy)*innerHeight-.5*h
   Object.assign(opening.style,{width:w+'px',height:h+'px',left:left+'px',top:top+'px'})
   opening.style.maskImage=h+top<innerHeight||top>0?'linear-gradient(transparent,black 6%,black 94%,transparent)':''
   return
  }
  const [w,h]=filmGates[app.index]""")
s=s.replace("opening=null;openingLook=-1","opening=null;openingLook=-1;openingName=''")
s=s.replace("  if(!opening||app.engine||app.plain)return","  if(!opening||app.engine||app.plain||opening.tagName!=='VIDEO')return")
s=s.replace("  if(app.engine||app.reference||!app.motion||!intros[app.index]||app.move!=='bloom'){","""  const campaign=warmScenes[app.move]
  if(app.engine||app.reference||!app.motion||(!campaign&&(!intros[app.index]||app.move!=='bloom'))){""")
s=s.replace('if(openingLook!==app.index||','if(openingName!==app.move||openingLook!==app.index||')
s=s.replace("   const movie=document.createElement(app.plain?'img':'video')","""   openingName=app.move;openingSeconds=campaign?.duration||7.6
   const film=campaign?(campaign.i===app.index?campaign.film:null):intros[app.index]
   const view=campaign?campaign.views[app.index]:artStills[app.index]
   const movie=document.createElement(app.plain||!film?'img':'video')""")
s=s.replace("   if(app.plain){\n    movie.alt='';movie.dataset.bare='1'\n    movie.src=artStills[app.index].bare","""   if(app.plain||!film){
    movie.alt='';movie.dataset.bare=app.plain?'1':''
    movie.src=view[app.plain?'bare':'styled']""")
s=s.replace("   if(artStills[app.index]){movie.poster=artStills[app.index].styled;", "   if(view){movie.poster=view.styled;")
s=s.replace("movie.src='data:video/mp4;base64,'+intros[app.index]","movie.src='data:video/mp4;base64,'+film")
s=s.replace("openingLook===app.index&&opening&&opening.readyState>=2","openingLook===app.index&&openingName===app.move&&opening&&opening.readyState>=2").replace("opening.currentTime%7.6","opening.currentTime%openingSeconds")
write('prelude.js',s)
s=take('bare-ui.js')
start=s.index(' const initial=ui.index')
end=s.index(' if(ui.move===\'source\'&&ui.resumeSource',start)
s=s[:start]+""" // Warm the selected body, camera and shaders first. New profiles only
 // incur their fitting cost once. Nothing detaches the active 3D scene
 // behind the viewer to pre-build a different outfit.
 const initial=ui.index
 prepareProfile(initial)
 if(renderer.compileAsync&&renderer.extensions.has('KHR_parallel_shader_compile')){
  const old=renderer.getRenderTarget()
  if(highQuality)renderer.setRenderTarget(capture)
  const compiled=renderer.compileAsync(display.children[0].children[0],cam,scene)
  renderer.setRenderTarget(old)
  await compiled
 }
 if(ui.failed)return
 await waitPaint()
 appTime=ui.previewTime()
 if(appTime>interval()-.08)appTime=0
"""+s[end:]
s=s.replace(' updatePose(1/60)\n await waitPaint()',""" updatePose(1/60)
 await waitPaint()
 const preview=ui.previewTime()
 if(!ui.reference&&preview>0&&Math.abs(preview-appTime)>.04){appTime=preview;updatePose(1/60)}
""")
s=s.replace("requestAnimationFrame(()=>setTimeout(launchWhenVisible,285))","requestAnimationFrame(()=>setTimeout(launchWhenVisible,60))")
write('bare-ui.js',s)
