window.fitOne=(i,params={})=>{
 prepareProfile(i,params)
 return rig.table.slice(1,4).map(q=>[q.name,...q.point.toArray().map(x=>+x.toFixed(1))])
}
window.takeBare=({t=0,a=.45,e=.24,w=376,x=0,y=-1,z=0,mode=0,auto=true,plain=false,single=false,width=480,height=552})=>{
 bareLight(mode)
 if(auto){[a,e,w,x,y,z]=viewTrack(current,t)}
 plinth.visible=grounded(current)
 rig.jewels.show(!plain);bareNail.value=plain?1:0
 applyPortrait(t,mode)
 rig.sides[1].root.visible=!single
 renderer.setPixelRatio(1);renderer.setSize(width,height,false)
 paintStudio(current,a,e,w,w*height/width,x,y,z,t*9)


 return canvas.toDataURL('image/webp',.97)
}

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

window.readSupport=t=>{
 applyPortrait(t)
 const o=rig.sides[1],m=o.root.children[0],map={},vert=new T.Vector3(),p=m.geometry.attributes.position
 o.root.updateMatrixWorld(true)
 const low=(key,i,y)=>{if(!map[key])map[key]=new Array(7).fill(100);map[key][i]=Math.min(map[key][i],+y.toFixed(1))}
 for(let j=0;j<p.count;j++){
  vert.fromBufferAttribute(p,j);const x=vert.x,z=vert.z
  m.applyBoneTransform(j,vert).applyMatrix4(m.matrixWorld)
  const i=Math.min(6,Math.max(0,Math.round(x/14)+3))
  if(vert.y<85)low(Math.round(z*.1)*10,i,vert.y)
 }
 return Object.entries(map).map(([z,Y])=>[z,...Y.map(a=>a===100?'':a)].join(' ')).join('\n')
}


window.grabFrame=([i,u,w,h,plain=false,kind='cover',format='webp',quality=.949])=>{
 fixedShot(i,u,w,h,plain,kind)
 return canvas.toDataURL('image/'+format,quality)
}

window.neutralPlate=i=>{
 prepareProfile(i)
 rig.jewels.show(false);bareNail.value=1
 const {x,y,z}=rig.tibia
 rig.sides[1].root.visible=false
 rig.sides[0].pose({point:[x,y-.4,z],flex:0})
 sizePortrait(459,820)
 studioCamera(cam,.047,.903,154,275,0,31,9)
 lightStage(1,.047,.903,0,154,275)
 plinth.visible=true;floorMat.color.set(0xd7cec4)
 renderer.shadowMap.needsUpdate=true
 contactPass()
 if(highQuality)studioFrame();else studioRender(scene,cam)
 rig.sides[1].root.visible=true
 return canvas.toDataURL('image/webp',.982)
}
