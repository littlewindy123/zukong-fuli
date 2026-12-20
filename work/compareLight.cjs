const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true})
const p=await b.newPage({viewport:{width:1280,height:762},deviceScaleFactor:1})
const before=JSON.parse(fs.readFileSync('before-softlight/catalog.json')),after=JSON.parse(fs.readFileSync('catalog.json'))
const group=(source,label,details)=>'<section><div><strong>'+label+'</strong><span>'+details+'</span></div><article>'+[2,3].map(i=>'<img src="'+source[i+'-1']+'">').join('')+'</article></section>'
await p.setContent('<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;background:#faf8f4;color:#382c26;font:15px/1.5 Microsoft YaHei,sans-serif}header{height:78px;display:flex;align-items:center;gap:22px;padding:0 31px}header i{font:italic 600 34px Georgia;color:#8a4336;letter-spacing:-1px}header b{font-size:20px}main{display:flex;justify-content:center;gap:30px}section{width:594px}article{display:flex;gap:6px}img{display:block;width:294px;height:541px;border-radius:9px}div{display:flex;gap:16px;margin:0 0 13px;align-items:center}strong{font-size:18px}span{color:#725f56;font-size:14px}header span{margin-left:auto}footer{display:flex;justify-content:space-between;align-items:center;margin:21px 31px 0;border-top:1px solid #e0d8d0;padding:15px 0 0;color:#705c55;font-size:14px}footer b{color:#8a4336}</style><header><i>Forma</i><b>腿部光线对比</b><span>03　黑金海岸　　　04　银色蝶影</span></header><main>'+group(before,'调整前','左侧窗光')+group(after,'调整后','顶部柔光 ＋ 镜头补光 100%')+'</main><footer>同款模型、肤色和视角，仅调整光照与明暗。<b>肤色与甲色　/　镜头补光</b></footer>')
await p.screenshot({path:'softlight-pair.png'})
await b.close()
})()
