const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict'),fs=require('fs')
const url=require('node:url').pathToFileURL(path.resolve(process.argv.includes('published')?'../outputs/forma-review.html':'tracking/gallery/forma-review.html')).href
const second=process.argv.includes('second')
const fifth=process.argv.includes('fifth'),take=fifth?5:second?2:4,at=fifth?59:second?211:169,f=fifth?59:second?33:64,sec=(f-1)/(second?60:30)
const trial=process.argv.includes('published')?null:require('node:url').pathToFileURL(path.resolve('test-feet.html')).href
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-background-timer-throttling','--use-angle=d3d11','--enable-gpu','--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1220,height:842},deviceScaleFactor:1})
 const errors=[]
 p.setDefaultTimeout(18000)
 p.on('pageerror',e=>{console.log(e.message.slice(0,180));errors.push(e.message)})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external')})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
 const shot=async file=>{await p.waitForTimeout(320);await p.screenshot({path:'tracking/shoe'+take+'-'+file+'.jpg',quality:94})}
 await p.goto(url+'?clip=pair'+take+'&frame='+f,{waitUntil:'domcontentloaded'})
 const quiz=async bare=>{
    await p.waitForFunction(()=>!document.body.classList.contains('pending')&&document.querySelector('#film').readyState>=2&&!document.querySelector('#film').seeking)
    const state=await p.evaluate(()=>{const f=document.querySelector('#film');return [f.muted,f.paused,f.currentTime,document.querySelector('#open').href,f.currentSrc.split('/').pop(),document.querySelector('#clear').innerText]})
    assert(state[0]&&state[1]&&Math.abs(state[2]-sec)<.01&&state[3].includes('frame='+at)&&state[3].includes('plain=1')===bare&&state[4].startsWith('pair'+take+(bare?'-clear':'')+'.mp4'),JSON.stringify(state))
    console.log('pair'+take,state.slice(-2))
 }
 await quiz(false);await shot('room')
 for(const [width,height] of [[1220,842],[941,714],[902,614],[844,390],[765,622],[390,844],[320,568]]){
   await p.setViewportSize({width,height})
   const valid=await p.evaluate(()=>{
     const box=id=>document.querySelector(id).getBoundingClientRect()
     const a=box('#clear'),c=box('#macro')
     const separate=a.right<c.left||c.right<a.left||a.top>c.bottom||c.top>a.bottom
     return separate&&[a,c].every(r=>document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')&&r.x>0&&r.right<=innerWidth)
   })
   assert(valid,'Controls collide at '+width)
 }
 await p.setViewportSize({width:1220,height:842})
 await p.locator('#clear').click();await quiz(true);await shot('room-bare')
 const target=await p.locator('#open').getAttribute('href')
 if(trial)await p.goto(trial+'?'+target.split('?')[1],{waitUntil:'domcontentloaded'})
 else await p.locator('#open').click()
 const sync=async text=>{
   await p.waitForFunction(([label,at])=>document.querySelector('#syncKind')?.textContent===label&&document.getElementById('syncFrame')?.textContent.includes(String(at))&&document.getElementById('syncVideo')?.readyState>=2&&!document.getElementById('syncVideo').seeking,[text,at],{timeout:30000})
   await p.waitForTimeout(170)
   const [t,muted]=await p.evaluate(()=>[document.querySelector('#syncVideo').currentTime,document.querySelector('#syncVideo').muted])
   assert(Math.abs(t-sec)<.01&&muted);console.log('modal',text,t)
 }
 await sync('素足');await p.locator('#syncWedge').click();await sync('凉鞋');await shot('sync')
 await p.locator('#syncTo3d').click()
 await p.waitForFunction(()=>window.portraitUI?.engine&&portraitUI.move==='source',null,{timeout:47000});await p.waitForTimeout(670)
 const check=async bare=>{
   const x=await p.evaluate(()=>{const a=portraitUI;return [a.index,a.move,a.playing,a.plain,a.engine.elapsed(),document.querySelector('#styled').innerText]})
   console.log('3D',x);assert(x[0]===take-1&&x[1]==='source'&&!x[2]&&x[3]===bare&&Math.abs(x[4]-sec)<.001&&x[5]==='凉鞋')
 }
 await check(false);await shot('direct')
 await p.keyboard.press('m');await check(true);await shot('direct-bare')
 await p.keyboard.press('m');await check(false)
 await p.mouse.move(521,430);await p.mouse.down();await p.mouse.move(417,460,{steps:12});await p.mouse.up();await shot('orbit')
 await p.setViewportSize({width:390,height:844});await shot('mobile')
 await p.keyboard.press('v');await sync('凉鞋');await shot('mobile-pair')
 assert.equal(errors.length,0,JSON.stringify(errors))
 console.log('PASS wedge')
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,440));process.exitCode=1})
