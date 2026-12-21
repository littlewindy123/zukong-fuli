const {chromium}=require('playwright'),fs=require('fs'),path=require('path')
const [key='overpass',i='3',tag='try1',times='0,.135,.286,.4,.54,.65,.75,.88',W='460',H='574']=process.argv.slice(2)
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 try{
   const p=await b.newPage({viewport:{width:976,height:945}}),errors=[]
   p.on('pageerror',e=>{console.error(e.stack.slice(0,375));errors.push(e.message)})
   p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,370));errors.push(m.text())}})
   await p.goto(require('node:url').pathToFileURL(path.resolve('study.html')).href)
   await p.waitForFunction(()=>!!window.bookClean)
   const shots=times.split(',').map(Number)
   for(const look of i.split(',').map(Number))for(const [j,t] of shots.entries()){
      const str=await p.evaluate(a=>bookClean(a),[key,look,t,+W,+H])
      fs.writeFileSync('tracking/'+tag+'-'+look+'-'+j+'.jpg',Buffer.from(str.split(',')[1],'base64'))
   }
   if(errors.length)throw Error('render error')
   console.log('OK',key,i,tag,shots.length)
 }finally{await b.close()}
})().catch(e=>{console.log(e.stack.slice(0,450));process.exitCode=1})
