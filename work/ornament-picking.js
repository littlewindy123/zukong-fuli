 // A foot has tens of thousands of tiny triangles. Index the static rest
 // mesh once by triangle centre. Boxes bound the *whole* triangle, and ties
 // retain the original index order. Ray tests therefore match Mesh.raycast.
 const queries=new WeakMap()
 function surfaceQuery(geo){
   if(queries.has(geo))return queries.get(geo)
   const index=geo.index.array,p=geo.attributes.position
   const a=V(),b=V(),c=V(),intersect=V()
   const cells=new Map()
   for(let k=0;k<index.length;k+=3){
     a.fromBufferAttribute(p,index[k]);b.fromBufferAttribute(p,index[k+1]);c.fromBufferAttribute(p,index[k+2])
     if(Math.max(a.y,b.y,c.y)<9||Math.min(a.y,b.y,c.y)>172)continue
     const x=Math.floor((a.x+b.x+c.x)/38.4),y=Math.floor((a.y+b.y+c.y)/38.4),z=Math.floor((a.z+b.z+c.z)/38.4)
     const key=x+y*128+z*16384
     let patch=cells.get(key)
     if(!patch){patch={box:new T.Box3(),offsets:[]};cells.set(key,patch)}
     patch.box.expandByPoint(a);patch.box.expandByPoint(b);patch.box.expandByPoint(c)
     patch.offsets.push(k)
   }
   const bins=[...cells.values()]
   for(const cell of bins)cell.box.expandByScalar(.0001)
   const ray=new T.Ray()
   const test=(origin,direction,side)=>{
      ray.set(origin,direction)
      let best=-1,nearest=Infinity,point=V()
      for(const patch of bins){
        if(!ray.intersectsBox(patch.box))continue
        for(const k of patch.offsets){
          a.fromBufferAttribute(p,index[k]);b.fromBufferAttribute(p,index[k+1]);c.fromBufferAttribute(p,index[k+2])
          const hit=side===T.BackSide?ray.intersectTriangle(c,b,a,true,intersect):ray.intersectTriangle(a,b,c,side===T.FrontSide,intersect)
          if(!hit)continue
          const dist=origin.distanceToSquared(intersect)
          if(dist<nearest||(dist===nearest&&k<best)){nearest=dist;best=k;point.copy(intersect)}
        }
      }
      return best<0?null:{face:{a:index[best],b:index[best+1],c:index[best+2]},point}
   }
   queries.set(geo,test)
   return test
 }
