const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--mute-audio','--disable-background-timer-throttling']})
 try{
 const p=await browser.newPage({viewport:{width:1000,height:900}})
 p.on('pageerror',e=>console.log(e.stack.slice(0,620)));p.on('console',m=>{if(['error'].includes(m.type()))console.log(m.text().slice(0,950))})
 let start=Date.now()
 await p.goto(require('url').pathToFileURL(require('path').resolve('study.html')).href)
 await p.waitForFunction(()=>!!window.grabFrame,null,{timeout:20000})
 for(let j=0;j<5;j++){
  const d=await p.evaluate(j=>neutralPlate(j),j)
  const pic=await p.evaluate(j=>grabFrame([j,0,432,540,false,'cover']),j)
  fs.writeFileSync('model-'+j+'.webp',Buffer.from(pic.split(',')[1],'base64'))
  fs.writeFileSync('profile-'+j+'.webp',Buffer.from(d.split(',')[1],'base64'))
 }
 }finally{await browser.close()}
})()
