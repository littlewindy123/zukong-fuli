const {chromium}=require('playwright');
(async()=>{
let browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
let page=await browser.newPage({viewport:{width:1420,height:900}})
page.on('console',m=>console.log(m.text().slice(0,420)));page.on('pageerror',e=>console.log(e))
await page.goto(require('url').pathToFileURL(require('path').resolve('../outputs/forma.html')).href)
const snap=async tag=>{await page.waitForTimeout(650);await page.screenshot({path:tag+'.png'})}
await snap('demo')
if(!await page.locator('.preset').count())return
await page.locator('#views button').nth(1).click();await snap('top')
await page.locator('#views button').nth(2).click();await snap('side')
await page.setViewportSize({width:390,height:844});await page.locator('#views button').first().click();await snap('mobile')
}finally{await browser.close()}
})()
