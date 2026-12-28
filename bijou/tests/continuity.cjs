module.exports = async ({page, fs, path, dir, test}) => {
  // Continuous, deterministic CPU rig checks in the same runtime as the editor.
  const summary=await page.evaluate(([rate,steps,shoes])=>{
   const c=captureTest;c.freeze()
   const {feet,ctrl,ui,env}=c
   const entries=[]
   const precision=x=>+x.toFixed(4)
   for(const shoe of shoes){
     ui.wear(shoe,false)
     for(const name of steps){
       const sweep=name==='manual'
       ctrl.setMode(sweep?'still':name,0,true)
       ctrl.playing=false
       const dt=1/rate,L=sweep?5.2:ctrl.duration
       const row={shoe,name,n:0,max:0,ankle:0,foot:0,knee:0,tip:0,axis:0},hist=[[],[]],events=[]
       const v=feet[0].ankle.clone()
       let prevShift=0
       for(let k=0;k<=Math.ceil(L*rate)+1;k++){
          const t=k*dt
          ctrl.time=t;ctrl.update(0)
          feet.forEach((f,i)=>{
            const p=ctrl.poses[i]
            if(sweep){
               const q=2*Math.PI*t/L+(i?1.1:0)
               Object.assign(p,{heel:12+12*Math.sin(2*q),base:Math.max(0,48*Math.cos(q)),bank:13*Math.sin(3*q),bend:-3.5+23.5*Math.cos(2*q),shin:8*Math.cos(q-.6)+5*Math.sin(q),sway:i?2:-2})
            }
            f.update(p,t,dt,false,true)
          })
          const shift=env.resolveLegs(ctrl.poses)
          row.max=Math.max(row.max,shift)
          feet.forEach((f,i)=>{
            const u=f.ankle
            const data={ankle:u.clone(),foot:v.clone().set(6,22,-102).applyMatrix4(f.matrices[1]).applyMatrix4(f.root.matrixWorld),
             knee:v.clone().set(3,423,-70).applyMatrix4(f.matrices[20]).applyMatrix4(f.root.matrixWorld),tip:f.pickPos[0].clone()}
            const err=v.copy(f.last.joints[1]).applyMatrix4(f.matrices[20]).applyMatrix4(f.root.matrixWorld).distanceTo(u)
            row.axis=Math.max(row.axis,err)
            const a=hist[i]
            for(const id in data)if(a.length>1){
               const a2=data[id].clone().sub(a[1][id]).sub(a[1][id]).add(a[0][id]).length()
               if(!Number.isFinite(a2))throw Error('invalid step')
               if(a2>row[id]){
                 row[id]=a2
                 if(a2>.48)events.push({id,t:precision(t),i,a2:precision(a2),shift:precision(shift),prevShift:precision(prevShift)})
               }
            }
            a.push(data);if(a.length>2)a.shift()
          })
          row.n++;prevShift=shift
       }
       for(const id in row)if(typeof row[id]==='number')row[id]=precision(row[id])
       row.events=events.sort((a,b)=>b.a2-a.a2).slice(0,4)
       entries.push(row)
     }
   }
   return entries
  },[+(process.env.RATE||60),(process.env.STEPS||'step,cross,pair,sole,rise,wave,fan,manual').split(','),(process.env.SHOES||'0,1,3').split(',').map(Number)])
  fs.writeFileSync(path.join(dir,test+'.json'),JSON.stringify(summary,null,2))
  console.log('sampled',summary.reduce((a,b)=>a+b.n,0),'peak',summary.sort((a,b)=>Math.max(b.ankle,b.knee)-Math.max(a.ankle,a.knee))[0])
}
