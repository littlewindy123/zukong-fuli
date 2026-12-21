const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),child=require('child_process'),{once}=require('events')
const all=JSON.parse(fs.readFileSync('motion-list.json','utf8').replace(/^\uFEFF/,''))
const views=JSON.parse(fs.readFileSync('tracking/first-frames.json','utf8'))
const fps=60,width=1080,height=1350,preview=false
const loc=path.join('tracking','screen-renders')
fs.mkdirSync(loc,{recursive:true})
const targets=process.argv.slice(2)
const layout=targets.length?targets:['overpass','mist','poise','velvet','unison','brace','swivel','tiptoe','sweep','flare','answer','roll','cross','near','mist-clear']
const ffx=process.env.FFMPEG,clock=Date.now()
const extra=preview?['-crf','19','-preset','medium']:['-crf','16','-preset','medium']
function openStream(filename){
 const pipe=child.spawn(ffx,['-loglevel','error','-nostats','-y','-threads','2','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-map','0:v:0','-an','-vf','scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-threads','4',...extra,'-profile:v','high','-g',String(fps/2),'-movflags','+faststart','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-metadata','title=Forma · 收藏动作',filename],{windowsHide:true,stdio:['pipe','ignore','pipe']})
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
  await p.waitForFunction(()=>!!window.bookClean,null,{timeout:40000})
  const stats=[]
  for(const name of layout){
   const natural=name.endsWith('-clear'),key=name.replace(/-clear$/,'')
   const item=all.find(x=>x[0]===key),i=views[key].i,total=Math.round(item[2]*fps)
   const dest=path.join(loc,name+'.mp4'),temp=path.join(loc,name+'.building.mp4')
   if(fs.existsSync(dest)&&!process.env.RENDER_AGAIN){console.log('exists',name);continue}
   const track={name,key,i,fps,total,start:Date.now(),changed:0}
   stats.push(track)
   stream=openStream(temp)
   let last='',min=1e7
   for(let j=0;j<total;j++){
    const phase=j/total
    const detail=key==='sweep'?.085*Math.cos(2*Math.PI*phase)**2:key==='roll'?.09*Math.sin(Math.PI*phase)**2:key==='swivel'?.16*Math.sin(Math.PI*phase)**2:key==='tiptoe'?.11*Math.sin(Math.PI*phase)**2:key==='velvet'?.068*Math.sin(2*Math.PI*phase)**2:key==='unison'?.257*Math.sin(Math.PI*phase)**2:0
    const data=await p.evaluate(a=>bookClean(a),[key,i,phase,width,height,detail,natural])
    const buf=Buffer.from(data.slice(data.indexOf(',')+1),'base64')
    if(buf.length<15000||errors.length)throw Error('No frame '+key+' #'+j)
    min=Math.min(min,buf.length)
    if(data!==last)track.changed++
    last=data
    if(!stream.pipe.stdin.write(buf))await once(stream.pipe.stdin,'drain')
    if(j%45===0||j===total-1){
      track.j=j;track.elapsed=+((Date.now()-track.start)/1000).toFixed(2)
      fs.writeFileSync(path.join(loc,'rendering.json'),JSON.stringify(stats))
    }
   }
   await stream.end()
   if(track.changed<total*.8)throw Error('Check static '+name)
   fs.renameSync(temp,dest)
   console.log(name,track.changed,'frames',track.elapsed,'s min',min)
  }
 }finally{
  if(stream&&!stream.pipe.stdin.writableEnded)stream.pipe.stdin.end()
  await browser.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
