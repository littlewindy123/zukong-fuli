// A low, fixed source lens. Unlike an airborne close-up, these transforms
// are in the floor coordinate system. Unit scale is one millimetre.
const floorActions=/*FLOOR_TRACKS*/{}
const isFloorSequence=id=>Object.hasOwn(floorActions,id)
const floorGates={
 overpass:[[298,144,449,337],[299,174,343,269]],
 brace:[[273,158,332,298],[205,215,203,169]],
 swivel:[[235,161,296,303],[196,211,234,196]],
 tiptoe:[[307,163,298,314],[343,224,232,172]]
}
const cuffedCache=new WeakMap()
function tuckIntoCuff(rig){
 for(const side of rig.sides){
   const limb=side.root.children[0],base=limb.geometry
   if(!cuffedCache.has(base)){
     const fresh=new T.BufferGeometry()
     for(const [name,att] of Object.entries(base.attributes))fresh.setAttribute(name,att)
     const faces=[],used=base.index.array,p=base.attributes.position
     const zones=base.groups.length?base.groups:[{start:0,count:used.length,materialIndex:0}]
     for(const {start,count,materialIndex} of zones){
       const n=faces.length
       for(let k=start;k<start+count;k+=3){
         const a=used[k],b=used[k+1],c=used[k+2]
         if(Math.min(p.getY(a),p.getY(b),p.getY(c))<192)faces.push(a,b,c)
       }
       if(faces.length>n)fresh.addGroup(n,faces.length-n,materialIndex)
     }
     fresh.setIndex(faces)
     cuffedCache.set(base,fresh)
   }
   limb.geometry=cuffedCache.get(base)
 }
}
function floorScene(i,id){
 const origin=i===2?[220,165]:[161.5,215]
 const subjects=[1,0].map(side=>({side,point:origin,ppm:1,bearing:80,bend:14,cant:120,axis:true,free:true,posture:{flex:0,ballPitch:0,fan:0,curl:0}}))
 return {i,id,freeLens:true,hover:false,floor:true,F:547,d:445,e:-.124,subjects,center:origin}
}
function floorFrameAt(cfg,row,phase){
 const take=floorActions[cfg.id].takes[cfg.i][row.first?0:1]
 const index=clamp(phase,0,1)*(take.length-1),n=Math.floor(index)
 const a=take[n],b=take[Math.min(take.length-1,n+1)]
 return index===n?a:a.map((v,k)=>v+(index-n)*(b[k]-v))
}
const supportCloud=new WeakMap()
function floorAltitude(side,entire=false,axis=1,polarity=1){
 const root=side.root
 const source=root.children[0].geometry
 const {position:p,skinIndex:ix,skinWeight:wt}=source.attributes
 let eligible=supportCloud.get(source)
 if(!eligible){
  const include=[]
  for(let k=0;k<p.count;k++)if(p.getY(k)<43||p.getZ(k)>38)include.push(k)
  eligible=new Uint32Array(include)
  supportCloud.set(source,eligible)
 }
 const rows=new Float64Array(52),m=root.matrixWorld.elements
 for(let j=0;j<13;j++){
    const e=side.matrices[j].elements
    for(let a=0;a<16;a+=4)rows[4*j+a/4]=m[axis]*e[a]+m[axis+4]*e[a+1]+m[axis+8]*e[a+2]
 }
 const positions=p.array,skin=ix.array,weights=wt.array
 let low=1e6
 const count=entire?p.count:eligible.length
 for(let k=0;k<count;k++){
   const j=entire?k:eligible[k]
   const x=positions[j*3],y=positions[j*3+1],z=positions[j*3+2]
   let h=0
   for(let s=4*j;s<4*j+4;s++){
     const w=weights[s]
     if(!w)break
     const q=skin[s]*4
     h+=w*(rows[q]*x+rows[q+1]*y+rows[q+2]*z+rows[q+3])
   }
   if(h*polarity<low)low=h*polarity
 }
 return low+polarity*m[12+axis]
}
function applyFloor(cfg,row,phase,press){
 const u=floorFrameAt(cfg,row,phase),{side,first}=row
 const gesture=Array.from({length:5},(_,j)=>{
   const a=[u[j+25],u[j+10],u[j+15],u[j+20]]
   if(press){
      const [go,hold,bend]=manualCurve(press,first,j)
      const power=go*hold
      const base=(first?1:.57)*power
      const expand=([-12,-4.9,1.1,7.7,17.1][j]-a[1])*base
      a[0]+=[-.8,-.35,0,.5,1.1][j]*base
      a[1]+=expand
      a[2]+=[10.1,3.6,2.6,3.7,5.8][j]*base+(first?1.5:-1)*bend
      a[3]+=[-1,-1.5,-1,-.4,.4][j]*base+[1.5,2.6,3.8,4.2,4.7][j]*bend
   }
   return a
 })
 if(cfg.id==='overpass')loadFolds(gesture,side.root.scale.x<0?1:0,u[9])
 side.pose({point:u.slice(0,3),pitch:u[3],yaw:u[4],roll:u[5],flex:u[6],twist:u[7],bank:u[8],ballPitch:u[9],gesture,fan:0,curl:0,land:false})
 side.root.updateMatrixWorld(true)
 if(press){
   const h=floorAltitude(side)
   if(h<.09){
    side.root.position.y+=.09-h
    side.root.updateMatrixWorld(true)
   }
 }
}
function frameFloor(cfg,fitted,W,H,yaw,pitch,zoom,px,py,close,solo){
 const [cx,cy,bw,bh]=blendOptics(...floorGates[cfg.id],close)
 const ratio=W/H,live=solo===1,phone=ratio<=1.001,F=cfg.F
 const turn=Math.hypot(2*Math.sin(yaw*.5),pitch)
 const framing=live?(phone?Math.max(bw*1.11,bh*ratio*1.39):Math.max(bw,bh*ratio)*1.15):Math.max(bw,bh*ratio)*1.04
 const source=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.124)
 const D=cfg.id==='overpass'?361:cfg.id==='tiptoe'?405:465
 const pivot=new T.Vector3((cx-259.5)/F,(143.5-cy)/F,-1).multiplyScalar(D).applyQuaternion(source).add(new T.Vector3(0,53,445))
 const orbit=smooth(.03,1.46,turn)
 const backlit=smooth(-.19,.91,-Math.cos(yaw))
 const distance=D+orbit*238+backlit*85
 if(turn>.0001){
   // Lift the camera above the receding calf on the far side, then
   // re-aim around the two metatarsal heads at high viewing angles.
   const centre=new T.Vector3(),q=new T.Vector3()
   for(let k=0;k<2;k++){
     const s=fitted.stance[k].side
     q.set(2,15,54).applyMatrix4(s.matrices[2]).applyMatrix4(s.root.matrixWorld)
     centre.addScaledVector(q,k?.37*(1-close):.63+.37*close)
   }
   centre.y+=34*(1-close)+10
   const top=smooth(.16,1.45,pitch)
   pivot.lerp(centre,Math.min(.97,orbit*(.41+.24*backlit+.33*top)+.18*top))
 }
 const minimum=Math.asin(clamp((21-pivot.y)/distance,-.8,.81))
 const look=cfg.e+pitch
 const angle=clamp(look+(.49-look)*backlit*(1-smooth(.18,.69,look)),minimum,1.413)
 cam.rotation.set(-angle,yaw,0,'YXZ')
 cam.position.copy(pivot).addScaledVector(cam.getWorldDirection(new T.Vector3()),-distance)
 cam.focus=distance
 const width=framing*(1+.34*orbit)/zoom
 const w=width*D/F,h=w/ratio
 const ox=px+(live&&!phone?.043:0),oy=py+(live&&phone?-.083:0)
 cam.left=w*(ox-.5);cam.right=cam.left+w
 cam.top=h*(oy+.5);cam.bottom=cam.top-h
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 portraitLight(yaw,angle);lightStage(3,yaw,angle,0,w,h)
 const arc=cfg.id==='overpass'
 const u=floorFrameAt(cfg,fitted.stance[arc?1:0],fitted.phase)
 const wrinkle=clamp((u[21]+u[22]+u[23])/45,0,1)
 uniforms.plantarResponse.set(arc?2:1,wrinkle,1,arc?0:1-bareNail.value)
 backdrop.uniforms.onFloor.value=.31;plinth.visible=true
 portraitBalance.value.fromArray([[.762,.722,.721],[.816,.783,.766],[.804,.776,.7],[.78,.748,.696],[.791,.756,.682]][cfg.i])
 floorMat.color.set(0xc59f80)
 sun.intensity=1.985;domeLight.intensity=.599;back.intensity=.53
 sideLight.intensity=.295;beautyFill.intensity=.245;portraitKey.intensity=.42
 for(let j=0;j<5;j++)tintWorld[j].set(['#373438','#544a44','#d5ad8c','#86665a','#362f2c'][j])
 renderPoseScene(cfg,fitted,1)
}
