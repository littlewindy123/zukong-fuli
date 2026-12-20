const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),child=require('child_process'),{once}=require('events')
const all=JSON.parse(fs.readFileSync('motion-list.json','utf8').replace(/^\uFEFF/,''))
const montage=[['mist',3,235,417,.232]]
const fps=24,width=1184,height=900
const preview=true
const ffx=process.env.FFMPEG,clock=Date.now()
const extra=preview?['-crf','22','-preset','veryfast']:['-crf','15','-preset','medium']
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
  const gallery=JSON.parse(fs.readFileSync('tracking/first-frames.json','utf8'))
  for (const [key,i,bw,bh,pose] of montage) {
    const fieldW=Math.max(bw*1.41,bh*2.56)
    const fieldH=Math.max(bw*3.31,bh*2.68)
    const h=2*Math.round(width*fieldH/fieldW/2),n=all.find(r=>r[0]===key)[2],total=Math.round(n*fps)
    const meta={i,bw,bh,sw:fieldW,sh:fieldW*h/width,saved:true,floor:false,parlor:false,duration:n,views:[]}
    if(process.argv.includes('stills'))meta.film=gallery[key].film
    gallery[key]=meta
    const encode=async (j,t,bare=false,kind='webp',q=.86)=>p.evaluate(a=>bookPrelude(a),[key,j,t,width,h,bw,bh,bare,kind,q])
    for(let j=0;j<5;j++){
      const v={styled:await encode(j,0),bare:await encode(j,0,true)}
      if(v.bare.length<4000||v.styled.length<4000||errors.length)throw Error('Check covers '+key+' / '+j)
      v.tile=await p.evaluate(a=>bookShot(a),[key,j,pose,216,236,0,1,false,1,false,key==='sweep'?.39:.22])
      v.clearTile=await p.evaluate(a=>bookShot(a),[key,j,pose,216,236,0,1,false,1,false,.22,true])
      if(v.tile===v.clearTile||v.styled===v.bare)throw Error('No weather change '+j)
      meta.views.push(v)
    }
    if(!process.argv.includes('stills')){
      const movie='tracking/warm-'+key+'.mp4'
      stream=openStream(movie)
      for(let r=0;r<total;r++){
        const frame=await encode(i,r/total,false,'jpeg',.96)
        const binary=Buffer.from(frame.split(',')[1],'base64')
        if(!stream.pipe.stdin.write(binary))await once(stream.pipe.stdin,'drain')
      }
      await stream.end()
      meta.film=fs.readFileSync(movie).toString('base64')
    }
    console.log('ready',key,width,h,'bytes',JSON.stringify(meta).length,'elapsed',(Date.now()-clock)/1e3)
    fs.writeFileSync('tracking/expanded-frames.json',JSON.stringify(gallery))
  }
 }finally{
  if(stream&&!stream.pipe.stdin.writableEnded)stream.pipe.stdin.end()
  await browser.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
