const {chromium}=require('playwright')
const assert=require('assert')
;(async()=>{
let browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
let p=await browser.newPage({viewport:{width:1320,height:876}})
let errors=[]
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))});p.on('pageerror',e=>errors.push(e.message))
let click=async(s,i=0)=>await p.locator(s).nth(i).click()
let snap=async tag=>{await p.waitForTimeout(940);await p.screenshot({path:tag+'.png'})}
let ready=async()=>await p.waitForFunction(()=>document.querySelectorAll('#grid5 img').length===5&&!document.querySelector('#backToEdit').disabled,null,{timeout:65000})
await p.goto('http://127.0.0.1:5864/forma-anatomy.html');await ready()
console.log(await p.locator('#views button').allTextContents(),await p.locator('.tabs button').allTextContents())
await click('#boardAngles button',5);await ready();await click('.study',2)
await click('.tabs button',3);await snap('editfull')
const input=p.locator('#calf')
console.log('calf value',await input.inputValue())
await input.press('ArrowLeft');assert.equal(await input.inputValue(),12)
await click('#undo');assert.equal(await input.inputValue(),13)
await click('#views button',6);await snap('editcalf')
await click('#views button',5);await click('.tabs button',2);await snap('edittoes')
await click('#views button',0);await click('#choose button',0);await snap('editoblique')
await p.setViewportSize({width:390,height:844})
await click('#views button',7);await click('.tabs button',3);await snap('editmobile')
await click('#compare');await ready();await snap('gallerymobile')
console.log('errors',errors);assert.equal(errors.length,0)
}finally{await browser.close()}
})()
