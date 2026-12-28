import * as T from 'three'
import {V,PI,TAU,clamp,mix,smooth,cos,sin,abs,max,min,std,mesh} from './math.js'
import {patch,cord,bead,bearing,sample} from './leather.js'

// A closed court shoe on the same pitched last as the two open sandals.
// Each station describes the welt, fullness, shoulder and opening in mm.
// The bottom of the raised platform is 14 mm below the conventional sole.
const draft=[
 [4,-95,   4,111,-94,  4,135,-86, 4,148,-76],
 [-12,-91,-13,110,-91, -12,133,-82,-10,145,-73],
 [-22,-83,-23,107,-83, -20,128,-75,-18,140,-67],
 [-28,-69,-29,101,-70, -27,119,-65,-23,130,-59],
 [-31,-51,-31,94,-52, -30,107,-51,-27,114,-47],
 [-33,-29,-34,79,-32, -34,89,-33,-31,96,-32],
 [-36,-4,-37,68,-9, -37,75,-11,-35,79,-13],
 [-41,22,-42,50,16, -41,59,13,-38,63,8],
 [-45,43,-46,34,38, -44,44,34,-40,50,28],
 [-46,65,-48,25,62, -46,38,55,-39,44,46],
 [-46,82,-48,25,81, -46,36,72,-37,43,58],
 [-44,99,-46,26,99, -42,39,89,-32,45,65],
 [-39,115,-41,28,115,-34,43,104,-24,48,70],
 [-29,130,-29,30,131,-23,47,112,-14,51,74],
 [-15,140,-16,31,141,-12,48,119,-3,56.5,75],
 [0,145,    0,31,146,  1,49,121,  9,57.9,76],
 [15,145,  15,31,146, 16,49,121, 20,57.6,76],
 [29,141,  30,31,142, 28,47,118, 29,55.3,73],
 [39,132,  40,30,132, 38,44,111, 36,51,69],
 [44,117,  46,28,118, 43,42,103, 40,48,62],
 [46,101,  48,27,101, 47,39,87,  42,46,53],
 [47,83,   49,26,83,  48,38,71,  43,45,45],
 [47,65,   49,25,63,  47,39,54,  42,47,36],
 [44,44,   45,33,42,  44,44,37,  40,52,26],
 [37,22,   39,51,20,  40,59,16,  39,62,10],
 [33,-4,   38,68,-4,  40,76,-6,  40,79,-9],
 [36,-29,  38,80,-29, 40,91,-28, 40,96,-28],
 [38,-51,  39,94,-51, 39,107,-48,37,114,-45],
 [37,-69,  38,101,-68,36,119,-65,33,130,-58],
 [31,-83,  32,107,-82,30,128,-75,26,140,-67],
 [20,-91,  21,110,-91,21,133,-82,18,145,-73]
]
const powS=(x,t)=>Math.sign(x)*Math.pow(abs(x),t)
const loop=pts=>new T.CatmullRomCurve3(pts,true,'catmullrom',.46)
export function patentColors(colors){
 const jacket=new T.MeshPhysicalMaterial({color:0x111320,roughness:.168,metalness:.086,
     clearcoat:1,clearcoatRoughness:.093,envMapIntensity:1.37,side:T.DoubleSide})
 jacket.customProgramCacheKey=()=> 'glazed-pump-1'
 jacket.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      // The two studio windows are fixed in world space, so highlights
      // follow the curvature as either the shoe or the camera moves.
      vec3 incident=reflect(-normalize(vViewPosition),normal);
      vec3 w=inverseTransformDirection(incident,viewMatrix);
      float rim=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
      float card=1.-smoothstep(.052,.078,abs(w.x+.32*w.y+.46));
      card*=smoothstep(.19,.32,w.y)*(1.-smoothstep(.78,.86,w.y))*smoothstep(.12,.41,w.z);
      float wall=(1.-smoothstep(.017,.033,abs(w.y-.24+.12*w.z)))*smoothstep(.34,.65,w.x);
      float windowLight=pow(max(0.,dot(w,normalize(vec3(-.11,.76,.59)))),91.);
      outgoingLight+=vec3(.78,.862,1.)*(.491*card+.35*wall+.174*windowLight+.054*rim);
      outgoingLight+=vec3(.0043,.0065,.0127);
      #include <opaque_fragment>`)
 }
 const sole=std(0x181925,.65,.028,{side:T.DoubleSide})
 sole.customProgramCacheKey=()=> 'tread-ripple'
 sole.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 rubber;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrubber=position;')
    s.fragmentShader='varying vec3 rubber;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float r=rubber.z*.79+abs(rubber.x-3.)*.23;
      float alias=1.-smoothstep(.35,1.29,fwidth(r));
      diffuseColor.rgb*=1.+alias*.41*cos(r*4.83);
      diffuseColor.rgb+=vec3(.012,.013,.018);
    `)
 }
 Object.assign(colors,{upper:jacket,bottom:sole,
   welt:std(0x161821,.271,.13,{side:T.DoubleSide,envMapIntensity:1.45}),
   lining:std(0x231d2a,.633,.053,{side:T.DoubleSide}),
   piping:std(0x272536,.25,.27,{side:T.DoubleSide}),
   bow:std(0x151524,.483,.095,{side:T.DoubleSide}),
   ribbon:std(0x252334,.511,.04,{side:T.DoubleSide,transparent:true,opacity:.53,depthWrite:true})})
 return colors
}

export function pump(parent,last,colors,support,body){
 const {upper,welt,lining,bottom,piping}=colors
 const fit=bearing(last,body),L=last.shape.lengths
 const length=max(L[0],L[1]-5,L[2]-12,L[3]-23)*.7
 const scale=1+last.shape.width*.01
 const soleHeight=z=>8.09+6.8*smooth(89,153,z)
 const seat=(x,z)=>fit(x,z,soleHeight(z))
 const floor=z=>-14+8.6*smooth(89,150,z)+max(0.,sample([[-96,99.3],[-79,97.5],[-57,89.1],[-35,78.4],[-9,62.4],[14,43.7],[32,23],[47,6.1],[61,0],[150,0]],z))
 const fitPoint=(x,y,z)=>{
   x=4+(x-4)*(1+(scale-1)*(.57+.43*smooth(-52,47,z)))
   z+=length*smooth(64,133,z)
   return V(x,y,z)
 }
 const rails=Array.from({length:4},(_,k)=>loop(draft.map(d=>{
    if(!k)return fitPoint(d[0],0,d[1])
    const j=2+3*(k-1)
    return fitPoint(d[j],d[j+1]+last.shape.crown*.41*smooth(-12,54,d[j+2])*(1-smooth(65,118,d[j+2])),d[j+2])
 })))
 const N=186,H=28
 const rings=Array.from({length:N},(_,i)=>rails.map((r,k)=>{
   const a=r.getPoint(i/N)
   if(!k)a.y=seat(a.x,a.z)-.37
   return a
 }))
 const normal=rings.map((_,i)=>{
    const dir=rings[(i+1)%N][0].clone().sub(rings[(i+N-1)%N][0])
    return V(-dir.z,0,dir.x).normalize()
 })
 const rim=(i,t,h)=>{
    const id=i%N,v=rings[id][0].clone().addScaledVector(normal[id],h)
    v.y=mix(seat(v.x,v.z),floor(v.z),t)
    return v
 }
 const side=(u,t,i)=>rim(i,t,.48+1.17*sin(t*PI)-.65*smooth(.65,1,t))
 patch(parent,welt,N,10,side,{wrap:true,flip:true})
 patch(parent,upper,N,9,(u,t,i)=>rim(i,.04+t*.75,1.21+1.01*sin(PI*t)),{wrap:true,flip:true})
 patch(parent,bottom,N,4,(u,t,i)=>rim(i,.79+t*.211,mix(1.12,.21,t)),{wrap:true,flip:true})
 for(const [m,t,h] of [[piping,.046,1.18],[welt,.8,1.11]]){
    cord(parent,m,rings.map((_,i)=>rim(i,t,h)),.48,true,N,7,false)
 }
 function fill(mat,under){
    patch(parent,mat,N,41,(u,t,i)=>{
       const p=rim(i,under?1:0,under?.23:1.1)
       p.x=mix(3,p.x,t);p.z=mix(16,p.z,t)
       p.y=under?floor(p.z):seat(p.x,p.z)
       return p
    },{wrap:true,flip:!under})
 }
 fill(bottom,true);fill(lining,false)
 for(let i=0;i<N;i++)support.push(rim(i,1,.22))
 // Block heel. The shaft narrows at the waist and flares into the shank.
 function heel(u,t,pad=0){
    const theta=u*TAU,bulge=smooth(.52,1,t)
    const a=23.8-3.38*sin(PI*t)+3.9*bulge+pad
    const b=23.6-4.87*sin(PI*t)+6.96*bulge+pad
    const x=4.2+a*powS(cos(theta),.59)*scale
    const z=-69+4.25*t+b*powS(sin(theta),.59)
    const y=mix(-14,floor(z)+1.2,t)
    return V(x,y,z)
 }
 for(const [m,a,b,n,e] of [[bottom,0,.048,4,.21],[piping,.048,.058,2,.22],[upper,.058,1,38,0]]){
   patch(parent,m,72,n,(u,v)=>heel(u,mix(a,b,v),e),{wrap:true,flip:true})
 }
 patch(parent,bottom,72,2,(u,t)=>V(4.2,-14,-69).lerp(heel(u,0,.21),t),{wrap:true,flip:true})
 for(let i=0;i<72;i++)support.push(heel(i/72,0,.21))
 // One continuous closed vamp and counter. Each section is interpolated
 // across all four curves, including the rounded toe and the inner waist.
 const loft=rings.map(p=>new T.CatmullRomCurve3(p,false,'catmullrom',.59))
 const columns=loft.map((col,i)=>Array.from({length:H+1},(_,j)=>col.getPoint(j/H)))
 const exterior=patch(parent,upper,N,H,(u,t,i,j)=>columns[i%N][j],{wrap:true})
 const normalAt=(i,j)=>V().fromBufferAttribute(exterior.geometry.attributes.normal,j*(N+1)+i%N)
 const inside=(i,j,offset)=>columns[i%N][j].clone().addScaledVector(normalAt(i,j),-offset)
 patch(parent,lining,N,8,(u,t,i,j)=>inside(i,H-8+j,2.1),{wrap:true,flip:true})
 patch(parent,piping,N,4,(u,t,i)=>inside(i,H,t*2.1),{wrap:true})
 cord(parent,welt,columns.map((_,i)=>inside(i,H,.5)),.73,true,N,7,false)
 cord(parent,piping,columns.map((_,i)=>inside(i,H-1,-.027)),.183,true,N,5,false)
 decoration(parent,colors,scale)
 return {seat}
}

function decoration(g,m,w){
   // Pleated satin loops with two sheer tails and a wrapped centre.
   const base=V(-9*w,145,-81)
   for(const sign of [-1,1]){
      const knot=(u,t)=>{
         const a=u*TAU,f=.5-.5*cos(a),d=2*t-1
         const x=sign*f*(25.6+2.25*d-3.86*d*d)+(sign<0?-2.1:1.4)*sin(a)
         const y=d*(3.72+f*5.89)+f*(sign===1?8.3:4.9)+2.32*sin(a)-.78*d*d
         const z=-8.54*sin(a)-f*(sign>0?9.1:4.6)-1.61*cos(d*PI*1.45)*(1-f*.63)
         return base.clone().add(V(x,y,z))
      }
      patch(g,m.bow,38,10,knot,{wrap:true})
      for(const t of [0,1])cord(g,m.piping,Array.from({length:38},(_,i)=>knot(i/38,t)),.175,true,42,5,false)
      patch(g,m.ribbon,20,8,(u,t)=>{
         const d=2*t-1,v=u*(1.-.123*(1-abs(d))*u*u)
         return base.clone().add(V(sign*(6.*v+17.1*sin(v*1.67))+6.42*d,
          -(sign<0?31.7:25.2)*v+d*2.27,-30.*v+2.9*sin(8.*v+1.76*d)-1.8))
      })
   }
   const knot=bead(g,m.bow,base,6.3,7.2,4.65);knot.rotation.z=-.24
   const path=new T.CatmullRomCurve3([
      [-6,148,-80],[-17,141,-76],[-25,127,-72],[-29.7,110,-71],
      [-30.9,93,-69],[-30.,78,-69],[-29.,65,-68.4]
   ].map(([x,y,z])=>V(x*w,y,z)))
   cord(g,m.gold,path.getPoints(26),.37,false,32,5)
   for(let i=0;i<10;i++){
      const loc=path.getPointAt(.021+i*.087)
      bead(g,m.pearl,loc,3.43+sin(i)*.115)
   }
   const end=path.getPointAt(.922)
   bead(g,m.gold,end,1.3,2.76,1.3)
   const charm=mesh(g,new T.TorusGeometry(2.73,.44,7,24),m.gold,end.x,end.y-4.03,end.z)
   charm.rotation.y=PI*.4
   const drop=mesh(g,new T.OctahedronGeometry(2.44,0),m.gold,end.x,end.y-8.54,end.z)
   drop.scale.y=1.39
}
