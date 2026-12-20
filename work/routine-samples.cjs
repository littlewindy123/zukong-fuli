const {chromium}=require('playwright'),fs=require('fs'),path=require('path')
const s=process.argv[2]||'test'
const times=process.argv[3]?JSON.parse(process.argv[3]):[0,.16,.292,.46,.56,.77,1]
const looks=process.argv[4]?JSON.parse(process.argv[4]):[0,1,2,3,4]
const close=+(process.argv[5]||0)
const solo=+(process.argv[6]||2)
const w=+(process.argv[7]||640),h=+(process.argv[8]||800)
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--mute-audio','--disable-background-timer-throttling']})
 try{
 const p=await browser.newPage({viewport:{width:w,height:h}})
 p.on('pageerror',e=>console.log(e.stack.slice(0,550)));p.on('console',m=>{if(['error'].includes(m.type()))console.log(m.text().slice(0,650))})
 await p.goto(require('url').pathToFileURL(path.resolve('study.html')).href)
 await p.waitForFunction(()=>!!window.gestureShot,null,{timeout:16000})

 const list={}
 for(const ACT of (process.argv[9]||'bloom').split(',')){
 await p.evaluate(key=>window.trialMove=key,ACT)
 for(const i of looks){
  for(let j=0;j<times.length;j++){
   const q=times[j],t=q>1?0:q,press=q>1?1:0
   const [W,H]=solo?[w,h]:(i===2?[880,660]:[646,860])
   const data=await p.evaluate(a=>gestureShot(a),[i,t,W,H,false,close,'webp',.985,solo,press])
   if(data.length<6400)throw Error('Empty study frame '+i+' '+ACT+' '+j)
   fs.writeFileSync(s+ACT+i+'-'+j+'.webp',Buffer.from(data.split(',')[1],'base64'))
   const m=[{width:0,gap:[],footing:[],low:0}]
   list[i+'-'+j]=m
  }
  fs.writeFileSync(s+'-scores.json',JSON.stringify(list))
  const fmt=m=>[m.width,...m.gap,...m.footing,m.low].map(v=>Math.round(v*10)/10).join(' ')
  console.log(i,fmt(list[i+'-0'][0]),'->',fmt(list[i+'-'+Math.min(2,times.length-1)][0]))
 }
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
