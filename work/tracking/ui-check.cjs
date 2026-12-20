const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--mute-audio']})
 try{
 const p=await b.newPage({viewport:{width:1440,height:850}}),problems=[]
 p.on('pageerror',e=>{problems.push(e.message);console.log(e.stack.slice(0,390))})
 p.on('console',m=>{if(m.type()==='error'){problems.push(m.text().slice(0,130));console.log(m.text().slice(0,260))}})
 const link=process.argv[2]==='live'?'http://127.0.0.1:5864/forma-feet.html':require('url').pathToFileURL(path.resolve('test-feet.html')).href
 await p.goto(link+'?move=cross&look=2')
 await p.waitForFunction(()=>window.portraitUI?.engine||window.portraitUI?.failed,null,{timeout:42000})
 assert(await p.evaluate(()=>!!portraitUI.engine))
 const shot=async(name,delay=460)=>{await p.waitForTimeout(delay);await p.screenshot({path:'tracking/ui-'+name+'.jpg',quality:94})}
 await shot('cross',1210)
 const pick=async(k)=>{await p.locator('#chooseMove').click();await p.locator('.motionPick[data-move='+k+']').click()}
 await p.keyboard.press('k')
 await shot('sheet')
 await p.getByRole('button',{name:'舒展与编排'}).click()
 await p.locator('#moveCycle').click()
 await p.locator('.motionPick[data-move=fan]').click()
 assert(await p.evaluate(()=>!!portraitUI.cycle&&portraitUI.move==='fan'))
 await p.locator('#nextMove').click();assert.equal(await p.evaluate(()=>portraitUI.move),'roll')
 await shot('roll',1000)
 await p.keyboard.press('n');await p.keyboard.press('n');assert.equal(await p.evaluate(()=>portraitUI.move),'near')
 await p.locator('#unfurl').hover();await p.mouse.down();await p.waitForTimeout(410)
 assert(await p.evaluate(()=>document.querySelector('#unfurl').getAttribute('aria-pressed')==='true'));await p.mouse.up()
 await p.locator('#nextMove').click()
 await p.locator('#play').click()
 await p.locator('#poseSwitch').click()
 assert(await p.evaluate(()=>portraitUI.reference))
 await p.locator('#poseSwitch').click()
 await p.locator('#loop').click()
 await p.locator('#chooseMove').click();await p.locator('#motionTabs button').first().click()
 await p.locator('.motionPick[data-move=ripple]').click()
 for(const [w,h] of [[390,844],[320,560],[800,435],[1080,710],[1440,850]]){
  await p.setViewportSize({width:w,height:h})
  await p.waitForTimeout(180)
  const test=await p.evaluate(()=>{
    let ids=['chooseMove','nextMove','openSync','unfurl','camera','player','volumes','caption','poseSwitch','styled','plain','openProofs','compare','info','expand']
    const check=ids.filter(id=>{const r=document.getElementById(id).getBoundingClientRect();return r.width&&r.height})
    const bad=[]
    for(const [j,a] of check.entries()){
     const box=document.getElementById(a).getBoundingClientRect()
     if(box.left<-.5||box.right>innerWidth+.5||box.top<-.5||box.bottom>innerHeight+.5)bad.push('out '+a)
     for(const d of check.slice(j+1)){
       if((a==='camera'&&d==='compare')||(a==='chooseMove'&&d==='nextMove'))continue
       const z=document.getElementById(d).getBoundingClientRect()
       if(Math.min(box.bottom,z.bottom)-Math.max(box.top,z.top)>3&&Math.min(box.right,z.right)-Math.max(box.left,z.left)>3)bad.push([a,d])
     }
    }
    return bad
  })
  console.log('viewport',w,h,JSON.stringify(test))
  if(w==390||w==1440)await shot(String(w),540)
  if(w==390){
   await p.locator('#chooseMove').click();await shot('mobile-dialog',350)
   await p.locator('#leaveMotion').click()
  }
 }
 console.log('PASS',await p.evaluate(()=>[portraitUI.move,portraitUI.index,portraitUI.cycle,portraitUI.playing]),'errors',problems.length)
 assert(!problems.length)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
