const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--use-angle=d3d11','--enable-unsafe-swiftshader','--enable-gpu']})
 try {
 const errors=[]
 const p=await browser.newPage({viewport:{width:980,height:900}})
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,600))})
 p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:5864/'))errors.push('Remote load '+r.url().slice(0,100))})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,240))})
 const url=process.argv.includes('live')?'http://127.0.0.1:5864/forma-feet.html':require('url').pathToFileURL(require('path').resolve('test-feet.html')).href
 await p.goto(url+'#reference')
 const tabs=p.locator('#proof-tabs button')
 const mode=m=>p.locator('[data-mode="'+m+'"]').click()
 async function stats(){
  await p.evaluate(()=>Promise.all([...document.querySelectorAll('.pair-img img')].map(i=>i.decode())))
  await p.waitForTimeout(80)
  return p.evaluate(()=>{
    let panel=document.querySelector('#proofs')
    const tabs=Array.from(document.querySelectorAll('#proof-tabs button')),n=tabs.findIndex(b=>b.getAttribute('aria-current')==='true')
    const piece=document.querySelectorAll('.proof-piece')[n]
    return [panel.dataset.view,n,panel.scrollWidth-panel.clientWidth,Math.round(piece.getBoundingClientRect().top-document.querySelector('.proof-top').offsetHeight),Math.round(piece.getBoundingClientRect().bottom-window.innerHeight)]
  })
 }
 const snap=async f=>{console.log(f,await stats());await p.screenshot({path:'show-'+f+'.jpg',type:'jpeg',quality:93})}
 await snap('open')
 const dots=p.locator('.see-positions').first()
 await dots.click()
 assert(await p.locator('.match-guides').first().isVisible())
 await snap('dots')
 await dots.click()
 await tabs.nth(2).click();await snap('third')
 await mode('wipe');await snap('wipe')
 const overlap=p.locator('.toggle-blend').nth(2), enlarge=p.locator('.toggle-crop').nth(2)
 await overlap.click();await snap('layer')
 assert(await p.locator('.proof-piece').nth(2).locator('.to').evaluate(el=>getComputedStyle(el).opacity==='0.5'))
 await enlarge.click();await snap('layer-closer')
 await overlap.click();await enlarge.click()
 await mode('trio');await snap('real')
 await mode('full');await tabs.nth(4).click();await snap('full')
 await p.setViewportSize({width:390,height:844})
 await mode('detail');await tabs.nth(0).click();await snap('phone')
 await tabs.nth(2).click();await mode('wipe');await snap('slider')
 await p.setViewportSize({width:1460,height:830})
 await mode('detail');await tabs.nth(1).click();await snap('wide')
 if(process.argv.includes('quick'))return
 for(let [width,height] of [[980,900],[390,844],[320,650],[1920,1080],[1366,768],[768,568],[620,825]]){
  await p.setViewportSize({width,height})
  for(let m of ['full','trio','detail','wipe']){
   await mode(m)
   for(let i=0;i<5;i++){
    await tabs.nth(i).click()
    const [actual,n,overflow,offset,diff]=await stats()
    if(n!==i||actual!==m||overflow>0||Math.abs(offset)>3)errors.push([width,height,m,i,actual,n,overflow,offset,diff])
   }
  }
  console.log(width,height,'checked')
 }
 await p.setViewportSize({width:980,height:900})
 await tabs.nth(1).click()
 const input=p.locator('.proof-piece input').nth(1)
 const box=await input.boundingBox()
 await p.mouse.move(box.x+box.width*.5,box.y+box.height*.5);await p.mouse.down();await p.mouse.move(box.x+box.width*.75,box.y+box.height*.5,{steps:10});await p.mouse.up()
 const pos=+await input.inputValue()
 console.log('drag',pos);assert(pos>72&&pos<78)
 await p.keyboard.press('Escape')
 await p.waitForTimeout(475)
 console.log('closed',await p.evaluate(()=>[document.querySelector('#proofs').open,document.title,location.hash,portraitUI.index]))
 await p.screenshot({path:'show-main.jpg',type:'jpeg',quality:90})
 await p.waitForFunction(()=>!!window.portraitUI?.engine||window.portraitUI.failed,null,{timeout:50000})
 console.log('engine',await p.evaluate(()=>[document.body.className,portraitUI.failed]))
 await p.locator('#openProofs').click();await snap('reopen')
 const index=await p.evaluate(()=>portraitUI.index)
 await p.keyboard.press('ArrowRight')
 const current=await stats()
 assert((index+1)%5===current[1]&&current[0]==='trio')
 await p.locator('#leaveProofs').click()
 await p.locator('#compare').click()
 await p.locator('#leaveCompare').click()
 await p.locator('#openProofs').click()
 console.log('errors',errors, 'pages',p.context().pages().length)
 assert(!errors.length&&p.context().pages().length===1)
 }finally{await browser.close()}
})()
