const {chromium}=require('playwright'),fs=require('fs'),path=require('path')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage()
  p.on('pageerror',e=>console.log(e.stack.slice(0,310)))
  await p.goto(require('url').pathToFileURL(path.resolve('study.html')).href)
  await p.waitForFunction(()=>!!window.gestureShot,null,{timeout:28000})
  const images=[]
  for(let i=0;i<5;i++){
   const frame=async (plain=false,large=false)=>p.evaluate(a=>gestureShot(a),[i,large?0:.141,large?864:180,large?600:220,plain,large?0:.042,'webp',large?.83:.925,large?3:2])
   const a={tile:await frame(),styled:await frame(false,true),natural:await frame(true),bare:await frame(true,true)}
   images.push(a)
   fs.writeFileSync('motion-tile'+i+'.webp',Buffer.from(a.tile.split(',')[1],'base64'))
  }
  fs.writeFileSync('motion-stills.json',JSON.stringify(images))
  console.log('Exported',images.length,fs.statSync('motion-stills.json').size)
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
