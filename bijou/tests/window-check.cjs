module.exports = async ({page, fs, path, dir, test}) => {
  // Run through inspect.cjs with ENTRY=#window. Export compact evaluated
  // vertices for the independent non-adjacent triangle test in Blender.
  const root=path.join(dir,process.env.CHECK_FOLDER||'retake')
  fs.mkdirSync(root,{recursive:true})
  const samples=JSON.parse(process.env.CHECKS||'{"still":1,"fan":13,"seated":11,"fold":37,"lotus":15}')
  const start=await page.evaluate(()=>{
   const c=captureTest;c.freeze()
   const f=c.feet[1],{g,shape}=f.last
   if(shape.cast!=='daylight')throw Error('Wrong shape')
   const use=new Map(),tri=[],idx=g.index.array,attr=g.attributes.position
   for(let i=0;i<idx.length;i+=3){
      const a=idx[i]
      if(attr.getZ(a)<37||attr.getY(a)>42)continue
      for(let j=i;j<i+3;j++){
         const p=idx[j]
         if(!use.has(p))use.set(p,use.size)
         tri.push(use.get(p))
      }
   }
   c.testIds=Int32Array.from(use.keys())
   c.dump=a=>{
     let s=''
     const b=new Uint8Array(a.buffer)
     for(let i=0;i<b.length;i+=28672)s+=String.fromCharCode(...b.subarray(i,i+28672))
     return btoa(s)
   }
   return {n:use.size,faces:c.dump(Uint32Array.from(tri)),ids:c.dump(c.testIds)}
  })
  const sides=process.env.QA_SIDE?[Number(process.env.QA_SIDE)]:[0,1]
  if(sides.some(i=>i!==0&&i!==1))throw Error('invalid QA_SIDE')
  const out={n:start.n,sides,samples:[]}
  for(const key of ['faces','ids']){
   fs.writeFileSync(path.join(root,'day-'+key+'.bin'),Buffer.from(start[key],'base64'))
  }
  const fd=fs.openSync(path.join(root,'day-samples.bin'),'w')
  try{
   for(const [mode,steps] of Object.entries(samples)){
      const pts=Array.isArray(steps)?steps:steps==='phone'?JSON.parse(fs.readFileSync(path.join(dir,'stride','fold.json'),'utf8')).pts:null
      // A transition samples the active crossfade as well as its target.
      // Example: "unwind>bloom":{"count":73,"fromTime":8.86}
      const transition=mode.includes('>')
      const count=pts?pts.length:transition?steps.count:steps
      const span=await page.evaluate(({mode,steps})=>{
          if(mode.includes('>')){
              const [a,b]=mode.split('>'),ctrl=captureTest.ctrl
              ctrl.setMode(a,steps.fromTime,true);ctrl.update(0)
              ctrl.setMode(b,0,false);ctrl.playing=false
              return steps.count/60
          }
          const c=captureTest;c.ctrl.setMode(['manual','preset','border'].includes(mode)?'still':mode,0,true);c.ctrl.playing=false
          return c.ctrl.duration
      },{mode,steps})
      for(let j=0;j<count;j++){
         const t=pts?pts[j]:j*span/count
         const fan=mode==='manual'?Math.round(-19+119*j/Math.max(1,count-1)):null
         const preset=mode==='preset'?j:null
         const border=mode==='border'?Math.round(100*j/Math.max(1,count-1)):null
         const data=await page.evaluate(({t,sides,fan,preset,border,transition})=>{
             const c=captureTest
             if(preset!==null){
                c.ui.preset(preset);c.ctrl.setMode('still',0,true)
             }
             c.ctrl.time=t;c.ctrl.update(transition&&t>0?1/60:0)
             if(border!==null)for(const p of c.pose)p.hallux=p.little=border
             if(fan!==null)for(const p of c.pose)p.fan=fan
             for(let a=0;a<2;a++)c.feet[a].update(c.pose[a],t,1/60,false,true)
             c.env.resolveLegs(c.pose)
             const n=c.testIds.length,q=new Float32Array(n*3*sides.length)
             for(let side=0;side<sides.length;side++){
                const f=c.feet[sides[side]],v=f.ankle.clone()
                for(let k=0;k<n;k++)f.vertex(c.testIds[k],v).toArray(q,(side*n+k)*3)
             }
             return c.dump(q)
         },{t,sides,fan,preset,border,transition})
         out.samples.push({mode,t,...(fan===null?{}:{fan}),...(preset===null?{}:{preset}),...(border===null?{}:{border})})
         fs.writeSync(fd,Buffer.from(data,'base64'))
      }
      if(mode==='preset')await page.evaluate(()=>{const c=captureTest;c.ui.preset(0);c.ctrl.setMode('still',0,true);c.ctrl.update(0)})
   }
  }finally{fs.closeSync(fd)}
  fs.writeFileSync(path.join(root,'day-samples.json'),JSON.stringify(out))
  console.log(out.samples.length,out.n)
}
