const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),child=require('child_process'),{once}=require('events')
const preview=process.argv.includes('test'),all=JSON.parse(fs.readFileSync('motion-list.json','utf8').replace(/^\uFEFF/,''))
const montage=[['sweep',3],['flare',2],['answer',1],['roll',0],['cross',3],['near',4]]
const fps=60,width=preview?640:1080,height=preview?800:1350
const label=preview?'proof':'saved',name='tracking/'+label+'-book.mp4'
const ffx=process.env.FFMPEG,clock=Date.now()
const extra=preview?['-crf','19','-preset','medium']:['-crf','15','-preset','medium']
function openStream(filename){
 const pipe=child.spawn(ffx,['-loglevel','error','-nostats','-y','-threads','2','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-map','0:v:0','-an','-vf','scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-threads','5',...extra,'-profile:v','high','-g',String(fps*2),'-movflags','+faststart','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-metadata','title=Forma · 收藏动作',filename],{windowsHide:true,stdio:['pipe','ignore','pipe']})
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
  const metric=[]
  if(!preview)stream=openStream(name)
  let totalFrames=0
  for(const [k,[key,i]] of montage.entries()){
   const item=all.find(r=>r[0]===key),total=Math.round(item[2]*fps)
   let last=null,changed=0
   const testFrames=[0,.155,.30,.47,.59,.75,.89].map(t=>Math.floor(t*total))
   for(let r=0;r<(preview?testFrames.length:total);r++){
    const j=preview?testFrames[r]:r
    const phase=j/total
    const alpha=k===0||preview?1:.5-.5*Math.cos(Math.min(1,(j+1)/13)*Math.PI)
    const detail=key==='sweep'?.085*Math.cos(2*Math.PI*phase)**2:key==='roll'?.09*Math.sin(Math.PI*phase)**2:0
    const data=await p.evaluate(a=>bookShot(a),[key,i,phase,width,height,k,montage.length,true,alpha,j+1===total,detail])
    const buf=Buffer.from(data.slice(data.indexOf(',')+1),'base64')
    if(buf.length<12000||errors.length)throw Error('No frame '+k+' / '+j)
    if(data!==last)changed++
    last=data
    if(!preview&&!stream.pipe.stdin.write(buf))await once(stream.pipe.stdin,'drain')
    totalFrames++
    if(preview||j%Math.round(total/8)===0||j===total-1){
     metric.push({key,i,j,totalFrames,kb:Math.round(buf.length/1000),elapsed:Math.round((Date.now()-clock)/1e3)})
     fs.writeFileSync('tracking/'+label+'-'+key+'-'+r+'.jpg',buf)
     fs.writeFileSync('tracking/'+label+'-state.json',JSON.stringify(metric))
    }
   }
   console.log('Finished',key,changed,'elapsed',metric.at(-1).elapsed)
   if(!preview&&changed<total*.8)throw Error('Check animation coverage '+i)
  }
  if(!preview)await stream.end()
 }finally{
  if(stream&&!stream.pipe.stdin.writableEnded)stream.pipe.stdin.end()
  await browser.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
