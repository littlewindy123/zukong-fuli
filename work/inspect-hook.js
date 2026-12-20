window.fitOne=(i,params={})=>{
 state={...defaults[i],...params};current=i;buildLook()
 const [leg,ns]=display.children[0].children
 const p=leg.geometry.attributes.position.array
 let row=[]
 for(let j=0;j<ns.children.length;j++){
  const o=ns.children[j],q=o.geometry.attributes.position.array
  o.geometry.computeBoundingBox()
  const b=o.geometry.boundingBox,c=b.getCenter(new T.Vector3()),span=b.getSize(new T.Vector3())
  let front=-1e3,low=999,tipX=0
  for(let k=0;k<p.length;k+=3){
   if(Math.abs(p[k]-c.x)>Math.max(5,span.x*.58)||p[k+2]<c.z-7)continue
   if(p[k+2]>front){front=p[k+2];tipX=p[k]}
   low=Math.min(low,p[k+1])
  }
  row.push([o.userData.toeJoint,...[c.x,c.y,c.z,span.x,span.z,front,low].map(x=>+x.toFixed(1))])
 }
 window.bareExercise=null;window.heelAction=null
 return row
}
window.takeBare=({a=.37,e=.50,w=406,x=0,y=79,z=70,mode=0,single=false,width=660,height=610,act=null,amount=0})=>{
 bareLight(mode)
 if(act==='heel'){
  window.heelAction??=prepareHeel()
  window.heelAction(amount)
 }else if(act){
  window.bareExercise??=prepareExercise()
  window.bareExercise(amount,act)
 }
 const r=display.children[0]
 display.children[1].visible=!single
 groupDress.visible=false
 if(single){x+=r.position.x+Math.sin(r.rotation.y)*z;z=r.position.z+Math.cos(r.rotation.y)*z;a+=r.rotation.y}
 renderer.setPixelRatio(1);renderer.setSize(width,height,false)
 studioCamera(cam,a,e,w,w*height/width,x,y,z)
 renderer.shadowMap.needsUpdate=true
 showBare()
 return canvas.toDataURL('image/webp',.975)
}
