const {chromium}=require('playwright');
(async()=>{
let browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
let page=await browser.newPage({viewport:{width:1420,height:900}})
page.on('console',m=>console.log(m.text().slice(0,420)));page.on('pageerror',e=>console.log(e))
await page.goto(require('url').pathToFileURL(require('path').resolve('../outputs/forma-studio.html')).href)
const snap=async tag=>{await page.waitForTimeout(650);await page.screenshot({path:tag+'.png'})}
const assert=require('node:assert/strict')
const input=async(key,value)=>{let a=page.locator('#'+key);await a.fill(String(value));await a.dispatchEvent('change')}
let errors=[]
page.on('pageerror',e=>errors.push(e.message))
await page.locator('.preset').nth(1).click()
await page.locator('.tabs button').nth(1).click()
assert.equal(await page.inputValue('#indextoeLength'),'22')
await page.locator('#undo').click();assert.equal(await page.inputValue('#indextoeLength'),'0')
await page.locator('#redo').click();assert.equal(await page.inputValue('#indextoeLength'),'22')
await input('toeGapScale',100);await input('toesFullness',15)
await page.locator('#views button').nth(1).click(); await snap('stress2')
await page.locator('.tabs button').nth(2).click()
await page.locator('[data-prop=nail]').nth(3).click();await input('heelPadding',100);await input('edge',11);await input('nailWidth',7);await input('texture',96);await page.locator('#views button').nth(5).click();await snap('polish')
await page.locator('#views button').nth(4).click();await snap('sole2')
await page.locator('#sides button').first().click();await page.click('#wire');await page.click('#spin')
await page.waitForTimeout(350);await page.click('#spin');await page.click('#reset')
await page.locator('.tabs button').first().click()
await input('width',85);await input('length',265);await input('arch',85);await input('rise',65)
await page.mouse.move(485,420);await page.mouse.down();await page.mouse.move(558,447,{steps:4});await page.mouse.up()
await page.mouse.wheel(0,-75)
let [download]=await Promise.all([page.waitForEvent('download'),page.click('#save')])
console.log('Export',download.suggestedFilename(),require('fs').statSync(await download.path()).size,errors)
assert.deepEqual(errors,[])
}finally{await browser.close()}
})()
