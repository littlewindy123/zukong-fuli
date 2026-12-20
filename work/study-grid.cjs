const {chromium}=require('playwright'),fs=require('fs')
const input=JSON.parse(fs.readFileSync('rotations.json','utf8').replace(/^\uFEFF/,''))
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--mute-audio']})
 try{
 const p=await browser.newPage({viewport:{width:980,height:900}})
 p.on('pageerror',e=>console.log(e.stack.slice(0,380)))
 await p.goto(require('url').pathToFileURL(require('path').resolve('study.html')).href)
 await p.waitForFunction(()=>!!window.alignPhoto,null,{timeout:20000})
 for (let {list,cols=4,crop,scale=1,name} of input){
  let [x,y,w,h]=crop,row=''
  for(let [i,opt] of list.entries()){
   let url=await p.evaluate(o=>window.alignPhoto(o,true).picture,opt)
   row+='<div><img src="'+url+'"><b>'+i+'</b></div>'
  }
  await p.setViewportSize({width:Math.ceil(cols*w*scale+cols),height:Math.ceil((h*scale+1)*Math.ceil(list.length/cols))})
  await p.evaluate((markup)=>{let view=document.getElementById('testscreen')
   if(!view){view=document.createElement('article');view.id='testscreen';document.body.appendChild(view)}
   view.innerHTML=markup
   return Promise.all([...document.images].filter(t=>view.contains(t)).map(t=>t.decode()))
  },'<style>body{margin:0}#stage{display:none}#testscreen{position:absolute;inset:0;display:grid;align-content:start;gap:1px;grid-template-columns:repeat('+cols+','+w*scale+'px)}div{position:relative;overflow:hidden;width:'+w*scale+'px;height:'+h*scale+'px}img{position:absolute;left:'+(-x*scale)+'px;top:'+(-y*scale)+'px;width:'+323*scale+'px}b{position:absolute;background:white;color:#34271f;left:1px;top:1px;font:13px Arial;padding:2px}</style>'+row)
  await p.screenshot({path:name+'.jpg',type:'jpeg',quality:93})
 }
 }finally{await browser.close()}
})()
