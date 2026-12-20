from pathlib import Path as P
def s(x):return P(x).read_text(encoding='utf-8-sig')
def w(x,t):P(x).write_text(t,encoding="utf8")
j=s('shop.js').replace('function render(low=false){','''let motionFrame=0
function drawMotion(){
 if(!motionFrame)motionFrame=requestAnimationFrame(()=>{motionFrame=0;render(true)})
}
function render(low=false){
 if(!low){
  clearTimeout(settle);cancelAnimationFrame(motionFrame);motionFrame=0
 }''').replace(' render(true);settleSoon()',' drawMotion();settleSoon()').replace(' render(true)\n}\ncanvas.onpointerup',' drawMotion()\n}\ncanvas.onpointerup').replace('new ResizeObserver(()=>{if(!editor.hidden&&pose){render(true);settleSoon()}}).observe(stage)','''new ResizeObserver(()=>{
 if(editor.hidden||!pose||!stage.clientHeight||!stage.clientWidth)return
 const expected=Math.floor(stage.clientWidth*renderer.getPixelRatio())
 if(canvas.width!==expected||canvas.height!==Math.floor(stage.clientHeight*renderer.getPixelRatio())){drawMotion();settleSoon()}
}).observe(stage)''').replace('commit();stop();render()\n const output','commit();stop();if(renderer.getPixelRatio()<1)render()\n const output').replace("if(renderer.getPixelRatio()<1)render()", "render()")
j=j.replace('const density=low?Math.min(.67,810/Math.max(W,H)):Math.min(1.55,1970/Math.max(W,H))', 'const density=low?Math.min(.76,720/Math.max(W,H)):Math.min(W<680?2:1.4,1810/Math.max(W,H))')
j=j.replace("if(low){renderer.render(scene, cam)}else{studioFrame()}","if(low||!highQuality){renderer.render(scene, cam)}else{studioFrame()}")
w("softstudio.js",s('softstudio.js').replace("const capture=new T.WebGLRenderTarget", """const highQuality=renderer.extensions.has('EXT_color_buffer_float')
const gpu=renderer.getContext()
const support=gpu.getInternalformatParameter(gpu.RENDERBUFFER,gpu.RGBA16F,gpu.SAMPLES)
const sampleCount=support?.length?Math.min(4,support[0]):0
const capture=new T.WebGLRenderTarget""").replace('samples:4,depthTexture','samples:sampleCount,depthTexture'))
w('shop.js',j)
