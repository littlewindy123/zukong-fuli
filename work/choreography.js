const grounded=i=>i===1||i===3||i===4
function pairedPose(t,i=current){
 const f=t*Math.PI*2,ss=Math.sin,cc=Math.cos,b=ss(f),c=cc(f),k=ss(2*f+.27),l=cc(2*f-.1)
 const w=.5-.5*cc(f-.5),late=ss(f-.7)
 if(i===0)return [
  {point:[-54-4*c,22+7*b,31+6*b],flex:38+4*b,bank:1.7+1.5*c,twist:2+3*late,pitch:7,roll:3,yaw:-13+5*c,ballPitch:3+1.7*b,curl:10+7*c,lift:5+3*b,fan:-6,rays:[1.8*k,2*ss(2*f-.3),1.7*ss(2*f-.68),1.5*ss(2*f-1),0]},
  {point:[55-4*b,64-7*b,-31+4*c],flex:34-5*b,bank:1.7+2*c,twist:2*c,pitch:5.6,roll:4,yaw:-17-4*b,ballPitch:3+1.1*c,curl:8-6*b,lift:3+3*c,fan:-6}
 ]
 if(i===1){
  const a=10*w*w,d=3+15*(1-w)*(1-w)
  return [
   {point:[-58,0,-126+2*c],flex:d,pitch:0,roll:0,yaw:-14,ballPitch:-d*.574,lift:d*.48,curl:0,fan:-4,land:true},
   {point:[54,0,7-1.3*b],flex:a,pitch:0,roll:0,yaw:-4,ballPitch:-a*.574,lift:a*.56,curl:0,fan:-5,rays:[3.8*(1-w)**3,1.5*(1-w)**3,.7*(1-w)**3,0,0],land:true}
  ]
 }
 if(i===2)return [
   {point:[-44+6*b,65+7*c,-64+7*l],flex:34-4*late,bank:-1,twist:4*b,pitch:8,roll:6,yaw:20-4*c,ballPitch:3.5,curl:11-7*late,lift:4+3*c,fan:-6},
   {point:[59+4*b,27-7*c,66+6*b],flex:39+5*late,bank:5+2*b,twist:2-2.7*c,pitch:7,roll:-2,yaw:1+5*b,ballPitch:3,curl:8+7*b,lift:3+2*k,fan:-4,rays:[2*c,1.7*cc(f-.3),1.5*cc(f-.6),1*cc(f-1),0]}
 ]
 if(i===3){
  const a=3+21*w,d=1+4*(1-w)**2
  return [
   {point:[-68,0,-151],flex:d,pitch:0,roll:0,yaw:2,ballPitch:-d*.574,lift:d*.65,curl:0,fan:-4,land:true},
   {point:[48,0,0],flex:a,pitch:0,roll:0,yaw:10,ballPitch:-a*.574,lift:a*.62,curl:0,fan:-6,land:true}
  ]
 }
 const a=3+12*(1-w),d=12+14*w
 return [
  {point:[-67,0,-157],flex:d,pitch:0,roll:0,yaw:-23,ballPitch:-d*.574,lift:d*.68,curl:0,fan:-4,land:true},
  {point:[66,0,-16],flex:a,pitch:0,roll:0,yaw:4,ballPitch:-a*.574,lift:a*.54,curl:0,fan:-2,land:true}
 ]
}
// A foot rolls about its forefoot. Anchoring the pad in two axes prevents
// skating when the ankle flexes. Lowest point is sampled from the skinned sole.
function rollContact(geometry,root){
 const {position:p,skinWeight:wt,skinIndex:ix}=geometry.attributes
 const picks=[]
 for(let j=0;j<p.count;j++){
  const y=p.getY(j)
  if(y>61||y>12&&j%4)continue
  picks.push(j)
 }
 const indices=new Int32Array(picks),data=p.array,weight=wt.array,joints=ix.array
 const attitude=new T.Matrix4(),heightRows=new Float64Array(4*13)
 const mid=new T.Vector3(),axis=new T.Vector3(),target=new T.Vector3()
 return function(matrices,s,side,ball,tibia){
  axis.set(ball.x,0,ball.z)
  mid.copy(axis).applyMatrix4(matrices[2])
  target.subVectors(axis,mid)
  if(side)target.x*=-1
  target.applyQuaternion(root.quaternion)
  root.position.x+=target.x;root.position.z+=target.z
  // Evaluate height in world space. The leg can tilt in both axes.
  const q=attitude.makeRotationFromQuaternion(root.quaternion).elements
  const dx=q[1]*root.scale.x,dy=q[5],dz=q[9]
  for(let j=0;j<matrices.length;j++){
   const e=matrices[j].elements
   for(let k=0;k<4;k++)heightRows[4*j+k]=dx*e[k*4]+dy*e[k*4+1]+dz*e[k*4+2]
  }
  let low=1e3
  for(let k=0;k<indices.length;k++){
   const j=indices[k],off=j*4,x=data[j*3],y=data[j*3+1],z=data[j*3+2]
   let pos=0
   for(let r=off;r<off+4;r++){
    if(weight[r]===0)break
    const h=4*joints[r]
    pos+=weight[r]*(heightRows[h]*x+heightRows[h+1]*y+heightRows[h+2]*z+heightRows[h+3])
   }
   if(pos<low)low=pos
  }
  root.position.y=-low-.89-.01*Math.max(0,s.flex)
 }
}
function applyPortrait(t,press=0){
 const frame=pairedPose(t)
 const u=((t-portraitShift[current])%1+1)%1
 for(let j=0;j<2;j++){
  frame[j].gesture=toeScore(current,j,u,press,false)
  rig.sides[j].pose(frame[j])
 }
 if(rig.jewels)rig.jewels.move(t)
 renderer.shadowMap.needsUpdate=true
}
function viewTrack(i,t){
 const f=t*2*Math.PI,b=Math.sin(f),c=Math.cos(f)
 // a, elevation, portrait width, pivot x,y,z
 return [
 [ .325+.224*b, .103+.047*c, 345+9*c, -14, -21+3*b, 33],
 [ .225-.196*b, .758+.087*c, 344+11*c, -5, 72, 32],
 [-.116+.177*b, .297+.068*c, 345+11*c, 8, -34, 52],
 [ 1.016+.211*b, .332+.097*c, 352+6*c, 11+2*b, 87, 30-9*b],
 [ .824-.147*b, .823+.073*c, 370+11*c, -11, 83, 20]
 ][i]
}
