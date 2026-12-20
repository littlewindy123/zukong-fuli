(()=>{
 const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
 let sheet=0
 const same=()=>true,slots=[],defaults=[]
 const open=i=>{window.formaStart=[sheet,i];$('#notify').hidden=false;$('#notify').textContent=window.formaProblem?'当前浏览器可浏览图册。交互编辑需要 WebGL 2。':'正在准备 3D 试穿…'}
 const styleTable=[
 ['香槟缠带','一字细带 · 绕踝高跟','19.1','','note','借鉴香槟色绕踝细带和珊瑚色甲面。',6,0,0,0,2,0],
 ['薄荷金叶','交叉鞋面 · 金叶脚链','14.4','','video','根据薄荷绿交叉带和脚踝金色流苏设计。',5,1,1,1,0,1],
 ['黑金海岸','厚底夹趾 · 金链圆牌','5.2','','video','黑色夹趾厚底配蓝色美甲，细链由脚背延伸至踝部。',1,1,4,2,4,1],
 ['银色蝶影','银色细跟 · 蝶结鞋饰','4.4','','video','参考封面银色细跟与花饰，改成蝴蝶结和银链。',3,2,2,3,6,0],
 ['可可贝壳','编织厚底 · 金边贝壳','13.1','','video','参考藕棕色厚底和夹趾鞋扣，补配金边贝壳、珍珠。',2,3,3,4,1,1]
]
const photos=JSON.parse($('#photos').textContent||'{}'),storage='forma.looks.local.1'
const book=$('#book'),editor=$('#edit'),box=$('#settings')
const tag=i=>String(i+1).padStart(2,'0'),specRatios=[1.26,1.84,1.04]
const swatches=['#eaded0','#deebe4','#e9ddd3','#e3e3ec','#e8dcd8']
const on=(selector,i)=>all(selector).forEach((el,k)=>{el.classList.toggle('active',i===k);el.setAttribute('aria-pressed',i===k)})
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

 album()
})()
