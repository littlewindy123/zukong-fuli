const {chromium}=require('playwright'),assert=require('assert'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 let errors=[]
 try{
 const p=await browser.newPage({viewport:{width:1050,height:815}})
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,310))})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,260))})
 const url=process.argv.includes('live')?'http://127.0.0.1:5864/forma-feet.html':require('url').pathToFileURL(require('path').resolve('test-feet.html')).href
 await p.goto(url+'?look=1&pose=1')
 await p.waitForFunction(()=>!!window.portraitUI?.engine||window.portraitUI.failed,null,{timeout:52000})
 await p.waitForTimeout(880)
 const view=p.locator('#viewport')
 for(let i of [0,1,2,3,4]){
  await p.keyboard.press(String(i+1));await p.waitForTimeout(400)
  const b=await view.boundingBox()
  const cw=Math.min(b.width,b.height),cy=b.y+b.height*.5
  const shot=name=>view.screenshot({path:'turn'+i+'-'+name+'.jpg',type:'jpeg',quality:92})
  await shot('home')
  let last=0
  for(let [j,a] of [.72,1.57,3.14,4.67].entries()){
   const dx=(a-last)*cw/4.55,dy=j===0?b.height*.083:0
   const x=b.x+b.width*.71
   await p.mouse.move(x,cy);await p.mouse.down()
   await p.mouse.move(x-dx,cy+dy,{steps:3});await p.mouse.up()
   await p.waitForTimeout(476)
   await shot(j)
   last=a
  }
  await p.locator('#reset').click()
  await p.waitForTimeout(884)
  await shot('home2')
  console.log(i,'restored',fs.readFileSync('turn'+i+'-home.jpg').equals(fs.readFileSync('turn'+i+'-home2.jpg')))
 }
 console.log('errors',errors);assert(!errors.length)
 }finally{await browser.close()}
})()
