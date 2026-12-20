const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--mute-audio']})
const p=await browser.newPage({viewport:{width:540,height:656}}),errors=[]
p.on('pageerror',e=>errors.push(e.stack.slice(0,320)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,330))})
try{
await p.goto(require('url').pathToFileURL(path.resolve('study.html')).href)
await p.waitForFunction(()=>!!window.costumeReview,null,{timeout:52000})
const results={},seen={},series=['bloom','cross','sweep','flare','brace','swivel','tiptoe','velvet','unison','poise','mist','source']
let n=0,diff=0
for(const turn of [0,1,2,3]){
 for(const i of (turn%2?[4,1,3,2,0]:[0,3,2,4,1])){
  const list=turn===0?series:turn===1?[...series].reverse():turn===2?['velvet','brace','bloom','sweep','cross','source','unison','swivel','poise','mist','flare']:['unison','brace','bloom','velvet','flare','mist','poise','cross','sweep','source']
  for(const key of list){
    const plain=turn===2
    const data=await p.evaluate(a=>window.costumeReview(a),[key,i,plain])
    const {photo,...properties}=data
    assert.equal(properties.profile,i);assert.equal(properties.lacquer,plain||key==='poise'||key==='mist'?1:0)
    const isMirror=['velvet','unison'].includes(key),isCoast=['brace','swivel','tiptoe'].includes(key)
    assert.equal(properties.mirror,isMirror)
    assert.equal(properties.kind,key==='mist'?3:isMirror?2:isCoast?1:0)
    assert.equal(properties.tint,isMirror?6:isCoast?5:i)
    const id=i+'-'+key
    for(const row of properties.visible){
      if(plain&&!isCoast)assert.equal(row.gear.length,0)
      if(isCoast||isMirror&&!plain)assert(row.gear.length>0)
      assert.equal(row.plateCount,isMirror&&!plain?0:5)
    }
    if(!plain){
       if(results[id]){
         assert.deepEqual(properties,results[id])
         if(seen[id]!==photo)diff++
       }else{results[id]=properties;seen[id]=photo}
    }
    n++
  }
 }
 console.log(turn,n,'outfit states',diff,'render differences')
}
assert.deepEqual(errors,[])
console.log('PASS',n,'states verified',diff,'possible pixel deltas on repeat')
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
