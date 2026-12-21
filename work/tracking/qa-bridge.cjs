const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict'),fs=require('fs')
const published=process.argv.includes('published'),live=process.argv.includes('live'),start=Date.now()
const url=live?'http://127.0.0.1:5864/forma-review.html':require('node:url').pathToFileURL(path.resolve(published?'../outputs/forma-review.html':'tracking/gallery/forma-review.html')).href
const meta=JSON.parse(fs.readFileSync('tracking/first-frames.json','utf8'))
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-background-timer-throttling','--use-angle=d3d11','--enable-gpu','--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1050,height:770}})
 const errors=[]
 p.setDefaultTimeout(18000)
 p.on('pageerror',e=>{console.log(e.message.slice(0,200));errors.push(e.message)})
 p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:5864'))errors.push('external')})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
 for(const [key,n,alt] of [['overpass',178,0],['mist',159,1],['poise',322,0],['cross',405,0],['pair4',64,0]]){
  await p.goto(url+'?clip='+key+'&frame='+n+'&plain='+alt,{waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>!document.body.classList.contains('pending'))
  if(live||published)await p.locator('#open').click()
  else await p.goto((await p.locator('#open').getAttribute('href')).replace('/tracking/gallery/forma-feet.html','/test-feet.html'),{waitUntil:'domcontentloaded'})
  if(key.startsWith('pair')){
   await p.waitForFunction(()=>document.getElementById('syncFrame')?.textContent.includes('169')&&document.getElementById('syncVideo')?.readyState>=2)
   console.log(key,'to 169 OK');continue
  }
  await p.waitForFunction(()=>window.portraitUI?.engine||window.portraitUI?.failed,null,{timeout:60000});await p.waitForTimeout(520)
  const s=await p.evaluate(()=>{const v=portraitUI;return [v.move,v.index,v.plain,v.playing,v.engine?.elapsed?.()]})
  const t=(n-1)*meta[key].duration/Math.round(meta[key].duration*60)
  console.log(key,n,s,'target',t)
  assert(s[0]===key && s[1]===meta[key].i && s[2]===!!alt && !s[3] && Math.abs(t-s[4])<.0001)
  await p.screenshot({path:'tracking/in-model-'+key+'.jpg'})
 }
 assert.equal(errors.length,0,JSON.stringify(errors))
 console.log('PASS bridge',Date.now()-start)
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,370));process.exitCode=1})
