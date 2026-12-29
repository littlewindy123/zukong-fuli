import {save as persist} from './save.js'
import {contours} from './morph.js'
const $=s=>document.querySelector(s)
const key='Forma.Bijou.Scene.v1.'
const numbers=(a,n,lo,hi)=>Array.isArray(a)&&a.length===n&&a.every(v=>between(v,lo,hi))
const between=(x,a,b)=>Number.isFinite(x)&&a<=x&&x<=b
const check=(x,fields)=>x&&Object.entries(fields).every(([name,[a,b]])=>between(x[name],a,b))
const indices=(x,fields)=>x&&Object.entries(fields).every(([name,k])=>Number.isInteger(x[name])&&between(x[name],-1,k))
const arms={lift:[0,122],pitch:[-28,20],roll:[-12,14],turn:[0,22],reach:[-67,62],out:[0,75]}
const body={width:[-9,9],arch:[-6,6],crown:[-5,5],round:[-9,9],ankle:[-8,8],calf:[-10,10]}
const light=['power','blur','warm','vein','grain','glow','density']
// Import numerical studio settings only. No links, scripts or third-party
// images are loaded from an exchanged look. A performance travels with its pose.
function valid(data,tape){
  if(data?.format!=='Forma-Bijou-1')return false
  const d=data.scene
  if(!indices(d,{selected:2,current:4,stance:3,room:3,material:10,gem:7,finish:7,display:3,shoe:3}))return false
  if([d.selected,d.room,d.material,d.gem,d.finish,d.display,d.shoe].some(n=>n<0))return false
  if(!['still','wave','fan','step','rise','pair','sole','cross','stride','seated','bloom','glide','fold','lotus','rock','point','unwind','custom'].includes(d.mode))return false
  if(!between(d.time,0,1e9)||![.5,1,1.5].includes(d.speed))return false
  if(d.window!==undefined&&typeof d.window!=='boolean')return false
  if(!d.tuning||!light.every(name=>between(d.tuning[name],0,100)))return false
  if(!['limb','playing','guide','touch'].every(k=>typeof d[k]==='boolean'))return false
  if(!Array.isArray(d.shapes)||d.shapes.length!==2||!d.shapes.every(v=>check(v,body)&&numbers(v.lengths,5,-8,8)))return false
  // Scenes predating the extended contours carry the neutral values.
  if(!d.shapes.every(v=>contours.every(([k,,lo,hi])=>!(k in v)||between(v[k],lo,hi))))return false
  if(d.hold){
    if(d.mode==='still'||d.playing||!Array.isArray(d.hold.sample)||d.hold.sample.length!==2)return false
    if(!Array.isArray(d.hold.edit)||d.hold.edit.length!==2)return false
    const fields={x:[-285,285],z:[-238,238],yaw:[-77,77],bank:[-45,45],base:[-1,210],heel:[-2,32],fan:[-25,120],
         sway:[-58,58],bend:[-74,67],shin:[-65,65],twist:[-53,53]}
    if(!d.hold.sample.every(p=>check(p,fields)&&!p.anchor&&numbers(p.digits,5,-86,86)))return false
    if(!d.hold.sample.every(p=>(p.trace===undefined||between(p.trace,0,1))&&(p.knuckle===undefined||between(p.knuckle,-12,20))&&
       (p.distal===undefined||between(p.distal,-26,24))&&
       (p.foldRetake===undefined||between(p.foldRetake,0,1))&&
       [0,1,2,3,4].every(i=>p['ray'+i]===undefined||between(p['ray'+i],-12,12))))return false
    if(!d.hold.edit.every(v=>check(v,{...arms,fan:[-19,100],heel:[0,25]})&&numbers(v.digits,5,-80,80)))return false
  }
  if(!Array.isArray(d.state)||d.state.length!==2||!d.state.every(v=>check(v,{fan:[-19,100],heel:[0,25]})&&numbers(v.digits,5,-80,80)&&Object.entries(arms).every(([k,[a,b]])=>v[k]===undefined||between(v[k],a,b))))return false
  for(const v of [...d.state,...(d.hold?.sample||[]),...(d.hold?.edit||[])]){
     for(const key of ['hallux','little','gather'])if(key in v&&!between(v[key],0,100))return false
  }
  const c=d.cam
  if(!c||![0,1,2,3,4,5,7,8,9,10,11,12,13,14,15,16,17,18,19].includes(c.selection)||!numbers(c.position,3,-140,140))return false
  if(!check(c,{el:[-60,60],az:[-1e6,1e6],zoom:[.74,4]}))return false
  if(c.custom&&!check(c.custom,{yaw:[-360,360],elev:[-11,60],span:[100,1540],dist:[200,2800],x:[-150,150],height:[-100,300],depth:[-136,136]}))return false
  if(d.mode==='custom'&&!tape.decode(data.motion))return false
  return true
}
export function lookBook(env,ctrl,cam,ui,lab,tape,cinema,wake){
 const modal=$('#collection'),slots=$('#slots'),status=$('#book-status')
 let current=null,photo=null,armed=null,confirmTimer=0
 const items=Array(6).fill(null)
 const explain='点空位收藏，点缩略图载入。导出文件只含造型和动作参数。'
 const button=$('#book')
 function saveNames(d){
   const label=(key,id)=>$('[data-'+key+'="'+id+'"]').textContent.trim()
   return d.shoe?label('wear',d.shoe):d.material?$('[data-sock="'+d.material+'"]').getAttribute('aria-label'):$('[data-color="'+d.finish+'"]').getAttribute('aria-label')
 }
 function snapshot(){
   const d=ui.capture()
   d.touch=false;d.hidden=false;d.tab=null
   return {format:'Forma-Bijou-1',scene:d,motion:d.mode==='custom'?ctrl.clip?.data:null}
 }
 function smallPicture(){
   if(photo)return photo
   const canvas=env.renderer.domElement
   const a=document.createElement('canvas')
   a.width=360;a.height=208
   try{
      env.frame({...cam.view,offset:0,offsetY:0},env.settings.time.value,true)
      const ratio=Math.max(a.width/canvas.width,a.height/canvas.height)
      const w=ratio*canvas.width,h=ratio*canvas.height
      const ctx=a.getContext('2d')
      ctx.imageSmoothingQuality='high'
      ctx.drawImage(canvas,(360-w)/2,(208-h)/2,w,h)
      photo=a.toDataURL('image/jpeg',.88)
   }finally{env.frame(cam.view,env.settings.time.value,true)}
   return photo
 }
 function load(data){
    if(!valid(data,tape)){status.textContent='无法读取这份造型，当前设置已保留';return}
    if(data.scene.mode==='custom')tape.use(tape.decode(data.motion))
    const d={...data.scene,hidden:false,tab:null,touch:false}
    ui.recall(d);modal.close()
    ui.notice('已载入造型 · '+saveNames(d),1800)
 }
 function confirm(action,fn){
   if(armed===action){clear();fn();return}
   clear();armed=action;armed.classList.add('confirm')
   status.textContent=action.classList.contains('slot-clear')?'再点一次红色按钮移除这格造型':'再点一次红色按钮，用当前造型替换这一格'
   confirmTimer=setTimeout(clear,4200)
 }
 function clear(){
   clearTimeout(confirmTimer);armed?.classList.remove('confirm');armed=null;status.textContent=explain
 }
 function store(i,item){
   items[i]=item
   try{
      if(item)localStorage.setItem(key+i,JSON.stringify(item))
      else localStorage.removeItem(key+i)
      status.textContent=item?'已保存到本机第 '+(i+1)+' 格':'已移除这一格的造型'
   }catch{status.textContent='本机存储空间不足，仅本次打开有效。可以先导出造型。'}
   render(i)
 }
 function render(i){
    const data=items[i],tile=slots.children[i],main=tile.querySelector('.slot-image'),img=main.querySelector('img')
    const replace=tile.querySelector('.slot-update'),remove=tile.querySelector('.slot-clear')
    replace.hidden=remove.hidden=!data
    img.hidden=!data
    if(data)img.src=data.preview;else img.removeAttribute('src')
    main.querySelector('.empty').hidden=!!data
    tile.querySelector('.slot-number').textContent='0'+(i+1)
    tile.querySelector('.slot-meta span').textContent=data?saveNames(data.scene):'空位'
    main.setAttribute('aria-label',data?'载入第 '+(i+1)+' 格造型':'收藏到第 '+(i+1)+' 格')
    const write=()=>store(i,{...current,preview:smallPicture()})
    main.onclick=()=>{clear();if(data)load(data);else write()}
    replace.onclick=()=>confirm(replace,write)
    remove.onclick=()=>confirm(remove,()=>store(i,null))
 }
 for(let i=0;i<items.length;i++){
    const fragment=$('#slot-ui').content.cloneNode(true)
    slots.append(fragment)
    try{
       const item=JSON.parse(localStorage.getItem(key+i))
       if(item&&valid(item,tape)&&typeof item.preview==='string'&&item.preview.startsWith('data:image/jpeg;base64,'))items[i]=item
    }catch{}
    render(i)
 }
 function open(){
    if(cinema.active||lab.round||modal.open)return
    if(tape.active){ui.notice('先结束录制，即可收藏造型');return}
    current=snapshot();photo=null;clear()
    if(!valid(current,tape)){ui.notice('当前姿态正在切换，请稍后再试');return}
    modal.showModal()
 }
 $('#book-look').onclick=button.onclick=open
 $('#close-book').onclick=()=>modal.close()
 modal.addEventListener('click',e=>{
    const p=modal.getBoundingClientRect()
    if(e.target===modal&&(e.clientX<p.left||e.clientY<p.top||e.clientX>p.right||e.clientY>p.bottom))modal.close()
 })
 modal.addEventListener('close',()=>{clear();current=photo=null;wake()})
 $('#export-scene').onclick=async()=>{
    const blob=new Blob([JSON.stringify(current)],{type:'application/json'})
    try{status.textContent=await persist(blob,'Forma-look-'+Date.now()+'.json')}
    catch{status.textContent='无法导出，请检查可用空间'}
 }
 const file=$('#infile')
 $('#import-scene').onclick=()=>file.click()
 file.onchange=async()=>{
    const f=file.files?.[0];file.value=''
    if(!f)return
    try{
       if(f.size>512000)throw Error('size')
       const input=JSON.parse(await f.text())
       if(modal.open)load(input)
    }catch{status.textContent='文件无法读取，请选择模拟器导出的 JSON 造型文件'}
 }
 window.addEventListener('keydown',e=>{
    if(modal.open){
       e.stopImmediatePropagation()
       if(['KeyL','Escape'].includes(e.code)){e.preventDefault();if(!e.repeat)modal.close()}
       return
    }
    if(e.code==='KeyL'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.repeat&&!lab.round&&!cinema.active){e.preventDefault();open()}
 },true)
 return {open,get active(){return modal.open},snapshot,valid:data=>valid(data,tape)}
}
