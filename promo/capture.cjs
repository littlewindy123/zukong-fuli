const {chromium}=require('playwright'),{once}=require('events'),cp=require('child_process'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
const work=process.env.FORMA_WORK||path.resolve('../work')
const a=process.argv.slice(2),proof=a[0]==='test'
const choose=a.slice(1)
const curves={
 'glint':t=>[4,3+61*t,.104-.23*t,.045+.05*t,1.063+.058*t,.057,-.026,false],
 'bow':t=>[1,1+66*t,-.293+.513*t,-.119+.173*t,1.155-.052*t,.14,-.047,false],
 'cat':t=>[3,21+80*t,.213-.49*t,.036+.026*t,.973+.05*t,-.036,-.17,false],
 'clear':t=>[3,21+80*t,.213-.49*t,.036+.026*t,.973+.05*t,-.036,-.17,true],
 'petal':t=>[0,5+53*t,-.106+.246*t,-.035+.065*t,1.119+.038*t,-.119,.065,false],
 'mirror':t=>[2,123+98*t,-.14+.244*t,-.12+.056*t,1.145+.125*t,.172,.091,false],
 'end':t=>[4,17+41*t,-.3+.485*t,.16-.235*t,1.12-.12*t,.032,.028,false],
}
fs.mkdirSync(proof?'proof':'shots',{recursive:true})
const fps=60,count=144
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu','--disable-background-timer-throttling','--use-angle=d3d11','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1080,height:1350}}),errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,275))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external')})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320))})
 await p.goto(pathToFileURL(path.join(work,'study.html')).href)
 await p.waitForFunction(()=>!!window.campaignShot,null,{timeout:40000})
 for(const [name,fn] of Object.entries(curves)){
  if(choose.length&&!choose.includes(name))continue
  let pipe,done
  if(!proof){
   const dest=path.resolve('shots/'+name+'.mp4')
   pipe=cp.spawn(process.env.FFMPEG||"ffmpeg",['-v','error','-nostdin','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-an','-vf','crop=1080:1350,scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-crf','12','-preset','veryfast','-threads','4','-g','30','-movflags','+faststart','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',dest],{windowsHide:true,stdio:['pipe','ignore','inherit']})
   done=once(pipe,'close')
  }
  const frames=proof?[0,71,143]:Array.from({length:count},(_,j)=>j)
  try{
  for(const j of frames){
    const t=j/(count-1),spec=fn(t)
    const [w,h]=spec[0]===2?[1800,1350]:[1080,1438]
    const scale=proof?.4:1
    const image=await p.evaluate(a=>campaignShot(a),[...spec,Math.round(w*scale),Math.round(h*scale)])
    const buf=Buffer.from(image.split(',')[1],'base64')
    if(errors.length||buf.length<7000)throw Error(JSON.stringify(errors.slice(-2)))
    if(proof)fs.writeFileSync('proof/'+name+'-'+j+'.jpg',buf)
    else if(!pipe.stdin.write(buf))await once(pipe.stdin,'drain')
  }
  }finally{if(pipe){pipe.stdin.end();if((await done)[0])throw Error('encoder')}}
  console.log('Ready',name,frames.length)
 }
}finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,390));process.exitCode=1})
