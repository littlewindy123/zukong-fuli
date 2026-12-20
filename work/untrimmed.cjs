const fs =require('fs')
const { chromium }=require('playwright')
const data=s=>JSON.parse(fs.readFileSync(s,'utf8').replace(/^\uFEFF/,''))
const cards=data('pair-cards.json'),gallery=data('shapes.json')
const layout=`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<style>
*{box-sizing:border-box}body{margin:0;padding:32px 36px 24px;width:1065px;color:#312722;background:#faf8f4;font:15px/1.7 "Microsoft YaHei",sans-serif}
header{display:flex;gap:24px;align-items:baseline;padding:0 0 18px;border-bottom:1px solid #bcac9f}
header em{font:italic 46px/1 Georgia;letter-spacing:-2.8px}
header i{height:24px;background:#b9a99b;width:1px;align-self:center;margin-top:8px}
h1{margin:0;font:normal 29px/1.3 Simsun;letter-spacing:2px}
.cols{display:grid;grid-template-columns:repeat(3,323px);gap:12px;align-items:center}
.head{font-size:17px;letter-spacing:1.5px;padding:17px 0;border-bottom:1px solid #dbd4cc}
.head span{font:normal 14px/1.5 "Microsoft YaHei";color:#816f60;letter-spacing:.3px;margin-left:14px}
article{border-bottom:1px solid #dbd4cc;padding:12px 0 16px}
.title{display:flex;align-items:baseline;gap:12px;margin:0 0 10px}
h2{font:normal 25px/1.4 Simsun;letter-spacing:2px;margin:0}
.title b{font:italic 19px/1 Georgia;color:#97654d}
.title small{font-size:14px;color:#736256;margin-left:5px}
.title span{margin-left:auto;color:#65544b;font-size:14.5px;letter-spacing:.6px}
figure{margin:0;padding:0;display:flex;align-items:center;justify-content:center;position:relative;width:100%;height:430px;overflow:hidden;border-radius:5px;background:#eee9e2}
img{display:block;object-fit:contain;width:100%;height:100%}
.mirror figure{height:243px}
footer{display:flex;justify-content:space-between;align-items:baseline;color:#776a62;font-size:14px;line-height:1.8;margin-top:16px}
header small{margin-left:auto;font-size:15px;color:#77665d}
</style>
<header><em>Forma</em><i></i><h1>五组原图与模型姿势</h1><small>完整画面　/　未裁切</small></header>
<div class="cols head"><div>抖音原图<span>作品封面</span></div><div>修改前<span>上一版三维渲染</span></div><div>修改后<span>按原图重摆</span></div></div>
${cards.map((a,i)=>`<article class="${i===2?'mirror':''}">
  <div class="title"><b>0${i+1}</b><h2>${a.title}</h2><small>@${a.author}　·　${a.likes} 万赞</small><span>${a.key}</span></div>
  <div class="cols">${[a.left,a.before,a.right].map(url=>'<figure><img src="'+url+'"></figure>').join('')}</div>
 </article>`).join('')}
<footer><span>右列重调脚踝、前掌、脚趾与镜头，省略鞋袜。单张原图无法确定实际尺寸和遮挡处的形状。</span><span>赞数为取材时所见</span></footer></html>`
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
 try{
  const p=await browser.newPage({viewport:{width:1065,height:720},deviceScaleFactor:1.67})
  await p.setContent(layout)
  await p.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.images,t=>t.decode()))})
  console.log(await p.evaluate(()=>Array.from(document.images,t=>[t.naturalWidth,t.naturalHeight])))
  await p.screenshot({path:'ready-full.jpg',type:'jpeg',quality:97,fullPage:true})
  await p.evaluate(()=>{document.body.style.zoom=.58})
  await p.screenshot({path:'untrimmed-audit.jpg',type:'jpeg',quality:92,fullPage:true,clip:{x:0,y:0,width:618,height:await p.evaluate(()=>Math.ceil(document.body.offsetHeight*.58))},scale:'css'})
 }finally{await browser.close()}
})()
