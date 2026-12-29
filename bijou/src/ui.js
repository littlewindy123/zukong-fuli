import {save as persist} from './save.js'
import {studyView} from './studies.js'
import {profiles,moods,manual,legControls,borders} from './motion.js'
import {gestures} from './camera.js'
import {shapesUI} from './morph.js'
import {V,clamp,rad,min,max,uni} from './math.js'
const $=sel=>document.querySelector(sel),$$=sel=>Array.from(document.querySelectorAll(sel))
const names=['拇趾','二趾','三趾','四趾','小趾']
const colors=[[0x850922,0xd4b49b],[0xd88181,0xdd8b8c],[0xe9b7a3,0xe9b7a3],[0x173462,0xcedbeb],[0x3b0b21,0x45112a],[0xc78473,0xcc8773],[0xefaeaa,0xf0b1ab],[0xe57d92,0xd8d6d6]]
const controls=key=>$$('[data-'+key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())+']')
const on=(key,fn)=>controls(key).forEach(b=>b.onclick=()=>fn(b.dataset[key],b))
const mark=(key,value)=>controls(key).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[key]===String(value))))
function track(el){
 let x=+el.value,y=+el.min,z=+el.max,o=clamp(0,y,z)
 const lo=(min(x,o)-y)/(z-y)*100,hi=(max(x,o)-y)/(z-y)*100
 el.style.setProperty('--lo',lo+'%');el.style.setProperty('--hi',hi+'%')
}
function range(parent,label,id,minValue,maxValue,fn){
 const line=document.createElement('label'),input=document.createElement('input'),value=document.createElement('output')
 const b=document.createElement('span')
 b.textContent=label
 input.type='range';input.id=id;input.min=minValue;input.max=maxValue;input.value=0;input.step=1;input.setAttribute('aria-label',label)
 value.setAttribute('for',id)
 line.append(b,input,value);$(parent).append(line)
 const set=(v,custom=null)=>{input.value=v;track(input);value.textContent=custom==null?(+v>0&&minValue<0?'+'+v:String(v)):custom}
 input.oninput=()=>{set(+input.value);fn(+input.value)}
 return set
}
export function interfaceUI(env,feet,ctrl,camera,app){
 const {settings:s,renderer}=env,canvas=renderer.domElement
 const narrow=()=>camera.sheet()||innerHeight<544||innerWidth<930
 let selected=2,tab=narrow()?null:'pose',room=0,material=0,finish=6,gem=1,display=0
 let notify=0,hideTimer=0,current=-1,tuning={}
 let limb=false,stance=0,pads=false,inspection=null
 function inspectLabel(saved=null){
    inspection=saved
    const button=$('#inspect-soles')
    button.lastChild.textContent=saved?'返回原姿态':'看足底'
    button.setAttribute('aria-pressed',String(!!saved))
 }
 const labels={pose:'姿态',shape:'脚型',motion:'动作',light:'光影与质感',look:'搭配',activity:'互动'}
 const sculpt=shapesUI(feet,{range,mark,on,state:()=>selected,wake:app.wake})
 const state=ctrl.state
 function notice(msg,t=1600){
    clearTimeout(notify);$('#toast').innerText=msg
    notify=setTimeout(()=>{$('#toast').innerText=''},t)
 }
 function dismiss(){
   for(const b of $$('.select>button'))b.setAttribute('aria-expanded','false')
   for(const p of $$('.choices'))p.hidden=true
 }
 for(const btn of $$('.select>button'))btn.onclick=()=>{
   const menu=$('#'+btn.getAttribute('aria-controls')),open=menu.hidden
   dismiss();if(open){menu.hidden=false;btn.setAttribute('aria-expanded','true')}
 }
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('.select'))dismiss()})
 function touch(){
   if($('#show').hidden)return
   $('#show').classList.remove('sleeping')
   clearTimeout(hideTimer);hideTimer=setTimeout(()=>$('#show').classList.add('sleeping'),1550)
 }
 function fullView(v){
   $('#hud').hidden=v;$('#show').hidden=!v
   if(v){dismiss();touch()}
   camera.layout();app.wake(.72)
 }
 function setTab(t){
   $('#show-wardrobe').setAttribute('aria-expanded',String(t==='look'))
   tab=t;document.body.classList.toggle('open',!!tab)
   mark('panel',t);$('#tray').hidden=!t
   if(t){
      $('#panel-title').textContent=labels[t];$('#sides').hidden=!['pose','shape'].includes(t)
      $$('.panel').forEach(p=>p.hidden=p.id!==t)
      $('#tray').scrollTop=0
   }
   camera.layout();app.wake(.73)
 }
 function selectRoom(v){
   room=Number(v);s.room.value=room;mark('room',room)
   const button=$('[data-room="'+room+'"]')
   $('#scene-title').textContent=button.textContent
   $('#scene-icon').replaceChildren(button.querySelector('svg').cloneNode(true))
   env.key.color.set([0xfff3f0,0xfffbf4,0xfff3f5,0xfff3ef][room])
   env.key.position.set(...[[1066,788,270],[579,992,614],[-603,754,876],[-804,962,669]][room])
   env.key.intensity=[2.32,2.17,1.66,2.48][room]
   env.dome.intensity=[.581,1.02,.88,.923][room]
   env.rim.intensity=[.622,.49,.94,1.33][room]
   env.fill.position.set(...[[-631,366,869],[-849,551,977],[872,473,343],[924,332,856]][room])
   env.rim.position.set(...[[-786,376,-263],[-238,446,-744],[-238,446,-744],[486,397,-816]][room])
   env.scene.environmentIntensity=[.178,.224,.234,.34][room]
   env.rim.color.set([0xffddc7,0xcaddff,0xaccaff,0xe1f1ff][room])
   env.fill.intensity=[.351,.52,.668,.522][room]
   s.baseTone.value.set(room===3?0xe9c6b9:0xe6c9b8)
   if(room===1&&s.linen.value){
      env.key.position.set(-952,954,364);env.key.intensity=1.86
      env.fill.position.set(624,307,640);env.fill.intensity=.656
      env.dome.intensity=.991;env.rim.intensity=.434
      env.scene.environmentIntensity=.212
      s.baseTone.value.set(0xddbfb2)
   }
   dismiss();app.wake(.58)
 }
 function go(v){
   const n=+v
   camera.select(n);mark('cam',n);$('#view-title').textContent=$('[data-cam="'+n+'"]').textContent.trim()
   dismiss();app.wake(.95)
 }
 $('#show-wardrobe').onclick=()=>{
   setTab('look')
   $('#stockings').scrollIntoView({block:'nearest'})
 }
 function bare(v){
   material=+v;s.textile.value=material;mark('sock',material)
   $('#density-row').hidden=!material
   const name=$('#stockings [data-sock="'+material+'"]').getAttribute('aria-label')
   $('#stocking-label').textContent=material?name:''
   $('#show-wardrobe').classList.toggle('chosen',material>=4)
   $('#show-wardrobe').dataset.tip=material>=4?name+' · 全部搭配':'全部袜饰和脚链'
   if(material&&display)surface(0)
   app.wake(.25)
 }
 function surface(v){
   display=+v
   if(display&&material)bare(0)
   mark('surface',display);s.detailMode.value=display
   feet.forEach(f=>{f.obj.material.wireframe=display===2})
   app.wake(.32)
 }
 function color(v){
   finish=+v;s.artwork.value=finish
   s.colorA.value.set(colors[finish][0]);s.colorB.value.set(colors[finish][1]);mark('color',finish)
   $('#finish-label').innerText=$('[data-color="'+finish+'"]').getAttribute('aria-label')
   if(display)surface(0)
   app.wake(.23)
 }
 function jewelLabel(){
   const shoe=s.footwear.value
   $('#buckle-info').textContent=shoe===3?'鞋后珍珠饰链':shoe?'穿鞋时使用踝带':
       gem?$('[data-jewel="'+gem+'"]').getAttribute('aria-label'):''
 }
 function jewel(v){
   if(gem!==+v)for(const f of feet)f.rings.reset()
   gem=+v;s.jewel.value=gem;mark('jewel',gem);jewelLabel();app.wake(.6)
 }
 function wear(id,cameraFit=true){
    const n=+id
    if(n&&env.playground?.balls.length)env.playground.clear()
    if(n)env.playground?.touchMode(false)
    s.footwear.value=n;mark('wear',n)
    $('#fit-label').textContent=n===3?'包头 · 漆皮粗跟':n?'随脚型适配 · 细高跟':'自由姿态'
    jewelLabel()
    for(const b of controls('jewel'))b.disabled=!!n
    if(cameraFit&&![8,10,11,12,13,14,15,16,17,18,19].includes(camera.selected)&&['still','fan','wave','rise','step'].includes(ctrl.mode))go(n||ctrl.mode==='step'?9:0)
    app.wake(1.22)
 }
 function advanceTempo(v){ctrl.speed=Number(v);mark('speed',+v);app.wake()}
 function progress(){
    const p=ctrl.duration?ctrl.time%ctrl.duration:0
    const input=$('#seek')
    if(!input.matches(':active'))input.value=ctrl.duration?Math.round(1000*p/ctrl.duration):0
    track(input);$('#when').textContent=p.toFixed(1)+' s'
 }
 function motionButtons(){
   mark('motion',ctrl.mode)
   const playing=ctrl.playing,label=playing?'暂停':ctrl.mode==='still'?'播放交叠轻摆':'继续播放'
   for(const b of [$('#play'),$('#pause')]){b.classList.toggle('playing',playing);b.setAttribute('aria-label',label)}
   $('#play').dataset.tip=label+' · 空格'
   $('#seek').disabled=ctrl.mode==='still'
   $('#stop').disabled=ctrl.mode==='still'
   progress()
 }
 function mode(id,compact=false){
   if(inspection)inspectLabel()
   const prev=ctrl.mode
   ctrl.setMode(id,0,app.reduced)
   if(id==='cross'&&prev!=='cross'||id==='custom'&&ctrl.clip?.wide)go(4)
   else if(id==='pair')go(5)
   else if(id==='sole')go(10)
   else if(id==='stride')go(12)
   else if(id==='seated')go(13)
   else if(id==='bloom')go(14)
   else if(id==='glide')go(15)
   else if(studyView[id])go(studyView[id])
   else if(id==='step')go(9)
   else if((id!=='cross'&&prev==='cross')||studyView[prev]||['pair','custom','step','sole','stride','seated','bloom','glide'].includes(prev))go(s.footwear.value?9:0)
   if(compact)setTab(null)
   if(id!=='still'){current=-1;mark('preset',current)}
   motionButtons();refresh();app.wake(1.86)
 }
 function hold(){
    if(ctrl.mode!=='still'&&!ctrl.held){
       ctrl.latch();current=stance=-1;motionButtons();refresh();app.wake(.77)
    }
 }
 function play(compact){
   if(ctrl.mode==='still'){mode('cross',compact);return}
   if(ctrl.playing)hold();else ctrl.playing=true
   motionButtons();refresh();app.wake(.8)
 }
 function stop(){
   if(ctrl.mode!=='still')mode('still')
 }
 function tune(id,v){
   tuning[id]=v
   if(id==='power')camera.view.exposure=.541*Math.pow(2,(v-50)/73.)
   if(id==='blur')camera.view.blur=v*.0004
   if(id==='warm')s.flush.value=.42+v*.0122
   if(id==='vein')s.veinAmount.value=v*.0162
   if(id==='grain')s.skinGrain.value=v*.02966
   if(id==='glow')s.coat.value=.11+v*.0134
   if(id==='density')s.density.value=.01*v
   if(display&&['warm','vein','grain','glow'].includes(id))surface(0)
   app.wake(.18)
 }
 const tuningRows=[['亮度','power',50],['景深','blur',60],['肤色红润','warm',50],['脉络','vein',20],['皮肤纹理','grain',60],['柔光','glow',48]].map(([label,id,value])=>{
    const set=range('#tuning',label,id,0,100,v=>tune(id,v))
    return (settings)=>{const v=settings?.[id]??value;set(v);tune(id,v)}
 })
 const density=range('#density-row','厚度','density',0,100,v=>tune('density',v))
 function defaults(settings=null){
    surface(0);tuningRows.forEach(f=>f(settings))
    const v=settings?.density??56
    density(v);tune('density',v)
 }
 const setControl=(k,v)=>{
    hold()
    const state=ctrl.edits
    for(let j=0;j<2;j++)if(j===selected||selected===2){
       if(k<5)state[j].digits[k]=v
       else if(k<7)state[j][k===5?'fan':'heel']=v
       else if(k>=13){
          state[j][borders[k-13]]=v
          if(k===15)state[j].digits=[-28,-80,-78,-76,-72].map(x=>Math.round(x*v/100))
       }
       else {state[j][legControls[k-7]]=v;stance=-1;mark('leg',-1)}
    }
    current=-1;mark('preset',-1)
    ctrl.mark();if(ctrl.held||k===15)refresh();app.wake(.77)
 }
 const entries=names.map((name,i)=>range('#digits',name,'toe-'+i,-80,80,v=>setControl(i,v)))
 entries.push(range('#pivot','张合','fan',-19,100,v=>setControl(5,v)),range('#pivot','提踵','heel',0,25,v=>setControl(6,v)))
 const legRows=[['抬高',0,122],['勾绷',-28,20],['内外翻',-12,14],['外旋',0,22],['前后',-67,62],['外移',0,75]]
 legRows.forEach(([label,a,b],i)=>entries.push(range('#ankle-ranges',label,'ankle-'+legControls[i],a,b,v=>setControl(7+i,v))))
 borders.forEach((key,i)=>entries.push(range('#pivot',['拇趾展','小趾展','握趾'][i],key,0,100,v=>setControl(13+i,v))))
 const anchors=[[0,0,0,0,0,0],[56,-5,4,3,18,2],[20,-27,1,4,33,3],[69,16,5,9,-14,1]]
 function joint(num,snap=true){
   limb=+num===1;pads=+num===2;mark('joint',+num)
   $('#leg-panel').hidden=!limb;$('#toe-panel').hidden=limb||pads;$('#keys-panel').hidden=!pads
   if(snap){
      if(limb&&![7,10,11].includes(camera.selected)&&ctrl.mode==='still')go(8)
      else if(!limb&&camera.selected===8&&state.every(q=>!(q.lift>40)))go(0)
   }
   app.wake()
 }
 function overlay(enabled){
    env.guides.root.visible=enabled
    for(const b of [$('#atlas'),$('#anatomy-overlay')])b.setAttribute('aria-pressed',String(enabled))
    $('#anatomy-overlay').lastChild.textContent=enabled?'隐藏骨架':'显示骨架'
    app.wake()
 }
 function moveLeg(id,value){
    hold();selected=id;current=stance=-1
    Object.assign(ctrl.edits[id],value)
    ctrl.mark();refresh();app.wake(1.15)
 }
 $('#atlas').onclick=$('#anatomy-overlay').onclick=()=>overlay(!env.guides.root.visible)
 on('joint',n=>joint(n))
 on('leg',n=>{
   stop();stance=+n;current=-1
   for(let j=0;j<2;j++)if(j===selected||selected===2){
      legControls.forEach((key,k)=>state[j][key]=anchors[stance][k])
      state[j].heel=0
   }
   if(ctrl.mode==='still'&&!ctrl.moving)ctrl.setMode('still',0,app.reduced)
   ctrl.mark();refresh();app.wake(1.21)
 })
 function refresh(){
   const data=ctrl.edits.map(q=>[...q.digits,q.fan,q.heel,...legControls.map(k=>q[k]||0),...borders.map(k=>q[k]||0)])
   entries.forEach((set,j)=>{
      const v=data[selected===2?1:selected][j]
      const diff=selected===2&&data[0][j]!==data[1][j]
      set(diff?Math.round((data[0][j]+data[1][j])*.5):v,diff?'不同':null)
   })
   mark('side',selected);mark('preset',current);mark('leg',stance)
   sculpt.refresh()
 }
 const flex=(id,k,value)=>{
   hold()
   selected=id;current=-1
   if(k===5)ctrl.edits[id].fan=value
   else if(borders.includes(k))ctrl.edits[id][k]=value
   else ctrl.edits[id].digits[k]=value
   refresh();ctrl.mark();app.wake(.56)
 }
 function preset(v){
   const base=ctrl.mode==='still';hold();current=Number(v)
   const state=ctrl.edits
   for(let j=0;j<2;j++)if(selected===2||j===selected)Object.assign(state[j],manual(),structuredClone(moods[current]))
   if(base)ctrl.setMode('still',0,app.reduced)
   ctrl.mark();refresh();app.wake(1.22)
 }
 // These offsets are part of the stance, not the toe articulation.
 function setWindow(value){
   s.linen.value=value?1:0
   ctrl.placement=value?[{x:-45.07,z:48.73,yaw:4.76,shin:2.2,sway:-2.1},
                         {x:49.58,z:51.14,yaw:-6.87,shin:6.15,sway:-5.73}]:null
 }
 function windowPortrait(){
    env.playground?.clear()
    state[0]=manual();state[1]=manual();selected=2;current=0;stance=0
    joint(0,false);overlay(false);wear(0,false);jewel(0);bare(0);color(6)
    setWindow(true);selectRoom(1);setTab(null);advanceTempo(1)
    sculpt.pick(12,[0,1]);defaults({warm:37,grain:65,glow:36,power:55})
    mode('still');ctrl.setMode('still',0,true);go(0)
    camera.restore({selection:0,zoom:1,az:0,el:0,position:[0,0,0],
      custom:{yaw:.48,elev:41.25,dist:1176,span:455.6,x:-1.1,height:53.5,depth:-8.4,window:true}})
    ctrl.update(0);camera.layout();camera.advance(0,true)
    refresh();motionButtons();app.wake(.87)
 }
 $('#window-portrait').onclick=windowPortrait
 function reset(){
    setWindow(false)
    env.playground?.clear()
    state[0]=manual();state[1]=manual();selected=2;current=0;stance=0;joint(0,false);overlay(false)
    mode('still');go(0);selectRoom(0);defaults();color(6);bare(0);jewel(1);advanceTempo(1)
    wear(0,false);sculpt.reset();refresh();dismiss();app.wake(1.7)
 }
 function choose(n){selected=+n;current=stance=-1;refresh()}
 function capture(){
   return {window:s.linen.value===1,state:structuredClone(ctrl.state),hold:ctrl.archive(),mode:ctrl.mode,time:ctrl.time,playing:ctrl.playing,speed:ctrl.speed,
      tuning:{...tuning},selected,current,stance,limb,pads,tab,hidden:$('#hud').hidden,guide:env.guides.root.visible,
      room,material,finish,gem,display,shoe:s.footwear.value,shapes:sculpt.data(),cam:camera.capture(),
      touch:$('#touch-mode').getAttribute('aria-pressed')==='true'}
 }
 function recall(data,layout=true){
    if(inspection)inspectLabel()
    env.playground?.clear()
    const {mode,time,playing,speed,cam}=data
    for(let j=0;j<2;j++)state[j]=structuredClone(data.state[j])
    selected=data.selected;current=data.current;stance=data.stance
    sculpt.load(data.shapes);advanceTempo(speed);joint(data.pads?2:+data.limb,false)
    setWindow(data.window===true);selectRoom(data.room);defaults(data.tuning);color(data.finish);jewel(data.gem)
    bare(data.material);wear(data.shoe,false);surface(data.display)
    overlay(data.guide);if(data.touch)env.playground?.touchMode(true)
    ctrl.setMode(mode==='custom'&&!ctrl.clip?'still':mode,time,true)
    ctrl.playing=playing&&ctrl.mode!=='still'
    if(data.hold)ctrl.latch(data.hold)
    ctrl.update(0)
    go(cam.selection);camera.restore(cam)
    if(layout){setTab(data.tab);fullView(data.hidden)}
    camera.layout();camera.advance(0,true);refresh();motionButtons()
    feet.forEach(f=>f.rings.reset());app.wake(1.33)
 }
 on('side',choose);on('panel',t=>setTab(t===tab?null:t));on('motion',id=>mode(id))
 $('#inspect-soles').onclick=()=>{
    if(inspection){
       // Keep the shape edits, return to the previous outfit, pose and camera.
       recall({...inspection,shapes:sculpt.data(),selected})
       return
    }
    const previous=capture()
    if(s.footwear.value||s.textile.value){wear(0,false);bare(0)}
    mode('seated');ctrl.time=1.56;ctrl.playing=false;motionButtons()
    inspectLabel(previous)
 }
  on('room',selectRoom);on('cam',go);on('preset',preset);on('color',color)
 on('surface',surface);on('jewel',jewel);on('sock',bare);on('speed',advanceTempo)
 on('wear',id=>wear(id))
 $('#seek').oninput=e=>{
    ctrl.playing=false;ctrl.time=+e.currentTarget.value/1000*ctrl.duration
    ctrl.update(0);hold();motionButtons();app.wake(.45)
 }
 $('#play').onclick=()=>play(true);$('#pause').onclick=()=>play(false)
 $('#stop').onclick=()=>mode('still')
 $('#close').onclick=()=>setTab(null)
 $('#natural').onclick=()=>{defaults();notice('已恢复默认光影')}
 $('#reset').onclick=()=>{reset();notice('已恢复初始造型')}
 $('#hide').onclick=()=>fullView(true);$('#show').onclick=()=>fullView(false)
 const expand=async()=>{
   try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen()
       else await document.exitFullscreen()}
   catch{fullView(true);notice('按 H 恢复界面')}
 }
 $('#expand').onclick=expand
 if(!document.fullscreenEnabled)$('#expand').hidden=true
 const save=async(fine=false)=>{
    const btn=$('#shot');if(btn.disabled)return
    btn.disabled=true
    try{
       if(fine)notice('正在合成高精度照片…',4200)
       const blob=await app.snapshot(fine)
       notice(await persist(blob,'Forma-'+Date.now()+'.png'),3200)
    }catch(err){console.warn(err);notice(err.message==='recorder active'?'请先停止录像再拍照':'当前环境无法导出照片')}
    finally{btn.disabled=false}
 }
 $('#shot').onclick=e=>save(e.shiftKey)
 // A pointer click leaves focus on a button in Chromium. Release it
 // before Space can activate that button again. Tab navigation is unchanged.
 document.addEventListener('click',e=>{
    const button=e.target.closest('button')
    if(e.detail>0&&button&&button===document.activeElement)button.blur()
 })
 document.addEventListener('keydown',e=>{
   if(e.altKey||e.metaKey||e.ctrlKey)return
   if(e.code==='Escape'){
      if($('#hud').hidden)fullView(false)
      else if($('.choices:not([hidden])'))dismiss()
      else setTab(null)
   }
   if(e.code==='Space'&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return
   if(e.repeat)return
   const key=e.key.toLowerCase()
   if(e.code==='Space'){e.preventDefault();play(!(pads&&tab==='pose'))}
   if(key==='h')fullView(!$('#hud').hidden)
   if(key==='g')overlay(!env.guides.root.visible)
   if(key==='r')reset()
   if(key==='f')expand()
   if(key==='p')save(e.shiftKey)
   if(/^[1-6]$/.test(key))go(+key-1)
 })
 window.addEventListener('blur',dismiss)
 gestures(canvas,env,feet,ctrl,camera,{wake:app.wake,dismiss,touch,flex,hold,goto:go,limbMode:()=>limb&&tab==='pose'&&(ctrl.mode==='still'||ctrl.held),moveLeg})
 const ro=new ResizeObserver(()=>{camera.layout();app.wake(.75)})
 ro.observe($('#tray'))
 reset();setTab(tab)
 return {go,mode,progress,setTab,fullView,selectRoom,bare,preset,reset,surface,jewel,color,notice,refresh,motionButtons,sculpt,selectSide:choose,joint,overlay,moveLeg,wear,
    capture,recall,defaults,windowPortrait,advanceTempo,hold,resize(){dismiss();camera.layout()},get tab(){return tab},get side(){return selected},get pads(){return pads}}
}
