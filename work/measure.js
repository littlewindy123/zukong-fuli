window.readMeasures=()=>{
 const root=rig.sides[0].root, geo=root.children[0].geometry, pp=geo.attributes.position.array
 let plate=root.children[1].children.map(m=>{m.geometry.computeBoundingBox();const g=m.geometry.boundingBox;return [m.userData.toeJoint,...g.min.toArray(),...g.max.toArray()].map(v=>typeof v==='number'?+v.toFixed(1):v)})
 const cuts=(axis,vals)=>vals.map(h=>{
 let sub=[],a=[0,1,2].filter(c=>c!==axis)
 for(let j=0;j<pp.length;j+=3)if(Math.abs(pp[j+axis]-h)<1.5&&(axis===1?pp[j+2]<0:pp[j+1]<174))sub.push([pp[j+a[0]],pp[j+a[1]]])
 if(!sub.length)return []
 return [h,sub.length,...[0,1].flatMap(k=>[Math.min(...sub.map(r=>r[k])),Math.max(...sub.map(r=>r[k]))].map(x=>+x.toFixed(1)))]
 })
 return {plate,joints:rig.table.map(j=>[j.name,...j.point.toArray().map(x=>+x.toFixed(1))]),y:cuts(1,[80,93,100,110,120,128,135,140,145,155,165]),z:cuts(2,[-115,-105,-100,-90,-85,-70,-60,-45,-20,-10,0,10,20,30,40,50,60,70,80,90,100,110,116]),num:pp.length/3}
}
