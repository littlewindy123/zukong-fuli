const fs=require('fs'),{chromium}=require('playwright')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''))
const [,,input='frameBase',output='frame-info',solve='']=process.argv
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--mute-audio','--disable-background-timer-throttling']})
 try{
  const p=await browser.newPage({viewport:{width:900,height:880}})
  p.on('pageerror',e=>console.log(e.stack.slice(0,620)))
  p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,650))})
  await p.goto(require('url').pathToFileURL(require('path').resolve('study.html')).href)
  await p.waitForFunction(()=>!!window.projectPose,null,{timeout:18000})
  const data=read(input+'.json'),out=[],stats=[]
  for(let cfg of data){
    const res=await p.evaluate(([cfg,solve])=>solve?window.solvePose(cfg):{cfg,raw:window.projectPose(cfg)},[cfg,solve])
    console.log('pose',cfg.i,res.log??'baseline')
    stats.push(res);out.push(res.cfg)
    if(+process.argv[5]>0){
      const rr=await p.evaluate(opt=>window.alignPhoto(opt,true),{...res.cfg,k:+process.argv[5],study:false})
      fs.writeFileSync(output+(cfg.key??cfg.i)+'.webp',Buffer.from(rr.picture.split(',')[1],'base64'))
      console.log(cfg.i,JSON.stringify(rr.result[0].platesXY))
    }
  }
  fs.writeFileSync(output+'.json',JSON.stringify(out,null,2))
  fs.writeFileSync(output+'-full.json',JSON.stringify(stats,(k,v)=>typeof v==='number'?+v.toFixed(2):v))
 }finally{await browser.close()}
})()
