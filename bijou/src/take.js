import {save as persist} from './save.js'
import {blend,captureRays} from './motion.js'
import {min,max,clamp} from './math.js'

const $=s=>document.querySelector(s)
const vals=['x','z','yaw','base','bend','shin','bank','sway','twist','fan','heel']
const key='Forma.Bijou.Tape.1'
const edges=['hallux','little','gather']
// Keep the 16/19/27-value recordings readable. A fold can blend into
// another action, so store its weight on that foot rather than a mode ID.
const pack=q=>[...vals.map(k=>q[k]||0),...q.digits,...edges.map(k=>q[k]||0),
  ...(q.trace||q.foldRetake?captureRays.map(k=>q[k]||0):[]),
  ...(q.foldRetake?[q.foldRetake]:[])].map(x=>Math.round(x*100)/100)
const unpack=a=>Object.assign(Object.fromEntries(vals.map((v,i)=>[v,a[i]])),{digits:a.slice(vals.length,16)},
  Object.fromEntries(edges.map((v,i)=>[v,clamp(a[16+i]||0,0,100)])),
  a.length>=27?Object.fromEntries(captureRays.map((v,i)=>[v,clamp(a[19+i],i===7?-26:i?-12:0,i===7?24:i===6?20:(i?12:1))])):null,
  a.length===28?{foldRetake:a[27]}:null)
function validPose(a){
  return Array.isArray(a)&&[16,19,27,28].includes(a.length)&&
    a.every(x=>Number.isFinite(x)&&Math.abs(x)<=400)&&
    (a.length!==28||(a[27]>=0&&a[27]<=1))
}
const MAX=24,HZ=36
// A take stores only joint positions and their time, never footage, browser
// permissions or a microphone. A reversible loop closes arbitrary start/end poses.
function tape(data){
  if(!Array.isArray(data)||data.length<2||data.length>MAX*HZ+6)return null
  let prev=-1,span=0,wide=false
  const frames=[]
  for(const f of data){
     if(!Array.isArray(f)||f.length!==3||!Number.isFinite(f[0])||f[0]<prev||f[0]<0||f[0]>MAX+.2)return null
     if(!f.slice(1).every(validPose))return null
     span=prev=f[0];wide=wide||f[1][3]>46||f[2][3]>46
     frames.push({t:f[0],pose:[unpack(f[1]),unpack(f[2])]})
  }
  if(span<.15)return null
  function read(j,at){
     let t=at%(span*2);if(t>span)t=2*span-t
     let lo=0,hi=frames.length-1
     while(hi-lo>1){const m=(hi+lo)>>1;if(frames[m].t>t)hi=m;else lo=m}
     const a=frames[lo],b=frames[hi]
     return blend(a.pose[j],b.pose[j],clamp((t-a.t)/max(.001,b.t-a.t)))
  }
  return {duration:span*2,span,read,wide,frames:frames.length,data}
}
export function director(ctrl,ui,canvas,wake){
 let capture=null,elapsed=0,limit=0
 const start=$('#track'),clip=$('#my-take'),flag=$('#ticker')
 let movie=null,stream=null,started=0,countdown=0
 function badge(){
    start.classList.toggle('active',!!capture)
    $('#track-name').textContent=capture?'停止录制':'录动作'
    $('#keys-record span').textContent=capture?'停止录制':'录动作'
    $('#keys-record').classList.toggle('active',!!capture)
    clip.disabled=!ctrl.clip||!!capture
    $('#take-name').textContent=ctrl.clip?'回放 '+ctrl.clip.span.toFixed(1)+'s':'回放'
    flag.hidden=!(capture||movie)
    flag.dataset.active=movie?'video':'pose'
    $('#video').setAttribute('aria-pressed',String(!!movie))
    $('#video').dataset.tip=movie?'停止录像 · V':'录制无界面视频 · V'
    $('#video').setAttribute('aria-label',$('#video').dataset.tip)
    $('#rec-kind').textContent=movie?'录像':'录动作'
 }
 function frame(dt){
    if(capture){
       elapsed+=dt
       if(elapsed+1.e-6>=limit){
          limit=elapsed+1/HZ-.0011
          capture.push([Math.round(elapsed*1000)/1000,...ctrl.poses.map(pack)])
       }
       if(elapsed>=MAX)stop()
    }
    if(capture||movie){
       const sec=capture?elapsed:(performance.now()-started)*.001
       $('#rec-time').textContent=sec.toFixed(1)+'s'
    }
 }
 function stop(){
    if(!capture)return
    const data=capture;capture=null
    const stored=tape(data)
    if(stored){
       ctrl.clip=stored
       let saved=true
       try{localStorage.setItem(key,JSON.stringify(data))}catch(e){saved=false}
       ui.notice(saved?'动作已保存在本机，可在「动作」中回放':'已录下动作，本次打开期间可回放',2150)
    }else ui.notice('时间太短，未覆盖上一次动作')
    badge()
 }
 function begin(){
    if(movie){ui.notice('先停止录像，再录制关节动作');return}
    if(capture){stop();return}
    if(ctrl.mode==='custom')ui.mode('still')
    capture=[];limit=elapsed=0;frame(0);badge();wake()
    ui.notice('开始录动作，点顶部红点结束，最长 24 秒',2350)
 }
 function video(){
    if(movie){movie.stop();return}
    if(capture){ui.notice('先完成动作录制，再导出视频');return}
    if(!window.MediaRecorder||!canvas.captureStream){ui.notice('当前浏览器不支持录像');return}
    let chunks=[]
    try{
       const types=['video/mp4;codecs=avc1.42E02A','video/mp4;codecs=avc1.4D002A','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm']
       const mimeType=types.find(v=>MediaRecorder.isTypeSupported(v))
       if(!mimeType)throw Error('recording unsupported')
       stream=canvas.captureStream(30)
       const rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:14800000})
       let failed=false
       const clean=()=>{
          clearTimeout(countdown)
          stream?.getTracks().forEach(k=>k.stop());stream=movie=null
          badge();wake()
       }
       rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
       rec.onerror=()=>{failed=true;clean();ui.notice('浏览器的视频编码器不可用')}
       rec.onstop=async()=>{
          clean()
          if(failed||!chunks.length){ui.notice('录制过短或编码失败');return}
          const ext=mimeType.includes('mp4')?'mp4':'webm'
          const blob=new Blob(chunks,{type:mimeType.split(';')[0]})
          try{ui.notice(await persist(blob,'Forma-'+Date.now()+'.'+ext),3200)}
          catch{ui.notice('无法保存录像，请检查可用空间')}
       }
       rec.start(1000)
       started=performance.now();movie=rec
       countdown=setTimeout(()=>{if(rec.state==='recording')rec.stop()},60000)
       frame(0);badge();wake()
       ui.notice('录像中，按 V 或点红点结束，最长 60 秒',2150)
    }catch(e){stream?.getTracks().forEach(k=>k.stop());stream=movie=null;badge();ui.notice('当前环境无法录制视频')}
 }
 try{ctrl.clip=tape(JSON.parse(localStorage.getItem(key)))}catch(e){}
 start.onclick=begin
 clip.onclick=()=>{if(ctrl.clip)ui.mode('custom')}
 flag.onclick=()=>{if(capture)stop();else if(movie?.state==='recording')video()}
 $('#video').onclick=video
 document.addEventListener('keydown',e=>{
   if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
   if(e.key.toLowerCase()==='v')video()
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&movie?.state==='recording')movie.stop()})
 badge()
 return {frame,stop,begin,video,decode:tape,use(clip){ctrl.clip=clip;badge()},get tracking(){return !!capture},get filming(){return !!movie},get active(){return !!(capture||movie)}}
}
