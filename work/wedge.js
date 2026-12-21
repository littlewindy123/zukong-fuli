// Tracked sandals. Foot and sole use a common millimetre frame. Each sandal has a
// rigid base, a flexible forefoot and a strap whose crest follows the instep.
const beachFloor=-31.6
const beachSet=new T.Group()
scene.add(beachSet)
beachSet.visible=false
const shoePairs=new Map()
let beachStyles=null,beachActive=false,shoeLook=3
function trackedSandal(i){return i===3||i===1||i===4}
function dressBeach(enable,mode=3){
 if(ondineReflection)ondineReflection.removeFromParent()
 shoeLook=mode
 beachActive=enable
 beachSet.visible=enable
 const height=mode===4?-19.6:mode===1?-43.6:beachFloor
 beachOrigin.value=enable?height+.6:0
 if(enable){
  if(!shoePairs.has(mode))shoePairs.set(mode,[makeWedge(true,mode),makeWedge(false,mode)])
  for(const [id,pair] of shoePairs)for(const s of pair)s.root.visible=id===mode
  beachStyles=shoePairs.get(mode)
  plinth.position.y=height
  if(mode===4&&reflectedRoot)attachSandalReflection(beachStyles[0].root)
 }
}
function transferAt(phase){
 const f=106+phase*videoTakes[3].n
 const pulse=(a,b,c,d)=>smooth(a,b,f)*(1-smooth(c,d,f))
 return {f,heel:pulse(136,144,155,161)+pulse(191,201,219,225),
  roll:pulse(161,167,170,175)+pulse(224,229,233,238)}
}
function transferPose(m,row,phase){
 const {heel,roll}=transferAt(phase)
 // Counter the forefoot's horizontal drift from the ankle rotation in
 // the source camera basis. Depth is independent of the floor constraint.
 if(beachActive&&row.first){
   m.dx-=12.15*heel
   m.dz-=3.25*heel
 }else if(!beachActive){
   m.dx+=row.first?5.15+5.36*roll-6.34*heel:3.21
 }
 if(row.first){
   // Load the metatarsals before the heel leaves the wedge, reverse on toe lift.
   const a=beachActive?6.6*heel:-5.9*roll-3.55+3.3*heel
   m.flex+=a
   m.ballPitch-=.62*a
   m.bank-=2.65*heel
   for(let j=0;j<5;j++){
    m.gesture[j][2]-=[3.5,3.1,1.8,.55,0][j]*heel
    m.gesture[j][3]+=[1.3,2.3,1.7,1.2,.2][j]*heel
   }
 }else if(!beachActive){
  m.flex-=3.48;m.ballPitch+=2.3
 }
}
function seatBeach(row,phase){
 const {side,first}=row,r=side.root
 const {heel,roll}=shoeLook===3?transferAt(phase):{heel:0,roll:0}
 if(!beachActive){
   // Bare view preserves the timing but removes both platform thicknesses.
   const floor=floorAltitude(side)
   r.position.y+=.065-floor
   r.updateMatrixWorld(true)
   row.footMetrics={bare:true,correction:.065-floor}
   return
 }
 const active=beachStyles[first?0:1]
 const base=r.matrixWorld.clone().multiply(side.matrices[1])
 const origin=new T.Vector3(0,0,-82).applyMatrix4(base)
 const axis=new T.Vector3(0,0,1).transformDirection(base)
 axis.y=0;axis.normalize()
 const across=new T.Vector3(axis.z,0,-axis.x)
 const ground=floorAltitude(side)
 if(first&&heel>0){
   r.position.y-=ground*heel
   r.updateMatrixWorld(true)
 }
 const g=active.root
 g.position.set(origin.x,0,origin.z)
 g.rotation.y=Math.atan2(axis.x,axis.z)
 if(shoeLook===4){
   if(first){g.position.set(160.4,0,16.2);g.rotation.y=-1.377}
   else{g.position.set(-31,0,-163);g.rotation.y=-.641}
 }
 g.updateMatrixWorld(true)
 const o=r.children[0],p=o.geometry.attributes.position
 // Bins in sole space. Keep the actual low skin and the upper silhouette
 // separately, as neither a nail nor a strap is a plantar support.
 const low=active.low,high=active.high
 low.fill(1e5);high.fill(-1e5)
 const v=new T.Vector3(),mm=g.matrixWorld.clone().invert().multiply(o.matrixWorld)
 let yH=1e3,yF=1e3,yB=1e3
 const ix=active.indices.get(o.geometry)
 let which=ix
 if(!which){
   const a=[]
   for(let j=0;j<p.count;j++)if(p.getY(j)<85)a.push(j)
   which=new Uint32Array(a);active.indices.set(o.geometry,which)
 }
 const sx=active.sx
 for(let a=0;a<which.length;a++){
  const j=which[a]
  v.fromBufferAttribute(p,j);o.applyBoneTransform(j,v).applyMatrix4(mm)
  const {x,y,z}=v
  if(z<39)yH=Math.min(yH,y)
  if(z>124)yF=Math.min(yF,y)
  if(z>83&&z<=145)yB=Math.min(yB,y)
  const k=Math.floor((z+48)/4),u=Math.floor((x+64)/4)
  if(k<0||k>=72||u<0||u>=sx)continue
  const cell=k*sx+u
  low[cell]=Math.min(low[cell],y)
  high[cell]=Math.max(high[cell],y)
 }
 if(shoeLook===4){
   seatOnyx(row,active,low,high,mm)
   return
 }
 if(shoeLook===1){
   // The slipper carries weight under the metatarsals, not under the ornament.
   const grade=clamp(yH-.56,0,4.1)
   const pad=(x,z)=>grade*(1-smooth(12,103,z))-.18+.83*smooth(186,217,z)
   const bottom=z=>-43.48+2.25*smooth(178,221,z)+1.9*(1-smooth(-44,-21,z))
   active.update(pad,bottom,high,low,row,mm,0,0)
   row.footMetrics={yH,yF,yB,grade}
   return
 }
 const h=first?heel:0,lift=first?roll:0
 const fore=Math.max(-1,Math.min(yF,yB))
 const rear=Math.max(5,Math.min(first?36:17,yH-18*h))
 const seatZ=first?128:140
 // The rubber rocker rises only in front of the heel. The two peaks are
 // separately tracked, with a small air gap below the lifted toe pads.
 const incline=Math.max(0,Math.min(29,fore-2.25*lift))
 const bearing=Math.min(fore,6)
 const vamp=(x,z)=>{
   const wedge=1-smooth(26,seatZ-9,z)
   const heelToBall=bearing+(rear-bearing)*wedge
   const rocker=(incline-bearing)*smooth(15,143,z)
   return heelToBall+rocker+1.45*smooth(165,205,z)-.13
 }
 function top(x,z){
   let y=vamp(x,z)
   const q=(z+48)*.25-.5,b=(x+64)*.25-.5
   const zi=Math.round(q),xi=Math.round(b)
   for(let j=Math.max(0,zi-2);j<=Math.min(71,zi+2);j++)
    for(let i=Math.max(0,xi-2);i<=Math.min(sx-1,xi+2);i++){
      const v=low[j*sx+i]
      if(v<y+1)y=Math.min(y,v+.32*((i-b)**2+(j-q)**2)-.3)
    }
   return y
 }
 const bottom=z=>beachFloor+.10+(incline-bearing)*Math.max(0,(z-22)/161)+2.2*smooth(165,202,z)+lift*5.2*smooth(96,211,z)
 active.update(top,bottom,high,low,row,mm,h,lift)
 row.footMetrics={yH,yB,yF,rear,fore,incline,bearing,gap:yH-rear}
}
function wedgeMat(shade,rough=.78){
 return new T.MeshStandardMaterial({color:shade,roughness:rough,metalness:0,side:T.DoubleSide})
}
function makeWedge(first,style=3){
 const root=new T.Group(),sx=32,low=new Float32Array(sx*72),high=new Float32Array(sx*72)
 beachSet.add(root)
 const near=first?1:-1
 function mesh(o,g,m){
   const item=new T.Mesh(g,m)
   item.frustumCulled=false
   o.add(item)
   return item
 }
 const dark=style===1||style===4
 const baseMat=wedgeMat(style===4?0x171f29:dark?0x20232e:first?0x91636b:0x724957,style===4?.54:dark?.76:.88)
 const shadeData=new Uint8Array(sx*72)
 const underfoot=new T.DataTexture(shadeData,sx,72,T.RedFormat,T.UnsignedByteType)
 underfoot.magFilter=underfoot.minFilter=T.LinearFilter
 baseMat.onBeforeCompile=s=>{
    s.uniforms.underfoot={value:underfoot}
    s.vertexShader='varying vec3 vLast; varying vec3 vSlope;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLast=position;vSlope=normal;')
    s.fragmentShader='varying vec3 vLast; varying vec3 vSlope;uniform sampler2D underfoot;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float wood=sin(vLast.y*4.78+vLast.z*.053+.17*sin(vLast.z*.34)+.06*vLast.x+1.6*sin(vLast.y*.273))*.041+sin(vLast.y*3.1+.015*vLast.z)*.032;
      float stipple=fract(sin(dot(floor(vLast*3.15),vec3(25.6,74.9,6.71)))*3472.2)-.5;
      vec2 seat=(vLast.xz+vec2(64.,48.))/vec2(128.,288.);
      float o=texture2D(underfoot,seat).r;
      float t=smoothstep(.03,.85,abs(vSlope.y));
      float edgeSeam=exp(-pow(abs(vSlope.y-.56)*5.7,2.));
      diffuseColor.rgb*=vec3(.89,.87,.9)*(1.+wood+stipple*.062);
      diffuseColor.rgb*=mix(1.,1.17-1.08*pow(o,.88),t);
      diffuseColor.rgb*=1.-.163*edgeSeam;
      diffuseColor.rgb*=.82+.18*smoothstep(-31.7,-26.4,vLast.y);
    `).replace('#include <opaque_fragment>',`
       outgoingLight*=mix(1.,exp(-2.02*o*o),t);
       ${style===4?`
       float rimGloss=pow(max(0.,dot(normal,normalize(vec3(-.26,-.38,.798)+normalize(vViewPosition)))),45.);
       float bevelGlow=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
       outgoingLight+=vec3(.023,.031,.038)*rimGloss*(1.-o*.7)+vec3(.008,.011,.015)*bevelGlow;
       outgoingLight*=.76+.17*t;
       `:''}
       #include <opaque_fragment>`)
 }
 baseMat.customProgramCacheKey=()=>style===4?'stone-wedge':'cloth-wedge'
 const N=112,M=41,ring=[]
 function outline(a){
   const curve=(t,f)=>Math.sign(t)*Math.pow(Math.abs(t),f)
   if(style===4){
     const dz=curve(-Math.cos(a),.723),z=first?78.25+121.75*dz:64+128.7*dz
     const bias=near*(.5-2.36*smooth(112,199,z))+(first?-3.2:5.)
     const w=40.4+10.8*smooth(66,138,z)-2.85*Math.exp(-(((z-53)/34)**2))+(first?2.56:6.48)*Math.exp(-(((z-80)/30)**2))
     const x=bias+w*curve(Math.sin(a),.74)
     return [x,z-near*(x-bias)*.268*smooth(126,201,z)]
   }
   if(style===1){
     const dz=curve(-Math.cos(a),.685),z=(first?79:76)+(first?121.9:118.4)*dz
     const w=43+8*smooth(57,151,z)+6.1*Math.exp(-(((z-94)/36)**2))
     const x=near*(1.4-3*smooth(133,201,z))+(first?-4.2:7.4)*smooth(99,153,z)+w*curve(Math.sin(a),.68)
     return [x,z-near*x*.226*smooth(121,210,z)-Math.max(0,x*near)*.10*smooth(178,218,z)]
   }
   const dz=curve(-Math.cos(a),.74),z=(first?81:79)+(first?120:119)*dz
   const bias=near*(-.38-3.25*smooth(117,211,z))
   const w=46+3*smooth(67,148,z)-1.3*Math.exp(-(((z-65)/33)**2))
   const x=bias+w*curve(Math.sin(a),.71)
   return [x,z-near*(x-bias)*.21*smooth(151,207,z)]
 }
 for(let i=0;i<N;i++)ring.push(outline(i*Math.PI*2/N))
 const verts=[],ind=[],coord=[]
 const geometry=new T.BufferGeometry()
 // Fan rings cover the gently dished top. Small constant-radius rolls along
 // both edges keep the highlight from looking like a knife edge.
 const push=(x,z,dy,bot=false)=>{coord.push([x,z,dy,bot]);verts.push(x,0,z)}
 for(let n=0;n<=M;n++)for(const [x,z] of ring){
   const k=.00001+n/M*.978
   push((x+3)*k-3,(z-91)*k+91,0)
 }
 for(const [percent,dy,bot] of [[.989,-.24,false],[.998,-.93,false],[1,-2,false],[1,-4,false],[1,3,true],[.999,1.47,true],[.989,.42,true],[.971,0,true],[.7,0,true],[.32,0,true],[.001,0,true]]){
   for(const [x,z] of ring)push((x+3)*percent-3,(z-91)*percent+91,dy,bot)
 }
 for(let j=1;j<coord.length/N;j++)for(let i=0;i<N;i++){
   const a=(j-1)*N+i,b=(j-1)*N+(i+1)%N
   ind.push(a,b,a+N,b,b+N,a+N)
 }
 const pos=new T.Float32BufferAttribute(verts,3)
 geometry.setAttribute('position',pos);geometry.setIndex(ind)
 const wedge=mesh(root,geometry,baseMat)
 wedge.layers.enable(3)
 function update(top,bottom,high,low,row,mm,h,lift){
   for(let k=0;k<coord.length;k++){
     const [x,z,dy,b]=coord[k]
     pos.setY(k,(b?bottom(z):top(x,z))+dy)
   }
   pos.needsUpdate=true
   geometry.computeVertexNormals()
   for(let j=0;j<72;j++)for(let i=0;i<sx;i++){
     const x=i*4-62,z=j*4-46,ty=top(x,z)
     let occ=0
     for(let b=Math.max(0,j-4);b<Math.min(72,j+5);b++)for(let a=Math.max(0,i-4);a<Math.min(sx,i+5);a++){
       const gap=low[b*sx+a]-ty
       if(gap>89)continue
       const dist=(i-a)**2+(j-b)**2
       occ=Math.max(occ,Math.exp(-Math.max(0,gap)*.066-dist*.211))
     }
     shadeData[j*sx+i]=Math.round(occ*255)
   }
   underfoot.needsUpdate=true
   if(style===1||style===4)fitToy(top,high,row,mm)
   else dress(top,high,row,mm,h,lift)
 }
 // Closed ribbon with a narrow raised welt and a dark, stitched return.
 const leather=wedgeMat(dark?0x141319:0x574344,dark?.82:.52), seam=wedgeMat(dark?0x111116:0x352327,.57)
 leather.onBeforeCompile=s=>{
   s.vertexShader='varying vec2 leatherUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nleatherUV=uv;')
   s.fragmentShader='varying vec2 leatherUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float s0=abs(leatherUV.y);
    float score=1.-smoothstep(.03,.084,abs(s0-.68));
    float yarn=smoothstep(.25,.37,fract(leatherUV.x*25.))*(1.-smoothstep(.71,.9,fract(leatherUV.x*25.)));
    diffuseColor.rgb*=1.+.28*smoothstep(.8,1.,s0)-.67*score+.58*yarn*score+.16*exp(-pow(abs(s0-.33)*4.,2.));
    diffuseColor.rgb*=.78+.23*smoothstep(.08,.32,leatherUV.x);
   `)
 }
 function ribbon(width,mat,segments=36){
   const g=new T.BufferGeometry(),count=18,strip=[],uv=[],indexes=[]
   for(let j=0;j<=segments;j++)for(let k=0;k<count;k++){
     const t=k/count*Math.PI*2
     const x=Math.cos(t),y=Math.sin(t)
     strip.push([x,Math.sign(y)*Math.sqrt(Math.abs(y))*(1+.19*Math.exp(-((Math.abs(x)-.86)**2)*80))])
     uv.push(j/segments,x)
     if(!j)continue
     const b=(j-1)*count+k,c=(j-1)*count+(k+1)%count
     indexes.push(b,c,b+count,c,c+count,b+count)
   }
   const data=new T.Float32BufferAttribute(new Float32Array(strip.length*3),3)
   g.setAttribute('position',data);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indexes)
   const item=mesh(root,g,mat)
   const p=new T.Vector3(),q=new T.Vector3(),v=new T.Vector3(),w=new T.Vector3(),up=new T.Vector3()
   return function(control,vertical=false,offset=0){
     const line=new T.CatmullRomCurve3(control)
     for(let j=0;j<=segments;j++){
       const u=j/segments
       line.getPoint(u,p);line.getTangent(u,v)
       w.set(vertical?.22:0,0,1).addScaledVector(v,-v.z-(vertical?.22*v.x:0)).normalize()
       up.crossVectors(v,w).normalize()
       if(!vertical&&j%6===0)beachBends.value[(first?0:14)+offset+j/6].set(...p.clone().applyMatrix4(root.matrixWorld).toArray(),width)
       for(let k=0;k<count;k++){
         const a=j*count+k,[x,y]=strip[a]
         q.copy(p).addScaledVector(w,x*width*(vertical?1:1-.12*u)).addScaledVector(up,y*(vertical?1.59:2.63))
         data.setXYZ(a,q.x,q.y,q.z)
       }
     }
     data.needsUpdate=true;g.computeVertexNormals()
   }
 }
 let fitToy
 if(style===4){
   fitToy=onyxTrim({first,near,root,ribbon,leather,seam,mesh,sx})
   return {root,indices:new WeakMap(),high,low,sx,update}
 }
 if(style===1){
   fitToy=slipperTrim({first,near,root,ribbon,leather,seam,mesh,sx})
   return {root,indices:new WeakMap(),high,low,sx,update}
 }
 const bands=[ribbon(7.8,leather),ribbon(7.8,leather)],post=ribbon(5.5,seam,14)
 const charm=new T.Group()
 root.add(charm)
 const pile=wedgeMat(first?0xc58e69:0xe0cfb7,.99),blush=wedgeMat(first?0xefb8a1:0xc18772,.93)
 const ink=wedgeMat(0x392428,.85),button=wedgeMat(0xeebb53,.59)
 const round=new T.SphereGeometry(1,32,22)
 function puff(parent,mat,x,y,z,a,b,c){
   const item=mesh(parent,round,mat)
   item.position.set(x,y,z);item.scale.set(a,b,c)
   return item
 }
 // Warm short pile with two smaller, inset ears. The normal follows the
 // sculpted ellipsoid, with no flat decal facing the camera.
 const shape=puff(charm,pile,0,0,0,22.9,11.7,17.3)
 pile.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 fibre;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfibre=position;')
    s.fragmentShader='varying vec3 fibre;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 grid=floor(fibre*vec3(46.,19.,55.));
      float nap=fract(sin(dot(grid,vec3(12.2,46.3,28.9)))*2756.3);
      diffuseColor.rgb*=.85+nap*.26+.085*fibre.y;
    `)
 }
 const fibres=[],fibCol=[]
 let seed=114151
 const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
 const tint=new T.Color()
 for(let j=0;j<5600;j++){
   const u=rnd()*2-1,t=rnd()*Math.PI*2,k=Math.sqrt(1-u*u)
   const normal=new T.Vector3(k*Math.sin(t),u,k*Math.cos(t))
   const v=new T.Vector3(normal.x*22.9,normal.y*11.7,normal.z*17.3)
   const length=.37+rnd()*.89
   const q=v.clone().addScaledVector(normal,length).add(new T.Vector3(.12-.45*rnd(),.15*rnd(),.24+rnd()*.33))
   fibres.push(...v.toArray(),...q.toArray())
   tint.copy(pile.color).multiplyScalar(.62+rnd()*.69)
   fibCol.push(...tint.toArray(),...tint.multiplyScalar(1.1).toArray())
 }
 const gf=new T.BufferGeometry()
 gf.setAttribute('position',new T.Float32BufferAttribute(fibres,3))
 gf.setAttribute('color',new T.Float32BufferAttribute(fibCol,3))
 charm.add(new T.LineSegments(gf,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.47,depthWrite:false})))
 for(const sign of [-1,1]){
   puff(charm,pile,sign*12.95,0,-11.8,6.3,5.6,6.6).rotation.y=sign*.54
   puff(charm,blush,sign*13.6,4.54,-12.8,3.7,1.65,3.75)
   puff(charm,ink,sign*6.2,11.31,-1.15,1.07,1.02,2.8).rotation.y=sign*.14
   for(let j=0;j<3;j++){
     const z=1.1+j*2.65
     const line=new T.CatmullRomCurve3([10,12.4,15.2,17.5].map((n,k)=>{
       const zz=z+(j-1)*k*.57
       return new T.Vector3(sign*n,11.7*Math.sqrt(Math.max(0,1-(n/22.9)**2-(zz/17.3)**2))+.72,zz)
     }))
     mesh(charm,new T.TubeGeometry(line,9,.4,7,false),ink)
   }
 }
 puff(charm,button,0,11.85,2.3,1.63,1.2,1.16)
 function dress(top,high,row,mm,h,lift){
   const V=(x,y,z)=>new T.Vector3(x,y,z)
   const mark=(k,x,z)=>V(x,6,z).applyMatrix4(row.side.matrices[k]).applyMatrix4(mm)
   const a=mark(4,27,96),b=mark(6,4,96)
   const cx=.365*a.x+.635*b.x
   const cz=clamp((a.z+b.z)*.5-12,161,179)
   function upper(x,z){
     const u=(x+64)/4-.5,t=(z+48)/4-.5
     let max=-1e3
     for(let j=Math.max(0,Math.round(t)-4);j<=Math.min(71,Math.round(t)+4);j++)for(let i=Math.max(0,Math.round(u)-3);i<=Math.min(sx-1,Math.round(u)+3);i++)
       max=Math.max(max,high[j*sx+i]-1.23*(u-i)**2-1.56*(t-j)**2)
     return Math.max(max,top(x,z)+6)
   }
   const x=cx*.86,z=cz-26,y=upper(x,z)-2.65
   const join=V(x,y,z)
   post([V(cx,top(cx,cz)-1,cz+4.2),V(cx,top(cx,cz)*.65+y*.35,cz+3.2),V(x,y-5,z+9.6),join],true)
   for(let k=0;k<2;k++){
     const sign=k?1:-1,acrossSign=sign*near
     const endZ=acrossSign>0?57:61
     const edge=sign*(acrossSign>0?32:33)
     const far=sign*(acrossSign>0?42.2:43.1)
     const middleX=sign*25.5
     const guide=[join]
     const end=top(edge,endZ)
     const high1=upper(.48*x+.52*middleX,132)
     const high2=upper(middleX,119)
     const high3=upper(sign*34,108)
     const crest=Math.min(y+10.,.23*y+.38*high1+.29*high2+.1*high3)+2.6
     const a0=V(x+.66*(middleX-x),(.31*y+.69*crest)+4.8,138)
     const a1=V(sign*42.6,crest+4,111)
     const b0=V(far,Math.max(end+11,crest-16.5),85)
     const b1=V(edge,end-4.7,endZ)
     const curve=new T.CubicBezierCurve3(join,a0,a1,b0)
     const finish=new T.CubicBezierCurve3(b0,V(far+sign*.61,.65*b0.y+.35*b1.y,76),V(edge+sign*4,end+3.4,65),b1)
     bands[k]([...curve.getPoints(8),...finish.getPoints(3).slice(1)],false,k*7)
   }
   charm.position.set(x+2.7*near,y+9.15,z-1.4)
   charm.scale.setScalar(first?1.113:1.046)
   charm.rotation.set(.63,.19*near,-.28*near,'YXZ')
   beachBends.value[first?28:29].set(...charm.position.clone().applyMatrix4(root.matrixWorld).toArray(),19.)
 }
 return {root,indices:new WeakMap(),high,low,sx,update}
}
function beachLight(){
 portraitBalance.value.set(.759,.707,.676)
 sun.intensity=1.47;domeLight.intensity=.788;back.intensity=.523
 sideLight.intensity=.24;beautyFill.intensity=.32;portraitKey.intensity=.47
}
