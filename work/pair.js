;(function(){
 const cards=/*SLIDES*/[]
 const get=id=>document.getElementById(id)
 const panel=get('proofs'),ui=window.portraitUI,bar=panel.querySelector('.proof-top')
 const container=get('comparisons'),nav=get('proof-tabs'),end=panel.querySelector('.proof-end')
 const modeButtons=Array.from(panel.querySelectorAll('button[data-mode]'))
 let current=0,mode='trio',frame=0,wipeCrop=false,blending=false
 const tabList=[],rows=[]
 ui.proofFrame=i=>({left:cards[i].left,right:cards[i].right,width:cards[i].size[0],height:cards[i].size[1],crop:cards[i].crop})
 const num=n=>String(n+1).padStart(2,'0')
 const leftTitle='抖音原图'
 const rightTitle={trio:'按原图重摆',detail:'同区域放大',full:'完整画面',gallery:'原展示页静帧',wipe:'左右拖动分界线'}
 const shortTitle={trio:'',detail:'同区域',full:'未裁切',gallery:'展示原角度',wipe:'拖动分界线'}
 function mark(i){
  current=i
  tabList.forEach((b,j)=>b.setAttribute('aria-current',String(i===j)))
  if(panel.open)document.title='Forma 原图对比 · '+cards[i].title
 }
 function readRow(){
  if(!panel.open)return
  if(panel.scrollHeight-panel.scrollTop-panel.clientHeight<1){mark(rows.length-1);return}
  const y=bar.offsetHeight+(panel.clientHeight-bar.offsetHeight)*.34
  let i=0
  rows.forEach((r,j)=>{if(r.row.getBoundingClientRect().top<=y)i=j})
  if(i!==current)mark(i)
 }
 function jump(index){
  if(!panel.open)return
  const i=Math.max(0,Math.min(rows.length-1,index))
  mark(i)
  const diff=rows[i].row.getBoundingClientRect().top-bar.getBoundingClientRect().bottom
  panel.scrollTop+=diff
 }
 function sizeToView(){
  if(!panel.open)return
  const swipe=mode==='wipe',gallery=mode==='gallery',cropped=mode==='detail'||(swipe&&wipeCrop)
  const compact=panel.clientWidth<720
  const space=panel.clientHeight-bar.offsetHeight
  const h=Math.max(compact?273:314,space-(compact?196:swipe?235:mode==='trio'?174:190))
  for(const {row,card} of rows){
   const [x,y,w,hc]=card.crop,[W,H]=card.size
   const aspect=cropped?w/hc:gallery ? .8 : W/H
   const single=Math.round(aspect*h)
   const width=mode==='trio'?Math.max(740,3*single+24):swipe?Math.max(326,single):Math.max(604,2*single+12)
   row.style.setProperty('--max-piece',Math.min(swipe?865:mode==='trio'?1390:1190,width)+'px')
   row.style.setProperty('--img-ratio',aspect)
   row.querySelector('.which-view').textContent=compact?shortTitle[mode]:rightTitle[mode]
  }
  end.style.minHeight=Math.max(105,space-rows[rows.length-1].row.offsetHeight+1)+'px'
 }
 function setMode(next,selected=current){
  const crop=next==='detail'||(next==='wipe'&&wipeCrop)
  const original=next==='gallery'
  mode=next;panel.dataset.view=mode
  modeButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)))
  rows.forEach(({row,card,left,right,range},i)=>{
   const [x,y,w,h]=card.crop,[W,H]=card.size
   const style=crop?'width:'+100*W/w+'%;left:'+(-100*x/w)+'%;top:'+(-100*y/h)+'%;height:auto;':''
   left.style.cssText=right.style.cssText=style
   for(const svg of row.querySelectorAll('.match-guides')){
    svg.style.cssText=crop?'width:'+100*W/w+'%;left:'+(-100*x/w)+'%;top:'+(-100*y/h)+'%;height:'+100*H/h+'%;':''
   }
   const src=original?window.lookShots[i].image:card.right
   if(right.getAttribute('src')!==src)right.src=src
   right.alt=card.title+'，'+(original?'原展示页静帧':'调整机位和姿势后的同款三维模型')
   row.querySelector('.proof-left').textContent=leftTitle
   row.querySelector('.now-label').textContent=next==='trio'?'修改后':next==='gallery'?'动态展示':'三维模型' 
   row.querySelector('.reading-note').textContent=next==='wipe'?(blending?'左右拖动改变两层的透明度，双击恢复各半。':'拖动分界线查看差异，也可以点「叠图」检查轮廓。'):original?'右侧保留展示页原来的姿势和取景。切到「局部并排」可查看相近机位。':card.scope
   row.querySelector('.toggle-blend').setAttribute('aria-pressed',String(blending))
   row.querySelector('.toggle-crop').setAttribute('aria-pressed',String(wipeCrop))
   range.setAttribute('aria-label',card.title+(blending?'，原图不透明度':'原图与模型的分界线'))
   range.disabled=next!=='wipe'
  })
  sizeToView();jump(selected)
 }
 function createGuides(row,card){
  const [W,H]=card.size
  const coords=card.points
  const root='http://www.w3.org/2000/svg'
  function guide(pane,j){
   const el=document.createElementNS(root,'svg')
   el.setAttribute('viewBox','0 0 '+W+' '+H)
   el.classList.add('match-guides')
   el.setAttribute('aria-hidden','true')
   for(const v of coords){
    const [x,y]=v
    const px=v[j*2],py=v[j*2+1]
    const line=document.createElementNS(root,'line')
    for(const [name,value] of Object.entries({x1:x,y1:y,x2:px,y2:py}))line.setAttribute(name,value)
    if(j!==0)el.append(line)
    for(const kind of (j===0?[0]:[1,0])){
     const dot=document.createElementNS(root,'circle')
     for(const [name,value] of Object.entries({cx:kind?px:x,cy:kind?py:y,r:kind?4.2:1.72}))dot.setAttribute(name,value)
     dot.setAttribute('class',kind?'projected-mark':'source-mark')
     el.append(dot)
    }
   }
   pane.append(el)
  }
  ;['.from','.pair-img.prior','.to'].forEach((k,j)=>guide(row.querySelector(k),j))
  const average=j=>(coords.reduce((s,v)=>s+Math.hypot(v[j]-v[0],v[j+1]-v[1]),0)/coords.length).toFixed(1)
  const button=row.querySelector('.see-positions')
  const desc=row.querySelector('.measure')
  button.onclick=()=>{
   const on=!panel.classList.contains('mark-positions')
   panel.classList.toggle('mark-positions',on)
   for(const r of rows){
    const b=r.row.querySelector('.see-positions')
    b.setAttribute('aria-pressed',String(on));b.textContent=on?'隐藏标点':'显示标点'
   }
   sizeToView();jump(cardIndex)
  }
  const cardIndex=cards.indexOf(card)
  desc.innerHTML='<b>甲面位置</b><span>黄点为原图手工标记，白圈为模型投影。本组 '+coords.length+' 个点的平均距离从 '+average(2)+' 降到 '+average(4)+' 像素，按原图 '+W+' × '+H+' 计算。仅衡量这些点的摆位。</span>'
 }

 function compose(){
  cards.forEach((card,i)=>{
   if(window.credit[i].id!==card.id)throw new Error('Source order mismatch')
   const pick=document.createElement('button')
   pick.innerHTML='<i>'+num(i)+'</i><span>'+card.title+'</span>'
   pick.setAttribute('aria-label','查看'+card.title+'对比')
   pick.addEventListener('click',()=>jump(i))
   tabList.push(pick);nav.append(pick)
   const row=get('comparison-row').content.firstElementChild.cloneNode(true)
   const q=s=>row.querySelector(s)
   q('.toggle-blend').onclick=()=>{
    blending=!blending
    panel.classList.toggle('blending',blending)
    setMode('wipe',i)
   }
   q('.toggle-crop').onclick=()=>{wipeCrop=!wipeCrop;setMode('wipe',i)}
   const prior=q('.prior img')
   prior.src=card.before;prior.alt=card.title+'，修改前的三维模型'
   q('.visit').setAttribute('aria-label','按原图姿势查看'+card.title+'三维模型')
   q('.visit').onclick=()=>{
    mark(i);ui.posedView(true,i)
    panel.close()
   }
   const left=q('.from img'),right=q('.to img'),range=q('input')
   const credit='@'+card.author+'  ·  '+card.likes+' 万赞'
   const byline=q('.byline')
   byline.textContent=credit
   q('h3 i').textContent=num(i)
   q('h3 span').textContent=card.title
   q('h3').id='proof-name-'+i;row.setAttribute('aria-labelledby',q('h3').id)
   q('.reading-by').textContent=credit
   q('.reading-copy p').textContent=card.note
   left.alt='抖音作者 '+card.author+' 的作品封面'
   left.src=card.left
   range.setAttribute('aria-label',card.title+'原图与模型的分界线')
   const update=()=>{
    q('.pair-window').style.setProperty('--cut',range.value+'%')
    q('.pair-window').style.setProperty('--mix',String(1-Number(range.value)*.01))
    range.setAttribute('aria-valuetext','原图占 '+Math.round(range.value)+'%')
   }
   update();range.addEventListener('input',update)
   range.addEventListener('dblclick',()=>{range.value=50;update()})
   createGuides(row,card)
   rows.push({row,card,left,right,range})
   container.append(row)
  })
 }
 function open(index,view){
  if(!rows.length)compose()
  if(!panel.open)panel.showModal()
  setMode(view,index)
  if(!location.hash.startsWith('#reference')){
   try{history.replaceState(null,'',location.pathname+location.search+'#reference')}catch{}
  }
  get('proofHeading').focus({preventScroll:true})
 }
 function follow(){
  const m=location.hash.match(/^#reference(?:\/([1-5]))?(?:\/(trio|detail|full|wipe|gallery))?$/)
  if(m)open(m[1]?Number(m[1])-1:ui.index,m[2]||'trio')
  else if(panel.open)panel.close()
 }
 modeButtons.forEach(b=>b.onclick=()=>setMode(b.dataset.mode))
 get('openProofs').onclick=()=>open(ui.index,'trio')
 get('leaveProofs').onclick=()=>panel.close()
 panel.addEventListener('close',()=>{
  if(panel.open)return
  if(location.hash.startsWith('#reference')){
   try{history.replaceState(null,'',location.pathname+location.search)}catch{}
  }
  if(ui.index!==current)ui.change(current)
  document.title='Forma 光影集 · '+window.credit[ui.index].title
  get(ui.reference?'viewport':'openProofs').focus({preventScroll:true})
 })
 panel.addEventListener('scroll',()=>{
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;readRow()})
 },{passive:true})
 panel.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input'))return
  let n
  if(e.key==='ArrowLeft')n=(current+rows.length-1)%rows.length
  else if(e.key==='ArrowRight')n=(current+1)%rows.length
  else if(e.key==='Home')n=0
  else if(e.key==='End')n=rows.length-1
  else if(/^[1-5]$/.test(e.key))n=Number(e.key)-1
  else return
  e.preventDefault();jump(n);tabList[current].focus({preventScroll:true})
 })
 window.addEventListener('resize',()=>{if(panel.open){sizeToView();jump(current)}})
 window.addEventListener('hashchange',follow)
 const queryView=new URLSearchParams(location.search)
 if(queryView.get('pose')==='1')ui.posedView(true,ui.index,queryView.get('motion')==='1'&&queryView.get('still')!=='1')
 follow()
})()
