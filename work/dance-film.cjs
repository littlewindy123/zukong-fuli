const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),child=require('child_process'),{once}=require('events')
const preview=process.argv.includes('preview')
const fps=preview?25:60,total=Math.round(7.6*fps)
const width=preview?1440:1080,height=preview?1000:1350
const label=preview?'drape':'dance'
const ffx=process.env.FFMPEG,clock=Date.now()
const extra=preview?['-crf','19','-preset','medium']:['-crf','14','-preset','medium']
function openStream(filename){
 const pipe=child.spawn(ffx,['-loglevel','error','-nostats','-y','-threads','2','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-map','0:v:0','-an','-vf','scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-threads','5',...extra,'-profile:v','high','-g',String(fps*2),'-movflags','+faststart','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-metadata','title=Forma · 趾间微动',filename],{windowsHide:true,stdio:['pipe','ignore','pipe']})
 const finished=once(pipe,'close')
 pipe.stderr.on('data',d=>console.log(d.toString().slice(-450)))
 return {pipe,end:async()=>{pipe.stdin.end();const [code]=await finished;if(code)throw Error('Encode error '+code);console.log(filename,fs.statSync(filename).size+' bytes')}}
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--mute-audio','--disable-background-timer-throttling']})
 let stream
 try{
  const p=await browser.newPage({viewport:{width,height}}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,450))});p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,270))})
  await p.goto(require('url').pathToFileURL(path.resolve('study.html')).href)
  await p.waitForFunction(()=>!!window.gestureShot,null,{timeout:30000})
  const metric=[],allname='five-movements.mp4'
  if(!preview)stream=openStream(allname)
  const wanted=process.argv.find(v=>v.startsWith('only='))?.slice(5)?.split(',').map(Number)||[0,1,2,3,4]
  for(const i of wanted){
   if(preview)stream=openStream(label+i+'.mp4')
   let last=null,changed=0
   for(let j=0;j<total;j++){
    const phase=j/total
    const push=Math.sin(Math.PI*phase*.998)**2
    const amount=preview?0:[.07,.09,.12,.06,.16][i]+push*[.125,.30,.34,.37,.38][i]
    const data=await p.evaluate(a=>gestureShot(a),[i,phase,width,height,false,amount,'jpeg',.99,preview?3:2])
    const buf=Buffer.from(data.slice(data.indexOf(',')+1),'base64')
    if(buf.length<25000||errors.length)throw Error('No frame '+i+' / '+j)
    if(data!==last)changed++
    last=data
    if(!stream.pipe.stdin.write(buf))await once(stream.pipe.stdin,'drain')
    if(j%Math.round(total/8)===0||j===total-1){
     metric.push({i,j,kb:Math.round(buf.length/1000),elapsed:Math.round((Date.now()-clock)/1e3)})
     fs.writeFileSync('check-'+label+'-'+i+'-'+j+'.jpg',buf)
     fs.writeFileSync(label+'-encode-state.json',JSON.stringify(metric))
    }
   }
   if(preview)await stream.end()
   console.log('Finished',i,changed+'/'+total,'elapsed',metric.at(-1).elapsed)
   if(changed<total*.8)throw Error('Check animation coverage '+i)
  }
  if(!preview)await stream.end()
 }finally{
  if(stream&&!stream.pipe.stdin.writableEnded)stream.pipe.stdin.end()
  await browser.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
