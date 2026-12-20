const {chromium}=require('playwright'),fs=require('fs'),cp=require('child_process'),assert=require('assert/strict')
;(async()=>{
 const times=[1.93,2.58,3.98,4.79],items=times.map(t=>Math.round(t*60))
 cp.execFileSync(process.env.FFMPEG,['-loglevel','error','-y','-i','tracking/poise-book.mp4','-an','-vf','select='+items.map(i=>'eq(n\\,'+i+')').join('+'),'-fps_mode','vfr','-frames:v','4','-compression_level','2','tracking/p-shot%01d.png'],{windowsHide:true})
 const photos=times.map((_,i)=>'data:image/png;base64,'+fs.readFileSync('tracking/p-shot'+(i+1)+'.png').toString('base64'))
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
 try{
  const page=await browser.newPage()
  const data=await page.evaluate(async([images,times])=>{
    const c=document.createElement('canvas');c.width=1792;c.height=751
    const g=c.getContext('2d',{alpha:false})
    g.fillStyle='#221e1d';g.fillRect(0,0,c.width,c.height)
    const put=(txt,x,y,font,color='#fcf5ee',align='left')=>{g.font=font;g.textAlign=align;g.fillStyle=color;g.fillText(txt,x,y)}
    const cn=(s,x,y,size,color,align)=>put(s,x,y,size+'px "Microsoft YaHei"',color,align)
    const en=(s,x,y,size,col='#e5cec0',align)=>put(s,x,y,'italic '+size+'px Georgia',col,align)
    g.imageSmoothingQuality='high'
    en('Forma',44,73,48,'#fff7ec')
    cn('定跟展趾',216,70,30)
    cn('四个关键姿势   /   实时模型渲染',1748,67,22,'#d8c7bc','right')
    const labels=['轻展','展开','回落','收拢']
    for(let j=0;j<4;j++){
      const x=44+j*430
      const v=new Image();v.src=images[j];await v.decode()
      g.drawImage(v,63,57,965,1170,x,112,414,502)
      en(times[j].toFixed(2)+' s',x,659,29)
      cn(labels[j],x+414,658,23,'#fff5eb','right')
    }
    g.fillStyle='#514843';g.fillRect(44,685,1704,1)
    cn('按收藏视频的可见姿势重建，画面均为模型输出。',44,725,20,'#dfd0c5')
    put('1080 × 1350     /     60 fps     /     5.36 s',1748,724,'21px Georgia','#e8d8ce','right')
    return c.toDataURL('image/jpeg',.967)
  },[photos,times])
  const buf=Buffer.from(data.split(',')[1],'base64');assert(buf.length>50000)
  fs.writeFileSync('tracking/poise-review.jpg',buf)
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,470));process.exitCode=1})
