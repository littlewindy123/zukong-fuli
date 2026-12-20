const fs=require('fs'),{chromium}=require('playwright')
const load=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''))
const notes=load('pair-notes.json'), patches=load('tone-spots.json')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
 try{
 const p=await browser.newPage()
 let out={}
 for(const prefix of process.argv.slice(2)){
  out[prefix]=[]
  for(let i=0;i<5;i++){
   const {src,size}=notes[i],file=prefix==='ref'?'dy-study/ref'+src+'.jpeg':prefix+i+'.webp'
   const url='data:image/'+(prefix==='ref'?'jpeg':'webp')+';base64,'+fs.readFileSync(file).toString('base64')
   const row=await p.evaluate(async ([url,size,spots])=>{
     const img=new Image();img.src=url;await img.decode()
     const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
     const k=img.naturalWidth/size[0];canvas.width=img.naturalWidth;canvas.height=img.naturalHeight
     ctx.drawImage(img,0,0)
     return spots.map(([x,y,r])=>{
      const buf=ctx.getImageData((x-r)*k,(y-r)*k,2*r*k,2*r*k).data
      return [0,1,2].map(c=>{const vals=[];for(let k=c;k<buf.length;k+=4)vals.push(buf[k]);vals.sort((a,b)=>a-b);return vals[Math.floor(vals.length/2)]})
     })
   },[url,size,patches[i]])
   out[prefix].push(row)
  }
 }
 fs.writeFileSync('color-meter.json',JSON.stringify(out))
 const mid=rows=>rows[0].map((_,j)=>{const s=rows.map(q=>q[j]).sort((a,b)=>a-b);return Math.round((s[s.length>>1]+s[(s.length-1)>>1])/2)})
 for(let i=0;i<5;i++)console.log(i,Object.entries(out).map(([k,q])=>k+' '+mid(q[i]).join(',')).join('   '))
 }finally{await browser.close()}
})()
