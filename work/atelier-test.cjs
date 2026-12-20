const {chromium}=require('playwright');
(async()=>{
let browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
let page=await browser.newPage({viewport:{width:1420,height:990}})
page.on('console',m=>console.log(m.text().slice(0,300)));page.on('pageerror',e=>console.log(e))
await page.goto(require('url').pathToFileURL(require('path').resolve('../outputs/forma-atelier.html')).href)
const snap=async tag=>{await page.waitForTimeout(630);await page.screenshot({path:tag+'.png'})}
const ready=async()=>await page.waitForFunction(()=>document.querySelectorAll('#grid5 img').length===5&&!document.querySelector('#backToEdit').disabled,null,{timeout:90000})
await page.waitForFunction(()=>document.querySelector('#busy')?.textContent.includes('失败')||document.querySelectorAll('#grid5 img').length===5,null,{timeout:90000});if(await page.locator('#busy').count()&&await page.locator('#busy').innerText().then(s=>s.includes('失败')))throw Error(await page.locator('#busy').innerText());await ready().catch(async e=>{await snap('error5');throw e});await snap('style0')
let click=async(s,i=0)=>await page.locator(s).nth(i).click()

const fs=require('fs'), cache={p:await page.locator('.preset img').evaluateAll(els=>els.map(el=>el.src))}
for(let i of [0,4,3,5,1,2,8,6,7,9,10,11]){
 if(i===8)await click('#uniform')
 else if(i!==0)await click('#boardAngles button',i%6)
 await ready()
 cache[i]=await page.locator('#grid5 img').evaluateAll(els=>els.map(el=>el.src))
 fs.writeFileSync('atelier-cache.json',JSON.stringify(cache))
 console.log(i,cache[i].map(s=>s.length))
 await snap('style'+i)
}
}finally{await browser.close()}
})()
