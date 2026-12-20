// Bounded least squares on a single articulated limb. Objective terms are
// screen-space landmarks in pixels and small anatomical pose regularizers.
function solveSymmetric(A,b){
 const n=A.length
 const z=A.map((q,i)=>q.concat(b[i]))
 for(let i=0;i<n;i++){
  let best=i
  for(let j=i+1;j<n;j++)if(Math.abs(z[j][i])>Math.abs(z[best][i]))best=j
  ;[z[i],z[best]]=[z[best],z[i]]
  const d=z[i][i]
  if(Math.abs(d)<1e-8)return null
  for(let k=i;k<=n;k++)z[i][k]/=d
  for(let j=i+1;j<n;j++){
   const q=z[j][i]
   for(let k=i;k<=n;k++)z[j][k]-=q*z[i][k]
  }
 }
 const x=Array(n)
 for(let i=n-1;i>=0;i--){
  x[i]=z[i][n]
  for(let j=i+1;j<n;j++)x[i]-=z[i][j]*x[j]
 }
 return x
}
window.solvePose=input=>{
 const total=JSON.parse(JSON.stringify(input)),log=[]
 const targets=total.fit
 delete total.fit
 function limb(cfg,aim){
  const s=cfg.subjects[0],p=s.posture||(s.posture={}),v=[]
  const scale=aim.scale||1
  function add(target,key,step,lo=-Infinity,hi=Infinity,start=0){
   if(!Number.isFinite(target[key]))target[key]=start
   v.push({target,key,value:target[key],step,lo,hi})
  }
  add(s.point,0,12);add(s.point,1,12)
  if(!s.stand)add(s,'ppm',.12,.63,2.33)
  if(s.axis){
   add(s,'bearing',8,-180,180)
   add(s,'bend',14,-73,68)
   add(s,'cant',16,-83,83)
  }else if(!grounded(cfg.i)||s.free){
   add(s,'spin',.28,-4.2,4.2)
   add(s,'tilt',.245,-.58,1.63)
   add(s,'angle',.34,-1.47,1.47)
  }else{
   add(s,'yaw',14,-106,48)
   add(p,'roll',6,-24,24)
   add(p,'pitch',7,-21,21)
  }
  add(p,'flex',11,-20,49)
  add(p,'ballPitch',7,-32,16)
  add(p,'twist',4,-13,13)
  add(p,'bank',4,-15,aim.maxBank||15)
  add(p,'fan',5,-6,18)
  add(p,'curl',5,-5,24)
  for(let k=0;k<5;k++){
   add(p.rays??=[0,0,0,0,0],k,aim.rays??4.3,-14,19)
   add(p.tips??=[0,0,0,0,0],k,3.4,-12,16)
   if(aim.digital){
    add(p.rolls??=[0,0,0,0,0],k,aim.torsion||3.2,-12,12)
    add(p.spreads??=[0,0,0,0,0],k,aim.splay||1.42,-9,9)
   }
  }
  const n=v.length
  let x=v.map(()=>0)
  const pin=(spec,r)=>{
   const [code,index]=spec.split('.')
   const set=code==='A'?r.anklePin:code==='P'?[r.floatHeight]:code[0]==='S'?r.shaft[+code.slice(1)]:r.hulls[+code]
   return set[+index]
  }
  const entries=Object.entries(aim.marks)
  const resid=y=>{
   v.forEach(({target,key,value,step,lo,hi},i)=>target[key]=clamp(value+y[i]*step,lo,hi))
   const r=window.projectPose(cfg)[0]
   const residual=[]
   for(let j=0;j<5;j++){
    if(!aim.nails[j])continue
    const [a,b,t=2.4,d=t]=aim.nails[j]
    residual.push((r.nails[j][0]-a)/t,(r.nails[j][1]-b)/d)
   }
   for(const [key,[goal,err]] of entries)residual.push((pin(key,r)-goal)/err)
   if(aim.freeAim)for(const [key,[target,spread]] of Object.entries(aim.freeAim))residual.push(((s[key]??p[key])-target)/spread)
   if(aim.slope)for(const [h,x0,y0,slope,w] of aim.slope){
    const a=r.shaft[h];residual.push((a[4]-x0-(a[5]-y0)*slope)/w)
   }
   if(grounded(cfg.i)&&!s.free){
    // Calf and metatarsal motion share the lift, so the ball stays supported.
    if(aim.toGround){
     for(let j=0;j<5;j++)residual.push((r.footing[j]-(aim.support?.[j]??-.36))/aim.toGround)
     if(aim.press)residual.push((r.footing[6]+.42)/aim.press)
     if(aim.heel)residual.push((r.footing[5]-aim.heel[0])/aim.heel[1])
    }
    const bend=p.flex+p.pitch
    residual.push((p.ballPitch+.5*bend)/(aim.bend||6))
    if(aim.pref)for(const [key,[target,spread]] of Object.entries(aim.pref))residual.push(((s[key]??p[key])-target)/spread)
    if(aim.stand&&!s.stand)residual.push((r.floatHeight+1.2)/aim.stand)
   }
   for(let j=1;j<5;j++)residual.push((p.rays[j]-p.rays[j-1])/6.2)
   for(let j=0;j<n;j++)residual.push(y[j]/scale)
   return residual
  }
  const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
  let g=resid(x),err=dot(g,g),start=err,lambda=.65
  for(let iter=0;iter<(aim.rounds||15);iter++){
   const jac=v.map((it,j)=>{
    let q=x.slice(),delta=.021
    if(it.value+(q[j]+delta)*it.step>it.hi)delta*=-1
    q[j]+=delta
    return resid(q).map((val,k)=>(val-g[k])/delta)
   })
   const A=jac.map(a=>jac.map(b=>dot(a,b)))
   let accepted=false,old=err
   for(let attempt=0;attempt<7;attempt++){
    const matrix=A.map((a,j)=>a.map((m,k)=>j===k?m+lambda*(.18*m+1):m))
    const d=solveSymmetric(matrix,jac.map(a=>-dot(a,g)))
    if(!d)break
    const dx=d.map((dv,k)=>{
     const {value,step,lo,hi}=v[k]
     return clamp(x[k]+clamp(dv,-1.75,1.75),(lo-value)/step,(hi-value)/step)
    })
    const r=resid(dx),score=dot(r,r)
    if(score<err){
     err=score;x=dx;g=r;lambda=Math.max(lambda*.35,.0003);accepted=true;break
    }else lambda=Math.min(60,lambda*5.2)
   }
   if(!accepted||Math.abs(old-err)<.0009)break
  }
  resid(x)
  log.push([+start.toFixed(1),+err.toFixed(1)])
 }
 total.subjects.forEach((s,j)=>{if(targets[j])limb({...total,subjects:[s]},targets[j])})
 return {cfg:JSON.parse(JSON.stringify(total,(k,v)=>typeof v==='number'?+v.toFixed(6):v)),raw:window.projectPose(total),log}
}
