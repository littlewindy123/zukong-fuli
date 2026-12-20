const {chromium}=require('playwright'),fs=require('fs'),path=require('path')
const jobs=[['unison',4,.396],['unison',4,.1,1],['velvet',3,.1,1],['brace',3,.68],['tiptoe',2,.76,1],['roll',0,.32],['near',4,.26],['cross',3,.61],['sweep',3,.025],['bloom',3,.5],['unison',0,.42,1,.62,.21],['unison',4,.4,1,0,0,1.88],['unison',4,.13,1,1.23,-.4,1.23]]
const out=process.argv[2]||'paper',selection=(process.argv[3]||jobs.map((_,i)=>i).join(',')).split(',').map(Number)
;(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--mute-audio']})
const p=await browser.newPage({viewport:{width:876,height:954}})
p.on('pageerror',e=>console.log(e.stack.slice(0,550)));p.on('console',m=>{if(['error'].includes(m.type()))console.log(m.text().slice(0,1050))})
try{
await p.goto(require('url').pathToFileURL(path.resolve('study.html')).href)
await p.waitForFunction(()=>!!window.testImprint,null,{timeout:50000})
const result={}
for(const i of selection){
 const {projected,...metrics}=await p.evaluate(s=>window.testImprint(s),jobs[i])
 fs.writeFileSync('tracking/'+out+i+'.webp',Buffer.from(projected.split(',')[1],'base64'))
 result[i]=metrics
 console.log(i,metrics.occupied,metrics.dark,...metrics.probes.map(a=>a.slice(1).map(k=>k.pos[1].toFixed(1)).join(' ')))
}
fs.writeFileSync('tracking/'+out+'.json',JSON.stringify(result))
}finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
