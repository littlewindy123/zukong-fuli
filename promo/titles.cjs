const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-background-timer-throttling']})
try{
 const p=await b.newPage({viewport:{width:1080,height:1350},deviceScaleFactor:1})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external resource')})
 await p.goto(pathToFileURL(path.resolve('film/index.html')).href)
 await p.evaluate(async()=>{await document.fonts.ready;window.__timelines.forma.seek(0,false)})
 await p.addStyleTag({content:'body,html,#night{background:transparent!important} video{visibility:hidden!important}'})
 fs.mkdirSync('proof/titles',{recursive:true})
 const plan=await p.evaluate(()=>{
  const out=[]
  for(let i=0;i<1080;i++){
   window.__timelines.forma.seek(i/60,false)
   const lock=document.querySelector('#lockup').getBoundingClientRect()
   if(lock.left<0||lock.right>1080||lock.top<1030||lock.bottom>1350)throw Error('signature cut off')
   out.push(+getComputedStyle(document.querySelector('#signature')).opacity)
  }
  return out
 })
 for(let i=0;i<1080;i++){
  if(plan[i]<.001)continue
  await p.evaluate(t=>{window.__timelines.forma.seek(t,false)},i/60)
  await p.screenshot({path:'proof/titles/'+i+'.png',omitBackground:true,clip:{x:0,y:1030,width:1080,height:320}})
 }
 if(errors.length)throw Error(errors.join(' '))
 fs.writeFileSync('proof/opacity.json',JSON.stringify(plan))
 console.log(plan.filter(v=>v>=.001).length,'title frames')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
