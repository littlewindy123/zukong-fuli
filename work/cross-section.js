// Intersect the actual toe mesh with a thin plane in the bind pose.
// Convert a perimeter on that cut back to skin weights. An accessory then
// follows each side of the pad, even near a crease between two joints.
 function fitBand(side,joint,z,nominal,r,pad){
   const geo=side.root.children[0].geometry
   const {position:p,skinIndex:ix,skinWeight:wt}=geo.attributes
   const index=geo.index.array
   const edges=[]
   const cut=(j,k)=>{
     const f=(z-p.getZ(j))/(p.getZ(k)-p.getZ(j))
     const x=p.getX(j)*(1-f)+p.getX(k)*f
     const y=p.getY(j)*(1-f)+p.getY(k)*f
     const boneMap=new Map()
     for(let i=0;i<4;i++){
      for(const [l,u] of [[4*j+i,1-f],[4*k+i,f]]){
       const key=ix.array[l]
       if(wt.array[l]>0)boneMap.set(key,(boneMap.get(key)||0)+u*wt.array[l])
      }
     }
     const weight=(boneMap.get(joint)||0)+(boneMap.get(joint+1)||0)
     return {x,y,boneMap,weight}
   }
   let west=Infinity,east=-Infinity,base=Infinity,top=-Infinity
   for(let k=0;k<index.length;k+=3){
     const a=index[k],b=index[k+1],c=index[k+2]
     const A=p.getZ(a)<z,B=p.getZ(b)<z,C=p.getZ(c)<z
     if(A===B&&A===C)continue
     const f=A!==B?cut(a,b):cut(b,c),g=C!==A?cut(c,a):cut(b,c)
     if(Math.abs(f.x-nominal)>r*2.08||f.y>r*3.3)continue
     edges.push([f,g])
     if(f.weight>.52&&Math.abs(f.x-nominal)<1.46*r){
       west=Math.min(west,f.x);east=Math.max(east,f.x)
       base=Math.min(base,f.y);top=Math.max(top,f.y)
     }
   }
   const cx=Number.isFinite(west)?clamp((west+east)*.5,nominal-r*.42,nominal+r*.42):nominal
   const cy=Number.isFinite(top)?(base+top)*.5:r*1.14
   const ring=[],samples=64
   for(let n=0;n<samples;n++){
    const tx=sin(n*tau/samples),ty=cos(n*tau/samples)
    let radius=r*(1.32+.55*Math.abs(ty)),bind=null
    for(const [a,b] of edges){
     const ex=b.x-a.x,ey=b.y-a.y,dx=a.x-cx,dy=a.y-cy
     const cross=tx*ey-ty*ex
     if(Math.abs(cross)<1e-7)continue
     const u=(ty*dx-tx*dy)/cross
     const v=(dx*ey-dy*ex)/cross
     if(u<0||u>1||v<1||v>=radius)continue
     if(a.weight*(1-u)+b.weight*u<.155)continue
     radius=v
     const map=new Map()
     for(const [entry,f] of [[a,1-u],[b,u]])for(const [key,mass] of entry.boneMap)map.set(key,(map.get(key)||0)+mass*f)
     const items=[...map].sort((l,r)=>r[1]-l[1]).slice(0,4)
     const sum=items.reduce((a,b)=>a+b[1],0)
     bind={ids:items.map(l=>l[0]),ws:items.map(l=>l[1]/sum)}
    }
    if(!bind){bind={ids:[joint],ws:[1]};radius=r}
    ring.push({...bind,v:V(cx+tx*(radius+pad),cy+ty*(radius+pad),z)})
   }
   const curve=laceCurve(ring,true)
   return {ring,curve,head:curve(0)}
 }
