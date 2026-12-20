const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true})
const p=await b.newPage({viewport:{width:1228,height:870},deviceScaleFactor:1})
const prev=JSON.parse(fs.readFileSync('before.json')),cur=JSON.parse(fs.readFileSync('catalog.json'))
const sh=(im,label,details)=>'<section><div><b>'+label+'</b><span>'+details+'</span></div><img src="'+im+'"></section>'
for(let i of [0,2]){
await p.setContent('<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#faf8f4;color:#382c26;font:15px/1.5 Microsoft YaHei,serif}header{height:66px;display:flex;align-items:center;gap:18px;padding:0 25px}header i{font:italic 600 30px Georgia;color:#8a4336;letter-spacing:-1px}header strong{font-size:20px}main{display:flex;justify-content:center;gap:18px}section{width:580px}img{display:block;width:580px;height:731px;background:radial-gradient(ellipse at 46% 66%,#fffdfa,#eaded0);border-radius:12px}div{display:flex;gap:15px;margin:0 0 12px;align-items:center}b{font-size:17px}span{color:#7b675d;font-size:14px}header span{margin-left:auto}</style><header><i>Forma</i><strong>'+['香槟缠带','','黑金海岸'][i]+'</strong><span>同款 3D 模型渲染对比</span></header><main>'+sh(prev[i+'-0'],'调整前','均匀补光 · 正交镜头')+sh(cur[i+'-0'],'调整后','窗边日光 · 皮肤散射 · 透视镜头')+'</main>')
await p.screenshot({path:'pair'+i+'.png'})
}
await b.close()
})()
