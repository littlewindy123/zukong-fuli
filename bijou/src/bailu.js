// Bailu: another adult last, expressed in millimetres, on the shared rig.
// Model the unloaded pad, metatarsal heads and nail seats in one coordinate
// system. The skin and the nail must agree before any joint motion is applied.
import {smooth,mix,exp} from './math.js'
import {refineDigits,pulpVolume} from './bailu-digits.js'

export const bailu={
 name:'白露',cast:'bailu',width:-8,arch:2,crown:1,round:3,ankle:-7,calf:-6,
 lengths:[0,0,0,0,0],heelWidth:-8,waist:3,ballFull:7,bigToe:5,toeGap:2,taper:.5
}
const g=(x,r)=>exp(-x*x/(r*r))
// Head, flexion line, pad centre, transverse centre at the head and pad,
// half-width, longitudinal take-up, tuft offset, roll and dorsal relief.
// The lengths are measured along the oblique individual rays.
const rays=[
 [74,103,124,31.3,25.1,12.1,5.05,.65,-.042,.74],
 [76,101,121, 9.9, 3.7, 7.8,10.55,.92,-.078,1.16],
 [71, 94,112,-6.1,-10.9,6.8,9.7,.16,-.036,1.08],
 [64, 86,102,-19.6,-22.6,6.1,8.02,-.76,.057,.97],
 [56, 75, 87,-34.5,-32.4,6.3,6.21,-1.35,.116,.72]
]
// Each valley is offset both longitudinally and in depth. Their dorsal
// shoulders advance farther than the unsupported skin on the sole.
const webs=[[15.2,92.,6.8,1.65],[-.7,89.,5.6,2.27],[-13.7,82.4,5.3,2.1],[-26.2,73.6,5.1,2.43]]

// The broad bridge and its thinner medial shoulder have different
// curvatures. Keep the extensor lines in the base sculpt. A second set
// of tendon ridges here makes the dorsum corrugated in grazing light.
function instep(p){
 const [x,y,z]=p
 if(y<=11||y>=159||z>=83)return
 const top=smooth(11,28,y)*(1-smooth(63,101,y))*(1-smooth(65,83,z))
 const ridge=g(z-28,29)
 const bridge=g(x-16-.12*z,19)
 // Spread the medial crown toward the neighbouring tendon. Bring the
 // second and third ray valleys slightly up instead of cutting five slots.
 p[1]+=top*(
    -1.31*bridge*g(z-32,30)
    +.29*g(x-.8-.047*z,4.6)*ridge
    +.27*g(x-13.1-.045*z,5.55)*ridge
    -.51*g(x-16.6-.11*z,6.6)*g(z-7.,14.)
    +.17*g(x+10+.062*z,4.75)*g(z-29,20)
    +.35*g(x+21,12.2)*g(z-24,24))
 const inward=smooth(20,30,x),outward=1-smooth(-20,-10,x)
 const bone=g(y-41+.11*(z+22),10.4)*g(z+22,12.4)
 const lower=g(y-51,9.6)*g(z+40,10)
 // Navicular shelf, anterior hollow and the narrower part of the ankle.
 p[0]+=smooth(11,25,y)*inward*(1.18*bone-.61*lower-.31*g(y-89,16)*g(z+74,9))
 p[0]+=outward*(-.55*g(y-66+.18*(z+69),9.8)*g(z+69,10.8)
         +.73*g(y-53,10.4)*g(z+49,12)+.62*g(y-68,14)*g(z+84,9))
 // The tibialis anterior picks up the medial bridge and converges toward
 // the shin. Unlike the dorsal toe tendons its normal is mostly +Z.
 const throat=smooth(43,68,y)*(1-smooth(119,159,y))*smooth(-56,-31,z)
 const path=18.3-.113*(y-56)
 p[2]+=throat*(.79*g(x-path,6.4)-.27*g(x-path+8.1,5.9))
 p[1]+=top*.31*g(x-15.5+.106*z,11.)*g(z+9.,17.)
 // Shape the concave front of the ankle. The heel side stays fuller.
 const slope=g(z+40,21)*g(y-78,26)
 p[2]-=1.65*slope
 p[0]-=.045*(x-6)*g(y-96,26)*smooth(-88,-42,z)
 p[1]-=.44*top*g(x+5,23)*g(z-29,28)
}

// Contact is an area under the calcaneus. The medial arch remains
// suspended. Round the outside into the supporting lateral column.
function heelContact(p){
 const [x,y,z]=p
 if(z>=20||y>=15)return
 const heel=g(z+86-.11*x,26)*g(x-5.8+.04*(z+86),22)
 const lateral=g(x+16-.12*(z+20),12.5)*g(z+19,38)
 p[1]-=.79*y*(1-smooth(.4,3,y))*heel+
       1.1*lateral*(1-smooth(3,15,y))*(1-smooth(1,20,z))
}

const ballAt=u=>smooth(6,34,u)*(1-smooth(61,81,u))
// Work in the finished foot, not in the longer reference chart.
// Restore volume across the heads as the sole leaves the floor. Scale
// by region, avoiding a dent at the peak of a strongly compressed pad.
export function releaseBailu(p,k,packed,masks,lengths,side){
 const x=p[k],y=p[k+1],z=p[k+2],u=z-.213*x+.0043*x*x
 const ball=ballAt(u),toe=smooth(66,89,u)
 const reduce=.324*ball+.212*g(z+85,41)+.117*toe
 const middle=2.16*ball*g(x-9.7-.125*(z-55),12.8)*g(u-52,16.5)*(1-smooth(3,15,y))
 const arch=.94*g(u-62,16.4)*g(x-2.,32)*(1-smooth(3.5,14,y))
 // The outside metatarsal cushion overlaps the fifth ray in plan.
 // Stop it on the plantar side before the nail attachment starts.
 const plantar=1-smooth(59,76,u)*smooth(1.8,4.85,y)
 // Fan the second metatarsal pad towards the adjacent rays, then
 // ease its change in slope at the proximal interphalangeal joint.
 const shaft=x-7.35+.127*(z-85.)
 const fan=1.46*g(x-5.,19.3)*g(z-71.-.185*x,12.3)
 const bridge=1.22*g(shaft-.53,4.75)*g(z-87.7-.19*shaft,5.5)
 const throat=1.32*g(shaft-.78,3.77)*g(z-80.75-.24*shaft,8.15)
 // Carry the underside of the shorter rays up from the ball,
 // keeping the intervening webs behind both pads.
 const mantle=g(x+12.,14.3)*g(z-77.6-.52*x,11.8)
 const cushion=(fan+bridge+throat+1.14*mantle)*(1-smooth(3.7,13.,y))
 const free=Math.max(0,.025*packed*(1-reduce)+(middle+arch)*plantar+cushion+pulpVolume(p,k,masks,lengths,side)+rootMantle(p,k))
 // Max derivative of the release smoothstep is 1.5 / 13.22. Keep the
 // vertical response monotonic even with extreme pad fullness sliders.
 return 40*(free>7?7+1.3*Math.tanh((free-7)/1.3):free)
}
// Local plantar folds in the *finished* last. The common bearing pad
// rolls around the proximal phalanges, forming a short, oblique crease
// rather than a transverse cut between the toes and the forefoot.
// x, z, ray slope, half width, fold pitch, depth, distal roll, width
const plantarRoots=[
 [27.3, 77.35,-.095,11.4,-.092,-.54,.015,3.9],
 [ 8.2, 77.8, -.127, 7.6, .13, .84,.53,3.2],
 [-6.5, 72.65,-.135, 6.7, .222,.66,.44,3.28],
 [-19.1,65.8, -.11,  6.1, .32, .29,.28,3.12],
 [-31.8,55.7, .038,  5.6, .36,-.83,.02,3.2]
]
// Web positions are taken on the lower surface, several millimetres
// behind the dorsal notches. Both walls share one displacement.
// x, z, width, slope, response, plantar recess in mm
const footWebs=[[16.25,80.5,4.9,-.04,1.08,4.53],[.5,80.6,4.2,.21,1.,3.54],
                [-11.8,72.2,4.,.27,.83,2.1],[-24.5,64.2,3.65,.49,.69,2.1]]
function rootMantle(p,k,pose,o){
 const x=p[k],y=p[k+1],z=p[k+2]
 if(z<34||z>=98||y>=14)return 0
 const floor=1-smooth(2.6,12.4,y)
 if(!floor)return 0
 let lift=0,dx=0,dy=0,dz=0
 for(let j=0;j<5;j++){
   const [cx,cz,axis,width,pitch,depth,roll,r]=plantarRoots[j]
   const lateral=x-cx-axis*(z-cz),u=lateral/width
   if(Math.abs(u)>=1.88)continue
   const a=z-cz-pitch*lateral+1.26*u*u
   if(a<=-20||a>=15)continue
   const f=floor*smooth(-20,-14,a)*(1-smooth(10,15,a))*(1-smooth(1.32,1.88,Math.abs(u)))
   const saddle=g(u,.93),lip=g(a+5.4,5.8),tuft=g(a-5.3,4.8)
   if(!pose){
     // The unloaded lip spans the web; the pad above it stays local.
     lift+=f*(1.69*g(u,1.04)*lip+.68*tuft*saddle-.22*g(a,3.55)*saddle)
     continue
   }
   const fold=g(a,r)
   const mantle=f*saddle
   // Less excess at I and V. The middle roots roll towards the shared
   // pad. Positive displacement sinks a shallow trough in the underside.
   dy+=mantle*(depth*fold-roll*tuft-.4*roll*lip)
   dz+=mantle*roll*(.67*lip-.93*tuft-.18*fold)
   dx+=mantle*roll*.29*u*(lip+.54*tuft)
 }
 // Draw the flexible web towards the metatarsal head as the proximal
 // segment closes. Let the thicker tissue on either side oppose it.
 for(const [cx,cz,r,pitch,amount] of footWebs){
   const u=(x-cx)/r,v=z-cz-pitch*(x-cx)
   if(Math.abs(u)>2.55||Math.abs(v)>17)continue
   const f=floor*amount*g(u,1.)*g(v+2.1,5.7)
   if(pose){
      dz-=.70*f
      dy+=.47*f*(1.-1.62*u*u)
      dx-=.20*f*u
   }else lift+=f*(1.02-1.88*g(u,.67))
 }
 if(pose){
    pose[o]=Math.max(1,Math.min(255,Math.round(pose[o]+dx*40)))
    pose[o+1]=Math.max(1,Math.min(255,Math.round(pose[o+1]+dy*40)))
    pose[o+2]=Math.max(1,Math.min(255,Math.round(pose[o+2]+dz*40)))
 }
 return lift
}
export function cupBailu(p,k,pose,o){
 const x=p[k],u=p[k+2]-.213*x+.0043*x*x
 const amp=(pose[o+1]-128)*.025
 pose[o+1]=Math.round(128+40*amp*(1-.42*ballAt(u)*smooth(-.7,1.4,-amp)))
 rootMantle(p,k,pose,o)
}

export function bailuForm(scaffold,masks,side,lengths,settings=bailu){
 // Evaluate the digit fields in the calibrated transverse frame. Expanding
 // the forefoot before the cuticle and shaft corrections moves V across
 // its own nail bed. Apply the width change to the whole toe afterwards.
 const widen=.01*(settings.width-bailu.width)
 const narrow=Math.max(0,bailu.toeGap-settings.toeGap)
 // Retain the undeformed reference positions for pressure and crease fields.
 // The support samples, mesh, pivots and nail geometry use the new coordinates.
 const chart=new Float32Array(masks[0].length*3)
 const hand=side===1?1:-1
 function sculpt(p,x,y,z,id,which){
    scaffold(p,x,y,z,id,which)
    const spreadX=widen*(x-3)*smooth(39,69,z)*(1-smooth(22,42,y))
    p[0]-=spreadX
    const X=p[0],Y=p[1],Z=p[2]
    if(which<0){chart[id*3]=X;chart[id*3+1]=Y;chart[id*3+2]=Z}
    if(Y>=218)return
    const foot=1-smooth(42,101,Y)
    const arch=g(Z+16-.12*X,31),heel=g(Z+87,28)
    const inSide=smooth(-23,26,X)
    const u=Z-.215*X+.0051*X*X
    const ball=g(u-58,23),top=smooth(2,27,Y)*(1-smooth(49,87,Y))
    const low=1-smooth(3,17,Y)
    // Shorten around the ankle centre. Preserve the support plane while
    // redistributing width from the waist into the oblique line of heads.
    let a=X-foot*((X-3.8)*(.055+.024*heel+.024*arch-.024*ball)
                     +.89*arch-.53*heel-.62*inSide*g(Z-54,21))
    let c=Z-.064*(Z+69.3)*foot
    let b=Y+top*(-1.8*g(Z-3,40)+1.22*ball-.63*arch)
    const ankle=g(Y-93,41)*(1-smooth(151,218,Y))
    const malleolus=g(Y-74+7*(1-inSide),14)*g(Z+66,16)
    a-=(X-6.3)*(.039*ankle-.024*malleolus)
    c+=ankle*(1.01*g(Z+95,13)-1.23*g(Z+39,14))
    // Shape the heel cup, Achilles and medial arch as continuous sections.
    a+=(1-smooth(35,78,Y))*(.91*heel*g(Y-19,13)*Math.tanh((X-5.7)/13)
          -.98*inSide*g(Z+28,25)+.67*(1-inSide)*g(Z-7,21))
    b+=smooth(1.3,9,Y)*(1-smooth(24,54,Y))*arch*(1.22*inSide-.42)
    if(Z>6&&Y<61){
       const onset=smooth(6,36,Z)*(1-smooth(37,61,Y))
       const heads=1.09*g(X-26,13)*g(u-58,16)+.92*g(X+9,21)*g(u-59,17)
       const mantle=onset*smooth(7,20,Y)
       b+=mantle*(heads+.65*g(X+31,9)*g(u-63,15)-.85*g(u-81,8))
       b-=onset*low*(1.1*heads-.51*g(X-11,7)*g(u-61,18))
       for(const [wx,wz,r,lift] of webs){
         const rib=onset*g(X-wx+.066*(Z-wz),r)*g(Z-wz,12.8)
         c+=rib*lift*(.73+.27*smooth(4,17,Y))
         b+=rib*(.63*low+.69*smooth(7.,17.,Y))
         c-=rib*1.32*low
       }
       // The valley is a single surface even where the blend weights
       // switch sharply between bones. Interpolate the length change in
       // physical space so neighbouring vertices have the same derivative.
       let amount=0,weight=0
       for(let j=0;j<5;j++){
          const ray=rays[j],axis=mix(ray[3],ray[4],smooth(ray[0],ray[2],Z))
          const influence=g(X-axis,j===0?9.45:j===1?7.65:6.48)
          amount+=(ray[6]-lengths[j])*influence
          weight+=influence
       }
       c-=onset*smooth(57,122,u)*amount/weight
       for(let j=0;j<5;j++){
          const w=onset*(which<0?masks[j][id]:+(which===j))
          if(w<.00001)continue
          const [root,joint,tip,sx,tx,rx,,slide,bank,relief]=rays[j]
          const t=smooth(root-5,tip-5,Z)
          const pad=g(Z-tip+1.2,j?8.4:12.9)
          const d=X-mix(sx,tx,smooth(root+2,tip+3,Z))
          const at=Z-joint-.117*d+.006*d*d
          const pip=g(at,j?5.5:8.1),neck=g(at-6.2,4.85)
          const high=smooth(j?3:5,j?11.7:16.8,Y)
          const flank=Math.tanh(d/(rx*.69))
          // The visible tip leans into the preceding ray. The joint and
          // distal pad have different axes, heights and section radii.
          a+=w*(t*(slide+hand*[.16,.12,-.05,.1,-.09][j])+
              flank*(.13*pip-.052*neck+.17*pad)+
              high*(Y-(j?8:12))*bank*pad*.44)
          b+=w*(high*((.57*relief*pip-.31*neck+.57*pad)*g(d,rx*1.14)
                -.36*g(at+2.29-.079*d,1.33)*g(d,rx*.8))
              +pad*bank*d*high+low*(.29*pip-.23*g(at+6.,5.4)))
          // Compress the shaft behind the plate, leaving a rounded free
          // edge. The same transformation is evaluated on the nail itself.
          c+=w*(.55*pad*g(Y-(j?4.7:6.4),j?3.9:5.3)
              -.53*pad*high-.32*pad*(d*d/(rx*rx)))
       }
    }
    p[0]=a;p[1]=b;p[2]=c
    instep(p)
    heelContact(p)
    refineDigits(p,side,lengths,masks,id,which)
    // Let the plantar half of II narrow into the web. The dorsal
    // surface and distal nail bed retain their original contour.
    if(p[2]>66&&p[2]<101&&p[1]<18){
       const along=p[2]-83.4,dx=p[0]-7.85+.127*along
       const q=g(along-.19*dx,10.6)*smooth(66,75,p[2])*(1-smooth(94,101,p[2]))
       const sidewall=q*(1-smooth(6.4,9.45,Math.abs(dx)))*(1-smooth(6.6,14.35,p[1]))
       p[0]-=2.54*sidewall*(Math.tanh(dx*.172)-.18)
    }
    // The low end of a web recedes into the ball before the upper
    // notch. Move both walls in one field to keep the valley continuous.
    if(p[2]>36&&p[2]<100&&p[1]<21){
       const floor=1.-smooth(6.,21.,p[1])
       let recess=0
       for(const [cx,cz,width,pitch,amount,depth] of footWebs){
          const dx=p[0]-cx,dz=p[2]-cz-dx*pitch
          recess+=amount*depth*g(dx,1.19*width)*g(dz,11.8)
       }
       p[2]-=recess*floor*smooth(36.,49.,p[2])*(1.-smooth(94.,100.,p[2]))
    }
    p[0]+=spreadX
    if(narrow&&which<0&&z>70&&z<124&&y<24){
       // Keep the proximal shoulders clear as the tips converge.
       const face=masks[0][id]-masks[1][id]
       p[0]+=.36*narrow*face*g(x-14.4,5.24)*g(z-95.1,9.76)*smooth(2.,7.,y)*(1-smooth(17,24,y))
    }
 }
 sculpt.chart=chart
 return sculpt
}
