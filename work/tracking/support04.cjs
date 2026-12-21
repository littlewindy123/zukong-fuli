const {chromium}=require('playwright'),fs=require('fs'),path=require('path')
const [tag='baseline',frames='106,124,135,151,161,169,176,191,201,219,231,239',plain='0',angle='0',tilt='0',zoom='1',profile='3']=process.argv.slice(2);
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 const report={},errors=[]
 try{
 const p=await b.newPage({viewport:{width:900,height:1000}})
 p.on('pageerror',e=>errors.push(e.stack.slice(0,260)));p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,460));console.log(errors.at(-1))}})
 await p.goto(require('url').pathToFileURL(path.resolve('study.html')).href)
 await p.waitForFunction(()=>window.soleDetails!==undefined,null,{timeout:17000})
 for(const j of frames.split(',').map(Number)){
  const {image,...stats}=await p.evaluate(spec=>soleDetails(spec),[j,!!Number(plain),+angle,+tilt,+zoom,true,+profile])
  fs.writeFileSync('tracking/'+tag+'-'+j+'.jpg',Buffer.from(image.split(',')[1],'base64'));report[j]=stats
 }
 fs.writeFileSync('tracking/'+tag+'.json',JSON.stringify(report))
 console.log(tag,'complete',Object.keys(report).length,errors.length)
 if(errors.length)throw Error(errors[0])
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,540));process.exitCode=1})
