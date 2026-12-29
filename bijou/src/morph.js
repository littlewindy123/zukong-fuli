import {rayIndex} from './phalanges.js'
import {relax,sulcus} from './rest-shape.js'
import {windowForm,settleWeb} from './window-form.js'
import {bailu,bailuForm,releaseBailu,cupBailu} from './bailu.js'
import {roundBailu} from './bailu-digits.js'
import {profileBailu} from './bailu-profile.js'
import {plateBeds} from './bailu-beds.js'
import {alignBailu} from './bailu-axis.js'
import {plantarRebound} from './plantar.js'
import {bindDigits} from './digit-chain.js'
import {contactFields,bindContact} from './bailu-contact.js'
import {initGradient,jointGradient} from './joint-shading.js'
import * as T from 'three'
import {V,clamp,min,max,mix,smooth,exp} from './math.js'

// All cuts share the same adult, millimetre-scale topology. Bind-space
// adjustments are applied to skin, joint centres, pad rebound and nail seats.
export const contours=[
 ['heelWidth','脚跟宽度',-12,12],['waist','足弓收腰',-12,12],
 ['ballFull','前掌饱满',-9,9],['bigToe','拇趾宽度',-10,10],
 ['toeGap','前两趾距',0,7],['taper','小趾收窄',-8,10]
]
const neutral=Object.fromEntries(contours.map(([id])=>[id,0]))
const normalize=s=>({...neutral,...s})
// Rig calibration is immutable. Preset edits must go through the same
// length map as the sliders, including the nail seats and all pivots.
const daylightBind=normalize({name:'初晴',cast:'daylight',width:-8,arch:1.3,crown:1.3,
  round:2.3,ankle:-5,calf:-4,lengths:[2.2,3.10,2.65,1.66,.45],
  heelWidth:-7,waist:2,ballFull:6.3,bigToe:7.2,toeGap:2.4,taper:-3})
export const lasts=[
 {name:'玉兰', width:0, arch:0, crown:0, round:0, ankle:0, calf:0, lengths:[0,0,0,0,0]},
 {name:'鸢尾', width:-6, arch:4, crown:-2, round:-4, ankle:-4, calf:-4, lengths:[-2,5,3.7,2,1]},
 {name:'山茶', width:5, arch:-3, crown:1, round:6, ankle:3, calf:6, lengths:[-3,0,3.9,4.7,4.1]},
 {name:'白芍', width:-4, arch:5, crown:2, round:1, ankle:-5, calf:1, lengths:[3,-1,-2.5,-4,-3.3]},
 // The two supplied plantar views inform the silhouettes only. A toe
 // bend, ribbon, reflections and viewing angle are not part of a last.
 {name:'铃兰',width:-4,arch:3,crown:-1,round:6,ankle:-5,calf:-5,lengths:[1,-1,-1,0,0],
  heelWidth:-8,waist:5,ballFull:5,bigToe:5,toeGap:3,taper:1},
 {name:'栀子',width:1,arch:3,crown:0,round:3,ankle:-1,calf:0,lengths:[4,5,4,3,2],
  heelWidth:-5,waist:2,ballFull:6,bigToe:-1,toeGap:4,taper:2},
 {name:'木槿',width:6,arch:-2,crown:2,round:4,ankle:3,calf:2,lengths:[-4,1,4,6,5],
  heelWidth:9,waist:-7,ballFull:3,bigToe:5,toeGap:2,taper:-3},
 {name:'紫藤',width:-7,arch:4,crown:-2,round:-3,ankle:-6,calf:-2,lengths:[-1,7,6,4,3],
  heelWidth:-8,waist:4,ballFull:-2,bigToe:-6,toeGap:3,taper:2},
 {name:'海棠',width:5,arch:-2,crown:1,round:6,ankle:-2,calf:-3,lengths:[-2,2,1,0,0],
  heelWidth:0,waist:-8,ballFull:8,bigToe:5,toeGap:3,taper:-4},
 {name:'清荷',width:-3,arch:1,crown:0,round:2,ankle:-3,calf:-4,lengths:[5,7,6.1,4.5,2],
  heelWidth:-4,waist:1,ballFull:4,bigToe:-2,toeGap:3,taper:0},
 {name:'水仙',cast:'sole2',width:-8,arch:0,crown:0,round:2.3,ankle:-4,calf:-4,lengths:[1.65,8,6.25,4.6,.75],
  heelWidth:-8,waist:-1,ballFull:7.15,bigToe:7.2,toeGap:2.4,taper:-3},
 {name:'茉莉',width:3,arch:2,crown:1,round:5.5,ankle:-2,calf:-1,lengths:[2.7,2.1,1.3,0,-1.7],
  heelWidth:4,waist:5,ballFull:2,bigToe:3,toeGap:1.3,taper:2.4},
 {...daylightBind,lengths:[2.2,3.38,3.68,3.58,3.73],taper:.7},
 bailu
].map(normalize)
const descriptions=[
 '自然弧线 · 前后掌均衡','二趾稍长 · 脚背平缓','圆阔前掌 · 趾列平齐','高足弓 · 趾列渐短',
 '参考一 · 窄跟收腰，趾腹圆润','参考二 · 长趾分明，外缘渐收','宽跟厚掌 · 趾列舒展','窄长轮廓 · 二三趾修长',
 '弧形掌垫 · 趾腹饱满','修长趾列 · 中间三趾舒展',
 '窄跟长趾 · 二趾领先，拇趾宽圆','前宽后稳 · 趾列紧凑，外缘内收',
 '窗边 · 柔和脚背，趾列自然渐短',
 '白露 · 小巧窄跟，拇趾稍长，前掌圆润'
]
export function editable(base,side=0){
 const g=new T.BufferGeometry()
 for(const [key,attr] of Object.entries(base.g.attributes))g.setAttribute(key,
      ['position','normal','recoil','tissuePose','tissueNormal','ids','ratio'].includes(key)?attr.clone():attr)
 g.setAttribute('anatomy',base.g.attributes.position)
 g.setIndex(base.g.index)
 initGradient(g)
 const nails=base.nails.map(n=>({g:n.g.clone(),j:n.j,center:n.center.clone()}))
 const joints=base.joints.map(v=>v.clone())
 const last={...base,g,nails,joints,shape:structuredClone(lasts[0]),version:0}
 last.pressure=contactFields(g)
 const B=g.attributes.ids.array,W=g.attributes.ratio.array
 // Precompute the smooth axial and radial falloffs around the MTP and IP joints.
 const masks=Array.from({length:6},()=>new Float32Array(g.attributes.position.count))
 const n=g.attributes.position.count,src=g.attributes.position.array
 for(let i=0;i<n;i++){
   const x=src[3*i],z=src[3*i+2]
   for(let h=0;h<4;h++){
      const bone=B[4*i+h],j=rayIndex(bone)
      if(j>=0&&j<5)masks[j][i]+=W[4*i+h]/255
   }
   for(let j=0;j<5;j++)masks[j][i]=smooth(.032,.967,masks[j][i])
 }
 // Derive the normals of this actual last in both contact states.
 // The displaced pad may exceed the old byte limit on broad presets.
 const released=new T.BufferGeometry()
 released.setAttribute('position',g.attributes.position.clone());released.setIndex(g.index)
 function freeSlope(){
    const air=released.attributes.position,delta=g.attributes.recoil.array
    air.copyArray(g.attributes.position.array)
    for(let i=0;i<n;i++)air.array[3*i+1]-=delta[4*i+3]*.025
    released.computeVertexNormals()
    const A=released.attributes.normal.array,B=g.attributes.normal.array
    for(let i=0;i<n;i++)for(let j=0;j<3;j++){
       delta[4*i+j]=128+127*(A[3*i+j]-B[3*i+j])
    }
    g.attributes.recoil.needsUpdate=true
 }
 if(g.attributes.recoil.array instanceof Float32Array)freeSlope()
 const target=new Float64Array(3)
 // The compact last applies individual toe lengths *after* the shared
 // window map. Keep just the previous skin scaffold per foot, in double
 // precision. Nails and joints use the chart directly, never a skin ID.
 let previousBasis,scaffoldSkin
 function calibrated(basis){
    const map=windowForm(basis,daylightBind,masks,side)
    const key=JSON.stringify(basis),hit=previousBasis===key
    if(!scaffoldSkin)scaffoldSkin=new Float64Array(src.length)
    previousBasis=key
    return (p,x,y,z,id,digit)=>{
       if(digit>=0)return map(p,x,y,z,id,digit)
       const i=3*id
       if(hit){
          p[0]=scaffoldSkin[i];p[1]=scaffoldSkin[i+1];p[2]=scaffoldSkin[i+2]
       }else{
          map(p,x,y,z,id,digit)
          scaffoldSkin[i]=p[0];scaffoldSkin[i+1]=p[1];scaffoldSkin[i+2]=p[2]
       }
    }
 }
 function cupping(portrait,daylight,chart){
    const pose=g.attributes.tissuePose,slope=g.attributes.tissueNormal
    pose.copyArray(base.g.attributes.tissuePose.array)
    slope.copyArray(base.g.attributes.tissueNormal.array)
    if(portrait){
       // The sulcus below the toes changes curvature in a grip. Keep
       // the deform and its differential in the same bind-space field.
       const b=(x,r)=>exp(-x*x/(r*r)),p=g.attributes.position.array
       const air=released.attributes.position
       air.copyArray(p)
       const d=pose.array
       // Cupping acts on a free, already convex pad. Use its actual
       // tangent plane as the reference for the flex correction. Adding
       // a derivative measured on the flat insole creates a false ledge
       // at the crease as the end of a toe rolls over.
       const releasedPad=daylight&&g.attributes.recoil.array instanceof Float32Array
       const recoil=g.attributes.recoil.array
       for(let i=0;i<n;i++){
          if(releasedPad){
             air.array[3*i+1]-=.025*recoil[4*i+3]
             if(d[4*i+3]===0){
                for(let c=0;c<3;c++)air.array[3*i+c]+=(d[4*i+c]-128)*.025
             }
          }
          if(d[4*i+3]!==3)continue
          const k=3*i,rest=chart||p,x=rest[k],y=rest[k+1],z=rest[k+2]
          const a=z-.22*x+.0073*x*x
          const sole=(1-smooth(3.8,17,y))*smooth(21,34,z)
          const bar=b(a-73.8+.057*x,3.35)*b(x+5,30)
          const inside=b(z-91.6+.244*(x-25),3.22)*b(x-26,13.8)
          const outside=b(z-65.9-.36*(x+32),3.03)*b(x+32,10.5)
          // The little toe folds down over a rounded lateral head.
          // An oblique furrow turns into a shorter transverse one
          // when the base is loaded, and vanishes on extension.
          const outer=b(x+37.5,7.8)*(1-smooth(4.,18.,y))
          const trough=outer*b(z-64.8+.02*(x+38)*(x+38),2.56)
          const ledge=outer*(b(z-70.6,5.69)+.72*b(z-59.3,5.18))
          const pads=b(a-58.4,13.4)*(b(x+24,17)+1.1*b(x-25,14))
          const press=1.93*inside+1.62*outside+1.12*bar-.87*pads
                      +1.14*b(z-89.+.26*(x-26),2.94)*b(x-26,13)
                      -2.25*b(z-84.,6.35)*b(x-27,14)-1.38*b(z-61.,7)*b(x+32,10)
          const cords=(daylight?.29:1.)*b(a-48,22)*(.67*b(x+7+.12*(z-56),2.97)+.46*b(x-11.+.17*(z-50),3.38))
          // Unload the plantar surface at the inner bend of V. Otherwise
          // the last joint can flatten a fan of triangles against its base.
          const freeY=y-.025*g.attributes.recoil.array[4*i+3]
          const support=2.6*b(z-81.35,5.65)*b(x+33.6,5.8)*clamp(1-(freeY-.5)/7,0,1)
          // Spread the medial pulp toward the web as the nail turns.
          const medial=sole*b(x-24,12.)*b(z-111,11.)
          d[4*i]=clamp(Math.round(d[4*i]-40.*(1.03*medial+1.34*ledge-.63*trough)),1,255)
          d[4*i+1]=clamp(Math.round(d[4*i+1]+40.*(sole*(press+cords)+support+
                  2.14*trough-1.26*ledge-1.43*medial)),1,255)
          d[4*i+2]=clamp(Math.round(d[4*i+2]-43.*sole*(inside+outside+.8*bar)),1,255)
          if(chart)cupBailu(p,k,d,4*i)
          for(let c=0;c<3;c++)air.array[k+c]+=(d[4*i+c]-128)*.025
       }
       released.computeVertexNormals()
       const v=released.attributes.normal.array,normals=g.attributes.normal.array
       for(let i=0;i<n;i++){
          if(d[4*i+3]!==3&&!(releasedPad&&d[4*i+3]===0))continue
          for(let c=0;c<3;c++){
             const a=3*i+c
             const resting=normals[a]+(releasedPad?(recoil[4*i+c]-128)/127:0)
             slope.array[a]=clamp(Math.round(128+300*(v[a]-resting)),1,255)
          }
       }
    }
    pose.needsUpdate=slope.needsUpdate=true
 }
 function change(input){
    const settings=normalize(input)
    const {width,arch,crown,round,ankle,calf,lengths}=settings
    const {heelWidth,waist,ballFull,bigToe,toeGap,taper}=settings
    const compact=settings.cast==='bailu'
    const daylight=settings.cast==='daylight'||compact
    const portrait=settings.cast==='sole2'||daylight
    // The compact sculpt has its own smooth length field across the webs.
    // Start it from the calibrated lengths, even when moving a length slider.
    const basis=compact?{...settings,lengths:lasts[12].lengths}:settings
    const scaffold=compact?calibrated(basis):daylight?windowForm(basis,daylightBind,masks,side):null
    const daylightMap=compact?bailuForm(scaffold,masks,side,settings.lengths,settings):scaffold
    const chart=daylightMap?.chart
    const toeBase=base.joints,extend=lengths
    const bump=x=>exp(-x*x)
    function F(x,y,z,idx,digit=-1){
       if(daylightMap){
          daylightMap(target,x,y,z,idx,digit)
          return target
       }
       const midZ=z-.22*x
       const leaf=1.-smooth(51,122,y)
       const head=smooth(-42,41,z)
       let wx=width*.01*leaf*(.51+.49*head)
       const leg=smooth(48,102,y)*(ankle*.01*(1-smooth(127,247,y))+calf*.01*smooth(126,257,y))
       let X=x+(x-4.1)*wx+(x-9.15)*leg,Z=z+(z+70.4)*leg*.78
       let Y=y+arch*bump((z+11.)/34)*(1-smooth(1,41,y))*(.14+.86*smooth(-18,28,x))
       Y+=crown*bump((z-5)/44)*smooth(3,32,y)*(1.-smooth(54,87,y))
       if(y<79){
         // The medial and lateral borders have different curvatures.
         // Constricting the waist must not also shrink the heel cushion.
         const h=1.-smooth(18,79,y),inner=smooth(-21,31,x)
         X+=(x-6.55)*.01*heelWidth*bump((z+89.)/32.)*h
         X-=(x+3.1)*.01*waist*bump((z+13.-.12*x)/33.)*(.51+.78*inner)*h
         const soft=bump((midZ-52.)/23.5)*h
         X+=(x-1.)*ballFull*.0071*soft
         Y+=ballFull*.134*soft*smooth(.68,14.,y)*(1.-smooth(21.,44.,y))
         if(portrait){
            // Follow the inside arc from the round heel via the waist
            // to the first head. The outer border follows a longer curve.
            X+=h*(1.94*bump((z+92)/22)-7.31*bump((z+26)/27)-
                  4.31*bump((z-11)/24)*(1.-inner)-
                  .106*(x-4.5)*bump((z+59)/20)+.08*(x-4.)*bump((z-18)/26))
            Z-=4.7*h*(1.-smooth(-106,-42,z))
            // Give the two lobes a load-bearing volume in profile.
            const arc=midZ+.006*x*x
            Y-=(1.-smooth(1,14,y))*(1.08*bump((x-23)/14)*bump((arc-59)/16)+
                   .86*bump((x+14)/19)*bump((arc-56)/18))
         }
       }
       if(z>18&&y<65){
         if(portrait){
            // Stagger the web line. Web IV/V is normally tucked behind
            // the fourth pad even as the first two toes spread apart.
            const low=1-smooth(9,24,y)
            Z+=low*(1.12*bump((X+3.25)/5.35)*bump((Z-90.)/11)+
                1.95*bump((X+16.1)/5.63)*bump((Z-83)/9.7)+
                4.26*bump((X+29)/5.6)*bump((Z-72)/10.1))
            X+=low*(2.5*bump((X-18.1)/5.6)*bump((Z-97)/11.4)-
                 1.18*bump((X+23.)/5.64)*bump((Z-83)/9.)-
                 .25*bump((X-3.2)/6.1)*bump((Z-96)/9.5))
            const outer=bump((X+32.)/8.7)*bump((Z-77.)/12.)
            X+=low*1.65*outer
            Y-=low*1.56*outer
         }
         // Carry a shallow web forward between the first two rays and
         // let the extra gap develop at the distal tips, not as a slot.
         Z+=.31*toeGap*bump((x-11.84)/4.9)*bump((z-88.)/7.6)*(1-smooth(13.,26.,y))
         for(let j=0;j<5;j++){
           const w=digit<0?masks[j][idx]:digit===j?1:0
           if(!w)continue
           const knot=toeBase[3+j*2],ip=toeBase[4+j*2],cap=base.nails[j].center
           const q=w*smooth(knot.z-7,cap.z-[9,6,5.5,4.4,4.1][j],z)
           const center=mix(knot.x,cap.x,smooth(knot.z-3,cap.z,z))
           if(portrait){
              // Distribute the pad along its length. Leave space at the
              // web and let the outer pulp, not just the tip, be round.
              const belly=bump((z-cap.z+5.7)/10.7)
              const neck=bump((z-ip.z-3.)/8.3)
              X+=q*(belly*[.012,.024,.023,.077,.198][j]+neck*[.064,.04,.019,.07,.037][j])*(x-center)
              X+=q*neck*[1.29,.98,.27,-.67,.31][j]
              Y+=q*belly*(y-.8)*[.042,.065,.055,.095,.13][j]
              Z+=q*belly*[.14,.158,.16,.147,.13][j]*(y-6.4)
              if(j===4)Y+=q*(.67*bump((z-cap.z+7)/8.3)+.179*(z-cap.z))
           }
           X+=q*(x-center)*round*.0054
           Y+=q*round*.0093*y
           // Transfer length along the shaft. At a shared web use a
           // longer transition so differing toe lengths cannot pull a spike.
           const advance=w*smooth(knot.z+2,cap.z-[9.,6.,5.5,4.4,4.1][j],z)
           Z+=advance*extend[j]
           // A broad hallux grows mostly medially, away from the second
           // digit. Spread via the web, independent of the live fan pose.
           const fan=[.69,-.31,-.27,-.21,-.14][j]
           const u=w*smooth(knot.z+4,cap.z+3,z)
           X+=u*toeGap*fan
           // The pads grow outwards from their shared forefoot.
           // Keep the widest presets from pushing two shafts together.
           const clearance=clamp(.22+.105*round+.142*max(-taper,0),0,1.62)
           X+=u*clearance*[0,.71,-.11,-.92,-1.41][j]
           if(!j){
              X+=q*(x-center+8.85)*.0094*bigToe
              // Extra room for the first pad on a square, full last.
              X+=u*(1.-smooth(.2,2.35,toeGap))*smooth(1.,6.,round)*1.57
              X-=.09*bigToe*q*smooth(cap.z-5,cap.z+10,z)
              Y+=q*(y-1.5)*.0041*bigToe
           }else{
              const fall=j*j/16
              X-=q*(x-center)*.011*taper*fall
              Y-=q*(y-1.4)*.0082*taper*fall
           }
         }
       }
       target[0]=X;target[1]=Y;target[2]=Z
       if(portrait&&z>25&&y<52){
          for(let j=0;j<5;j++){
             const w=digit<0?masks[j][idx]:Number(digit===j)
             if(w)relax(target,j,X,Y,Z,w)
          }
          sulcus(target)
       }
       return target
    }
    const hang=portrait?new Float32Array(n):null
    function write(dst,source,id){
       const a=dst.attributes.position,p=source.attributes.position.array
       for(let i=0,k=0;k<p.length;k+=3,i++){
         const t=F(p[k],p[k+1],p[k+2],i,id)
         a.array[k]=t[0];a.array[k+1]=t[1];a.array[k+2]=t[2]
         if(portrait&&id===-1&&t[2]>12&&t[1]<.16){
            // Separate the gravity-free envelope from the standing plane.
            // Keep the free geometry, including the lower padding, intact.
            hang[i]=.16-t[1]
            a.array[k+1]=.16
         }
       }
       if(daylight&&id===-1)settleWeb(a.array,p,dst.index.array)
       if(compact&&id===-1){
          roundBailu(a.array,p,dst.index.array,masks,settings.lengths,side)
          profileBailu(a.array,masks,settings.lengths,side)
       }
       a.needsUpdate=true
       // plateBeds reads the nail normals and recomputes the skin normals.
       if(!compact||id!==-1)dst.computeVertexNormals()
    }
    write(g,base.g,-1)
    for(let j=0;j<nails.length;j++)write(nails[j].g,base.nails[j].g,j)
    if(compact)plateBeds(last,masks)
    const source=base.g.attributes.recoil.array,dest=g.attributes.recoil
    dest.array.set(source)
    if(ballFull||bigToe||taper){
      for(let j=0;j<n;j++){
        const k=4*j
        if(!source[k+3])continue
        const x=src[3*j],z=src[3*j+2]
        const amount=1.+.019*ballFull*bump((z-.24*x-52)/19)+.013*bigToe*masks[0][j]-
                     .016*taper*(masks[4][j]+.54*masks[3][j])
        const scaled=dest.array instanceof Float32Array?amount:Math.min(amount,255/source[k+3])
        dest.array[k+3]=source[k+3]*scaled
        for(let a=0;a<3;a++)dest.array[k+a]=Math.round(clamp(128+(source[k+a]-128)*scaled,0,255))
      }
    }
    if(portrait&&dest.array instanceof Float32Array){
       // The fan between IV and V leads into a diagonal groove on the
       // outer ball. Release both sides of the groove in free air only.
       const p=chart||g.attributes.position.array
       for(let j=0;j<n;j++){
          const X=p[3*j],Y=chart?g.attributes.position.array[3*j+1]:p[3*j+1],Z=p[3*j+2]
          // All release fields vanish above the plantar band.
          if(daylight&&Y>=22&&!dest.array[4*j+3]&&!hang[j])continue
          const groove=X+29.6-.21*(Z-71)
          const delta=daylight?0:(1-smooth(4,15,Y))*bump((Z-71)/12.8)*(
             .58*bump((X+36)/6.3)-.61*bump(groove/3.18)+.42*bump((X+23)/5.8))
          if(daylight){
             const edge=smooth(57,94,Z-.16*X+.006*X*X)
             // Round the plantar pads when the floor no longer supports
             // them. The heel and lateral groove regain a changing radius.
             const flat=1-smooth(2.,11.,Y)
             const outer=bump((X+33.4-.176*(Z-75))/5.74)
             const pulse=bump((Z-81.8)/8.7)*outer
             const crease=outer*bump((Z-69.7+.19*(X+34.))/3.69)
             const oblique=Z-.235*X+.0069*X*X
             const pulp=bump((oblique-57)/12.6)*(.71*bump((X+17)/19)+.78*bump((X-22)/15))
             const bar=bump((oblique-83.)/3.79)*bump((X+1.)/25.)
             const relief=flat*(1.18*pulse-.61*crease+.91*pulp-.79*bar)
             dest.array[4*j+3]=max(0,dest.array[4*j+3]*(.94-.23*edge-.096*outer*edge)+40*(hang[j]+relief))
             // The loaded tip has a flat ground contact. Reconstruct the
             // underside of the first pad around the distal phalanx in
             // free air so the end doesn't retain a flat, squared ledge.
             if(masks[0][j]>.64&&Y<7.7&&Z>99.){
                const dz=Z-122.45-(basis.lengths[0]-daylightBind.lengths[0])-(side===1?-.19:.19)
                const ex=(X-24.96-.68*(toeGap-daylightBind.toeGap)+.116*dz)/(14.02+.082*(bigToe-daylightBind.bigToe))
                const ey=dz/12.93
                const radius=ex*ex+ey*ey
                const under=5.72-9.36*Math.sqrt(max(.015,1.-radius))
                const f=.92*smooth(.64,.98,masks[0][j])*smooth(-.81,.08,ey)*
                     (1.-smooth(2.4,7.7,Y))*(1.-smooth(.58,.96,radius))
                dest.array[4*j+3]=mix(dest.array[4*j+3],40*max(0,Y-under),f)
             }
             let rebound=plantarRebound(X,Y,Z,dest.array[4*j+3])
             if(compact)rebound=releaseBailu(g.attributes.position.array,3*j,rebound,masks,settings.lengths,side)
             dest.array[4*j+3]=rebound
          }else if(hang[j]||Math.abs(delta)>.0001)dest.array[4*j+3]=max(0,dest.array[4*j+3]+40*(delta+hang[j]))
       }
    }
    if(dest.array instanceof Float32Array)freeSlope()
    cupping(portrait,daylight,chart)
    dest.needsUpdate=true
    for(let j=0;j<nails.length;j++){
       const n=nails[j]
       n.center.fromBufferAttribute(n.g.attributes.position,0)
    }
    for(let j=0;j<joints.length;j++){
       const v=toeBase[j]
       joints[j].fromArray(F(v.x,v.y,v.z,0,j<3?9:(j-3)>>1))
    }
    if(last.chain||daylight){
       // Reset from the shared data *in place*. Contact tests and garments
       // retain references to this foot's independent buffers.
       B.set(base.g.attributes.ids.array);W.set(base.g.attributes.ratio.array)
       g.attributes.ids.needsUpdate=g.attributes.ratio.needsUpdate=true
       last.chain=null
       if(daylight)bindDigits(last,daylightMap,windowForm(daylightBind,daylightBind,masks,0))
       if(compact)alignBailu(last)
       jointGradient(g,daylight)
    }
    last.sides=compact?bindContact(last,released):null
    last.pressure.set(0,0)
    last.version++
    last.shape=structuredClone(settings)
 }
 return Object.assign(last,{change})
}
export function shapesUI(feet,{range,mark,on,state,wake}){
 let list=feet.map(f=>f.last.shape),chosen=[0,0],need=new Set(),applyId=0
 const rows=[],names=['拇趾','二趾','三趾','四趾','小趾']
 const side=()=>state()
 const keys=['width','arch','crown','round','ankle','calf',...contours.map(c=>c[0])]
 const chosenFeet=()=>side()===2?[0,1]:[side()]
 const get=(v,k)=>typeof k==='number'?v.lengths[k]:v[k]
 const equivalent=(a,b)=>a.cast===b.cast&&keys.concat([0,1,2,3,4]).every(key=>get(a,key)===get(b,key))
 function refresh(){
    const sel=chosenFeet(),pair=sel.length>1
    const q=sel[0],p=pair?sel[1]:q
    mark('last',chosen[p]===chosen[q]?chosen[q]:-1)
    const caption=i=>lasts[chosen[i]]?.name||'自定'
    document.querySelector('#last-description').textContent=chosen[p]===chosen[q]?
      descriptions[chosen[q]]||'自定脚型 · 可继续调整':'左脚 '+caption(1)+'　右脚 '+caption(0)
    for(const [key,set] of rows){
        const l=get(list[q],key),r=get(list[p],key)
        set(Math.round((l+r)*.5),l===r?null:'不同')
    }
 }
 function apply(){
    for(const i of need)feet[i].last.change(list[i])
    need.clear();applyId=0;wake(1.11)
 }
 function changed(i){
    need.add(i);if(!applyId)applyId=requestAnimationFrame(apply)
 }
 function update(key,v){
    for(const i of chosenFeet()){
       const s=list[i]
       if(typeof key==='number')s.lengths[key]=v;else s[key]=v
       chosen[i]=lasts.findIndex(p=>equivalent(p,s))
       changed(i)
    }
    refresh()
 }
 for(const [label,key,max] of [['前掌宽度','width',9],['足弓高度','arch',6],['脚背厚度','crown',5],['趾腹饱满','round',9],['脚踝围度','ankle',8],['小腿围度','calf',10]]){
    rows.push([key,range('#anatomy',label,'sk-'+key,-max,max,v=>update(key,v))])
 }
 for(let k=0;k<5;k++)rows.push([k,range('#lengths',names[k],'sk-digit-'+k,-8,8,v=>update(k,v))])
 for(const [id,label,lo,hi] of contours)rows.push([id,range('#plantar',label,'sk-'+id,lo,hi,v=>update(id,v))])
 function pane(v){
   mark('shapePage',v)
   for(const [j,key] of ['anatomy','lengths','plantar'].entries())document.querySelector('#'+key).hidden=+v!==j
   document.querySelector('#shape-note').textContent=['可分左右脚调整，造型实时生效','每个趾节和甲面随长度一起调整','趾间距改变静态脚型，张合动作仍可独立控制'][+v]
 }
 function pick(n,ids=chosenFeet()){
    for(const j of ids){
       chosen[j]=+n;if(!equivalent(lasts[+n],list[j])){list[j]=structuredClone(lasts[+n]);changed(j)}
    }
    refresh()
 }
 on('last',pickId=>pick(+pickId))
 on('shapePage',pane);pane(0)
 document.querySelector('#shape-default').onclick=()=>pick(0)
 refresh()
 return {refresh,pick,reset(){pick(0,[0,1]);pane(0)},data:()=>structuredClone(list),
    load(data){
       data.map(normalize).forEach((item,i)=>{
         if(!equivalent(item,list[i])){
            list[i]=structuredClone(item);chosen[i]=lasts.findIndex(p=>equivalent(p,item))
            need.add(i)
         }
       })
       if(need.size)apply()
       refresh()
    }}
}
