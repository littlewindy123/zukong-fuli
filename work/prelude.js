 // A silent, local render of the same rig covers shader warm-up. The
 // on-screen lens matches the live gate, including the portrait offset.
 const warmScenes=/*WARM_SCENES*/{}
 const artStills=/*MOTION_STILLS*/[]
 const thumbnail=i=>app.reference?app.proofFrame(i).right:app.motion&&warmScenes[app.move]&&(!app.plain||warmScenes[app.move].views[i].clearTile)?warmScenes[app.move].views[i][app.plain?'clearTile':'tile']:app.motion&&artStills[i]?artStills[i][app.plain?'natural':'tile']:sheets[i][app.plain?'natural':'tile']
 function syncTiles(){
  buttons.forEach((b,i)=>{const src=thumbnail(i);if(b.firstChild.getAttribute('src')!==src)b.firstChild.src=src})
 }
 const intros=/*INTRO_DATA*/[]
 const filmGates=[[249,320],[233,254],[234,234],[217,214],[226,222]]
 let opening=null,openingLook=-1,openingName='',openingSeconds=7.6
 function previewGate(){
  if(!opening)return
  const plate=warmScenes[openingName]
  if(plate){
   const r=innerWidth/innerHeight,phone=r<=1.001
   const {bw,bh,sw,sh,saved}=plate
   const trim=saved?(phone?1.29:1.145):(phone?1.16:1.145)
   const width=plate.parlor?(phone?Math.max(bw*1.09,bh*r*1.35):Math.max(bw,bh*r)*1.15):plate.floor?(phone?Math.max(bw*1.11,bh*r*1.39):Math.max(bw,bh*r)*1.15):saved&&phone?Math.max(bw*1.067,bh*r*1.315):Math.max(bw,bh*r)*trim
   const cut=openingName==='poise'?324:openingName==='sweep'?294:openingName==='answer'?340:342
   const dx=phone?0:openingName==='mist'?.012:plate.parlor?(openingName==='velvet'?-.044:0):plate.floor?.043:saved?.051:.039,dy=phone?(openingName==='mist'?-.064:plate.parlor?-.079:plate.floor?-.083:saved?Math.min(-.072,cut*r/width-.5):-.12):0
   const w=sw/width*innerWidth,h=sh/width*innerWidth
   const left=(.5-dx)*innerWidth-.5*w,top=(.5+dy)*innerHeight-.5*h
   Object.assign(opening.style,{width:w+'px',height:h+'px',left:left+'px',top:top+'px'})
   opening.style.maskImage=h+top<innerHeight||top>0?'linear-gradient(transparent,black 6%,black 94%,transparent)':''
   return
  }
  const [w,h]=filmGates[app.index]
  const r=innerWidth/innerHeight,portrait=r<=1.001
  const windowWidth=Math.max(w,h*r*(portrait?1.48:1.24))
  const scale=2.5*h/windowWidth
  const H=Math.max(scale*innerWidth,innerWidth/1.44*1.10,innerHeight*1.026)
  const W=1.44*H
  const x=Math.max(innerWidth-W,Math.min(0,(portrait?.5:.537)*innerWidth-.5*W))
  const y=Math.max(innerHeight-H,Math.min(0,(portrait?.397:.5)*innerHeight-.405*H))
  Object.assign(opening.style,{width:W+'px',height:H+'px',left:x+'px',top:y+'px'})
 }
 function clearIntro(){
  if(!opening)return
  opening.pause?.();opening.removeAttribute('src');opening.load?.();opening.remove()
  opening=null;openingLook=-1;openingName=''
 }
 function previewPlayback(){
  if(!opening||app.engine||app.plain||opening.tagName!=='VIDEO')return
  opening.playbackRate=app.rate
  const visible=!document.hidden&&!document.querySelector('dialog[open]')
  if(visible&&app.playing)opening.play().catch(()=>{})
  else opening.pause()
 }
 function openingMoment(){
  const meta=warmScenes[app.move],n=Number(Q.get('poseFrame'))
  if(!app.engine&&!app.reference&&app.motion&&!app.playing&&!app.startDismissed&&app.move==='source'&&Q.get('move')==='source'&&Number.isInteger(n)&&n>=1&&Q.get('still')==='1'){
    const take=takesUI[app.index]
    return Math.min(take.n-1,n-1)/take.fps
  }
  if(app.engine||app.reference||!app.motion||app.playing||app.startDismissed||!meta||app.move!==Q.get('move')||!Number.isInteger(n)||n<1||Q.get('still')!=='1')return null
  const total=Math.round(meta.duration*60)
  return meta.duration*Math.min(total-1,n-1)/total
 }
 app.startMoment=openingMoment
 function beginIntro(){
  const campaign=warmScenes[app.move]
  if(app.engine||app.reference||!app.motion||(!campaign&&(!intros[app.index]||app.move!=='bloom'))){
   clearIntro()
   return
  }
  if(openingName!==app.move||openingLook!==app.index||!!opening?.dataset?.bare!==app.plain){
   clearIntro()
   openingName=app.move;openingSeconds=campaign?.duration||7.6
   const film=campaign?(campaign.i===app.index?campaign.film:null):intros[app.index]
   const view=campaign?campaign.views[app.index]:artStills[app.index]
   const movie=document.createElement(app.plain||!film?'img':'video')
   movie.id='motionIntro'
   if(app.plain||!film){
    movie.alt='';movie.dataset.bare=app.plain?'1':''
    movie.src=view[app.plain?'bare':'styled']
    movie.classList.add('visible')
    get('plate').append(movie);opening=movie;openingLook=app.index
    previewGate();return
   }
   if(view){movie.poster=view.styled;movie.classList.add('visible')}
   movie.muted=movie.defaultMuted=true
   movie.loop=true;movie.playsInline=true;movie.disablePictureInPicture=true;movie.preload='auto'
   movie.setAttribute('aria-hidden','true')
   movie.addEventListener('loadeddata',()=>movie.classList.add('visible'),{once:true})
   movie.addEventListener('error',()=>{if(movie===opening&&movie.hasAttribute('src'))clearIntro()})
   opening=movie;openingLook=app.index
   get('plate').append(movie)
   const moment=openingMoment()
   if(moment!=null)movie.addEventListener('loadedmetadata',()=>{if(openingMoment()!=null&&movie===opening)movie.currentTime=moment},{once:true})
   movie.src='data:video/mp4;base64,'+film
  }
  previewGate()
  previewPlayback()
 }
 app.previewTime=()=>openingLook===app.index&&openingName===app.move&&opening&&opening.readyState>=2&&!app.reference&&app.motion?Math.max(0,opening.currentTime%openingSeconds):0
 document.addEventListener('visibilitychange',previewPlayback)
 for(const sheet of document.querySelectorAll('dialog'))sheet.addEventListener('toggle',previewPlayback)
