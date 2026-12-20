const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const p=await browser.newPage({viewport:{width:1000,height:900}})
  p.on('pageerror',e=>console.log(e.stack.slice(0,620)));p.on('console',m=>{if(['error'].includes(m.type()))console.log(m.text().slice(0,950))})
  await p.goto(require('url').pathToFileURL(require('path').resolve('study.html')).href)
  await p.waitForFunction(()=>!!window.fitOne,null,{timeout:20000})
  let input=JSON.parse(fs.readFileSync('shots.json','utf8').replace(/^\uFEFF/,''))
  for(let [index,params,angles] of input.slice(0,1)){
   const measurements=await p.evaluate(([i,ps])=>fitOne(i,ps),[index,params])
   console.log(index,measurements.map(v=>[v[0].split('_')[0],...v.slice(1)].join(',')).join(' | '))
   console.log(JSON.stringify(await p.evaluate(()=>readMeasures()))); for(const [name,angle] of []){
    const data=await p.evaluate(q=>takeBare(q),angle)
    fs.writeFileSync(name+'.webp',Buffer.from(data.split(',')[1],'base64'))
   }
  }
 }finally{await browser.close()}
})()
