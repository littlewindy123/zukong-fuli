const {chromium}=require('playwright');
(async()=>{
let browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
let page=await browser.newPage({viewport:{width:1420,height:922}})
page.on('console',m=>console.log(m.text().slice(0,300)));page.on('pageerror',e=>console.log(e))
await page.goto(require('url').pathToFileURL(require('path').resolve('../outputs/forma-five.html')).href)
const snap=async tag=>{await page.waitForTimeout(630);await page.screenshot({path:tag+'.png'})}
const ready=async()=>await page.waitForFunction(()=>document.querySelectorAll('#grid5 img').length===5&&!document.querySelector('#backToEdit').disabled,null,{timeout:90000})
await ready().catch(async e=>{await snap('error5');throw e});await snap('five')
let click=async(s,i=0)=>await page.locator(s).nth(i).click()

const fs=require('fs'), cache={p:await page.locator('.preset img').evaluateAll(els=>els.map(el=>el.src))}
for(let i of [0,3,1,2,6,5,7,4]){
 if(i===6)await click('#uniform')
 else if(i)await click('#boardAngles button',i%4)
 await ready()
 cache[i]=await page.locator('#grid5 img').evaluateAll(els=>els.map(el=>el.src))
 fs.writeFileSync('pre5.json',JSON.stringify(cache))
 console.log(i,cache[i].map(s=>s.length))
 if(i===3||i===5)await snap(i===3?'toes5':'uni5')
}
}finally{await browser.close()}
})()
