 function blossom(side,surface,nail,ix){
  const {max,min}=nail
  const axis=.5*(max.x+min.x)
  const x=axis+(ix?6.73:12.94),z=min.z-(ix?13.03:11.47)
  const bed=surface.top(x,z)||V(x,max.y-1,z)
  const center=bed.clone().add(V(.52,1.93,.06))
  const mesh=piece(side,3),{bead,grid,tube}=mesh
  const normal=V(ix?.317:.568,.88,.053).normalize()
  const along=V(1,-normal.x/normal.y,0).normalize()
  const away=along.clone().cross(normal).normalize()
  const f=ix?.846:.925
  const local=(u,v,w)=>center.clone().addScaledVector(along,u).addScaledVector(normal,v).addScaledVector(away,w)
  const cuff=surface.top(axis,z-1.1)||V(axis,max.y,z)
  tube(pale,t=>V(axis+11.1*cos(t*tau),cuff.y-10.25+10.91*sin(t*tau),z-1.31+1.5*cos(t*tau)),.42,52,V(0,0,1))
  tube(pale,t=>cuff.clone().lerp(center,t).add(V(0,.41*sin(Math.PI*t),0)),.64,12,V(0,0,1))
  for(let j=0;j<3;j++){
   const a=tau*(j/3+(ix?.262:.202))+[0,.052,-.118][j]
   const R=[20.4,18.5,19.77][j]*f
   function leaf(s,t){
    const u=s*2-1,q=t*Math.PI,edge=sin(q)
    const w=R*(ix?.583:.557)*u*Math.sqrt(Math.max(0,edge))*(.476+t)
    const r=R*(.027+t*1.01-.104*Math.exp(-9*u*u)*t+.024*t*sin(5*u+3*j))
    const wave=.41*sin(u*7.7+j)+.33*sin(u*14+t*1.1+j)
    const lift=.4+2.42*t+2.2*t*t+.71*t*j/3+2.43*u*u*edge+wave*t+.59*Math.cos(3.4*j)*w*.25
    return local(r*cos(a)-w*sin(a),lift,r*sin(a)+w*cos(a))
   }
   grid(j===1||j===3?ivory:petal,24,24,leaf)
   for(let l of [0,1])tube(pearl,t=>leaf(l,.05+.93*t),.157,24,normal,5)
   for(let l of [.24,.5,.76])tube(ivory,t=>leaf(l,.035+.789*t),.102,22,normal,5)
   for(let k=-2;k<=2;k++){
    const h=a+k*.335
    const r=(k===0?6.22:4.33)*f
    const point=local(r*cos(h),k===0?5.26:4.72,r*sin(h))
    tube(pale,t=>center.clone().lerp(point,t),.187,6,along,5)
    bead(k===0?pearl:pale,point,k===0?.94:.647)
    bead(pearl,point.clone().addScaledVector(normal,.51),.351)
   }
  }
  bead(pale,local(0,1.91,0),3.68,2.61,3.68)
  bead(pearl,local(0,4.06,0),2.207)
  for(let k=0;k<9;k++)bead(k%3?pearl:pale,local(3.35*cos(tau*k/9),3.05,3.35*sin(tau*k/9)),.84)
  mesh.finish()
 }
 function curvedLink(side,surface,A,B,crown,mat,count,r,drift=0){
  const samples=surface.line(A,B,drift,crown)
  if(samples.length<4)return
  const end=surface.anchor(B.x,B.z,.84)
  if(end&&end.v.distanceTo(samples[samples.length-1].v)<8.)samples[samples.length-1]=end
  const work=piece(side,null,samples)
  miniChain(work,laceCurve(samples),mat,count,r,V(0,1,1))
  work.finish()
  return laceCurve(samples)
 }
 function sunDisk(side,surface){
  const seat=surface.anchor(-21.8,56,2.26)
  if(!seat)return
  const c=seat.v.clone()
  const v=V(1,.19,.06).normalize(),w=v.clone().cross(seat.n).normalize()
  const normal=w.clone().cross(v).normalize()
  const rim=(a,r,h=0)=>c.clone().addScaledVector(v,r*cos(a)).addScaledVector(w,r*sin(a)).addScaledVector(normal,h)
  const medallion=piece(side,null,[seat])
  const ivoryGold=pick(0xffe6b2,.41,.23,1.72)
  ivoryGold.emissive.setHex(0xffeba7);ivoryGold.emissiveIntensity=.15
  medallion.grid(ivoryGold,68,10,(u,t)=>rim(tau*u,9.05*t,.55+.74*(1.-t*t)),true)
  medallion.grid(gold,62,3,(u,t)=>rim(tau*u,9.37,1.1*t-.67),true)
  medallion.grid(pale,62,3,(u,t)=>rim(tau*u,9.25*t,-.67),true)
  medallion.tube(pale,u=>rim(tau*u,9.35,.58),.83,60,normal,9)
  medallion.tube(pale,u=>rim(tau*u,8.01,.78),.286,54,normal)
  for(let k=0;k<29;k++)medallion.bead(k%2?pearl:pale,rim(k*tau/29,8.75,.935),.427)
  for(let k=0;k<9;k++){
   medallion.tube(ivoryGold,u=>rim((k+u)*tau/9,1.62+4.79*sin(Math.PI*u),1.44),.464,12,normal,5)
   medallion.bead(pale,rim((k+.5)*tau/9,6.94,1.28),.314)
  }
  medallion.bead(pearl,c.clone().addScaledVector(normal,1.42),1.37)
  medallion.finish()
  return c
 }

 function toeBand(side,surface,nail,material,stones=true,offset=-11){
  const {max,min}=nail
  const z=min.z+offset,x=.5*(max.x+min.x)+.95
  const center=surface.top(x,z)||V(x,max.y+2,z)
  const r=Math.max(7.2,(center.y-.4)*.51),w=(max.x-min.x)*.82
  const mesh=piece(side,5)
  function band(t,d=0){
   const a=tau*t,dx=w*sin(a)
   return V(center.x+dx,center.y-r+.46+r*cos(a),z+d+.05*dx)
  }
  mesh.tube(material,t=>band(t,-.76),.48,44,V(0,0,1),8)
  mesh.tube(material,t=>band(t,.76),.48,44,V(0,0,1),8)
  for(let k=-7;k<=7;k++){
   const p=band(k/27)
   mesh.bead(stones&&k%2===0?pearl:material,p,k===0?1.27:.82)
  }
  mesh.finish()
  return center
 }
 // A fine end loop drops between the toes. Anchor the top and sides to
 // the toe's own proximal bone instead of terminating on the instep.
 function endLoop(side,surface,plate,offset,isBlue){
  const x=(plate.max.x+plate.min.x)*.5
  const z=plate.min.z-offset,center=surface.top(x,z)||V(x,plate.max.y,z)
  const work=piece(side,5)
  const a=(plate.max.x-plate.min.x)*.71,h=Math.max(7.6,center.y*.49)
  const thread=t=>V(x+a*sin(tau*t),center.y+.48-h*(1-cos(tau*t)),z+.83*sin(tau*t))
  work.tube(isBlue?gold:pale,thread,isBlue?.395:.329,52,V(0,0,1),7)
  for(let i=-5;i<=5;i++)work.bead(i===0?pearl:pale,thread(i/28),i===0?.93:.44)
  work.finish()
  return center
 }
 function jewelSet(side,j){
  const parent=side.root.children[2]
  parent.visible=true;visibility.push(parent)
  const plate=side.root.children[1].children.map(o=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox})
  if(which===3)return
  const surface=surfaceFor(side)
  if(which===0){
   blossom(side,surface,plate[0],j)
   if(!j)toeBand(side,surface,plate[1],silver,true,-16.31)
  }
  if((which===1||which===2||which===4)&&j===1){
   const isBlue=which===4,isBlush=which===1
   const ank=surface.ring(isBlue?127:isBlush?120:116,1.59,isBlue?8.4:5.7)
   const path=laceCurve(ank,true),first=path(0)
   const ankle=piece(side,null,ank)
   miniChain(ankle,path,isBlue?gold:pale,66,isBlue?.659:.488)
   const under=isBlue?sea:isBlush?opal:pearl
   if(isBlush){
    for(let n=0;n<12;n++){
     const p=path(n/12)
     p.y-=1.6
     ankle.bead(n%2?pearl:blush,p,1.62,1.83,1.62)
    }
   }
   if(isBlue||isBlush){
    const extra=surface.ring(isBlue?140:132,1.32,isBlue?6.7:10.3)
    const extraMesh=piece(side,null,extra)
    miniChain(extraMesh,laceCurve(extra,true),isBlue?pale:gold,69,.375)
    extraMesh.finish()
   }
   ankle.finish()
   let tip
   if(isBlue){
    tip=sunDisk(side,surface)
    const b=endLoop(side,surface,plate[1],14,true)
    const link=surface.top(23,38)||V(23,31,38)
    curvedLink(side,surface,path(.095),b,1.75,gold,47,.69,10)
    curvedLink(side,surface,link,tip,1.7,pale,20,.51,4.1)
    curvedLink(side,surface,path(.7),tip,1.95,pale,44,.54,-7.2)
   }else if(which===2){
    tip=surface.top(-3,56)||V(-3,22,56)
    const hook=endLoop(side,surface,plate[1],15,false)
    const left=surface.top(hook.x+4.21,hook.z)||hook
    const right=surface.top(hook.x-4.32,hook.z)||hook
    curvedLink(side,surface,tip,left,1.42,pale,13,.44,1.1)
    curvedLink(side,surface,tip,right,1.5,pale,10,.425,-1.32)
   }else{
    tip=surface.top(-5,63)||V(-5,16,63)
    curvedLink(side,surface,path(.147),tip,1.29,gold,62,.385,19)
    curvedLink(side,surface,path(.805),tip,1.45,pale,61,.42,-15)
   }
   const span=surface.line(first,tip,isBlush?5.49:isBlue?7.8:1.05,1.58)
   const line=laceCurve(span)
   const lattice=piece(side,null,span),M=isBlue?gold:pale
   miniChain(lattice,line,M,isBlue?50:58,isBlue?.726:.389,V(0,1,1))
   if(isBlush){
    const across=surface.line(path(.137),line(.77),isBlush?5.3:4.6,1.78)
    const drape=piece(side,null,across)
    miniChain(drape,laceCurve(across),M,55,isBlue?.43:.36,V(0,1,1))
    drape.finish()
   }
   for(let k=0;k<8;k++){
    const p=line(.067+k*.12)
    lattice.bead(M,p,1.24)
    if(k%2===0)lattice.bead(under,p.add(V(0,1,.6)),1.07)
   }
   if(isBlush){
    const c=line(.39).add(V(0,1,1))
    for(const s of [-1,1])for(const u of [1,-1]){
     function edge(t){
      const w=u===1?4.39:3.65,q=(1-cos(t*tau))*w
      return c.clone().add(V(s*(q+1.1),q*.22-u*2.6*sin(t*tau)+1.45*u*q*.35,-u*q*.76+sin(t*tau)*1.9*u))
     }
     lattice.grid(u>0?opal:blush,20,6,(t,k)=>c.clone().lerp(edge(t),k),true)
     lattice.tube(gold,edge,.39,22,V(0,1,1))
    }
    lattice.bead(pearl,c.clone().add(V(0,.8,.76)),1.69,2.1,1.8)
   }
   lattice.finish()
  }
  surface.dispose()
 }
 rig.sides.forEach(jewelSet)
 return {
  show(on){for(const p of visibility)p.visible=on},
  move(t){
   for(const [o,s,j] of parts){o.matrix.copy(s.matrices[j]);o.matrixWorldNeedsUpdate=true}
   for(const f of sways)f(t)
  }
 }
}
