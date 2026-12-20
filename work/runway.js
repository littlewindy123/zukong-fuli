const levels=[.145,.492,.753],edgeLimits=[.171,.525,.762],extent=2
const styleTable=[
 ['香槟缠带','一字细带 · 绕踝高跟','19.1','','note','借鉴香槟色绕踝细带和珊瑚色甲面。',6,0,0,0,2,0],
 ['薄荷金叶','交叉鞋面 · 金叶脚链','14.4','','video','根据薄荷绿交叉带和脚踝金色流苏设计。',5,1,1,1,0,1],
 ['黑金海岸','厚底夹趾 · 金链圆牌','5.2','','video','黑色夹趾厚底配蓝色美甲，细链由脚背延伸至踝部。',1,1,4,2,4,1],
 ['银色蝶影','银色细跟 · 蝶结鞋饰','4.4','','video','参考封面银色细跟与花饰，改成蝴蝶结和银链。',3,2,2,3,6,0],
 ['可可贝壳','编织厚底 · 金边贝壳','13.1','','video','参考藕棕色厚底和夹趾鞋扣，补配金边贝壳、珍珠。',2,3,3,4,1,1]
]
const defaults=designs.map((d,i)=>{
 const [name,desc,like,id,type,note,shoe,anklet,skirt,pose,nail,skin]=styleTable[i]
 return {...initial,...d.params,...Object.fromEntries(names.map((n,j)=>[n+'Length',d.toe[j]])),style:i,shoe,anklet,skirt,pose,nail,skin,sock:0,ornament:1,hem:[604,666,630,635,650][i],angle:0,stance:0}
})
defaults[0].toesLength=1;defaults[0].toeGapScale=-22;defaults[0].indextoeLength=12;defaults[0].length=245;defaults[0].width=89
defaults[2].calf=2;defaults[2].width=97;defaults[2].footFat=-5
defaults[4].width=91;defaults[4].length=237;defaults[4].toesLength=-5
nails[2]='#c43a35';nails[4]='#1678a8'
defaults[0].nailWidth=7;defaults[0].rounding=24;defaults[0].indextoeLength=6
defaults[1].nailWidth=8;defaults[1].rounding=24;defaults[1].ankleSize=-4
defaults[2].nailWidth=9;defaults[2].rounding=22;defaults[2].middletoeLength=15
defaults[3].nailWidth=8;defaults[3].rounding=13;defaults[3].bigtoeLength=11
defaults[4].nailWidth=7;defaults[4].rounding=26
defaults[0].arch=36;defaults[0].rise=15
const uniforms=skin.userData.settings
let dragStart=false,state={...defaults[0]},current=0
let display=null,groupDress=null

const gallery3d=new T.Group();scene.add(gallery3d)
const sun=new T.DirectionalLight(), back=new T.DirectionalLight(0xe7f0ff)
const sideLight=new T.DirectionalLight(0xfff3ef)
const domeLight=new T.HemisphereLight(0xfffcff,0xffeee6)
const beautyFill=new T.DirectionalLight(0xfffaf7)
scene.add(sun,back,sideLight,domeLight,beautyFill)
back.position.set(6,2,-4);sideLight.position.set(1,4,-8)
const moods=[
 // name, key xyz, intensity, key color, rim, bounce, shadow, camera fill, edge
 ['跟随柔光',-575,1910,708,1.48,0xfffaf8,.66,1.09,.36,.63,.26],
 ['窗边日光',-987,1510,696,2.08,0xfff8f1,.93,.84,.59,.45,.3],
 ['柔和阴天',610,1210,1530,1.31,0xf2f4ff,.74,1.24,.38,.48,.28],
 ['暖色夕阳',-1450,1023,689,2.37,0xffe4ca,.91,.9,.74,.48,.31]
]
let lighting=0, fillPercent=100
function setLights(i){
 lighting=i
 const [label,x,y,z,p,c,rim,ambient,shade,fill,edge]=moods[i]
 sun.position.set(x,y,z);sun.intensity=p;sun.color.setHex(c)
 sun.shadow.intensity=shade;back.intensity=rim;sideLight.intensity=edge
 domeLight.intensity=ambient;beautyFill.intensity=fill*fillPercent*.01
 renderer.shadowMap.needsUpdate=true
}
const probe=new T.PMREMGenerator(renderer)
const studio=new RoomEnvironment()
const ambientMap=probe.fromScene(studio,.034)
scene.environment=ambientMap.texture;scene.environmentIntensity=.198;probe.dispose();studio.dispose()
skin.envMapIntensity=.33
function shadowPatch(points,idx,height,shoe){
 const can=document.createElement('canvas');can.width=can.height=384
 const ctx=can.getContext('2d')
 const tile=document.createElement('canvas');tile.width=tile.height=384
 const tc=tile.getContext('2d')
 let spread=shoe?8:1
 for(let [limit,radius,alpha,x,y] of [[185,30,.12,-12,-16],[85,15,.19,-4,-7],[38,6,.23,0,0],[shoe?25:8,2,.27,0,0]]){
  tc.clearRect(0,0,384,384);tc.beginPath()
  for(let j=0;j<points.length;j+=3){
   if(points[j+1]>limit||points[j+1]<-100)continue
   if((shoe===3||shoe===6)&&limit<40&&points[j+2]<26)continue
   tc.rect(192+points[j]-spread+x,192+points[j+2]-spread+y,spread*2+1,spread*2+1)
  }
  if(shoe===3||shoe===6){tc.moveTo(198,103);tc.ellipse(shoe===6?197:193,shoe===6?120:103,10,9,0,0,6.29)}
  tc.fill();ctx.globalAlpha=alpha;ctx.filter='blur('+radius+'px)';ctx.drawImage(tile,0,0)
 }
 const tex=new T.CanvasTexture(can)
 const sh=new T.Mesh(new T.PlaneGeometry(384,384),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,color:0x422e28,opacity:.9}))
 sh.rotation.x=-Math.PI/2;sh.position.y=-height-.15;sh.renderOrder=-2
 return sh
}
const keyBody=()=>JSON.stringify(Object.entries(state).filter(([k])=>!['style','skirt','shoe','anklet','ornament','sock','pose','hem','stance','angle'].includes(k)))
function pressInsole(a) {
 for(let k=1;k<a.length;k+=3) {
 const y=a[k],z=a[k+1]
 if(y<24) a[k]=Math.max(-1.03, y-(1-smooth(3,23,y))*(1.33+.52*smooth(52,92,z)))
 }
}
let activeJoints,activeRotations,originalPoints,originalIndex,mapper,bodyCache='',basePos,legTop
function makeBase(){
 const key=keyBody()
 if(key===bodyCache)return
 studioFit();foot.updateMatrixWorld(true)
 const p=geom.attributes.position.array,mat=model.matrixWorld
 let ids=geom.index.array
 mapper=new Map()
 for(let x of ids)if(!mapper.has(x))mapper.set(x,mapper.size)
 originalIndex=Uint32Array.from(ids,k=>mapper.get(k))
 originalPoints=new Float32Array(mapper.size*3)
 let point=new T.Vector3();legTop=0
 for(let [i,k] of mapper){
  point.fromArray(p,i*3).applyMatrix4(mat)
  point.toArray(originalPoints,3*k);legTop=Math.max(legTop,point.y)
 }
 pressInsole(originalPoints);bodyCache=key
}
function shapeGeometry(pts){
 let g=new T.BufferGeometry()
 g.setIndex(new T.BufferAttribute(originalIndex,1))
 g.setAttribute('position',new T.BufferAttribute(pts,3));g.computeVertexNormals()
 for(let key of ['anchor',...datum]){
  const source=geom.attributes[key],k=source.itemSize
  const values=new Float32Array(mapper.size*k)
  for(const [from,to] of mapper)for(let j=0;j<k;j++)values[k*to+j]=source.array[k*from+j]
  g.setAttribute(key,new T.BufferAttribute(values,k))
 }
 return g
}
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.00023;sun.shadow.normalBias=.68;sun.shadow.radius=2.8;sun.shadow.intensity=.63
setLights(0);sun.target.position.set(0,356,0);scene.add(sun.target)
Object.assign(sun.shadow.camera,{top:735,bottom:-660,left:-534,right:534,near:10,far:2900});sun.shadow.camera.updateProjectionMatrix()
renderer.shadowMap.autoUpdate=false
function composition(i,j,a,w){
 let min=1e6,max=-1e6
 const C=Math.cos(a),S=Math.sin(a)
 for(let root of display.children){
  const map=new T.Matrix4().compose(root.position,root.quaternion,root.scale)
  const v=new T.Vector3()
  const add=mesh=>{
   const p=mesh.geometry.attributes.position.array
   for(let k=0;k<p.length;k+=9){
    if(j!==1&&p[k+1]>245)continue
    v.fromArray(p,k).applyMatrix4(map)
    let X=v.x*C-v.z*S
    min=Math.min(min,X);max=Math.max(max,X)
   }
  }
  add(root.children[0]);root.children[2].children.forEach(add)
 }
 return [Math.max(w*.86,(max-min)*1.17),.5*(max+min)]
}


const poses=[
 [[-77,106,-.26,18,25],[78,16,.16,3,4]],
 [[-98,39,-.32,3,3],[78,96,.09,-10,25]],
 [[-72,115,-.12,12,17],[90,7,.39,-2,5]],
 [[-83,-1,-.15,4,4],[62,129,.38,-10,35]],
 [[-97,85,-.44,2,5],[73,55,.11,-5,13]]
]
function warp(pts,shoe,fn){
 if(!fn||![3,6].includes(shoe))return pts
 for(let j=0;j<pts.length;j+=3){
  let [x,y,z]=fn(pts[j],pts[j+1],pts[j+2],state.length,shoe)
  pts[j]=x;pts[j+1]=y;pts[j+2]=z
 }
 return pts
}
function buildLook(){
 makeBase()
 if(groupDress){groupDress.userData.dispose();gallery3d.remove(groupDress)}
 if(display){
  const seen=new Set()
  display.traverse(m=>{if(m.geometry&&!m.userData.original){m.geometry.dispose();if(m.material!==skin&&!m.userData.nails)for(const mm of [m.material].flat()){if(!seen.has(mm)){mm.map?.dispose();mm.dispose();seen.add(mm)}}}})
  gallery3d.remove(display)
 }
 const c=state
 floorMat.color.set([0xe0d7cb,0xd6d9d4,0xd3cbc2,0xd4d2d5,0xe1cfbd][c.style]);
 display=new T.Group();gallery3d.add(display)
 const info={...c,style:c.shoe===1?2:c.style,side:1,points:originalPoints,indices:originalIndex}
 const shoeGroup=makeShoes(T,info),off=shoeGroup.userData.height||0
 const hosiery=makeHosiery(T,info)
 const sole=warp(originalPoints.slice(),c.shoe,heelWarp)
 let heel=heelWarp(0,205,-72,c.length,c.shoe)
 let h=heel[1]-205, heelZ=heel[2],legFactor=legTop/760
 const skirtStart=off+h
 const shad=shadowPatch(sole,originalIndex,off,c.shoe)
 const pairNails=new T.Group()
 for(let m of plates.group.children)if(m.visible){
  const clone=new T.Mesh(m.geometry.clone(),m.material);clone.userData.nails=true;clone.userData.toeJoint=m.userData.toeJoint
  clone.geometry.applyMatrix4(m.matrixWorld);pressInsole(clone.geometry.attributes.position.array)
  if(c.shoe===3||c.shoe===6){
   warp(clone.geometry.attributes.position.array,c.shoe,heelWarp)
   clone.geometry.computeVertexNormals()
  }
  pairNails.add(clone)
 }
 for(let ix=0;ix<2;ix++){
  const mirror=ix===0?1:-1
  let [xx,zz,yaw,kx,kz]=poses[c.pose][ix]
  xx-=mirror*c.stance;yaw-=mirror*c.angle*.01745329
  const root=new T.Group();root.position.set(xx,off,zz);root.rotation.y=yaw;root.scale.x=mirror;display.add(root)
  const C=Math.cos(yaw),S=Math.sin(yaw)
  const points=sole.slice()
  const ankleWorldX=xx+heelZ*S,ankleWorldZ=zz+heelZ*C
  const wx=-mirror*94, wz=0
  function position(a){
   for(let j=0;j<a.length;j+=3){
    const y=(a[j+1]-h)/legFactor
    if(y<=112)continue
    const f=smooth(112,745,y),g=Math.exp(-Math.pow((y-446)/140,2))
    const xx1=(wx-ankleWorldX)*f+kx*g,zz1=(wz-ankleWorldZ)*f+kz*g
    const tx=(xx1*C-zz1*S)*mirror,tz=xx1*S+zz1*C
    let x=a[j],z=a[j+2]
    const t=smooth(390,699,y),cx=14+33*t,cz=heelZ+40*t
    x-=f*cx;z-=f*(cz-heelZ)
    a[j]=x+tx;a[j+2]=z+tz
   }
  }
  position(points)
  const leg=new T.Mesh(shapeGeometry(points),skin)
  root.add(leg,ix?pairNails.clone():pairNails,ix?shoeGroup.clone():shoeGroup,ix?shad.clone():shad)
  let sock=ix?hosiery.clone():hosiery
  root.add(sock)
 }
 let socks=display.children.map(root=>root.children.at(-1))
 if(c.sock){
  const sockMesh=socks[0].children[0]
  if(sockMesh){
   const src=sockMesh.geometry
   for(let ix=0;ix<2;ix++){
    const m=socks[ix].children[0];m.geometry=src.clone()
    const a=m.geometry.attributes.position.array
    warp(a,c.shoe,heelWarp)
    const leg=display.children[ix].children[0].geometry.attributes.position.array
    const offsets=new Map()
    for(let j=0;j<leg.length;j+=3){
     let k=Math.round(leg[j+1]);offsets.set(k,[leg[j]-sole[j],leg[j+2]-sole[j+2]])
    }
    let prev=[0,0];let sample=[]
    for(let i=0;i<1000;i++){prev=offsets.get(i)||prev;sample.push(prev)}
    for(let j=0;j<a.length;j+=3){let [x,z]=sample[Math.max(0,Math.round(a[j+1]))]||prev;a[j]+=x;a[j+2]+=z}
    m.geometry.computeVertexNormals()
   }
   src.dispose()
  }
 }
 groupDress=makeSkirt(T,{style:c.style,skirt:c.skirt,waist:1020*legFactor,hip:839*legFactor,hem:c.hem*legFactor})
 groupDress.position.y=skirtStart
 gallery3d.add(groupDress)
 gallery3d.traverse(m=>{
  if(!m.isMesh||m.material?.isMeshBasicMaterial)return
  m.receiveShadow=true;m.castShadow=!m.material?.transparent
 })
 groupDress.traverse(m=>{if(m.isMesh)m.castShadow=false})
 renderer.shadowMap.needsUpdate=true
}
