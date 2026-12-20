const designs=[
 {name:'宽掌低弓',code:'01',id:'',source:'',basis:'宽掌、厚脚背、低足弓，拇趾向第二趾偏。',fit:'足长与掌宽均为演示设定。',toe:[5,1,5,9,6],params:{length:234,width:103,rise:57,arch:-72,anklePadding:17,heelPadding:12,footFat:19,ballPadding:34,toesLength:-8,toesFullness:6,toeGapScale:-22,skin:1,nail:3,finish:58,edge:3,nailWidth:6,forefootTaper:-3,archWidth:9,heelWidth:5,bigtoeProminence:2.3,bigtoeHeading:3,bigtoeTipHeading:5,bigtoePulpWidth:9,indextoeJointHeight:.7,rounding:6}},
 {name:'长掌饱满',code:'02',id:'',source:'',basis:'足长 263 mm、宽 105 mm，脚背较高，轮廓饱满。',fit:'长宽取自作品摘要，脚背高度按描述估计。',toe:[-4,5,18,19,16],params:{length:263,width:105,rise:74,arch:18,anklePadding:41,heelPadding:54,ballPadding:51,footFat:53,toesLength:-7,toesFullness:10,toesPulp:10,toeGapScale:-9,skin:0,nail:2,finish:48,edge:0,nailWidth:3,archWidth:5,heelWidth:9,forefootTaper:2,bigtoeJointWidth:6,rounding:34}},
 {name:'薄掌长趾',code:'03',id:'',source:'',basis:'足长 265 mm、宽 99 mm，前掌偏薄，整体偏瘦。',fit:'长宽取自作者自述，第二趾较长是设计选择。',toe:[-7,20,10,1,-6],params:{length:265,width:99,rise:-27,arch:48,anklePadding:-56,heelPadding:-29,ballPadding:-58,footFat:-43,toesLength:7,toesFullness:-9,toesPulp:-3,toeGapScale:27,skin:1,nail:0,finish:39,edge:1,nailWidth:-6,archWidth:-12,heelWidth:-11,forefootTaper:10,bigtoeTaper:9,indextoeJointHeight:.85,rounding:14}},
 {name:'窄掌低背',code:'04',id:'',source:'',basis:'窄脚、低脚背、低足弓，试穿 45 码。',fit:'鞋码无法确定足长，长宽均为演示设定。',toe:[16,0,-7,-10,-15],params:{length:277,width:93,rise:-76,arch:-75,anklePadding:-30,heelPadding:-34,ballPadding:-21,footFat:-25,toesLength:4,toesFullness:-6,toeGapScale:-27,skin:2,nail:0,finish:37,edge:0,nailWidth:-2,archWidth:4,heelWidth:-5,forefootTaper:11,bigtoeShaftWidth:5,rounding:-12}},
 {name:'厚背高弓',code:'05',id:'',source:'',basis:'足长 255 mm、宽 100 mm，宽脚、高脚背。',fit:'长宽取自作品摘要。高足弓为单独设计。',toe:[-9,7,13,6,-4],params:{length:255,width:100,rise:88,arch:86,anklePadding:4,heelPadding:12,ballPadding:12,footFat:6,toesLength:2,toesFullness:3,toeGapScale:46,skin:1,nail:4,finish:55,edge:4,nailWidth:4,archWidth:-10,heelWidth:-6,forefootTaper:-7,bigtoeTipHeading:-3,littletoeTipHeading:8,toesPulp:2,rounding:27}}
]
const defaults=designs.map(d=>({...initial,...d.params,...Object.fromEntries(names.map((id,j)=>[id+'Length',d.toe[j]]))}))
let current=0,mode=0,tab=0,dragStart,spin=false,state={...defaults[0]},past=[],future=[]
const edits=defaults.map(x=>({...x})),histories=defaults.map(()=>[[],[]])
function recallLocal(){
 try{
 const cache=JSON.parse(localStorage.getItem('forma.variants.v1')||'[]')
 for(let [i,e] of edits.entries()){
 for(let k in e)if(Number.isFinite(cache[i]?.[k])&&Math.abs(cache[i][k])<500)e[k]=cache[i][k]
 if(![1,-1].includes(e.side)||!colors[e.skin]||!nails[e.nail])edits[i]={...defaults[i]}
 }
 }catch{}
}
function keep(){
 edits[current]={...state}
 histories[current]=[past,future]
 try{localStorage.setItem('forma.variants.v1',JSON.stringify(edits))}catch{}
}
function openStudy(i){
 finish();stop()
 current=i;state={...edits[i]};[past,future]=histories[i]
 select('#choose button',i)
 $('#studyName').textContent=designs[i].code+'　'+designs[i].name
 $('#sourceNote').innerHTML=designs[i].basis+' '+designs[i].fit+' <a href="https://www.douyin.com/video/'+designs[i].id+'" target="_blank" rel="noopener noreferrer">原作品 ↗</a>'
 panel();sync()
}
let boardAngle=0,boardBusy=false,neutral=false
const bank=new Map()
async function compare(){
 if(boardBusy)return
 finish();stop();keep()
 boardBusy=true
 const target=$('#gallery')
 target.hidden=false
 const board=$('#grid5'),saved=state,oldWire=lines.visible
 lines.visible=false
 const [a,e,r,cy,cz,aspect]=[[.47,.97,110,44,5,1.68],[0,1.5707,92,0,0,1.83],[1.57,.10,158,64,0,.81],[.17,1.19,72,18,93,1.06]][boardAngle]
 const other=new T.OrthographicCamera(-r,r,r*aspect,-r*aspect,1,1800)
 renderer.setPixelRatio(1);renderer.setSize(410,Math.round(410*aspect),false)
 grid.visible=false;shadow.visible=true;shadow.material.opacity=.78;underside.intensity=0
 board.style.setProperty('--aspect','1 / '+aspect)
 board.innerHTML=designs.map((d,i)=>`<article><button class="study" data-i="${i}" title="编辑${d.name}"><b>${d.code}</b><span style="aspect-ratio:var(--aspect)"></span><strong>${d.name}</strong><small>${edits[i].length} × ${edits[i].width} mm</small></button><div class="proof">${d.basis}<br>${d.fit}</div><div class="footlinks"><a href="https://www.douyin.com/video/${d.id}" target="_blank" rel="noopener noreferrer">资料 ↗</a><button class="enter" data-i="${i}">编辑 →</button></div></article>`).join('')
 const btns=all('#gallery button');btns.forEach(b=>b.disabled=true)
 select('#boardAngles button',boardAngle)
 $('#uniform').classList.toggle('active',neutral)
 $('#uniform').setAttribute('aria-pressed',neutral)
 for(let i=0;i<5;i++){
  const d=edits[i]
  state={...d,side:1,...(neutral?{skin:1,nail:0,finish:46,texture:78}:{})}
  const key=JSON.stringify([boardAngle,state])
  if(!bank.has(key)){
   $('#progress').textContent='正在渲染 '+(i+1)+' / 5'
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   deform()
   const z=boardAngle===3?state.length*.365:cz
   other.position.set(800*Math.sin(a)*Math.cos(e),cy+800*Math.sin(e),z+800*Math.cos(a)*Math.cos(e));other.lookAt(0,cy,z)
   renderer.render(scene,other)
   if(bank.size>45)bank.delete(bank.keys().next().value)
   bank.set(key,canvas.toDataURL('image/webp',.95))
  }
  const img=new Image();img.src=bank.get(key);img.alt=designs[i].name
  all('.study span')[i].replaceChildren(img)
 }
 state=saved;lines.visible=oldWire;deform();resize()
 $('#progress').textContent='统一右足 · 同一比例'
 all('#gallery [data-i]').forEach(b=>b.onclick=()=>{target.hidden=true;openStudy(+b.dataset.i);setView([0,1,2,5][boardAngle])})
 btns.forEach(b=>b.disabled=false);boardBusy=false
}
function setup5(){
 recallLocal();state={...edits[0]};[past,future]=histories[0]
 $('#choose').innerHTML=designs.map((d,i)=>`<button title="${d.name}" aria-label="样本 ${d.code} ${d.name}">${d.code}</button>`).join('')
 all('#choose button').forEach((b,i)=>b.onclick=()=>openStudy(i))
 all('#boardAngles button').forEach((b,i)=>b.onclick=()=>{boardAngle=i;compare()})
 $('#uniform').onclick=()=>{neutral=!neutral;compare()}
 $('#backToEdit').onclick=()=>{$('#gallery').hidden=true;openStudy(current)}
 $('#compare').onclick=compare
 window.addEventListener('keydown',e=>{
  if(boardBusy||e.ctrlKey||e.metaKey)return
  if(e.key==='Escape'&&!$('#gallery').hidden)$('#backToEdit').click()
  if(/^[1-5]$/.test(e.key)&&e.target.tagName!=='INPUT'){$('#gallery').hidden=true;openStudy(+e.key-1)}
 })
}
