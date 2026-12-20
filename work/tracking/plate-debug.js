window.scanGlaze=i=>{
 prepareProfile(i)
 showGlaze(rig,true)
 return rig.sides[0].root.children[1].children.map((o,j)=>{
    const data=geo=>{
       const {position:p,nailCoord:q,normal:n}=geo.attributes
       const point=k=>[q.getX(k),q.getY(k),p.getX(k),p.getY(k),p.getZ(k),n.getX(k),n.getY(k),n.getZ(k)].map(x=>+x.toFixed(3))
       return [point(0),...Array.from({length:8},(_,l)=>point(1+56*8+l*7))]
    }
    return [data(naturalPlates.get(o)), data(o.geometry)]
 })
}
