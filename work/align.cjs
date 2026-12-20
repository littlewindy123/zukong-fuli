const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--mute-audio','--disable-background-timer-throttling']})
 try{
 const p=await browser.newPage({viewport:{width:1000,height:900}})
 p.on('pageerror',e=>console.log(e.stack.slice(0,620)));p.on('console',m=>{if(['error'].includes(m.type()))console.log(m.text().slice(0,950))})
 let start=Date.now()
 await p.goto(require('url').pathToFileURL(require('path').resolve('study.html')).href)
 await p.waitForFunction(()=>!!window.alignPhoto,null,{timeout:20000})
 const list=JSON.parse(fs.readFileSync('alignment.json','utf8').replace(/^\uFEFF/,''))
 const metrics={}
 for(let [label,config] of Object.entries(list)){
  const {result,picture}=await p.evaluate(opt=>alignPhoto(opt,true),config)
  metrics[label]=result
  fs.writeFileSync(label+'.webp',Buffer.from(picture.split(',')[1],'base64'))
  console.log(label,JSON.stringify(result[0].platesXY))
 }
 fs.writeFileSync((process.argv[2]||'alignment')+'-marks.json',JSON.stringify(metrics))
 }finally{await browser.close()}
})()
