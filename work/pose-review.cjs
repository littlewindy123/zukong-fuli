const {chromium}=require('playwright'),fs=require('fs')
const notes=JSON.parse(fs.readFileSync('pair-notes.json','utf8').replace(/^\uFEFF/,''))
const [_,script,prefix,fmt="full",zoomText='1.4',srcs='01234',...extras]=process.argv
const zoom=+zoomText
const data=(fn,kind="webp")=>"data:image/"+kind+";base64,"+fs.readFileSync(fn).toString("base64")
const ref=n=>data('dy-study/ref'+n.src+'.jpeg','jpeg')
const file=(f,i)=>data(f+i+'.webp')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
 try{
 const p=await browser.newPage()
 for(let k of srcs){
   const i=Number(k),a=notes[i],[W,H]=a.size
   let [x,y,w,h]=fmt==='full'?[0,0,W,H]:a.crop
   if(fmt==='toe')[x,y,w,h]=[[41,62,151,185],[158,273,165,103],[216,53,165,113],[25,333,155,97],[80,221,154,117]][i]
   const urls=[ref(a),...extras.map(f=>file(f,i)),file(prefix,i)]
   const row=urls.map(u=>'<div><img src="'+u+'"></div>').join('')
   await p.setViewportSize({width:Math.ceil(zoom*w*urls.length)+urls.length-1,height:Math.ceil(zoom*h)})
   await p.setContent('<!doctype html><meta charset=utf-8><style>body{margin:0;display:flex;gap:1px;background:#fff}div{position:relative;overflow:hidden;width:'+w*zoom+'px;height:'+h*zoom+'px}img{position:absolute;left:'+(-x*zoom)+'px;top:'+(-y*zoom)+'px;width:'+W*zoom+'px;height:'+H*zoom+'px}</style>'+row)
   await p.evaluate(async()=>await Promise.all([...document.images].map(i=>i.decode())))
   await p.screenshot({path:'compare-'+prefix.split('/').at(-1)+i+'-'+fmt+'.jpg',type:'jpeg',quality:97})
 }
 }finally{await browser.close()}
})()
