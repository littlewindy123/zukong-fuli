const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage()
  p.on('pageerror',e=>console.log(e.stack.slice(0,410)))
  await p.goto(require('url').pathToFileURL(path.resolve('study.html')).href)
  await p.waitForFunction(()=>!!window.stepAudit,null,{timeout:30000})
  const reports=[]
  for(let i=0;i<5;i++){
   const scores=await p.evaluate(i=>{
    const results=[],count=228
    const rest=stepAudit([i,0])
    const run=Array.from({length:count+1},(_,j)=>stepAudit([i,j/count]))
    const hand=Array.from({length:104},(_,j)=>stepAudit([i,.49,{elapsed:j/30,release:j<42?-1:(j-42)/30}]))
    const digits=a=>+a.toFixed(4)
    for(let k=0;k<2;k++){
     const stand=rest[k],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
     const all=run.concat(hand).map(a=>a[k])
     const item={art:i+1,subject:k,closed:same(stand.toe,run.at(-1)[k].toe),manualReset:same(stand.toe,hand.at(-1)[k].toe),anchored:all.every(a=>same(a.rot,stand.rot)&&same(a.pos,stand.pos))}
     item.minMirror=digits(Math.min(...all.map(a=>a.low)))
     item.support=digits(Math.max(...all.map(a=>Math.abs(a.ground-stand.ground))))
     item.range=[stand.width,digits(Math.max(...all.map(a=>a.width)))]
     item.minGapDelta=digits(Math.min(...all.flatMap(a=>a.gap.map((v,l)=>v-stand.gap[l]))))
     item.travel=stand.toe.map((pt,n)=>digits(Math.max(...all.map(a=>Math.hypot(...a.toe[n].map((v,j)=>v-pt[j]))))))
     const distance=(a,b)=>Math.max(...a.toe.map((pt,n)=>Math.hypot(...pt.map((v,j)=>v-b.toe[n][j]))))
     const steps=run.slice(1).map((a,j)=>distance(a[k],run[j][k]))
     item.peakStep=digits(Math.max(...steps))
     item.peakFrame=steps.indexOf(Math.max(...steps))
     item.loopSpeed=[steps[0],steps.at(-1)].map(digits)
     results.push(item)
    }
    return results
   },i)
   reports.push(...scores)
   console.log(i,...scores.map(s=>[s.anchored&&s.closed&&s.manualReset,s.support,s.peakStep,s.peakFrame,s.minMirror,s.minGapDelta,s.range].join(' ')))
   fs.writeFileSync('movement-audit.json',JSON.stringify(reports))
  }
  assert(reports.every(r=>r.anchored&&r.closed&&r.manualReset&&r.peakStep<4.8&&r.loopSpeed.every(s=>s<=.01)))
  assert(reports.filter(r=>[2,4,5].includes(r.art)).every(r=>r.support<.17))
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
