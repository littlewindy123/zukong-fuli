const {chromium}=require('playwright'),fs=require('fs'),path=require('path')
const shots=+process.argv[2]||120
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--mute-audio','--disable-background-timer-throttling']})
 const p=await browser.newPage({viewport:{width:724,height:548}})
 p.on('pageerror',e=>console.log(e.stack.slice(0,550)));p.on('console',m=>{if(['error'].includes(m.type()))console.log(m.text().slice(0,650))})
 try{
 await p.goto(require('url').pathToFileURL(path.resolve('study.html')).href)
 await p.waitForFunction(()=>!!window.auditLedge,null,{timeout:48000})
 const tests=[],flavor=process.argv[4]?.includes('velvet')?'parlor':'ground'
 for(const i of (process.argv[3]||'0,1,2,3,4').split(',').map(Number)){
    for(const key of (process.argv[4]||'brace,swivel,tiptoe').split(',')){
      if(process.argv.includes('images')){
        const angles=[[0,0,1],[0,0,1,1],[0,0,1,0,true],[.55,.19,1.13],[1.23,.68,1.11],[-1.11,.21,1],[-2.53,.1,.98],[3.142,1.26,1]]
        for(const [j,angle] of angles.entries()){
          const a=await p.evaluate(x=>testFloorFrame(x),[key,i,key==='mist'?Number(process.argv[6]||.222):key==='brace'?.53:key==='swivel'?.67:.46,724,548,...angle])
          fs.writeFileSync('tracking/qa'+key+i+'-'+j+'.webp',Buffer.from(a.split(',')[1],'base64'))
        }
        console.log('saved',i,key)
        continue
      }
      for(const args of [[shots,0,false],[Math.floor(shots*.28),1,false],[Math.ceil(shots*.25),1,true]]){
        const info=await p.evaluate(a=>auditLedge(a),[key,i,...args])
        tests.push({key,i,args,...info})
        console.log(i,key,args[1],+args[2],(flavor==='parlor'?['skin','nail','bits','glass','glN','glD']:['skin','nail','bits','loCloth','maxgap']).map(s=>info[s].map(x=>x==null?'--':x.toFixed(3)).join('/')).join(' '),info.loop,info.match)
        fs.writeFileSync('tracking/'+flavor+'-qa.json',JSON.stringify(tests,null,1))
      }
    }
 }
 }finally{await browser.close()}
})().catch(e=>{console.log(e.stack.slice(0,870));process.exitCode=1})
