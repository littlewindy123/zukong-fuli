;(()=>{
const photos=JSON.parse($('#photos').textContent||'{}'),storage='forma.looks.local.1'
const book=$('#book'),editor=$('#edit'),box=$('#settings')
const tag=i=>String(i+1).padStart(2,'0'),specRatios=[1.26,1.84,1.04]
const swatches=['#eaded0','#deebe4','#e9ddd3','#e3e3ec','#e8dcd8']
const on=(selector,i)=>all(selector).forEach((el,k)=>{el.classList.toggle('active',i===k);el.setAttribute('aria-pressed',i===k)})
const slots=defaults.map(c=>({...c})),history=defaults.map(()=>({past:[],future:[]}))
const choices={
 shoe:['赤足','黑金厚底','可可贝壳','银色蝶结',null,'薄荷交叉带','香槟缠带'],
 anklet:['不佩戴','金色细链','银色细链','珍珠链'],
 ornament:['基础款','加配饰'],
 skirt:['奶油缎裙','杏色褶裙','黑色丝绒裙','雾灰百褶裙','蓝色牛仔裙'],
 sock:['不穿袜','轻薄黑丝','自然肤色丝袜','白色蕾丝短袜','黑色长筒袜','奶白罗纹中筒袜'],
 pose:['右脚向前','左脚向前','右脚斜伸','左脚斜伸','自然分立']
}
const ranges={
 hem:['裙摆高度',582,686,' mm'],stance:['两脚外移',-9,36,' mm'],angle:['脚尖外转',-7,16,'°'],
 legLength:['腿长比例',-9,9],calf:['小腿围',-17,17],ankleSize:['踝围',-14,14],thigh:['大腿围',-14,14],
 length:['足长',215,267,' mm'],width:['前掌宽度',80,108,' mm'],arch:['足弓高度',-76,96],rise:['脚背高度',-76,92],
 waist:['足腰宽度',-18,19],hind:['足跟宽度',-15,17],footFat:['足部饱满度',-52,55],
 toesLength:['整体趾长',-14,13],toesFullness:['足趾粗细',-13,13],toeGapScale:['趾间距',-60,46],
 texture:['皮肤纹理',0,100],relief:['肌腱与静脉',0,100],flush:['局部红润度',0,100],finish:['表面光泽',0,100],
 nailWidth:['甲面宽度',-12,14],edge:['甲缘长度',-1,10,' mm']
}
names.forEach((n,i)=>{ranges[n+'Length']=[['拇趾','第二趾','第三趾','第四趾','小趾'][i]+'长度',-20,23]})
const shadeLabels={skin:['珍珠白','暖杏','蜜糖','琥珀','焦糖','深棕'],nail:['自然色','淡粉','珊瑚红','灰紫','湖蓝','墨黑','莓红','奶白']}
const isThong=c=>c.shoe===1||c.shoe===2
let sheet=0,view=0,tab=0,bookY=0,pose=null,zoom=1,px=0,py=0,spinning=false,raf=0,last=0,base=null,loadId=0,toastTime=0,sliding=0,needsBuild=false
const touches=new Map()
const fillKey='forma.softlight.fill.v1'
try{
 const saved=localStorage.getItem(fillKey)
 if(saved!==null&&Number.isFinite(Number(saved)))fillPercent=clamp(Number(saved),0,200)
}catch{}
setLights(0)
$('#light').onclick=()=>{
 setLights((lighting+1)%moods.length)
 $('#light span').textContent=moods[lighting][0]
 render()
}
function exposureControl(){
 return '<div class="row"><label for="fillPower">镜头补光</label><output for="fillPower">'+fillPercent+'%</output></div><input type="range" id="fillPower" min="0" max="200" step="5" value="'+fillPercent+'"><div class="fillTips"><span>所有穿搭共用</span><button type="button" id="restoreFill">恢复 100%</button></div>'
}
function setFill(x,preview){
 fillPercent=x
 beautyFill.intensity=moods[lighting][9]*x*.01
 $('#fillPower').value=x
 $('output[for="fillPower"]').value=x+'%'
 if(preview){drawMotion()}else{
  try{localStorage.setItem(fillKey,String(x))}catch{}
  render()
 }
}
box.addEventListener('click',e=>{if(e.target.id==='restoreFill')setFill(100,false)})
box.addEventListener('change',e=>{if(e.target.id==='fillPower')setFill(e.target.valueAsNumber,false)})
function toast(text){
 const el=$('#notify');el.textContent=text;el.hidden=false
 clearTimeout(toastTime);toastTime=setTimeout(()=>el.hidden=true,2350)
}
try{
 const data=JSON.parse(localStorage.getItem(storage)||'[]')
 slots.forEach((s,i)=>{
  const val=data[i]||{}
  for(const [k,[,a,b]] of Object.entries(ranges))if(Number.isFinite(val[k])&&val[k]>=a&&val[k]<=b)s[k]=val[k]
  for(const [k,m] of Object.entries({...choices,skin:colors,nail:nails}))if(Number.isInteger(val[k])&&m[val[k]])s[k]=val[k]
  if(i===0&&s.arch===84&&s.rise===40){s.arch=defaults[0].arch;s.rise=defaults[0].rise}
  if(isThong(s))s.sock=0
 })
}catch{}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function store(){
 slots[current]={...state}
 try{localStorage.setItem(storage,JSON.stringify(slots))}catch{toast('浏览器未开启本地存储，本次修改仅在当前页面保留。')}
 $('#undo').disabled=!history[current].past.length;$('#redo').disabled=!history[current].future.length
}
function snapshot(before){
 if(!same(before,state)){
  let h=history[current]
  h.past.push(before);if(h.past.length>60)h.past.shift()
  h.future.length=0;store()
 }
}
function album(){
 on('#chooser button',sheet)
 $('#cards').innerHTML=styleTable.map(([name,desc,like],i)=>{
  const pic=photos[i+'-'+sheet]||photos[i+'-0']
  const edited=!same(slots[i],defaults[i])
  return `<button class="card" data-look="${i}" style="--paper:${swatches[i]};--ratio:1 / ${specRatios[sheet]}"><span class="photo"><span class="index">${tag(i)}</span>${pic?'<img alt="'+name+'" src="'+pic+'">':''}</span><span class="titleLine"><strong>${name}</strong><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round"><path d="M5 19 19 5M6 5h13v13"/></svg></span><small>${desc}</small><span class="ref">${edited?'已保存修改 · 图示原款':'参考作品 · '+like+' 万赞'}</span></button>`
 }).join('')
 all('.card').forEach((b,i)=>b.onclick=()=>open(i,true))
}
$('#references').innerHTML=styleTable.map(([title,,like,id,type,note],i)=>`<div><a href="https://www.douyin.com/${type}/${id}" target="_blank" rel="noopener noreferrer">${tag(i)}　${title} · ${like} 万赞 ↗</a><p>${note}</p></div>`).join('')
all('#chooser button').forEach((b,i)=>b.onclick=()=>{sheet=i;album()})
$('#switch').innerHTML=styleTable.map(([name],i)=>`<button title="${name}" aria-label="${name}">${tag(i)}</button>`).join('')
all('#switch button').forEach((b,i)=>b.onclick=()=>open(i,false))
function opts(k,name){
 const locked=k==='sock'&&isThong(state)
 return '<h3>'+name+'</h3><div class="opts">'+choices[k].map((label,i)=>!label?'':`<button class="opt ${state[k]===i?'active':''}" aria-pressed="${state[k]===i}" data-key="${k}" data-value="${i}" ${locked&&i?'disabled':''}>${label}</button>`).join('')+'</div>'+(locked?'<p class="tip">夹趾鞋需赤脚穿着，换成横带凉鞋即可搭配袜子。</p>':'')
}
function chips(k,a,name){
 return '<h3>'+name+'</h3><div class="chips">'+a.map((c,i)=>`<button class="chip ${i===state[k]?'active':''}" aria-pressed="${i===state[k]}" data-key="${k}" data-value="${i}" style="--sw:${c}" aria-label="${shadeLabels[k][i]}" title="${shadeLabels[k][i]}"></button>`).join('')+'</div>'
}
function number(k){return (k==='edge'?((state[k]+1)/10).toFixed(1):state[k])+(ranges[k][3]||'%')}
function sliders(...keys){
 return keys.map(k=>{
  let [label,min,max]=ranges[k]
  return `<div class="row"><label for="${k}">${label}</label><output for="${k}">${number(k)}</output></div><input type="range" id="${k}" min="${min}" max="${max}" value="${state[k]}">`
 }).join('')
}
/*PERFORM*/
function settings(){
 const [name,desc]=styleTable[current]
 $('#count').textContent='LOOK '+tag(current)+' / 05'
 $('#title').textContent=name
 $('#desc').textContent=desc
 on('#tabs button',tab);on('#switch button',current)
 const line='<div class="cut"></div>'
 box.innerHTML=tab===4?motionHTML():tab===0?opts('shoe','鞋履')+opts('anklet','脚链')+opts('ornament','鞋饰与趾戒')+opts('pose','站姿')+sliders('stance','angle'):
 tab===1?opts('skirt','半裙')+sliders('hem')+line+opts('sock','袜子与丝袜'):
 tab===2?'<h3>腿部比例</h3>'+sliders('legLength','thigh','calf','ankleSize')+line+'<h3>脚型</h3>'+sliders('length','width','arch','rise','waist','hind','footFat')+line+'<h3>足趾</h3>'+sliders('toesLength','toesFullness','toeGapScale',...names.map(n=>n+'Length')):
 exposureControl()+chips('skin',colors,'肤色')+chips('nail',nails,'趾甲颜色')+sliders('nailWidth','edge')+line+'<h3>皮肤细节</h3>'+sliders('texture','relief','flush','finish')
}
function assetChange(k,v){
 if(k==='sock'&&isThong(state)&&v)return
 if(state[k]===v)return
 commit()
 const before={...state}
 state[k]=v
 if(isThong(state)&&state.sock){state.sock=0;toast('夹趾凉鞋已切换为赤脚穿着')}
 snapshot(before);settings()
 if(k==='skirt')view=1
 if(k==='sock'&&v>=3)view=4
 if((k==='shoe'||k==='anklet'||k==='ornament'||k==='nail')&&view===1)view=0
 refresh(true)
}
box.addEventListener('click',e=>{const b=e.target.closest('[data-key]');if(b&&!b.disabled)assetChange(b.dataset.key,+b.dataset.value)})
box.addEventListener('input',e=>{
 const r=e.target;if(r.id==='fillPower'){setFill(r.valueAsNumber,true);return}
 if(!ranges[r.id])return
 base??={...state};state[r.id]=r.valueAsNumber
 r.previousElementSibling.lastElementChild.value=number(r.id)
 clearTimeout(sliding)
 needsBuild=true
 sliding=setTimeout(()=>{if(!editor.hidden&&needsBuild){rebuild();render(true)}},95)
})
box.addEventListener('change',commit)
function commit(){
 clearTimeout(sliding)
 if(!base)return
 snapshot(base);base=null
 if(needsBuild)rebuild()
 render(false)
}
function recall(from,to){
 commit();const h=history[current];if(!h[from].length)return
 h[to].push({...state});state=h[from].pop();store();settings();refresh(true)
}
$('#undo').onclick=()=>recall('past','future')
$('#redo').onclick=()=>recall('future','past')
$('#reset').onclick=()=>{commit();const before={...state};state={...defaults[current]};snapshot(before);settings();refresh(true);toast('已重置当前穿搭')}
all('#tabs button').forEach((b,i)=>b.onclick=()=>{
 if(tab===4&&i===4)return
 if(tab===4)stopAction()
 commit();tab=i;settings()
 $('aside').scrollTop=0
 if(i===1)frame(1)
 else if(i===2)frame(4)
 else if(i===0||i===3)frame(0)
 else if(i===4){frame(3);syncMotion()}
})
function rebuild(){
 if(raiseFoot||acting||shoeSnapshot){stopAction();if(tab===4)settings()}
 needsBuild=false
 buildLook()
}
let motionFrame=0,orbitX=0,orbitY=0,orbitId=0,orbitTime=0
function easeOrbit(t){
 orbitId=0
 if(!pose||editor.hidden){orbitX=orbitY=orbitTime=0;return}
 const dt=orbitTime?clamp(t-orbitTime,1,50):13
 orbitTime=t
 const k=Math.abs(orbitX)+Math.abs(orbitY)<.001?1:1-Math.exp(-dt/18)
 pose[0]+=orbitX*k;pose[1]=clamp(pose[1]+orbitY*k,.055,1.33)
 orbitX*=1-k;orbitY*=1-k
 if(!acting&&!spinning)render(true)
 if(k<1)orbitId=requestAnimationFrame(easeOrbit)
 else orbitTime=0
}
function clearOrbit(){
 cancelAnimationFrame(orbitId);orbitId=orbitX=orbitY=orbitTime=0
}
function drawMotion(){
 if(!motionFrame)motionFrame=requestAnimationFrame(()=>{motionFrame=0;render(true)})
}
function render(low=false){
 if(!low){
  cancelAnimationFrame(motionFrame);motionFrame=0
 }
 if(!display||editor.hidden||!pose)return
 const W=stage.clientWidth,H=stage.clientHeight
 if(W<4||H<4)return
 const density=Math.min(W<680?1.65:1.2,1512/Math.max(W,H))
 if(renderer.getPixelRatio()!==density||canvas.width!==Math.floor(W*density)||canvas.height!==Math.floor(H*density)){
  renderer.setPixelRatio(density);renderer.setSize(W,H,false)
 }
 const [a,e,size,x,y,z]=pose
 const top=$('#switch').offsetTop+$('#switch').offsetHeight+6,bottom=H-$('#views').offsetTop+7
 const left=$('#toolrow').offsetLeft+$('#toolrow').offsetWidth+4
 const uw=Math.max(.66*W,W-left-14),uh=Math.max(.58*H,H-top-bottom)
 const spanY=[417,1256,438,392,734][view]*(view===1?1+state.legLength*.006:1)
 const w=Math.max(size*W/uw,spanY*W/uh)/zoom,h=w*H/W
 studioCamera(cam,a,e,w,h,x,y,z)
 const ox=w*(px+(left-14)*.5)/W,oy=h*(py+(top-bottom)*.5)/H
 cam.left-=ox;cam.right-=ox;cam.top+=oy;cam.bottom+=oy
 cam.updateProjectionMatrix();if(!highQuality){renderer.render(scene, cam)}else{studioFrame()}
}
function stop(){
 clearOrbit();spinning=false;cancelAnimationFrame(raf)
 $('#spin').classList.remove('active');$('#spin').setAttribute('aria-pressed',false)
}
function frame(i){
 stop();view=i;pose=presetCamera(current,view);px=py=0;zoom=1
 on('#views button',i);render()
}
function refresh(resetView=false){
 rebuild()
 if(resetView||!pose)frame(view);else render()
}
function open(i,fromBook,preview=false){
 if(tab===4)stopAction()
 commit();stop();touches.clear()
 if(fromBook){bookY=window.scrollY;view=sheet;tab=0}
 current=i;state={...slots[i]}
 $('#book').hidden=$('#topIntro').hidden=true
 editor.hidden=$('#topEdit').hidden=false
 window.scrollTo(0,0);$('aside').scrollTop=0
 store();settings();$('#status').hidden=false
 const ticket=++loadId
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(editor.hidden||ticket!==loadId)return
  try{refresh(true);if(preview)$('#perform').click()}catch(e){console.error(e);toast('模型加载遇到问题，可尝试重置本套。')}
  finally{$('#status').hidden=true}
 }))
}
function home(){
 if(tab===4)stopAction()
 if(editor.hidden){window.scrollTo(0,0);return}
 commit();stop();loadId++;touches.clear()
 editor.hidden=$('#topEdit').hidden=true
 book.hidden=$('#topIntro').hidden=false
 album();window.scrollTo(0,bookY)
}
$('#home').onclick=home
$('#logo').onclick=e=>{e.preventDefault();home()}
all('#views button').forEach((b,i)=>b.onclick=()=>{if(display)frame(i)})
$('#fit').onclick=()=>{if(display)frame(view)}
function magnify(s,dx=0,dy=0){
 const old=zoom;zoom=clamp(zoom*s,.38,5.8)
 px=dx+(px-dx)*zoom/old;py=dy+(py-dy)*zoom/old
 drawMotion()
}
$('#plus').onclick=()=>magnify(1.22)
$('#minus').onclick=()=>magnify(1/1.22)
function roll(now){
 if(!spinning)return
 pose[0]+=Math.min(.06,(now-last)*.00040);last=now;render(true);raf=requestAnimationFrame(roll)
}
$('#spin').onclick=()=>{
 if(!pose)return
 if(spinning){stop();render();return}
 spinning=true;last=performance.now()
 $('#spin').classList.add('active');$('#spin').setAttribute('aria-pressed',true)
 raf=requestAnimationFrame(roll)
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 if(!pose)return
 stop();canvas.setPointerCapture(e.pointerId)
 touches.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button!==0||e.shiftKey})
}
function pinch(){
 const [a,b]=touches.values()
 return Math.hypot(a.x-b.x,a.y-b.y)
}
canvas.onpointermove=e=>{
 const p=touches.get(e.pointerId);if(!p||!pose)return
 const d=touches.size===2?pinch():0
 const x=e.clientX-p.x,y=e.clientY-p.y
 p.x=e.clientX;p.y=e.clientY
 if(d>1){px+=x*.5;py+=y*.5;magnify(pinch()/d);return}
 if(p.pan){px+=x;py+=y}
 else{
  orbitX-=x*.006;orbitY+=y*.0048
  if(!orbitId)orbitId=requestAnimationFrame(easeOrbit)
  return
 }
 drawMotion()
}
canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>{
 touches.delete(e.pointerId)
}
canvas.addEventListener('wheel',e=>{
 e.preventDefault()
 const box=canvas.getBoundingClientRect()
 magnify(Math.exp(-clamp(e.deltaY,-200,200)*.0014),e.clientX-box.left-box.width*.5,e.clientY-box.top-box.height*.5)
},{passive:false})
new ResizeObserver(()=>{
 if(editor.hidden||!pose||!stage.clientHeight||!stage.clientWidth)return
 const expected=Math.floor(stage.clientWidth*renderer.getPixelRatio())
 if(canvas.width!==expected||canvas.height!==Math.floor(stage.clientHeight*renderer.getPixelRatio())){drawMotion()}
}).observe(stage)
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey){
  if(!editor.hidden&&['z','y'].includes(e.key.toLowerCase())){
   e.preventDefault();$(e.shiftKey||e.key.toLowerCase()==='y'?'#redo':'#undo').click()
  }
  return
 }
 if(e.altKey||e.repeat)return
 if(e.key==='Escape')home()
 if(/^[1-5]$/.test(e.key))open(+e.key-1,!book.hidden)
 if(!editor.hidden&&e.code==='Space'&&!e.target.closest('button,input')){e.preventDefault();$('#perform').click()}
 if(!editor.hidden&&e.key.toLowerCase()==='f')$('#fit').click()
})
$('#save').onclick=()=>{
 if(!pose||editor.hidden)return
 commit();stop();pauseAction();render()
 const output=document.createElement('canvas')
 output.width=canvas.width;output.height=canvas.height
 const c=output.getContext('2d'),w=output.width,h=output.height
 const bg=c.createRadialGradient(.48*w,.69*h,0,.48*w,.69*h,.74*Math.hypot(w,h))
 bg.addColorStop(0,'#fffcf7');bg.addColorStop(.85,'#ece6df');bg.addColorStop(1,'#e0d8d0')
 c.fillStyle=bg;c.fillRect(0,0,w,h);c.drawImage(canvas,0,0)
 output.toBlob(blob=>{
  if(!blob){toast('导出失败，请重试');return}
  const a=document.createElement('a');a.download='Forma-'+tag(current)+'-'+styleTable[current][0]+'.png';a.href=URL.createObjectURL(blob);a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 },'image/png')
}
if(window.formaStart)sheet=window.formaStart[0]
else sheet=Math.max(0,all('#chooser button').findIndex(b=>b.classList.contains('active')))
album()
if(window.formaStart){$('#notify').hidden=true;open(window.formaStart[1],true)}
else if(new URLSearchParams(location.search).get('motion')==='1')open(0,true,true)
})()
}
start().catch(e=>{
 window.formaProblem=true; console.error(e.stack)
 const n=document.getElementById('notify')
 if(n){n.hidden=false;n.textContent='图册可正常浏览。3D 编辑需要支持 WebGL 2 的浏览器。'}
})
