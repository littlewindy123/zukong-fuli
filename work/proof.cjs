const {chromium}=require('playwright'),fs=require('fs')
const sets=JSON.parse(fs.readFileSync('shapes.json','utf8').replace(/^\uFEFF/,''))
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
 try{
  const p=await browser.newPage({viewport:{width:1736,height:630},deviceScaleFactor:1})
  const names=['花影','桃露','银雾','贝光','海蓝'],refs=['46.9','24.5','8.4','13.1','5.2']
  for(const plain of [false,true]){
   const doc=`<!doctype html><meta charset=utf-8><style>
    *{box-sizing:border-box}html,body{margin:0;background:#fbf8f3;color:#332b2a}
    body{padding:0 36px;font:17px 'Microsoft YaHei',sans-serif}header{display:flex;align-items:center;height:100px}
    header i{font:italic 46px Georgia;letter-spacing:-2.4px}header span{letter-spacing:4px;font-family:SimSun;font-size:21px;border-left:1px solid #bbafa3;margin-left:30px;padding-left:30px}
    small{margin-left:auto;letter-spacing:1.6px;color:#706562;font-size:15px}
    main{display:grid;gap:11px;grid-template-columns:repeat(5,1fr)}
    figure{margin:0;min-width:0}
    img{display:block;height:412px;width:100%;object-fit:cover}
    figcaption{display:flex;align-items:center;justify-content:flex-start;padding:21px 0 0}
    figcaption i{font:italic 17px Georgia;color:#806c5b;margin:3px 14px 0 1px}
    figcaption b{font:normal 25px SimSun;letter-spacing:4px}
    figcaption span{margin-left:auto;margin-right:12px;font:15px 'Microsoft YaHei';color:#786962}
    </style><header><i>Forma</i><span>${plain?'素足对照':'光影集'}</span><small>抖音灵感　/　三维展示</small></header>
    <main>${sets.map((s,i)=>`<figure><img src="${plain?s.natural:s.image}"><figcaption><i>0${i+1}</i><b>${names[i]}</b><span>原作 ${refs[i]} 万赞</span></figcaption></figure>`).join('')}</main>`
   await p.setContent(doc)
   await p.evaluate(async()=>await Promise.all([...document.images].map(i=>i.decode())))
   await p.screenshot({path:'../outputs/'+(plain?'forma-bare':'forma-collection')+'.jpg',type:'jpeg',quality:97})
  }
 }finally{await browser.close()}
})()
