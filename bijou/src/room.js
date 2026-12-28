import {infinityWall} from './mist.js'
import * as T from 'three'
import {RoundedBoxGeometry} from '@forma/rounded-box'
import {V,M,C,uni,clamp,sin,cos,PI,TAU,smooth,rad,group,mesh,std,random,max} from './math.js'
import {hearth} from './hearth.js'
const ambient=(c,power=1)=>new T.MeshBasicMaterial({color:C(c).multiplyScalar(power)})
const frameA=39*rad
const world=(u,v)=>[u*cos(frameA)+v*sin(frameA),-u*sin(frameA)+v*cos(frameA)]
function place(parent,u,v,y=0,a=0){
  let [x,z]=world(u,v)
  const b=group(parent,x,y,z);b.rotation.y=(39+a)*rad;return b
}
const cyl=(parent,m,r,h,x,y,z)=>mesh(parent,new T.CylinderGeometry(r,r,h,52),m,x,y,z)
const box=(parent,m,x,y,z,w,h,d,k=1,shadow=true)=>mesh(parent,new RoundedBoxGeometry(w,h,d,2,k),m,x,y,z,shadow)
function rod(root,ctrl,r,mat,n=36,steps=6,shadow=true){
 const cur=new T.CatmullRomCurve3(ctrl.map(p=>V(...p)))
 return mesh(root,new T.TubeGeometry(cur,n,r,steps),mat,0,0,0,shadow)
}
function ribbon(parent,pts,width,axis,mat,gold,droop=0){
 const path=new T.CatmullRomCurve3(pts.map(p=>V(...p)))
 const p=[],i=[],bins=52,lines=8
 for(let j=0;j<=bins;j++){
    const f=j/bins,center=path.getPoint(f),t=path.getTangent(f)
    let w=axis.clone().applyAxisAngle(t,droop*sin(f*PI))
    const n=t.clone().cross(w).normalize();w=n.clone().cross(t).normalize()
    for(let k=0;k<=lines;k++){
       const q=k/lines-.5
       const pt=center.clone().addScaledVector(w,q*width).addScaledVector(n,.63*cos(5.44*q)+.18*sin(q*13+f*7))
       pt.toArray(p,p.length)
       if(k&&j){
         let o=j*(lines+1)+k
         i.push(o-lines-2,o-1,o,o-lines-2,o,o-lines-1)
       }
    }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(i);geo.computeVertexNormals()
 mesh(parent,geo,mat)
 for(const b of [0,lines]){
   let ctrl=[]
   for(let j=0;j<=bins;j+=2)ctrl.push(p.slice((j*(lines+1)+b)*3,(j*(lines+1)+b)*3+3))
   rod(parent,ctrl,.21,gold,32,4)
 }
}
function present(parent,w,d,h,red,band,edge){
 box(parent,red,0,h*.45,0,w,h*.90,d,1.77)
 box(parent,edge,0,h*.855,0,w+3.35,1.45,d+3.35,.51)
 box(parent,red,0,h*.936,0,w+3.9,h*.153,d+3.9,1.36)
 const width=w*.12
 for(const sign of [-1,1]){
   box(parent,band,-w*.054,h*.432,sign*(d*.5+.52),width,h*.855,1.28,.5)
   box(parent,band,-w*.054,h*.938,sign*(d*.5+2.35),width,h*.16,1.43,.44)
   box(parent,band,sign*(w*.5+.46),h*.432,-d*.031,1.32,h*.858,width,.39)
   box(parent,band,sign*(w*.5+2.47),h*.936,-d*.031,1.33,h*.158,width,.45)
 }
 box(parent,band,-w*.054,h*1.016,0,width,1.87,d+5,.92)
 box(parent,band,0,h*1.018,-d*.031,w+5,1.89,width,.91)
 const bow=group(parent,-w*.054,h*1.022,-d*.031)
 bow.rotation.y=-.14;bow.scale.setScalar(w/172)
 for(const s of [-1,1]){
    const loop=group(bow)
    loop.rotation.y=s*.219
    ribbon(loop,[[0,6,0],[15*s,20,-4],[41*s,32,-9],[53*s,26,-7],[48*s,14,1],[21*s,7,1],[0,6,0]],21,V(0,0,1),band,edge,.55*s)
    ribbon(loop,[[0,4,0],[s*16,6,5],[s*34,7,25],[s*50,3,37],[s*61,3,51]],17,V(1,0,-s*1),band,edge,-.67*s)
 }
 box(bow,band,0,12,0,23,17,24,7)
}
function ornament(parent,r,color,angle,fitting){
 const surface=new T.MeshPhysicalMaterial({color,roughness:.117,metalness:.72,clearcoat:1.,clearcoatRoughness:.068,envMapIntensity:3.21})
 surface.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    float v=reflect(-normalize(vViewPosition),normal).y;
    float gleam=(1.-smoothstep(-.56,.17,v));
    outgoingLight+=diffuseColor.rgb*(.235+gleam*.49);
    outgoingLight+=vec3(.142,.056,.017)*gleam;
    outgoingLight*=.54+.46*smoothstep(-1.,-.05,v);
    outgoingLight=min(outgoingLight,vec3(21.,18.,14.));
    #include <opaque_fragment>`)
 }
 const globe=group(parent,0,r+.15,0);globe.rotation.z=angle
 mesh(globe,new T.SphereGeometry(r,56,36),surface)
 cyl(globe,fitting,r*.177,r*.179,0,r*1.054,0)
 const hoop=mesh(globe,new T.TorusGeometry(r*.135,r*.018,8,24),fitting,0,r*1.24,0)
 hoop.rotation.y=.36
 return globe
}
function radial(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
 for (const [pos,val] of [[0,1],[.06,.74],[.13,.41],[.26,.165],[.54,.054],[.76,.024],[1.,0]])
    grad.addColorStop(pos,'rgba(255,255,255,'+val+')')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 return new T.CanvasTexture(canvas)
}
function light(parent,tex,x,y,z,r,k){
 const aura=new T.Sprite(new T.SpriteMaterial({map:tex,color:C(0xffaf50).multiplyScalar(k),depthWrite:false,blending:T.AdditiveBlending,transparent:true}))
 aura.scale.set(r,r,1);aura.position.set(x,y,z);parent.add(aura)
 return aura
}
function candle(parent,tex,r,h,brass){
 const wax=std(0xffda94,.51,.02,{emissive:0xffa832,emissiveIntensity:.26})
 wax.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 wickUV;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nwickUV=uv;')
    s.fragmentShader='varying vec2 wickUV;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
       outgoingLight+=vec3(.81,.449,.11)*pow(max(0.,wickUV.y),4.);
       #include <opaque_fragment>`)
 }
 cyl(parent,brass,r+2.1,3,0,1.52,0)
 cyl(parent,wax,r,h,0,h/2+2.6,0)
 cyl(parent,std(0x3b1713),.86,8,0,h+4.4,0)
 const halo=light(parent,tex,0,h+13,0,r*4.4,1.93)
 const shape=new T.LatheGeometry([[.3,.0],[3.2,1.13],[4.1,4.4],[3.3,8.3],[.04,20]].map(a=>new T.Vector2(...a)),22)
 const flame=mesh(parent,shape,ambient(0xffc951,5.4),0,h+5.5,0,false)
 return {halo,flame}
}
function evergreen(parent,len,width,seed){
 const rand=random(seed)
 const pine=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86})
 const colors=[],pos=[]
 for(let i=0;i<560;i++){
   let t=rand(),a=rand()*TAU
   let u=width*(.16+.51*rand()+.38*(1.-t))
   const root=V(len*(t-.5),.45*width+width*.16*sin(5*t),.21*width*sin(3.2*t))
   const b=V(.4+rand()*.67,cos(a)*.6,sin(a)).normalize()
   const blade=root.clone().addScaledVector(b,u)
   blade.y=max(.48,blade.y)
   const rim=V(0,sin(a),-cos(a)).multiplyScalar(.52+rand()*.48)
   const color=C(rand()>.42?0x28503b:0x426442).multiplyScalar(.51+.69*rand())
   for(const v of [root.clone().add(rim),root.clone().sub(rim),blade]){
      v.toArray(pos,pos.length);color.toArray(colors,colors.length)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 mesh(parent,g,pine,0,0,0,false)
}
export function setDressing(env){
 const {scene,settings}=env
 const root=group(scene),ledge=group(root),small=[],candles=[],tex=radial()
 const brass=std(0xf9cb79,.237,.774,{envMapIntensity:2.07})
 const red=std(0xaa091c,.434,.119)
 const champagne=new T.MeshPhysicalMaterial({color:0xffc76c,metalness:.43,roughness:.298,sheen:.88,sheenColor:0xffd896,sheenRoughness:.47,side:T.DoubleSide})
 const satin=new T.MeshPhysicalMaterial({color:0xa50d23,metalness:.22,roughness:.35,sheen:.78,sheenColor:0xde5262,side:T.DoubleSide})
 const cream=std(0xffe0b5,.635,.073)
 const shadowMaterial=new T.MeshBasicMaterial({map:tex,transparent:true,color:0x1c0a03,opacity:.985,depthWrite:false})
 function grounded(u,v,r,a=0){
   const q=place(root,u,v,0,a)
   const shade=mesh(q,new T.PlaneGeometry(4.1*r,4.1*r),shadowMaterial,0,.27,0,false);shade.rotation.x=-PI/2
   const ao=mesh(q,new T.CircleGeometry(r*.8,48),new T.ShaderMaterial({
       uniforms:{},transparent:true,depthWrite:false,
       vertexShader:'varying vec2 tc;void main(){tc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
       fragmentShader:'varying vec2 tc;void main(){float v=distance(tc,vec2(.5));gl_FragColor=vec4(.018,.007,.003,.73*(1.-smoothstep(.06,.48,v)));}'
     }),0,.31,0,false);ao.rotation.x=-PI/2
   if(r===53)ao.visible=shade.visible=false
   small.push([q,r])
   return q
 }
 present(grounded(-187,-237,96,29),172,165,153,red,champagne,brass)
 present(grounded(-354,-304,115,-18),211,166,176,cream,satin,brass)
 present(grounded(452,-563,136,25),251,208,149,red,champagne,brass)
 present(grounded(501,-379,88,-28),153,124,113,cream,satin,brass)
 ornament(grounded(-191,-142,35),35,0xb9081d,-1.17,brass)
 ornament(grounded(-156,-108,21),21,0xe2861e,-.94,brass)
 ornament(grounded(-318,-126,33),33,0xf7c16d,-.19,brass)
 ornament(grounded(274,-74,31),31,0xd80c28,.58,brass)
 ornament(grounded(231,-126,21),21,0xf5b449,-1.89,brass)
 ornament(grounded(311,-151,17),17,0xe59828,1.32,brass)
 for(const [u,v,r,h] of [[300,-415,34,121],[389,-403,32,94],[351,-338,31,59],[414,-302,27,55]]){
   candles.push(candle(grounded(u,v,r),tex,r,h,brass))
 }
 for(const [x,z,a,k] of [[294,-127,-10,47],[352,-91,24,37],[428,-215,71,35],[-319,-42,217,29],[-411,-184,24,47]]){
    evergreen(grounded(x,z,k*1.5,a),142,k,x*210)
 }
 const fairy=ambient(0xffbd63,4.7)
 const fairyLight=(g,x,y,z,size=1)=>{
    mesh(g,new T.SphereGeometry(2.7*size,8,8),fairy,x,y,z,false)
    light(g,tex,x,y+1,z,45*size,1.23)
 }
 function cord(u,z,len,seed){
   const fixed=grounded(u,z,53),rand=random(seed)
   let points=[]
   for(let j=0;j<=26;j++){
      let x=(j/26-.5)*len,y=1.73+rand()*2.3,z=sin(j*.58+.61)*19+cos(j*1.12)*3.8
      points.push([x,y,z])
      if(j%2===0)fairyLight(fixed,x,y,z,rand()*.56+.57)
   }
   rod(fixed,points,.54,brass,90,4,false)
 }
 cord(347,-38,263,56);cord(-359,-5,272,314)
 const rng=random(98341)
 const dark=std(0x321d1a,.608)
 const inside=std(0x211512,.89)
 const back=place(ledge,1113,-1377)
 box(back,dark,0,370,0,5420,740,110,5,false)
 box(back,inside,0,216,88,978,440,125,4,false)
 box(back,brass,0,435,98,1080,13,162,2.6,false)
 box(back,dark,0,26,143,1178,50,266,8,false)
 for(let s of [-1,1]){
    box(back,dark,548*s,237,99,135,433,162,6,false)
    box(back,brass,512*s,228,182,5,388,7,1.24,false)
    for(let k=0;k<4;k++)box(back,brass,(754+k*114)*s,341,60,3,682,7,1,false)
 }
 for(let j=0;j<17;j++){
    const x=(rng()-.5)*611
    const y=43+rng()*33
    const wood=mesh(back,new T.CylinderGeometry(12,15,175,14),dark,x,y,186+rng()*71,false)
    wood.rotation.z=PI*.44+rng()*.76;wood.rotation.y=rng()*1.2
    light(back,tex,x,y+39,255,rng()*347+216,.31)
    const range=48+rng()*99
    const a=light(back,tex,x,y+47,261,range,.39)
    a.scale.y=range*2.8
 }
 hearth(back,settings.time)
 light(back,tex,3,141,269,829,.95)
 for(let row=0;row<3;row++){
    const floor=422+row*14
    for(let k=0;k<33;k++){
        const x=k*34-580+11*row,y=floor-36*cos(x*.0147+row*.81)+30*rng()
        fairyLight(back,x,y,213+16*rng(),1.31+1.35*rng())
    }
 }
 for(let j=0;j<142;j++){
    let x=(rng()-.5)*3190-329,y=rng()*503+43
    if(Math.abs(x)<548&&y<445)continue
    fairyLight(back,x,y,249,1.47+rng()*1.6)
 }
 const day=group(scene)
 // Separate wall and travertine plinths for daylight mode.
 const alabaster=std(0xe4d5c0,.865)
 const sage=std(0x7b9781,.768)
 box(place(day,12,-912),alabaster,0,503,0,4110,1020,52,1.4,false)
 const vase=place(day,-261,-350)
 const form=[[0,0],[38,0],[44,8],[46,53],[40,82],[22,114],[15,137],[16,162],[17,166],[13,165],[14,140],[0,129]].map(p=>new T.Vector2(...p))
 mesh(vase,new T.LatheGeometry(form,64),std(0xf9efdc,.38))
 for(let j=0;j<5;j++){
   const x=(j-1.9)*53
   rod(vase,[[0,140,0],[.43*x,260,0],[x,338+23*sin(j),1]],1.41,sage)
   for(let k=0;k<5;k++){
      const y=168+28*k
      const l=mesh(vase,new T.SphereGeometry(1,14,10),sage,.32*x+x*.112*k+(k%2?19:-19),y,0)
      l.scale.set(28,9.6,3.3);l.rotation.set(.4,sin(k+j)*.97,k%2?.49:-.4)
   }
 }
 const plate=place(day,285,-337)
 cyl(plate,alabaster,101,63,0,31,0)
 cyl(plate,brass,97,4,0,58,0)
 const shutter=place(day,264,256,336,19)
 for(let k=0;k<6;k++){
   const bar=box(shutter,dark,0,0,k*66-119,1323,8,22)
   bar.layers.set(2)
 }
 env.key.shadow.camera.layers.enable(2)
 const mist=infinityWall(scene)
 let room=0
 return {root,day,update(t,view){
   room=settings.room.value
   root.visible=room===0;day.visible=room===1;mist.visible=room===3
   const {camera}=env
   for (const [a,r] of small){
       const local=a.position.clone().applyMatrix4(camera.matrixWorldInverse)
       a.visible=local.z<-(view.dist||766)+100+r*.2||Math.abs(local.x)>166+r*.94
   }
   for(let i=0;i<candles.length;i++){
      const o=candles[i]
      const k=.054*sin(4*t+i*5.91)+.062*sin(9.3*t+3*i)
      o.halo.material.opacity=.92+k
      o.flame.scale.set(1,1.+k,1)
      o.flame.rotation.z=k*.43
   }
 }}
}
