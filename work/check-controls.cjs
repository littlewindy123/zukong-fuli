const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict')
const url=process.argv.includes('live')?'http://127.0.0.1:5864/forma-feet.html':require('url').pathToFileURL(path.resolve('test-feet.html')).href
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader']})
 const errors=[]
 try{
  const p=await b.newPage({viewport:{width:995,height:786}})
  p.on('pageerror',e=>errors.push(e.stack.slice(0,210)))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,100))})
  await p.goto(url+'?motion=1&still=1')
  await p.waitForFunction(()=>!!window.portraitUI?.engine,null,{timeout:48000})
  await p.waitForTimeout(980)
  const click=async id=>p.locator('#'+id).click({timeout:4000})
  const take=async k=>p.screenshot({path:'layout-'+k+'.jpg',quality:92,type:'jpeg'})
  for(let reference of [false,true]){
   if(reference)await click('poseSwitch')
   for(let [w,h] of [[1920,1080],[1280,720],[996,934],[946,906],[936,856],[840,840],[780,910],[768,650],[696,650],[681,489],[640,400],[530,365],[1040,470],[844,390],[428,930],[390,844],[375,812],[360,720],[320,650],[320,560],[430,790],[540,669]]){
    await p.setViewportSize({width:w,height:h});await p.waitForTimeout(170)
    const issues=await p.evaluate(()=>{
      const boxes=[...document.querySelectorAll('header .brand, header button, #gallery > #player button, #gallery > #camera button,#unfurl, #caption, #peek, #volumes button')].map(b=>[b.id||b.className,b.getBoundingClientRect()]).filter(a=>a[1].width>2)
      const bad=new Set()
      for(const [i,[a,p]] of boxes.entries()){
       if(p.x<-.2||p.y<-.2||p.right>innerWidth+.2||p.bottom>innerHeight+.2)bad.add('out '+a)
       for(const [b,q] of boxes.slice(i+1)){
        if(Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top)>2&&Math.min(p.right,q.right)-Math.max(p.left,q.left)>2)bad.add(a+' / '+b)
       }
      }
      return [...bad]
    })
    if(issues.length)console.log(reference?'pair':'solo',w,h,issues.join(', '))
    if(issues.length||w===320||w===936||w===696||w===640||w===530)await take((reference?'pair':'solo')+w+'x'+h)
   }
  }
  await p.setViewportSize({width:984,height:900});await p.waitForTimeout(220)
  await click('poseSwitch');await click('play');await click('reset')
  const early=await p.locator('#viewport').evaluate(c=>c.toDataURL('image/jpeg',.8).slice(-100000))
  await p.keyboard.down('a');await p.waitForTimeout(1440);await p.keyboard.up('a');await p.waitForTimeout(552)
  assert.equal(await p.locator('#unfurl').getAttribute('data-mode'),'return')
  await p.keyboard.down('a');await p.waitForTimeout(55)
  assert.equal(await p.locator('#unfurl').getAttribute('data-mode'),'down')
  await p.waitForTimeout(1220);await p.keyboard.up('a')
  await p.waitForTimeout(2070)
  assert.equal(await p.locator('#unfurl').getAttribute('data-mode'),'idle')
  const end=await p.locator('#viewport').evaluate(c=>c.toDataURL('image/jpeg',.8).slice(-100000))
  console.log('Key reversal and full release',end===early,'errors',errors)
  assert.equal(errors.length,0)
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,640));process.exitCode=1})
