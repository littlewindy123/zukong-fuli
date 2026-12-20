const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--mute-audio','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 const errors=[], start=Date.now()
 try{
  const p=await browser.newPage({viewport:{width:1350,height:856}})
  p.on('pageerror',e=>{errors.push(e.message); console.log('error',e.message.slice(0,420))})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,110))})
  p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().includes('127.0.0.1:5864'))errors.push('Network '+r.url().slice(0,88))})
  p.on('popup',()=>errors.push('Unexpected tab'))
  await p.goto('http://127.0.0.1:5864/forma-feet.html')
  await p.waitForSelector('body.ready',{timeout:60000})
  const ready=Date.now()
  console.log('Startup',ready-start,await p.title())
  await p.waitForFunction(()=>!document.querySelector('#motionIntro'),null,{timeout:7000})
  await p.keyboard.press('1')
  await p.keyboard.press('r')
  assert.equal(0,await p.locator('video,audio,iframe').count())
  const steps=await p.evaluate(async()=>{
   const index=document.querySelector('#order'),titles=[index.textContent]
   const begin=performance.now(),times=[],delta=[],a=document.querySelector('#sweep')
   let s=begin,last=a.style.strokeDashoffset
   return new Promise(done=>{
    function sample(time){
     const val=a.style.strokeDashoffset,kind=index.textContent
     if(val!==last){delta.push(time-s);last=val;s=time}
     if(titles.at(-1)!==kind){titles.push(kind);times.push(Math.round((time-begin)/100))}
     if(titles.length>=6||time-begin>56800){
      delta.sort((x,y)=>x-y)
      done({titles,times,frames:delta.length,p50:Math.round(delta[delta.length>>1]),p99:Math.round(delta[Math.floor(delta.length*.99)])})
     }else requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
   })
  })
  console.log('Cycle',steps)
  assert.deepEqual(steps.titles,['01','02','03','04','05','01'])
  await p.waitForTimeout(1780)
  await p.screenshot({path:'../outputs/forma-feet.png'})
  await p.keyboard.press('Space')
  await p.waitForTimeout(340)
  assert(await p.locator('body.stopped').count())
  const original=await p.locator('#sweep').getAttribute('style')
  await p.waitForTimeout(320)
  assert.equal(original,await p.locator('#sweep').getAttribute('style'))
  await p.keyboard.press('5');await p.waitForTimeout(580)
  assert.equal(await p.locator('#name').textContent(),'海蓝')
  await p.keyboard.press('m')
  assert.equal(await p.locator('#plain').getAttribute('aria-pressed'),'true')
  await p.keyboard.press('c');await p.waitForTimeout(770)
  assert.equal(await p.locator('#closeup').getAttribute('aria-pressed'),'true')
  await p.keyboard.press('r');await p.waitForTimeout(770)
  await p.keyboard.press('h')
  assert.equal(await p.locator('body.clean').count(),1)
  await p.keyboard.press('h')
  await p.locator('#info').click()
  const refs=await p.locator('#sources a').evaluateAll(l=>l.map(a=>a.href))
  assert.equal(refs.length,5)
  assert(refs.every(x=>x.startsWith('https://www.douyin.com/video/')))
  await p.keyboard.press('Escape')
  console.log('Cycles, keyboard and sources checked. Errors',errors)
  assert.equal(errors.length,0)
  fs.writeFileSync('end-to-end.json',JSON.stringify({steps,refs,errors}))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
