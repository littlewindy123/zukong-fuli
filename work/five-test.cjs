const {chromium}=require('playwright');
(async()=>{
let browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
let page=await browser.newPage({viewport:{width:1420,height:922}})
page.on('console',m=>console.log(m.text().slice(0,300)));page.on('pageerror',e=>console.log(e))
await page.goto(require('url').pathToFileURL(require('path').resolve('../outputs/forma-five.html')).href)
const snap=async tag=>{await page.waitForTimeout(630);await page.screenshot({path:tag+'.png'})}
const ready=async()=>await page.waitForFunction(()=>document.querySelectorAll('#grid5 img').length===5&&!document.querySelector('#backToEdit').disabled,null,{timeout:20000})
await ready().catch(async e=>{await snap('error5');throw e});await snap('five')
let click=async(s,i=0)=>await page.locator(s).nth(i).click()
for(let [i,name] of [[3,'toes5'],[2,'sides5'],[1,'top5']]){await click('#boardAngles button',i);await ready();await snap(name)}
await click('#uniform');await ready();await snap('uni5')
await click('.study',3);await snap('edit5')
await page.locator('#length').press('ArrowRight')
await click('#choose button',1);await click('#choose button',3)
console.log('length after edit',await page.locator('#length').inputValue())
await click('#undo');console.log('undo',await page.locator('#length').inputValue())
await click('.tabs button',2);await click('#views button',5);await snap('detail5')
await page.setViewportSize({width:390,height:844});await snap('mobedit')
await click('#compare');await ready();await snap('mob5')
}finally{await browser.close()}
})()
