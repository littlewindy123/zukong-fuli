const {chromium}=require('playwright'),fs=require('fs'),child=require('child_process'),{once}=require('events')
const allStart=Date.now()
const fps=60,total=384,width=1080,height=1350
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--mute-audio','--disable-background-timer-throttling']})
 let pipe
 try{
 const p=await browser.newPage({viewport:{width,height}})
 p.on('pageerror',e=>console.log(e.stack.slice(0,480)));p.on('console',m=>{if(['error'].includes(m.type()))console.log(m.text().slice(0,900))})
 await p.goto(require('url').pathToFileURL(require('path').resolve('study.html')).href)
 await p.waitForFunction(()=>!!window.grabFrame,null,{timeout:35000})
 const filename='five-views.mp4'
 pipe=child.spawn(process.env.FFMPEG,['-hide_banner','-loglevel','error','-nostats','-y','-threads','2','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-map','0:v:0','-an','-vf','scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-threads','5','-preset','medium','-profile:v','high','-g',String(fps*2),'-crf','15','-movflags','+faststart','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-metadata','title=Forma · 光影集',filename],{windowsHide:true,stdio:['pipe','ignore','pipe']})
 const success=once(pipe,'close')
 pipe.stderr.on('data',d=>console.log(d.toString().slice(-500)))
 const meter=[]
 for(let i=0;i<5;i++){
  let last
  for(let j=0;j<total;j++){
   const data=await p.evaluate(a=>grabFrame(a),[i,j/total,width,height,false,'film','jpeg',.993])
   if(data===last)throw Error('Repeated frame '+i+' / '+j)
   last=data
   const bytes=Buffer.from(data.split(',')[1],'base64')
   if(bytes.length<40000)throw Error('No frame '+i+' / '+j)
   if(!pipe.stdin.write(bytes))await once(pipe.stdin,'drain')
   if(j%96===0||j===total-1){
    meter.push({i,j,kb:Math.round(bytes.length/1000),elapsed:Math.round((Date.now()-allStart)/1e3)})
    fs.writeFileSync('check-film-'+i+'-'+j+'.jpg',bytes)
    fs.writeFileSync('encode-state.json',JSON.stringify(meter))
    console.log(meter.at(-1))
   }
  }
 }
 pipe.stdin.end()
 const [code]=await success
 if(code!==0)throw Error('Encode error '+code)
 fs.copyFileSync(filename,'../outputs/forma-film.mp4')
 console.log('Film ready',fs.statSync(filename).size,'bytes')
 }finally{
 if(pipe&&!pipe.stdin.writableEnded)pipe.stdin.end()
 await browser.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
