from pathlib import Path
def read(p):return Path(p).read_text(encoding='utf-8-sig')
def write(p,s):Path(p).write_text(s,encoding='utf-8')
for p in ('bare-ui.js','dermis-portraits.js','motion-saved.js','prelude.js','motion-library.js','free-pads.js','feet.py','library-controls.js','library.css','curator.js'):
 if not Path('tracking/history/p2-'+p).exists():write('tracking/history/p2-'+p,read(p))
def take(p):return read('tracking/history/p2-'+p)
s=take('bare-ui.js')
s=s.replace(""" // Warm the selected body, camera and shaders first. New profiles only
 // incur their fitting cost once. Nothing detaches the active 3D scene
 // behind the viewer to pre-build a different outfit.""",""" // Fit the rest of the cast while ANGLE compiles the skin. The intro
 // remains on the compositor so these jobs never block a live transition.""")
s=s.replace("""  renderer.setRenderTarget(old)
  await compiled""","""  renderer.setRenderTarget(old)
  const waiting=[...new Set([ui.index,2,1,0,3,4])]
  for(const k of waiting){
   if(ui.failed)return
   if(k===initial)continue
   await waitPaint()
   prepareProfile(k)
   useFreePads(rig,k,true);useFreePads(rig,k,false)
  }
  prepareProfile(ui.index)
  await compiled""")
s=s.replace('  const compiled=renderer.compileAsync(display.children[0].children[0],cam,scene)', '  const compiled=renderer.compileAsync(display,cam,scene)')
write('bare-ui.js',s)
s=take('dermis-portraits.js').replace(' const pixels=await Promise.all(',''' const asBytes=encoded=>{
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(encoded)
  const text=atob(encoded),a=new Uint8Array(text.length)
  for(let k=0;k<a.length;k++)a[k]=text.charCodeAt(k)
  return a
 }
 const pixels=await Promise.all(''').replace('Uint8Array.from(atob(encoded),v=>v.charCodeAt(0))','asBytes(encoded)')
write('dermis-portraits.js',s)
s=take('motion-saved.js')
s=s.replace('const width=Math.max(bw,bh*a)*scale*','const frame=live&&phone?Math.max(bw*1.067,bh*a*1.315):Math.max(bw,bh*a)*scale\n const width=frame*')
s=s.replace('const dx=px+(live&&!phone?.051:0),dy=py-(live&&phone?.096:0)',"""const topMargin=cfg.id==='sweep'?25:cfg.id==='answer'?72:76
 const offset=live&&phone?Math.min(-.072,(cy+topMargin)*a/frame-.5):0
 const dx=px+(live&&!phone?.051:0),dy=py+offset""")
write('motion-saved.js',s)
s=take('prelude.js')
s=s.replace('   const dx=phone?0:saved?.051:.039,dy=phone?(saved?-.096:-.12):0\n   const width=Math.max(bw,bh*r)*trim',"""   const width=saved&&phone?Math.max(bw*1.067,bh*r*1.315):Math.max(bw,bh*r)*trim
   const cut=openingName==='sweep'?294:openingName==='answer'?340:342
   const dx=phone?0:saved?.051:.039,dy=phone?(saved?Math.min(-.072,cut*r/width-.5):-.12):0""")
write('prelude.js',s)
