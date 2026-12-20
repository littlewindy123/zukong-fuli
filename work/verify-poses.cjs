const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 let errors=[]
 try{
 const p=await browser.newPage({viewport:{width:1070,height:780},deviceScaleFactor:1})
 p.on('pageerror',e=>{console.error(e.stack.slice(0,570));errors.push(e.message)})
 p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:5864/'))errors.push(r.url().slice(0,85))})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,200));console.log(m.text().slice(0,620))}})
 const url=process.argv.includes('live')?'http://127.0.0.1:5864/forma-feet.html':require('url').pathToFileURL(require('path').resolve('test-feet.html')).href
 const direct=process.argv.includes('direct')
 const quick=process.argv.includes('quick')
 await p.goto(url+(direct?'?look=3&pose=1':'#reference'))
 p.setDefaultTimeout(6000)
 const take=async name=>{await p.waitForTimeout(210);await p.screenshot({path:'pose-'+name+'.jpg',type:'jpeg',quality:93})}
 if(!direct)await p.locator('.visit').first().click()
 await take('poster')
 await p.waitForFunction(()=>!!window.portraitUI?.engine||window.portraitUI.failed,null,{timeout:55000})
 assert(await p.evaluate(()=>portraitUI.reference&&!portraitUI.playing&&!!portraitUI.engine))
 await p.waitForTimeout(820)
 const view=p.locator('#viewport')
 const ready=()=>p.waitForFunction(()=>!!window.portraitUI.engine)
 const measure=async()=>p.evaluate(()=>{
  const r=id=>document.getElementById(id).getBoundingClientRect(),a=r('viewport'),b=r('originalPhoto')
  return [portraitUI.index,Math.round(a.width),Math.round(a.height),Math.round(a.width-b.width),Math.round(a.height-b.height),Math.round(a.y-b.y),document.body.scrollWidth-innerWidth]
 })
 const safe=async()=>{let a=await measure();console.log('Pixels',a.join(' '));assert(a[1]>112&&a[2]>143&&a.slice(3).every(n=>Math.abs(n)<2))}
 for(let i of (quick?[0,2,4]:[0,1,2,3,4])){
  await p.keyboard.press(String(i+1))
  await p.waitForTimeout(400)
  await take('initial-'+i);await safe()
  const b=await view.boundingBox()
  const x=b.x+b.width*.5,y=b.y+b.height*.5
  await p.mouse.move(x,y)
  await p.mouse.down()
  await p.mouse.move(x+b.width*.148,y+.085*b.height,{steps:6})
  await p.mouse.up()
  await p.waitForTimeout(456)
  await take('orbit-'+i)
  const orbitLabel=await p.locator('#angleName').innerText()
  console.log(i,orbitLabel)
  assert(orbitLabel.includes([2,4].includes(i)?'已隐藏倒影':'自由视角'))
  await p.mouse.wheel(0,-232)
  await p.waitForTimeout(520)
  const scale=await p.locator('#originalPhoto').evaluate(o=>o.getBoundingClientRect().width/o.parentElement.offsetWidth)
  assert(scale>1.2)
  await p.locator('#reset').click();await p.waitForTimeout(795)
  await safe()
  assert((await p.locator('#angleName').innerText()).includes('原图角度'))
  if(i===2){await p.locator('#plain').click();await take('without');await p.locator('#styled').click()}
  if(i===4){await p.locator('#closeup').click();await p.waitForTimeout(735);await take('macro');await p.locator('#reset').click()}
 }
 await p.waitForTimeout(812)
 for(let [width,height] of (quick?[[390,844]]:[[390,844],[320,650],[844,390],[1366,768],[980,900],[768,1024]])){
   await p.setViewportSize({width,height});await take('size-'+width);await safe()
   if(await p.locator('#peek').isVisible()){await p.locator('#peek').click();await take('peek-'+width);await p.locator('#peek').click()}
 }
 await p.setViewportSize({width:1280,height:828})
 await p.locator('#play').click();await p.waitForTimeout(600);await take('after')
 assert(await p.evaluate(()=>!portraitUI.reference&&portraitUI.playing))
 await p.locator('#play').click()
 await p.locator('#poseSwitch').click()
 await p.waitForTimeout(615);await safe()
 await p.locator('#openProofs').click()
 assert(await p.locator('#proofs').evaluate(el=>el.open))
 await p.locator('#proof-tabs button').nth(2).click()
 await p.locator('.visit').nth(2).click()
 await p.waitForTimeout(445);await safe()
 assert(await p.evaluate(()=>portraitUI.index===2&&portraitUI.reference&&!portraitUI.playing))
 console.log('verified',p.context().pages().length,errors)
 assert(p.context().pages().length===1&&!errors.length)
 }finally{await browser.close()}
})()
