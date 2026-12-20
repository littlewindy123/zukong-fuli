const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
 try{
  const p=await browser.newPage({viewport:{width:1560,height:720},deviceScaleFactor:1})
  const names=['花影','桃露','银雾','贝光','海蓝']
  const labels=['前掌偏窄，趾列平缓递减','脚型偏短，趾垫圆润','大趾与第二趾接近等长','大趾更长，其余四趾渐短','前掌展开，外侧趾稍长']
  const pics=names.map((v,i)=>'data:image/webp;base64,'+fs.readFileSync('profile-'+i+'.webp').toString('base64'))
  const markup=`<!doctype html><meta charset=utf-8><style>
  *{box-sizing:border-box}body{margin:0;padding:0 34px;background:#faf8f3;color:#362922;font:16px/1.4 "Microsoft YaHei",sans-serif}
  header{height:90px;display:flex;align-items:center}
  i{font:italic 41px Georgia;letter-spacing:-1.8px}header b{border-left:1px solid #b9a69c;margin-left:24px;padding-left:24px;font:normal 21px SimSun;letter-spacing:.17em}
  header small{margin-left:auto;color:#73635b;font-size:15px;letter-spacing:1.4px}
  main{display:grid;grid-template-columns:repeat(5,1fr);gap:12px}
  figure{min-width:0;margin:0}img{display:block;width:100%;object-fit:cover;height:512px}
  figcaption{font:normal 24px SimSun;letter-spacing:2px;margin:19px 0 9px 3px}
  figcaption i{font:italic 17px Georgia;letter-spacing:0;color:#856d58;margin-right:14px}
  p{font-size:15px;letter-spacing:1px;color:#76635c;margin:0 0 0 3px}
  </style><header><i>Forma</i><b>足型对照</b><small>相同机位与比例　/　自然甲色　/　无足饰</small></header>
  <main>${pics.map((src,i)=>`<figure><img src="${src}"><figcaption><i>0${i+1}</i>${names[i]}</figcaption><p>${labels[i]}</p></figure>`).join('')}</main>`
  await p.setContent(markup)
  await p.evaluate(async()=>await Promise.all([...document.images].map(i=>i.decode())))
  await p.screenshot({path:'shapes-plate.jpg',type:'jpeg',quality:97})
 }finally{await browser.close()}
})()
