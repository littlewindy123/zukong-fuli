window.costumeReview=([key,i,plain=false,phase=.114,angle=0])=>{
 window.trialMove=key
 viewPhotoPose(i,plain,540,656,angle,.0,1,0,0,0,phase,0,2)
 const visible=rig.sides.map(({root})=>{
  const shelf=root.children[2],gear=[]
  if(shelf.visible)for(const [index,g] of shelf.children.entries()){
    if(!g.visible)continue
    let vertices=0,faces=0
    g.traverseVisible(o=>{if(o.geometry){vertices+=o.geometry.attributes.position.count;faces+=o.geometry.index?.count||0}})
    gear.push([index,vertices,faces])
  }
  const shape=root.children[0].geometry
  let plateCount=0;for(const a of root.children[1].children){if(a.geometry===naturalPlates.get(a))plateCount++}
  return {gear,plateCount,skirt:shape.index.count,size:shape.attributes.position.count}
 })
 return {visible,tint:gelTint.value,lacquer:bareNail.value,profile:current,mirror:!!pairedReflection,reflection:!!reflectedRoot?.parent,kind:ledgeFloor.value,photo:canvas.toDataURL('image/webp',.99)}
}
