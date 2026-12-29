import {Mesh,MeshStandardMaterial,DirectionalLight,HemisphereLight,Scene,OrthographicCamera,Color} from 'three'
import {kneeClearance} from './ankle.js'
import {studio} from './renderer.js'
import {loadLast,makeFoot} from './form.js'
import {profiles,poseController} from './motion.js'
import {framing} from './camera.js'
import {editable} from './morph.js'
import {director} from './take.js'
import {playground} from './play.js'
import {guides} from './guide.js'
import {interfaceUI} from './ui.js'
import {showcase} from './showcase.js'
import {liveKeys} from './keys.js'
import {lookBook} from './collection.js'

const $=selector=>document.querySelector(selector)
const params=new URLSearchParams(location.search)
const testMode=params.has('qa')
function failure(error){
  const card=$('#load')
  card.hidden=false;card.classList.remove('leave')
  $('#loading-note').textContent='无法建立三维画面。请开启浏览器硬件加速并重新加载。'
  $('.sweep').hidden=true;$('#retry').hidden=false
  console.error('Forma',error?.stack||error?.message||error)
}
async function main(){
  $('#retry').onclick=()=>location.reload()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const canvas=$('#stage'),env=await studio(canvas)
  const last=loadLast(),feet=[0,1].map(i=>makeFoot(env,editable(last,i),i))
  const ctrl=poseController(),cam=framing(env,reduced),view=cam.view,pose=ctrl.poses
  env.guides=guides(env,feet)
  env.resolveLegs=kneeClearance(feet)
  let until=0,elapsed=0,previous=0,frozen=false,pixelRatio=1,dirty=true,lost=false
  const mobile=matchMedia('(pointer:coarse)').matches
  let quality=mobile?1:2
  try{
    const saved=localStorage.getItem('Forma.Bijou.Quality.1')
    if(!testMode&&['0','1','2'].includes(saved))quality=Number(saved)
  }catch{}
  function appQuality(n,persist=true){
    if(![0,1,2].includes(n))return
    quality=n
    const optical=env.optics
    env.settings.reflectionGain.value=n===2?1:0
    optical.occlusionGain.value=n?1:0
    optical.bloomGain.value=n?1:.74
    for(const button of document.querySelectorAll('[data-grade]'))button.setAttribute('aria-pressed',String(+button.dataset.grade===n))
    $('#grade-name').textContent=['低功耗','接触阴影','接触阴影与实时倒影'][n]
    if(persist)try{localStorage.setItem('Forma.Bijou.Quality.1',String(n))}catch{}
    size();wake()
  }
  for(const b of document.querySelectorAll('[data-grade]'))b.onclick=()=>appQuality(+b.dataset.grade)
  function wake(s=.73){
    until=Math.max(until,performance.now()+s*1000)
    dirty=true
  }
  function size(){
    const w=Math.max(innerWidth,1),h=Math.max(innerHeight,1)
    pixelRatio=Math.min([1.05,1.55,1.85][quality],(devicePixelRatio||1)*(quality===0?.857:1),
      Math.sqrt([1024000,2120000,3190000][quality]/(w*h)))
    cam.size(w,h)
    env.size(w,h,pixelRatio)
  }
  function draw(t=elapsed,dt=1/60){
    lab.before(dt,pose)
    feet.forEach((f,i)=>f.update(pose[i],t,dt,false,true))
    env.resolveLegs(pose)
    feet.forEach((f,i)=>f.dress(pose[i],t,dt))
    env.guides.update(view.span)
    lab.after(dt)
    env.frame(view,t,true)
  }
  function snapshot(fine=false){
    // Never advance simulation time between subsamples. The ankle, chain and
    // point of contact must be identical across the whole exposure.
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
    const ratio=Math.min(env.renderer.capabilities.maxTextureSize/Math.max(w,h),
      Math.sqrt((fine?8550000:5900000)/(w*h)),Math.max(pixelRatio,(fine?3840:2560)/Math.max(w,h)))
    const light=env.key.position.clone(),clock=env.settings.time.value
    const samples=fine?8:1
    if(tape.filming)throw new Error('recorder active')
    try{
      env.size(w,h,ratio)
      const out=fine?document.createElement('canvas'):canvas
      let ctx
      if(fine){
        out.width=canvas.width;out.height=canvas.height
        ctx=out.getContext('2d',{alpha:false})
        if(!ctx)throw new Error('Photo buffer unavailable')
      }
      for(let i=0;i<samples;i++){
        const a=i*2.39996322973,r=fine?Math.sqrt((i+.5)/samples):0
        const x=r*Math.cos(a),y=r*Math.sin(a)
        env.key.position.set(light.x+24*x,light.y+31*y,light.z-22*x)
        const dx=fine?((i+.5)/8-.5):0,dy=fine?((i*3%8+.5)/8-.5):0
        env.frame({...view,offset:dx/canvas.width,offsetY:dy/canvas.height},clock,true)
        if(ctx){
          ctx.globalAlpha=1/(i+1);ctx.drawImage(canvas,0,0)
        }
      }
      return new Promise((resolve,reject)=>out.toBlob(b=>b?resolve(b):reject(new Error('Canvas capture failed')),'image/png'))
    }finally{
      env.key.position.copy(light)
      env.size(w,h,pixelRatio)
      env.frame(view,clock,true)
      wake(.3)
    }
  }
  appQuality(quality,false)
  const ui=interfaceUI(env,feet,ctrl,cam,{reduced,wake,snapshot})
  const tape=director(ctrl,ui,canvas,wake)
  const lab=playground(env,feet,ctrl,cam,ui,wake)
  env.playground=lab
  const cinema=showcase(env,feet,ctrl,cam,ui,lab,tape,wake)
  const catalog=lookBook(env,ctrl,cam,ui,lab,tape,cinema,wake)
  const keys=liveKeys(ui,ctrl,tape,cinema,lab,catalog,wake)
  const cut=/^#shape-([0-9]|1[0-3])$/.exec(location.hash)
  const silkTake=location.hash==='#glide-silk'
  const preset=cut?'seated':silkTake?'glide':location.hash.slice(1)||'lotus'
  const ticks=params.get('tick')
  const review=preset==='fold'&&ticks!==null&&/^\d{1,4}$/.test(ticks)&&+ticks<=2315
  const portrait=['lotus','fold','rock','point'].includes(preset)
  const action=preset.startsWith('window-')?preset.slice(7):''
  const windowAction=action!=='custom'&&Array.from(document.querySelectorAll('[data-motion]')).some(b=>b.dataset.motion===action)
  if(preset==='window'||windowAction){
    ui.windowPortrait()
    const shape=params.get('shape'),sock=params.get('sock')
    if(/^(?:[0-9]|1[0-3])$/.test(shape)){
      ui.sculpt.pick(+shape,[0,1])
      // Shape edits are batched. Draw the requested last on the first frame.
      await new Promise(resolve=>requestAnimationFrame(resolve))
    }
    if(/^(?:[0-9]|10)$/.test(sock))ui.bare(+sock)
    const jewel=params.get('jewel')
    if(/^[0-7]$/.test(jewel))ui.jewel(+jewel)
    if(windowAction){
       if(action==='bloom')ui.selectRoom(3)
       ui.mode(action)
       if(action==='unwind')ui.setTab('motion')
       ctrl.setMode(action,0,true);ctrl.playing=!reduced
       ui.motionButtons()
    }
    // Optional close view for the suspended forefoot. Leave the regular
    // motion link and its wider two-foot framing unchanged.
    if(shape==='13'&&action==='unwind'&&params.get('view')==='toes'){
      ui.selectRoom(3);ui.setTab(null)
      const span=Math.max(136,Math.min(194,108*innerWidth/Math.max(innerHeight,1)))
      cam.restore({selection:17,zoom:1,az:0,el:0,position:[0,0,0],
          custom:{yaw:-14,elev:-3.8,dist:650,span,x:-42.8,height:213,depth:65}})
    }
    if(params.get('panel')==='look')ui.setTab('look')
    // Use the same 600 Hz clock as #fold for reproducible paused poses.
    if(/^\d{1,4}$/.test(ticks)&&+ticks<ctrl.duration*600){
      ctrl.time=+ticks/600;ctrl.playing=false
      ui.motionButtons();ui.progress()
    }
  }else if(portrait||['stride','sole','seated','bloom','glide'].includes(preset)){
    ui.selectRoom(portrait||cut||preset==='bloom'?3:1);ui.jewel(0);ui.setTab(null)
    if(portrait){ui.sculpt.pick(preset==='rock'?11:preset==='fold'?10:9,[0,1]);ui.defaults({warm:48,grain:52,glow:52});if(preset==='fold'||preset==='rock')ui.color(4)}
    if(preset==='stride'){ui.color(7);ui.defaults({power:67,warm:44,grain:54})}
    if(preset==='bloom'||preset==='glide')ui.sculpt.pick(preset==='glide'?8:5,[0,1])
    if(silkTake){ui.bare(1);ui.defaults({density:52})}
    ui.mode(preset)
    ctrl.setMode(preset,review?Number(ticks)/600:cut?1.56:0,true)
    if(review){
        // Keep the same pitch and lens distance as the Blender study.
        // Include margin around the crop for orbiting in a landscape UI.
        const span=Math.max(176,Math.min(560,347*innerWidth/Math.max(1,innerHeight)))
        cam.restore({selection:17,zoom:1,az:0,el:0,position:[0,0,0],
             custom:{yaw:0,elev:5.6,dist:593,span,x:57,height:185,depth:24}})
    }
    if(cut){ui.sculpt.pick(+cut[1],[0,1]);ui.setTab('shape')}
    if(reduced||cut||review)ctrl.playing=false
    ui.motionButtons()
  }else ctrl.setMode('still',0,true)
  ctrl.update(0);cam.layout();cam.advance(0,true)
  // Cache both fittings before the first motion. Let the driver prepare
  // the additional materials for exactly the same linear HDR target.
  feet.forEach(f=>f.prepare())
  if(env.renderer.extensions.has('KHR_parallel_shader_compile')){
    try{
      env.renderer.setRenderTarget(env.buffer)
      env.renderer.compileAsync(feet[0].root,env.camera,env.scene).catch(()=>{})
    }finally{env.renderer.setRenderTarget(null)}
  }
  draw()
  function tick(now){
    if(lost)return
    // Avoid spending GPU time on duplicate previews on high refresh displays.
    const budget=1000/(quality===0?30:60)
    if(previous&&now-previous<budget-.78){requestAnimationFrame(tick);return}
    const dt=Math.min(.067,Math.max(0,(now-(previous||now-16.66))*.001))
    previous=now
    if(!frozen&&!catalog.active&&!document.hidden&&(dirty||now<until||ctrl.moving||cinema.playing||lab.active||tape.active||keys.active)){
       const screening=cinema.active
       const motion=screening?cinema.tick(dt):ctrl.update(dt),moving=!screening&&cam.advance(dt)
       if(dirty||motion||moving||now<until||tape.active||lab.active||keys.active){
          keys.step(dt)
          if(motion)until=Math.max(until,now+1250)
          if(moving)until=Math.max(until,now+90)
          elapsed+=dt;draw(cinema.active?cinema.time:elapsed,dt)
          if(tape.active)tape.frame(dt)
          if(motion&&!screening)ui.progress()
          dirty=false
       }
    }
    requestAnimationFrame(tick)
  }
  window.addEventListener('resize',()=>{size();ui.resize();if(cinema.active)cinema.select(cinema.time);wake(.85)})
  document.addEventListener('visibilitychange',()=>{previous=0;wake()})
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;failure(new Error('WebGL context lost'))})
  canvas.addEventListener('webglcontextrestored',()=>location.reload())
  if(testMode)window.captureTest={meshTools:{Mesh,MeshStandardMaterial,DirectionalLight,HemisphereLight,Scene,OrthographicCamera,Color},draw,pose,env,view,last,feet,ctrl,profiles,cam,ui,tape,lab,cinema,catalog,keys,wake,snapshot,appQuality,freeze(v=true){frozen=v}}
  $('#load').classList.add('leave')
  if(testMode)$('#load').hidden=true
  else setTimeout(()=>$('#load').hidden=true,590)
  requestAnimationFrame(tick)
}
main().catch(failure)
