const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),child=require('child_process'),{once}=require('events')
const opts=process.argv.slice(2)
const ffx=process.env.FFMPEG
const film=opts.includes('full')
const size=+(opts.find(v=>v.startsWith('z='))?.slice(2)||2)
const summary=JSON.parse(fs.readFileSync('tracking/matched.json','utf8'))
const seconds=Date.now()
const stages=[
 [0,7,13,16,19,21,24,30,35,37,39,42,46,53,60,78,91,111,152,198,239,264,288,305],
 [178,196,222,246],
 [0,32,77,98,131,137,162,175,183,195,218,241],
 [105,115,125,128,130,134,150,157,164,168,170,175,201,218,230,238],
 [0,15,32,43,53,58,62,67]]
function openStream(filename,fps){
 const ff=child.spawn(ffx,['-v','error','-nostats','-y','-threads','2','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-an','-vf','scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-threads','5','-crf','12','-preset','medium','-profile:v','high','-g','30','-movflags','+faststart','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',filename],{windowsHide:true,stdio:['pipe','ignore','pipe']})
 const fin=once(ff,'close')
 ff.stderr.on('data',d=>console.log(String(d).slice(-400)))
 return {ff,async end(){ff.stdin.end();let [status]=await fin;if(status)throw Error('ffmpeg failed '+status)}}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--mute-audio','--disable-background-timer-throttling']})
 const target=opts.find(v=>v.startsWith('only='))?.slice(5).split(',').map(Number)||[3,0,2,1,4]
 const prefix=opts.find(v=>v.startsWith('tag='))?.slice(4)||'r'
 try{
  const p=await b.newPage({viewport:{width:900,height:1100}})
  let problems=[]
  p.on('pageerror',e=>{problems.push(e.message);console.log(e.stack.slice(0,325))})
  p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,240));problems.push(1)}})
  await p.goto(require('url').pathToFileURL(path.resolve('study.html')).href)
  await p.waitForFunction(()=>!!window.readCapture,null,{timeout:32000})
  for(const i of target){
   if(opts.includes('contact')&&i>0){
    const sample=await p.evaluate(i=>contactSeries(i),i)
    fs.writeFileSync('tracking/'+prefix+i+'-contact.json',JSON.stringify(sample))
   }
   const stats=summary[i],w=stats.size[0]*size,h=stats.size[1]*size
   const seq=film?Array.from({length:stats.n},(_,n)=>n+stats.start):stages[i]
   const records={}
   const destination='tracking/'+prefix+i
   const stream=film?openStream(destination+'model.mp4',stats.fps):null
   try{
    for(const j of seq){
     const sample=stages[i].includes(j)
     const data=await p.evaluate(v=>readCapture(v),[i,j-stats.start,w,h,'jpeg',.994,sample||opts.includes('measure'),opts.includes('bare')])
     const buf=Buffer.from(data.image.split(',')[1],'base64')
     if(buf.length<8700||problems.length)throw Error('render error '+i+'/'+j)
     if(stream&&!stream.ff.stdin.write(buf))await once(stream.ff.stdin,'drain')
     if(sample)fs.writeFileSync(destination+'-'+j+'.jpg',buf)
     if(data.audit)records[j]=data.audit
    }
   }finally{if(stream)await stream.end()}
   fs.writeFileSync(destination+'-eval.json',JSON.stringify({size,records}))
   console.log('clip',i,'frames',seq.length,'elapsed',((Date.now()-seconds)/1e3).toFixed(1))
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
