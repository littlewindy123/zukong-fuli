const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
 const photos=[0,+process.argv[2]||3].flatMap(ver=>[1,11].map(f=>'data:image/webp;base64,'+fs.readFileSync('tracking/light'+ver+'x'+f+'.webp').toString('base64')))
 try{
 const page=await browser.newPage({viewport:{width:1720,height:1224}})
 const data=await page.evaluate(async photos=>{
   const c=document.createElement('canvas');c.width=1720;c.height=1224
   const g=c.getContext('2d',{alpha:false})
   g.fillStyle='#201c19';g.fillRect(0,0,c.width,c.height)
   const text=(label,x,y,f,color='#fff7ef')=>{g.font=f;g.fillStyle=color;g.fillText(label,x,y)}
   const rule=(x,y,w=794)=>{g.fillStyle='#504841';g.fillRect(x,y,w,1)}
   const label=(s,x,y,sz=23,c)=>text(s,x,y,sz+'px "Microsoft YaHei"',c)
   const num=(s,x,y,sz=22,c='#dbc8b9')=>text(s,x,y,sz+'px Georgia',c)
   for(const j of [0,1]){
      const x=46+j*830
      const src=await Promise.all(photos.slice(2*j,2*j+2).map(async data=>{const v=new Image();v.src=data;await v.decode();return v}))
      text('Forma',x,69,'italic 43px Georgia')
      label(j?'本轮调整':'调整前',x+159,67,27)
      num(j?'02   /   02':'01   /   02',x+680,67)
      rule(x,93)
      g.drawImage(src[0],35,176,794,505,x,114,794,505)
      g.drawImage(src[1],35,222,794,496,x,639,794,496)
      label('并足起落',x,1186,25)
      label('海蓝',x+144,1186,22,'#dacac0')
      label('同机位对照',x+456,1186,21,'#dacac0')
      num('0.71 s    /    2.85 s',x+606,1186,23)
   }
   return c.toDataURL('image/jpeg',.976)
 },photos)
 fs.writeFileSync('../outputs/forma-finish-review.jpg',Buffer.from(data.split(',')[1],'base64'))
 }finally{await browser.close()}
})().catch(e=>{console.log(e.message);process.exitCode=1})
