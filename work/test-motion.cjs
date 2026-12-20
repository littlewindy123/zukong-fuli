const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1260,height:848},acceptDownloads:true})
 p.setDefaultTimeout(25000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message,e.stack.slice(0,450))});p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,650))})
 await p.goto(require('url').pathToFileURL(require('path').resolve(process.argv[2]||'candidate.html')).href)
 const $=s=>p.locator(s),tap=async(s,i=0)=>$(s).nth(i).click()
 await tap('.card',0)
 await $('#edit').waitFor();await $('#status').waitFor({state:'hidden'})
 const snap=async(name,full=false)=>{await p.waitForTimeout(150);await p.screenshot({path:'motion'+name+'.png',...(full?{}:{clip:{x:0,y:72,width:894,height:776}})});console.log(name)}
 await tap('#tabs button',4)
 await snap('start',true)
 console.log('perf',await p.evaluate(async()=>{
 const t=performance.now();let times=[t]
 document.querySelector('#playAction').click()
 for(let k=0;k<40;k++)await new Promise(r=>requestAnimationFrame(x=>{times.push(x);r()}))
 document.querySelector('#playAction').click()
 return [Math.round(40000/(times.at(-1)-t)),times.slice(1,6),document.querySelector('#clockText').innerText]}))
 for(let i=0;i<4;i++){
  if(i){await tap('[data-step="'+i+'"]');await tap('#playAction')}
  await $('#atTime').fill('60')
  if(i===2)await tap('#views button',3)
  await snap('at'+i)
  await tap('#toStart')
  if(i===3)await snap('bare')
 }
 await tap('#tabs button',0);await tap('#views button',4);await snap('end')
 console.log('errors',errors)
}finally{await b.close()}
})()
