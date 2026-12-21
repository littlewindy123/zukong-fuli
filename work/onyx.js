// A cut-out black platform and round-edged straps for the fifth take.
// The mirror shares deformed geometry, excluding copies from the floor pass.
let ondineReflection=null
function attachSandalReflection(source){
 if(!ondineReflection){
   ondineReflection=source.clone(true)
   ondineReflection.traverse(o=>{o.castShadow=o.receiveShadow=false;o.layers.disable(3)})
 }
 reflectedRoot.add(ondineReflection)
}
function updateSandalReflection(a,b){
 b.position.copy(a.position);b.quaternion.copy(a.quaternion);b.scale.copy(a.scale)
 b.visible=a.visible
 if(a.isInstancedMesh)b.instanceMatrix=a.instanceMatrix
 for(let i=0;i<a.children.length;i++)updateSandalReflection(a.children[i],b.children[i])
}
function seatOnyx(row,active,low,high,mm){
 const first=row.first
 const arch=first?63:64
 // The heel position is independent of the platform. Keep the wedge anchored
 // in world space as the far ankle changes its angle in the source take.
 const height=(x,z)=>{
    const slope=1-smooth(-30,first?160:140,z)
    const dip=1.5*Math.exp(-(((z-136)/33)**2))
    return Math.max(-.15,arch*slope-.2-dip)+1.35*smooth(186,215,z)
 }
 function bed(x,z){
    let h=height(x,z)
    const u=(x+64)/4-.5,t=(z+48)/4-.5
    const i=Math.round(u),j=Math.round(t)
    for(let a=Math.max(0,i-3);a<=Math.min(31,i+3);a++)
     for(let b=Math.max(0,j-3);b<=Math.min(71,j+3);b++){
       const d=low[b*32+a]
       if(d<h+1)h=Math.min(h,d+.34*((u-a)**2+(t-b)**2)-.44)
     }
    return h
 }
 const outsole=z=>-19.47+1.1*(1-smooth(-40,-23,z))+6.9*smooth(171,211,z)
 active.update(bed,outsole,high,low,row,mm,0,0)
 if(first&&ondineReflection)updateSandalReflection(active.root,ondineReflection)
 row.footMetrics={arch,back:bed(0,0),seat:bed(0,136)}
}
function onyxTrim({first,near,root,ribbon,leather,seam,mesh,sx}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
 leather.color.setHex(0x17202a);leather.roughness=.364
 seam.color.setHex(0x111722);seam.roughness=.516
 const bands=[ribbon(5.63,leather),ribbon(5.92,leather)],post=ribbon(3.25,seam,18)
 const silk=wedgeMat(0x26313b,.383)
 const knot=new T.Group()
 root.add(knot)
 const wrap=new T.SphereGeometry(1,32,22)
 const wrap0=mesh(knot,wrap,leather)
 wrap0.scale.set(6.1,4.5,7.)
 for(const j of [-1,0,1]){
   const rim=mesh(knot,new T.TorusGeometry(5.6,.72,9,32),j?silk:seam)
   rim.position.z=1.83*j;rim.scale.y=.79
 }
 function welt(){
   const shape=new T.BufferGeometry(),v=new T.Float32BufferAttribute(new Float32Array(37*6*3),3),ix=[]
   for(let j=1;j<37;j++)for(let k=0;k<6;k++){
     const a=(j-1)*6+k,b=(j-1)*6+(k+1)%6
     ix.push(a,b,a+6,b,b+6,a+6)
   }
   shape.setIndex(ix);shape.setAttribute('position',v)
   mesh(root,shape,silk)
   return (control,dir)=>{
     const c=new T.CatmullRomCurve3(control)
     const point=V(),axis=V(),side=V(),normal=V(),s=V()
     for(let j=0;j<37;j++){
       c.getPoint(j/36,point);c.getTangent(j/36,axis)
       side.set(0,0,1).addScaledVector(axis,-axis.z).normalize()
       normal.crossVectors(axis,side).multiplyScalar(-dir).normalize()
       point.addScaledVector(normal,2.39)
       for(let k=0;k<6;k++){
         const r=k*Math.PI/3
         s.copy(point).addScaledVector(side,.64*Math.sin(r)).addScaledVector(normal,.69*Math.cos(r))
         v.setXYZ(j*6+k,s.x,s.y,s.z)
       }
     }
     v.needsUpdate=true;shape.computeVertexNormals()
   }
 }
 const piping=[welt(),welt()]
 const adorn=first?onyxGold(root):null
 return function fit(top,high,row,mm){
   const localMark=j=>{
     const o=row.side.root.children[1].children[j]
     if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
     return o.geometry.boundingBox.getCenter(V()).applyMatrix4(row.side.matrices[4+j*2]).applyMatrix4(mm)
   }
   const a=localMark(0),b=localMark(1)
   const contact=a.clone().lerp(b,.57)
   function upper(x,z){
     const u=(x+64)/4-.5,t=(z+48)/4-.5
     let mx=top(x,z)+6
     for(let j=Math.max(0,Math.floor(t)-4);j<=Math.min(71,Math.ceil(t)+4);j++)
      for(let k=Math.max(0,Math.floor(u)-3);k<=Math.min(sx-1,Math.ceil(u)+3);k++)
       mx=Math.max(mx,high[j*sx+k]-.97*((k-u)**2+(j-t)**2))
     return mx
   }
   const cx=clamp(contact.x,-30,30),cz=clamp(contact.z-13,154,180)
   const x=cx*.95,z=cz-(first?29:25)
   const y=upper(x,z)+(first?.96:-1.04)
   const join=V(x,y,z)
   post([V(cx,top(cx,cz)-.6,cz+2),V(cx,top(cx,cz)+7.6,cz+1),V(x,y-3,z+7),join],true)
   for(let k=0;k<2;k++){
     const s=k?1:-1,outer=s*near>0
     // The two uppers use different lasts. Keep a rounded path above the
     // metatarsals, wrapping sideways before disappearing into the EVA.
     const contour=first?
       (s>0?[[4,47.5,135],[17,48.9,127],[27,48.3,117],[37,46.8,105],[43.6,42.4,94],[43.7,38.2,86],[41.4,32.6,77],[37.4,28.8,70],[34.9,null,65]]
           :[[-26,53.8,134],[-35,54,130],[-42,49.5,124],[-48.4,42.8,116],[-50.1,35.4,107],[-48.6,29,98],[-45,23,91],[-40,null,78]]):
       (s>0?[[24,56.5,131],[39,61.5,119],[46.91,61.5,107],[49,59,96],[48,55,84],[44,51,70],[41,46,55],[39,41,43],[35.5,null,34]]
           :[[-6,51,125],[-14,49,115],[-25,46,108],[-37,39.7,103],[-47,33.8,99],[-52,28,94],[-51,25,89],[-47,20.6,82],[-40,null,77]])
     const guide=[join]
     for(const [n,[ax,ay,az]] of contour.entries()){
       const load=1-smooth(.0,.66,n/contour.length)
       const pressure=first?0:clamp(y-48,-6,5)*load
       const along=az+(z-(first?142:137))*load*.86
       const across=ax+(x-(first?-10:10))*load*.38
       const lift=ay===null?top(across,along)-.93:ay+pressure
       guide.push(V(across,lift,along))
     }
     for(let n=1;n<guide.length-1;n++){
       const m=guide[n].clone().lerp(guide[n-1],.5).lerp(guide[n+1],.33)
       guide[n].lerp(m,.47)
     }
     bands[k](guide,false,k*7);piping[k](guide,s)
   }
   if(adorn)adorn(join,upper,row,mm)
   knot.position.copy(join)
   knot.rotation.set(.32,.18*near,.09*near)
   beachBends.value[first?28:29].set(...join.clone().applyMatrix4(root.matrixWorld).toArray(),7)
 }
}

// Fine articulated links are instanced once per strand. The coin is seated
// against the local tangent of the instep rather than facing the camera.
function onyxGold(root){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
 const alloy=(color,roughness=.345)=>{
   const m=new T.MeshStandardMaterial({color,roughness,metalness:.72,side:T.DoubleSide})
   m.envMapIntensity=1.92;m.emissive.setHex(0xf8c983);m.emissiveIntensity=.048
   return m
 }
 const gold=alloy(0x9c7f52),pale=alloy(0xe3ceb5,.24),edge=alloy(0x976e32,.3)
 const coin=new T.Group();root.add(coin)
 function sculpt(geo,mat,x=0,y=0,z=0){
   const item=new T.Mesh(geo,mat);item.position.set(x,y,z);coin.add(item)
   return item
 }
 sculpt(new T.CylinderGeometry(7.42,7.14,1.44,48),edge)
 sculpt(new T.CylinderGeometry(6.38,6.55,.6,48),gold,0,.87,0)
 for(const r of [7.12,5.91,3.12]){
   sculpt(new T.TorusGeometry(r,r>7?.54:.24,7,48),pale,0,r>7?.58:1.22,0).rotation.x=Math.PI*.5
 }
 const gem=new T.SphereGeometry(1,10,7)
 for(let j=0;j<9;j++){
   const phi=j*2*Math.PI/9
   const s=sculpt(gem,j%2?pale:edge,4.3*Math.cos(phi),1.19,4.3*Math.sin(phi))
   s.scale.set(1.41,.36,.63);s.rotation.y=-phi
 }
 sculpt(gem,pale,0,1.33,0).scale.set(1.47,.86,1.47)
 const linkShape=new T.TorusGeometry(1,.245,6,10)
 function strand(count,thick,metal){
    const rope=new T.InstancedMesh(linkShape,metal,count)
    rope.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(rope);rope.frustumCulled=false
    const offset=new T.Matrix4(),n=V(),v=V(),k=V(),sc=V()
    return coords=>{
      const path=new T.CatmullRomCurve3(coords)
      const len=path.getLength()/count
      sc.set(len*.613,.93*thick,thick)
      for(let j=0;j<count;j++){
        const t=(j+.47)/count
        path.getTangentAt(t,v)
        n.set(.357,1,.34).cross(v).normalize().applyAxisAngle(v,j%2?1.03:-.496)
        k.crossVectors(v,n).normalize()
        offset.makeBasis(v,n,k).scale(sc).setPosition(path.getPointAt(t))
        rope.setMatrixAt(j,offset)
      }
      rope.instanceMatrix.needsUpdate=true
    }
 }
 const necklaces=[strand(76,1.29,pale),strand(73,1.42,gold),strand(71,1.19,pale),strand(32,1.13,pale),strand(55,1.14,gold)]
 return (join,upper,row,mm)=>{
   const at=(x,z,d=1.2)=>V(x,upper(x,z)+d,z)
   const core=at(28.6,92,.82)
   coin.position.copy(core)
   const normal=V(1.44,1,.62).normalize()
   coin.quaternion.setFromUnitVectors(V(0,1,0),normal)
   const knot=join.clone().add(V(1.2,3.4,1.3))
   const end=V(20.6,117.8,65.8)
   function linkRing(curve,ix){
     const side=row.side
     const a=side.ankletAnchors[ix],v=V()
     for(let j=0;j<4;j++)if(a.ws[j])v.addScaledVector(a.v.clone().applyMatrix4(side.matrices[a.ids[j]]),a.ws[j])
     v.applyMatrix4(mm)
     const t=ix-34.5
     curve.push(V(21.75+.68*t,128,63),V(21.1+.53*t,141,60+t),V(19.91+.24*t,153,57+t*1.81),v)
     for(let j=0;j<3;j++)for(let n=Math.max(1,curve.length-10);n<curve.length-1;n++){
       curve[n].lerp(curve[n-1].clone().lerp(curve[n+1],.5),.73)
     }
     return curve
   }
   const run=(q,r,via,j,drift)=>{
     const verts=[q]
     for(let u=1;u<15;u++){
       const t=u/15,arc=Math.sin(Math.PI*t)
       const x=q.x*(1-t)+r.x*t+via*arc,z=q.z*(1-t)+r.z*t+drift*arc
       const m=at(x,z,j===1?1.57:1.15)
       if(r===end&&t>.66){
          const m2=at(q.x*.30+r.x*.70+via*.8,q.z*.30+r.z*.70+drift*.8,1.51)
          m.y=m.y*(1-smooth(.66,1,t))+(m2.y+(end.y-m2.y)*(t-.66)/.34)*smooth(.66,1,t)
       }
       if(u===1)m.y=.43*q.y+.57*m.y
       if(u===14)m.y=.43*r.y+.57*m.y
       verts.push(m)
     }
     verts.push(r)
     for(let n=0;n<3;n++)for(let u=1;u<verts.length-1;u++){
       const v=.5*(verts[u-1].y+verts[u+1].y)
       verts[u].y+=clamp((v-verts[u].y)*.55,-1,2.5)
     }
     return verts
   }
   necklaces[0](linkRing(run(knot,end,24,0,8.6),34))
   necklaces[1](linkRing(run(knot,end,6.3,1,.39),35))
   necklaces[2](linkRing(run(knot,end,17.6,2,3.32),36))
   necklaces[3](run(knot,core,4.5,3,9.1))
   necklaces[4](linkRing(run(core,end,5.61,4,.76),33))
 }
}
