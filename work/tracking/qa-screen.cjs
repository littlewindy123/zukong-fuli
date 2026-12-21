const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict'),fs=require('fs')
const published=process.argv.includes('published'),live=process.argv.includes('live'),start=Date.now(),proof=process.argv.includes('looks'),bulk=process.argv.includes('entries')
const url=live?'http://127.0.0.1:5864/forma-review.html':require('node:url').pathToFileURL(path.resolve(published?'../outputs/forma-review.html':'tracking/gallery/forma-review.html')).href
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-background-timer-throttling']})
 const errors=[]
 try{
 const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
 p.setDefaultTimeout(5500)
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,380))})
 p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:5864'))errors.push('external')})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,185));console.log(m.text().slice(0,185))}})
 const shot=async(name)=>{await p.waitForTimeout(255);await p.screenshot({path:'tracking/room-'+name+'.jpg',quality:94})}
 const state=()=>p.evaluate(()=>{
  const el=document.querySelector('#film')
  return [document.title.split(' ·')[0],el?.currentTime,el?.paused,el?.muted,el?.readyState,el?.duration,document.getElementById('number')?.textContent,document.getElementById('open')?.getAttribute('href').split('?')[1],document.querySelector('#queue [aria-current=true] strong')?.textContent,el?.playbackRate,el?.loop]
 })
 const ready=async()=>p.waitForFunction(()=>{let v=document.querySelector('#film');return !document.body.classList.contains('pending')&&v?.readyState>=2&&!v.seeking})
 const click=s=>p.locator('#'+s).click()
 const key=s=>p.keyboard.press(s)
 const resize=async(w,h,mark='',store=true)=>{
   await p.setViewportSize({width:w,height:h})
   if(store)await shot(mark+w)
   const issue=await p.evaluate(()=>{
    const trace=[]
    const rec=e=>e.getBoundingClientRect()
    const targets=['.mast','main','#stage','#picture','.deck','#sidebar','#open','#queue','#title','#play','#number','#clear','#rate','#full','#match','.sectionhead','#detail','#repeat']
    for(const selector of targets){
      const el=document.querySelector(selector),r=rec(el)
      if(!r.width||!r.height)continue
      if(r.left<-.6||r.right>innerWidth+.6||el.scrollWidth>el.clientWidth+2&&!['queue','stage','picture'].includes(el.id))trace.push([selector,[r.x,r.right,r.y,r.bottom,el.scrollWidth,el.clientWidth].map(Math.round)])
    }
    for(let group of ['.deck','.line','.mast','.sectionhead','.foot','.row']){
      const a=Array.from(document.querySelector(group).children).map(rec).filter(z=>z.width*z.height>0)
      for(let j=1;j<a.length;j++)if(a[j].left<a[j-1].right-1)trace.push([group,a[j].left-a[j-1].right])
    }
    const a=rec(document.querySelector('#stage')),c=rec(document.querySelector('#picture'))
    if(c.bottom>a.bottom+1||c.top<a.top-1||c.left<a.left-1||c.right>a.right+1||c.height<110)trace.push(['picture fit',c.top,c.height,a.top,a.bottom])
    return trace
   })
   if(issue.length){errors.push([w,h,mark,issue]);console.log('size',w,h,mark,issue)}
 }
 try{
  await p.goto(url+'?clip=mist&frame=159',{waitUntil:'domcontentloaded'});await ready()
  console.log('first',await state(),Date.now()-start)
  let s=await state();assert(s[2]&&s[3]&&Math.abs(s[1]-158/60)<.01&&s[7].includes('poseFrame=159'))
  if(proof){
    const sizes=[[1440,900],[1024,768],[855,611],[780,466],[390,844],[320,568],[768,1024],[430,932],[1920,1080],[667,375],[570,320],[480,320]]
    for(const [w,h] of sizes)await resize(w,h,'d',[1440,855,390,320,780,768].includes(w))
    await resize(1440,900,'',false)
    await p.goto(url+'?clip=pair4&frame=64',{waitUntil:'domcontentloaded'});await ready()
    s=await state();assert(s[2]&&s[3]&&s[6].includes('169')&&s[7].includes('frame=169'));console.log('paired',s)
    for(const [w,h] of sizes)await resize(w,h,'s',[1440,390,320,780,768].includes(w))
    await p.goto(url+'?clip=pair3&frame=163',{waitUntil:'domcontentloaded'});await ready()
    await resize(390,844,'wide');await resize(1366,768,'wide')
    await key('c')
    for(const [k,n] of [30,32,162,63,58].entries()){
      await p.goto(url+'?clip=pair'+(k+1)+'&frame='+(n+1)+'&detail=1',{waitUntil:'domcontentloaded'})
      await ready()
      await resize(390,844,'macro'+k+'-')
      assert(await p.locator('#closeView').isVisible())
      const cv=await p.locator('#closeView').boundingBox()
      const sample=async()=>require('node:crypto').createHash('sha1').update(await p.locator('#closeView').screenshot()).digest('hex')
      const first=await sample()
      await p.mouse.move(cv.x+cv.width*.64,cv.y+cv.height*.59)
      await p.mouse.down()
      await p.mouse.move(cv.x+cv.width*.59,cv.y+cv.height*.67,{steps:6})
      await p.mouse.up()
      const after=await sample()
      assert((await state())[2]&&first!==after,JSON.stringify([k,first,after]))
      await key('ArrowLeft');await ready()
      await key('c')
      assert(!await p.locator('#closeView').isVisible())
    }
  }else if(bulk){
   for(const group of ['book','source']){
     if(group==='source')await click('source')
     const n=await p.locator('.row').count();assert(n===(group==='source'?5:14))
     for(let i=0;i<n;i++){
       await p.locator('.row').nth(i).click();await ready()
       await p.waitForTimeout(100)
       await key('Space')
       s=await state()
       assert(s[2]&&s[3]&&s[0]===s[8]&&s[5]>1&&s[1]>0)
       await p.locator('#seek').focus()
       await key('End');await ready()
       const end=await state()
       assert(end[1]>s[5]-.04&&end[2])
       await key('ArrowLeft');await ready()
       const before=await state()
       assert(end[1]-before[1]>.012)
       console.log(i,s[0],s[5].toFixed(3),before[6])
     }
   }
  }else{
    await key('ArrowRight');await ready();assert((await state())[6].includes('160'))
    await key('ArrowLeft');await ready();assert((await state())[6].includes('159'))
    await click('clear');await ready();s=await state();assert(s[2]&&s[6].includes('159')&&s[7].includes('plain=1'))
    await shot('transparent')
    await key('m');await ready();assert(!(await state())[7].includes('plain=1'))
    await key('s');await key('l');await key('Space');await p.waitForTimeout(390);s=await state()
    assert(s[1]>2.75&&!s[2]&&s[3]&&s[9]===.5&&s[10])
    await key('h');await shot('focused')
    await key('Escape');await key('l')
    await key('n');await ready();assert((await state())[0]==='定跟展趾')
    await click('keys');await p.waitForTimeout(200);assert((await state())[2]);await key('Escape')
    await click('source');await ready()
    await p.locator('.row').nth(3).click();await ready()
    await p.locator('#cues button').nth(1).click();await ready()
    s=await state();console.log('cue',s);assert(s[6].includes('169')&&s[7].includes('frame=169'))
    await click('full');await p.waitForTimeout(330);assert(await p.evaluate(()=>!!document.fullscreenElement))
    await key('f');await p.waitForTimeout(180)
    await p.goto(url+'?clip=pair2',{waitUntil:'domcontentloaded'});await ready()
    await p.waitForFunction(()=>document.querySelector('#title').textContent==='镜前屈伸')
    assert((await state())[3])
  }
  assert.equal(errors.length,0,JSON.stringify(errors))
  console.log('PASS',Date.now()-start)
 }catch(e){console.log('failure',await state(),await p.evaluate(()=>document.querySelector('video')?.error?.message));await shot('failure');throw e}
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,410));process.exitCode=1})
