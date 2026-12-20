const { chromium }=require('playwright'),path=require('path'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 try{
 const p=await b.newPage({viewport:{width:860,height:860}})
 p.on('pageerror',e=>console.log(e.message.slice(0,280)));p.on('console',m=>{if(m.type()==='error') console.log(m.text().slice(0,240))})
 await p.goto(require('url').pathToFileURL(path.resolve('study.html')).href)
 await p.waitForFunction(()=>!!window.relaxProbe,null,{timeout:30000})
 for(let i=0;i<5;i++){
  const raw=await p.evaluate(i=>relaxProbe(i),i)
  const {data,faces}=raw
  fs.writeFileSync('tracking/free'+i+'.bin',Buffer.from(new Float32Array(data).buffer))
  fs.writeFileSync('tracking/faces'+i+'.bin',Buffer.from(new Int32Array(faces).buffer))
  console.log(i,data.length/3,faces.length/3)
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
