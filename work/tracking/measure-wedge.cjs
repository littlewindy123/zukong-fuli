// Re-project all five nail plates on both feet with the active camera.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--mute-audio','--disable-background-timer-throttling']})
 try{
 const p=await b.newPage({viewport:{width:930,height:975}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
 await p.goto(require('url').pathToFileURL(path.resolve('study.html')).href)
 await p.waitForFunction(()=>!!window.readCapture,null,{timeout:30000})
 const orig=JSON.parse(fs.readFileSync('tracking/tracked-points.json','utf8'))
 const stats=JSON.parse(fs.readFileSync('tracking/matched.json','utf8'))[3]
 const out=[]
 for(const bare of [false,true]){
   const a=await p.evaluate(([n,bare])=>Array.from({length:n},(_,j)=>readCapture([3,j,646,860,false,.99,true,bare]).audit),[stats.n,bare])
   const marks=JSON.parse(JSON.stringify(orig[3]))
   const h=[],gap=[],delta=[]
   for(let t=0;t<a.length;t++)for(const [i,o] of a[t].entries()){
     h.push(o.ground);gap.push(Math.min(...o.gap))
     for(const [j,[x,y]] of o.xy.entries()){
       const m=marks[i][t][j]
       m[2]=Math.round(x*500)/1000;m[3]=Math.round(y*500)/1000
       if(m[4])delta.push(Math.hypot(m[0]-m[2],m[1]-m[3]))
     }
   }
   delta.sort((a,b)=>a-b)
   console.log({bare,frames:a.length,minY:Math.min(...h),maxY:Math.max(...h),nailGap:Math.min(...gap),error:[.5,.9,.99,1].map(r=>+delta[Math.floor((delta.length-1)*r)].toFixed(2)),marks:delta.length})
   assert.equal(a.length,134);assert(Math.min(...gap)>7)
   if(bare)assert(Math.min(...h)>-.12&&Math.max(...h)<.15)
   out.push(marks)
 }
 assert(!errors.length,JSON.stringify(errors.slice(0,3)))
 fs.writeFileSync('tracking/wedge-marks.json',JSON.stringify(out))
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,510));process.exitCode=1})
