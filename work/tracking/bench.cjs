const {chromium}=require('playwright'),fs=require('fs'),path=require('path')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1440,height:900}})
 const labels=fs.readFileSync('tracking/markers.txt','utf8').split(/\r?\n/)
 let last=0,a='boot'
 p.on('console',m=>{const s=m.text();if(s.startsWith('B ')){const [_,id,t]=s.split(' ');if(+t-last>7)console.log('at',+t,'+',+t-last,'ms',a);a=labels[+id]||'start';last=+t}else if(m.type()==='error')console.error(s.slice(0,320))})
 p.on('pageerror',e=>console.error(e.stack.slice(0,520)))
 await p.goto(require('url').pathToFileURL(path.resolve('profile.html')).href+'?saved=1')
 await p.waitForFunction(()=>window.portraitUI?.engine||window.portraitUI?.failed,null,{timeout:30000})
 await p.keyboard.press('n');await p.waitForTimeout(1600)
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
