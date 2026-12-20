const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert').strict
const checks=process.argv.includes('lens'),ids=(process.argv.find(s=>s.startsWith('ids='))||'ids=0,1,2,3,4').slice(4).split(',').map(Number)
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--mute-audio','--disable-background-timer-throttling']})
 const p=await browser.newPage({viewport:{width:540,height:680}})
 const watchdog=setTimeout(()=>{console.error('Study timeout');browser.close().finally(()=>process.exit(2))},69000)
 const bugs=[]
 p.on('pageerror',e=>bugs.push(e.stack.slice(0,450)));p.on('console',m=>{if(m.type()==='error')bugs.push(m.text().slice(0,450))})
 try{
  await p.goto(require('url').pathToFileURL(path.resolve('study.html')).href)
  await p.waitForFunction(()=>!!window.inspectPane,null,{timeout:53000})
  const rows=[];console.log('inspect ready')
  for(const i of ids){
    if(checks){
       for(const phase of [.224,.466,.657,.88]){
         for(const lift of [-.82,.11,1.15]){
            for(const turn of [-3.14,-2.61,-1.97,-1.57,-.68,-.31,0,.33,.68,1.1,1.57,1.97,2.61,3.14]){
               let data=await p.evaluate(x=>paneCoverage(x),[i,phase,turn,lift,0])
               rows.push({i,phase,turn,lift,...data})
            }
         }
       }
       const fault=rows.filter(v=>v.near||v.cap||v.cover<.89)
       console.log(i,'tested',rows.length,'cap',rows.filter(v=>v.cap).length,'min coverage',Math.min(...rows.map(v=>v.cover)).toFixed(3),'check',fault.length)
    }else{
       for(const [count,variant] of [[271,0],[108,1],[181,2]]){
           const r=await p.evaluate(x=>inspectPane(x),[i,count,variant])
           rows.push({i,count,variant,...r})
           console.log(i,count,variant,r.min.map(x=>+x.toFixed(4)).join(' '),'ground',r.maxY.toFixed(3),'seam',r.xf.toFixed(4))
       }
    }
    fs.writeFileSync('tracking/'+(checks?'qa-pane-lens':'qa-pane-physical')+'.json',JSON.stringify(rows))
  }
  assert.equal(bugs.length,0,bugs[0])
  if(!checks)assert(!rows.some(x=>Math.min(...x.min)<-0.005||x.maxY>.15||x.variant!==2&&x.xf>1e-3))
 }finally{clearTimeout(watchdog);await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,490));process.exitCode=1})
