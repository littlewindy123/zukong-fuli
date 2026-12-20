const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
let p=await b.newPage({viewport:{width:520,height:1000}})
p.on('pageerror',e=>console.log(e));p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,2100))})
await p.goto(require('url').pathToFileURL(require('path').resolve('../outputs/forma-looks.html')).href)
await p.waitForFunction(()=>!!window.take,null,{timeout:15000})
let cache=fs.existsSync('catalog.json')?JSON.parse(fs.readFileSync('catalog.json')):{}
for(let i of (process.argv[2]||'01234').split('').map(Number)){
 for(let j of (process.argv[3]||'012').split('').map(Number)){
 const img=await p.evaluate(([i,j])=>window.take(i,j),[i,j])
 cache[i+'-'+j]=img
 fs.writeFileSync('look'+i+'-'+j+'.webp',Buffer.from(img.split(',')[1],'base64'))
 console.log(i,j,img.length)
 fs.writeFileSync('catalog.json',JSON.stringify(cache))
 }
}
}finally{await b.close()}
})()
