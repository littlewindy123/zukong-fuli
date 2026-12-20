const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--mute-audio','--disable-background-timer-throttling']})
 try{
 const p=await browser.newPage({viewport:{width:1000,height:900}})
 p.on('pageerror',e=>console.log(e.stack.slice(0,620)));p.on('console',m=>{if(['error'].includes(m.type()))console.log(m.text().slice(0,950))})
 let start=Date.now()
 await p.goto(require('url').pathToFileURL(require('path').resolve('study.html')).href)
 await p.waitForFunction(()=>!!window.fitOne,null,{timeout:20000})
 console.log('Started',Date.now()-start,await p.evaluate(()=>{let g=document.querySelector('canvas').getContext('webgl2');return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}))
 for(let i of [0,4]){
  console.log('look',i,await p.evaluate(i=>{
   let a=performance.now()
   fitOne(i)
   return performance.now()-a
  },i))
  for(let j=0;j<4;j++){
   let t=Date.now()
   const l=await p.evaluate(j=>takeBare({width:960,height:1200,t:.14+j/35}).length,j)
   console.log('frame',Date.now()-t,l)
  }
 }
 }finally{await browser.close()}
})()
