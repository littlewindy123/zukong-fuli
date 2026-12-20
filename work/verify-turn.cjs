const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1000,height:810}})
p.on('pageerror',e=>console.log(e));p.on('console',e=>{if(e.type()==='error'||e.text().includes('GPU'))console.log(e.text().slice(0,1100))})
await p.goto(require('url').pathToFileURL(require('path').resolve(process.argv[2]||'../outputs/forma-looks.html')).href)
await p.locator('.card').first().click({timeout:20000})
await p.locator('#edit').waitFor()
await p.locator('#status').waitFor({state:'hidden'})
await p.locator('#views button').nth(4).click()
console.log('GPU',await p.evaluate(()=>{const c=document.querySelector('canvas'),g=c.getContext('webgl2');return [c.width,g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)]}))
const snap=async name=>{await p.screenshot({path:(process.argv[3]||'turnA')+name+'.png',clip:{x:0,y:72,width:655,height:738}})}
await snap('0')
const t=Date.now()
await p.mouse.move(300,450);await p.mouse.down()
for(const [i,x] of [370,425,525,600,120].entries()){await p.mouse.move(x,453);await p.waitForTimeout(200);await snap((i+1)+'')}
await p.mouse.up();await p.waitForTimeout(400);await snap('6')
console.log('ms including 6 screenshots',Date.now()-t)
}finally{await b.close()}
})()
