const fs = require('fs')
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')
const img=(filename,ext)=>'data:image/'+ext+';base64,'+fs.readFileSync(filename).toString('base64')
const sources=read('bare-bases.js').split(/\r?\n/).map(t=>t.trim()).filter(t=>t.startsWith('{title:')).map(t=>Object.fromEntries(Array.from(t.matchAll(/(title|author|id|likes):'([^']*)'/g),m=>[m[1],m[2]])))
const pairs=JSON.parse(read('pair-notes.json')).map((note,i)=>({
 ...note, ...sources[i],
 left:img('dy-study/ref'+note.src+'.jpeg','jpeg'),before:img('footprint-v1/finalpair'+i+'.webp','webp'),right:img('matched'+i+'.webp','webp')
}))
fs.writeFileSync('pair-cards.json',JSON.stringify(pairs))
const imageBlock=(src,a)=>{
 const [x,y,w,h]=a.crop,[W,H]=a.size
 return '<div class="crop" style="aspect-ratio:'+w+'/'+h+'"><img src="'+src+'" style="width:'+W/w*100+'%;left:'+(-100*x/w)+'%;top:'+(-100*y/h)+'%"></div>'
}
const html=`<!doctype html><html lang=zh-CN><meta charset="utf-8">
<style>
*{box-sizing:border-box}body{width:1244px;background:#faf8f4;color:#302824;margin:0;padding:32px 40px 27px;font:16px/1.7 "Microsoft YaHei",sans-serif}
header{display:flex;align-items:baseline;gap:25px;border-bottom:1px solid #b7aaa0;padding:0 0 22px}
h1{margin:0;font:normal 29px/1.3 Simsun,serif;letter-spacing:3px}
em{font:italic 46px/1 Georgia;letter-spacing:-2.8px}
header i{width:1px;height:24px;background:#b9a99b;align-self:center;margin-top:8px}
header small{margin-left:auto;color:#73645a;font:15px/1.7 "Microsoft YaHei",sans-serif;letter-spacing:1px}
.group{display:grid;grid-template-columns:repeat(3,298px) 1fr;column-gap:10px;align-items:center}
.row{padding:15px 0;border-bottom:1px solid #dbd4cc;break-inside:avoid}
.columns{font-size:15px;letter-spacing:2px;color:#66564f;padding-top:16px;padding-bottom:0}
.columns div:last-child,section{padding:0 8px 0 20px}
.crop{position:relative;overflow:hidden;width:100%;border-radius:5px;background:#e9e1da}
img{position:absolute;height:auto;display:block}
section{display:grid;grid-template-columns:auto 1fr;align-items:baseline;gap:9px 13px}
h2{margin:0;font:normal 30px/1.18 Simsun;letter-spacing:3px}
b{font:italic 22px/1 Georgia;color:#a36e55}
.credit{grid-column:1/-1;color:#76665a;font-size:14.5px;line-height:1.55}
p{font-size:15px;line-height:1.7;grid-column:1/-1;margin:5px 0 0;letter-spacing:.25px;text-align:justify}
footer{display:flex;align-items:baseline;justify-content:space-between;font-size:14px;color:#77695f;line-height:1.75;margin-top:18px}
</style>
<header><em>Forma</em><i></i><h1>脚型与趾尖细节</h1><small>五组抖音参考　/　同区域放大</small></header>
<div class="columns group"><div>抖音原图</div><div>修改前</div><div>修改后</div><div>姿势与细节</div></div>
${pairs.map((a,i)=>`<div class="group row">${imageBlock(a.left,a)}${imageBlock(a.before,a)}${imageBlock(a.right,a)}<section><b>0${i+1}</b><h2>${a.title}</h2><div class="credit">@${a.author}　·　${a.likes} 万赞</div><p>${a.brief}</p></section></div>`).join('')}
<footer><div>按同一位置裁切。中、右两列为三维渲染，省略鞋袜。遮挡处的形状由模型补全。</div><div>赞数为取材时所见</div></footer>
</html>`
;(async()=>{
 const {chromium}=require('playwright')
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
 try{
 const p=await browser.newPage({viewport:{width:1244,height:760},deviceScaleFactor:1.6})
 await p.setContent(html)
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(t=>t.decode()))})
 const size=await p.evaluate(()=>Array.from(document.images,v=>[v.naturalWidth,v.naturalHeight]))
 pairs.forEach(({size:[w,h]},i)=>{ if (size[3*i][0]!==w||size[3*i][1]!==h||[1,2].some(k=>size[3*i+k][0]!==3*w||size[3*i+k][1]!==3*h))throw Error('Check image dimensions '+JSON.stringify(size)) })
 console.log('Full resolution',size)
 await p.screenshot({path:'ready-pairs.jpg',type:'jpeg',quality:97,fullPage:true})
 await p.evaluate(()=>document.body.style.zoom=.71)
 await p.screenshot({path:'pairs-audit.jpg',type:'jpeg',quality:93,clip:{x:0,y:0,width:884,height:await p.evaluate(()=>document.body.offsetHeight*.71+1)},fullPage:true,scale:'css'})
 }finally{await browser.close()}
})()
