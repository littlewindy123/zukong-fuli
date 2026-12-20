const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
 try{
 const [labels,ncol,x,y,w,h,k]=process.argv.slice(2)
 const paths=labels.split(',')
 const p=await browser.newPage({viewport:{width:Math.ceil(w*k)*ncol,height:Math.ceil(paths.length/ncol)*Math.ceil(h*k)}})
 await p.goto('file:///'+process.cwd().replaceAll('\\','/')+'/pose-review.cjs')
 const html='<style>*{margin:0}body{display:flex;flex-wrap:wrap;align-content:start}div{position:relative;width:'+Math.ceil(k*w)+'px;height:'+Math.ceil(k*h)+'px;overflow:hidden}span{position:absolute;right:0;top:0;color:white;background:#0009;font:12px sans-serif;padding:2px}img{position:absolute;left:-'+x*k+'px;top:-'+y*k+'px;max-width:none}</style>'+paths.map(s=>{let [f,q]=s.split(':');return '<div><img style="width:'+k*(q||323)+'px" src="'+f+'.webp"><span>'+f+'</span></div>'}).join('')
 await p.setContent(html)
 await p.screenshot({path:'variants.jpg',quality:95})
 }finally{await browser.close()}
})()
