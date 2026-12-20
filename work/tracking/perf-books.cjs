const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict')
const live=process.argv.includes('live'),interactive=process.argv.includes('interactive'),mobile=process.argv.includes('mobile')
const url=live?'http://127.0.0.1:5864/forma-feet.html':require('url').pathToFileURL(path.resolve(process.argv.includes('bench')?path.join(process.env.TEMP,'bench.html'):'test-feet.html')).href
const shotlist=process.argv.find(a=>a.startsWith('acts='))?.slice(5).split(',')||['velvet','unison','brace','sweep','bloom']
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio','--use-angle=d3d11','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 try{
 const p=await b.newPage({viewport:mobile?{width:393,height:852}:{width:1512,height:900},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile})
 const data=[],errors=[]
 p.on('pageerror',e=>{console.log('ERROR',e.message.slice(0,280));errors.push(e.stack?.slice(0,550))})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
 const start=Date.now()
 await p.goto(url+'?move='+shotlist[0],{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.portraitUI?.move)
 const ui=Date.now()-start
 await p.waitForFunction(()=>window.portraitUI?.engine||window.portraitUI?.failed,null,{timeout:45000});if(await p.evaluate(()=>!!window.portraitUI?.failed))throw Error(JSON.stringify(errors))
 console.log('UI',ui,'ms','3D',Date.now()-start,'ms',await p.evaluate(()=>[...document.querySelectorAll('video')].every(v=>v.muted)))
 if(process.argv.includes('bench')){
    const q=await p.evaluate(()=>[window.timers,performance.getEntriesByType('navigation')[0]?.domContentLoadedEventEnd])
    console.log(JSON.stringify(q));fs.writeFileSync('tracking/bench-'+shotlist[0]+'.json',JSON.stringify(q))
 }
 for(const [j,key] of shotlist.entries()){
    const metrics=await p.evaluate(async ([k,j,orbit])=>{
       const u=portraitUI,win=window,canvas=document.getElementById('viewport')
       const next=()=>new Promise(resolve=>requestAnimationFrame(resolve))
       const chooseTime=performance.now()
       if(j>0)u.choose(k)
       u.repeat=true;u.playing=true;u.rate=1;u.engine.seek(.08)
       await next();await next()
       const t0=performance.now(),cost=t0-chooseTime
       while(performance.now()-t0<530)await next()
       const a=u.engine.elapsed()
       const t=await next(),stamps=[t]
       let now=t,count=0,presented=0,last=a;const motion=[]
       if(orbit)canvas.dispatchEvent(new PointerEvent('pointerdown',{clientX:751,clientY:460,pointerId:401,buttons:1}))
       while(now-t<2350){
          if(orbit)canvas.dispatchEvent(new PointerEvent('pointermove',{clientX:751+Math.sin((now-t)*.003)*80,clientY:460+Math.sin((now-t)*.0032)*60,buttons:1,pointerId:401}))
          now=await next();count++;stamps.push(now);const tFrame=u.engine.elapsed();if(last!==tFrame){presented++;motion.push(tFrame-last);last=tFrame}
       }
       if(orbit)canvas.dispatchEvent(new PointerEvent('pointerup',{clientX:751,clientY:460,pointerId:401}))
       const delta=stamps.slice(1).map((v,i)=>v-stamps[i]).sort((a,b)=>a-b)
       const pct=x=>+delta[Math.floor(x*(delta.length-1))].toFixed(2)
       return {k,w:canvas.width,h:canvas.height,firstChange:Math.round(cost),count,duration:Math.round(now-t),p50:pct(.5),p95:pct(.95),max:pct(1),over28:delta.filter(x=>x>28).length,average:+(1000*count/(now-t)).toFixed(1),steps:+(1000*presented/(now-t)).toFixed(1),maxFrameDelta:Math.round(Math.max(...motion)*1000),animationTime:+(u.engine.elapsed()-a).toFixed(3)}
    },[key,j,interactive])
    console.log(JSON.stringify(metrics));data.push(metrics)
    fs.writeFileSync('tracking/performance-'+(mobile?'mobile':'desktop')+'-'+(interactive?'orbit':'auto')+'.json',JSON.stringify(data,null,1))
 }
 assert(!errors.length,errors.join('\n'));console.log('PASS')
 }finally{await b.close()}
})().catch(e=>{console.log(e.stack.slice(0,650));process.exitCode=1})
