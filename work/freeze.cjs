const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--mute-audio','--disable-background-timer-throttling']})
 try{
 const p=await browser.newPage({viewport:{width:1000,height:900}})
 p.on('pageerror',e=>console.log(e.stack.slice(0,620)));p.on('console',m=>{if(['error'].includes(m.type()))console.log(m.text().slice(0,950))})
 let start=Date.now()
 await p.goto(require('url').pathToFileURL(require('path').resolve('study.html')).href)
 await p.waitForFunction(()=>!!window.grabFrame,null,{timeout:20000})
 let shots=[]
 async function grab(opts,f){
  const data=await p.evaluate(a=>grabFrame(a),opts)
  if(f)fs.writeFileSync(f,Buffer.from(data.split(',')[1],'base64'))
  return data
 }
 for(let i=0;i<5;i++){
  const wide=await grab([i,0,1320,822,false,'poster','webp',.91])
  const tall=await grab([i,0,790,1240,false,'poster','webp',.918])
  const phone=await grab([i,0,597,1292,false,'poster','webp',.925])
  const image=await grab([i,0,972,1215,false,'cover','webp',.965],'look'+i+'.webp')
  const tile=await grab([i,0,188,218,false,'tile','webp',.95],'tile'+i+'.webp')
  const natural=await grab([i,0,693,867,true,'cover','webp',.92],'neutral'+i+'.webp')
  await grab([i,.94,356,445,false,'film','webp',.965],'cut'+i+'.webp')
  await grab([i,0,320,408,false,'detail','webp',.96],'macro'+i+'.webp')
  shots.push({wide,tall,phone,image,tile,natural,still:'data:image/webp;base64,'+fs.readFileSync('profile-'+i+'.webp').toString('base64')})
  console.log('Frame saved',i,Date.now()-start)
 }
 fs.writeFileSync('shapes.json',JSON.stringify(shots))
 console.log('Cache',fs.statSync('shapes.json').size)
 const r=await grab([0,0,972,1215,false,'cover','webp',.965],'firm0.webp')
 console.log('Round trip same',r===shots[0].image)
 }finally{await browser.close()}
})()
