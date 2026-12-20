const {chromium}=require('playwright'),assert=require('assert/strict'),path=require('path'),fs=require('fs')
const data=JSON.parse(fs.readFileSync('motion-list.json','utf8').replace(/^\uFEFF/,'')).filter(a=>a[3]==='X 书签')
const sizes=[[320,560],[360,640],[366,756],[367,766],[371,812],[375,812],[390,844],[428,926],[461,808],[540,896],[621,870],[640,992],[676,920],[768,1024],[844,918],[1024,1200],[1024,760],[1440,900],[780,418],[620,375],[538,338],[568,320],[1040,959]]
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--mute-audio','--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader']})
 const p=await b.newPage({viewport:{width:390,height:844}})
 const failures=[]
 try{
  await p.goto((process.argv.includes('live')?'http://127.0.0.1:5864/forma-feet.html':require('url').pathToFileURL(path.resolve('test-feet.html')).href)+'?saved=1&move=mist')
  await p.waitForFunction(()=>!!window.portraitUI?.engine,null,{timeout:75000})
  await p.evaluate(()=>{portraitUI.playing=false;portraitUI.engine.seek(2.55)})
  await p.waitForTimeout(1120)
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    const spots=await p.evaluate((actions)=>{
      const get=id=>document.getElementById(id)
      const frame=id=>get(id).getBoundingClientRect()
      const collision=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1
      const faults=new Set()
      const before=get('description').textContent
      for(const row of actions){
        get('description').textContent=row[4]
        for(const part of ['name','description','index']){
          const a=frame(part)
          if(!a.width)continue
          for(const target of ['camera','player','repertoireTools','volumes','unfurl']){
            if(collision(a,frame(target)))faults.add(part+' x '+target)
          }
        }
      }
      get('description').textContent=before
      return Array.from(faults)
    },data)
    if(spots.length){failures.push([width,height,...spots])}
    if(spots.length||[390,320,461,640,780].includes(width)){
      await p.waitForTimeout(255)
      await p.screenshot({path:'tracking/label-'+width+'.jpg',quality:92})
    }
  }
  console.log(data.length*sizes.length,'sizes and labels, collisions',JSON.stringify(failures))
  assert.equal(failures.length,0)
 }finally{await b.close()}
})().catch(e=>{console.log(e.stack.slice(0,345));process.exitCode=1})
