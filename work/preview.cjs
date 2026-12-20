const {chromium}=require('playwright');
(async()=>{
let browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
let page=await browser.newPage({viewport:{width:1420,height:900}})
page.on('console',m=>console.log(m.text().slice(0,1400)));page.on('pageerror',e=>console.log(e))
await page.goto(require('url').pathToFileURL(require('path').resolve('../outputs/forma-studio.html')).href)
const snap=async tag=>{await page.waitForTimeout(650);await page.screenshot({path:tag+'.png'})}
await page.waitForSelector('.preset',{timeout:12000}).catch(()=>{});await snap('new')
if(!await page.locator('.preset').count())return
await page.locator('#views button').nth(5).click();await snap('detail')
await page.locator('#views button').nth(2).click();await snap('side2')
await page.setViewportSize({width:390,height:844});await page.locator('#views button').first().click();await snap('mobile')
}finally{await browser.close()}
})()
