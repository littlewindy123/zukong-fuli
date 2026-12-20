const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path')
const clips=JSON.parse(fs.readFileSync('tracking/matched.json','utf8')),live=process.argv.includes('live')
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
const link=live?'http://127.0.0.1:5864/forma-feet.html':require('url').pathToFileURL(path.resolve('test-feet.html')).href
const start=Date.now()
try{
 const p=await b.newPage({viewport:{width:1440,height:900}}),err=[]
 p.setDefaultTimeout(23000)
 p.on('pageerror',e=>{console.log(e.stack.slice(0,410));err.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log('err',m.text().slice(0,120));err.push(m.text().slice(0,120))}})
 p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:5864/'))err.push('external')})
 p.on('popup',()=>err.push('popup'))
 const wait=ms=>p.waitForTimeout(ms)
 const click=id=>p.locator('#'+id).click()
 const shot=async name=>{await wait(120);await p.screenshot({path:'tracking/check-'+name+'.jpg',quality:94})}
 const data=async()=>p.evaluate(()=>{const v=document.querySelector('#syncVideo'),r=document.querySelector('#syncRange'),c=document.querySelector('#syncLeft');return {state:v.readyState,position:+r.value,max:+r.max,paused:v.paused,mute:v.muted,duration:v.duration,clock:v.currentTime,speed:v.playbackRate,pixels:[...c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data]}})
 const ready=async t=>{await p.waitForFunction(t=>{let v=document.querySelector('#syncVideo');return v.readyState>1&&!v.seeking&&Math.abs(v.duration-t)<.011},t);await wait(55)}
 await p.goto(link+'?capture=1&frame=31')
 await ready(clips[0].seconds)
 console.log('first',(Date.now()-start)/1000,await data())
 await shot('initial')
 assert((await data()).paused)
 for(const [i,m] of clips.entries()){
   await p.locator('#syncTabs button').nth(i).click()
   await ready(m.seconds)
   await p.locator('#cueMarks button').nth(1).click();await ready(m.seconds)
   const d=await data()
   console.log(i,d.position,d.max,d.paused,d.mute,d.pixels.slice(0,3))
   assert(d.paused&&d.mute&&d.max===m.n-1&&d.pixels[3]===255)
   await p.keyboard.press('ArrowRight');await ready(m.seconds)
   assert.equal((await data()).position,d.position+1)
   await click('syncPrev');await ready(m.seconds)
   assert.equal((await data()).position,d.position)
   assert(Math.abs(d.clock*m.fps-d.position)<.5)
   if(i===2){
    await click('syncDots');await click('syncZoom');await shot('silver')
    await click('syncDots');await click('syncZoom')
   }
 }
 await click('syncSpeed');await click('syncSpeed');await click('syncLoop')
 await click('syncPlay');await wait(540)
 let m=await data()
 assert(!m.paused&&m.mute&&m.speed===.25)
 await click('syncPlay')
 for(const [width,height] of [[390,844],[320,560],[780,418],[1024,760],[844,918],[1440,900]]){
  await p.setViewportSize({width,height});await wait(125)
  if(width===390)await click('syncZoom')
  let audit=await p.evaluate(()=>{
    const panel=document.querySelector('#syncDialog')
    const all=[...panel.querySelectorAll('button,canvas,input,.syncLogo')].filter(el=>el.getBoundingClientRect().height>0)
    const bad=[]
    for(const [j,el] of all.entries()){
      const c=el.getBoundingClientRect()
      if(c.left<-.5||c.right>innerWidth+.5||c.bottom>innerHeight+.5||c.top<-.5)bad.push('clip '+(el.id||el.innerText))
      for(const alt of all.slice(j+1)){
       const r=alt.getBoundingClientRect()
       if(Math.min(c.right,r.right)-Math.max(c.left,r.left)>4&&Math.min(c.bottom,r.bottom)-Math.max(c.top,r.top)>4)bad.push('overlap '+el.id+' '+alt.id)
      }
    }
    return bad
  })
  console.log('layout',width,height,JSON.stringify(audit))
  if(width===390||width===780||width===320||audit.length)await shot(width)
  if(audit.length)err.push(...audit)
 }
 await p.locator('#syncTabs button').nth(3).click()
 await ready(clips[3].seconds);await p.locator('#cueMarks button').nth(1).click();await ready(clips[3].seconds)
 const q=await data()
 await click('syncTo3d')
 await p.waitForFunction(()=>!!window.portraitUI.engine,null,{timeout:56000})
 await wait(800)
 const liveModel=await p.evaluate(()=>[portraitUI.engine.elapsed(),portraitUI.index,portraitUI.move,portraitUI.playing,portraitUI.rate])
 console.log('to3D',q.position,liveModel)
 assert(Math.abs(q.position/30-liveModel[0])<.001&&liveModel[1]===3&&liveModel[2]==='source'&&!liveModel[3])
 await shot('to3d')
 await click('openSync');await ready(clips[3].seconds)
 assert.equal(q.position,(await data()).position)
 await p.keyboard.press('Escape')
 await click('chooseMove')
 await shot('library')
 await p.locator('.motionPick[data-move=source]').nth(0).click()
 await wait(800)
 await shot('first3d')
 await p.keyboard.press('v')
 await p.waitForFunction(()=>document.querySelector('#syncDialog').open)
 console.log('finished', (Date.now()-start)/1000,err)
 assert(!err.length)
}finally{await b.close()}
})().catch(e=>{console.log(e.stack.slice(0,640));process.exitCode=1})
