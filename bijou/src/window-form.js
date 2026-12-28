// A second bind-space sculpt of the adult mesh. Read the unedited mesh once,
// before any artistic length, spread, flexion, pressure or camera changes.
// Dimensions are in millimetres. The same map carries skin, hinges and nail
// plates. The two foot instances still have independent edit controls.
import {clamp,smooth,mix,exp,max,min} from './math.js'
import {plantarSection,plantarDigits} from './plantar.js'
const bell=(x,r)=>exp(-(x*x)/(r*r))
// C1 Hermite interpolation, using the slopes of neighbouring stations. Flat
// endpoint derivatives let the digit tip continue past the last section.
function rail(rows){
 const D=rows.map((row,k)=>{
   const a=rows[k-1],b=rows[k+1]
   return row.map((_,j)=>a&&b?(b[j]-a[j])/(b[0]-a[0]):0)
 })
 return (z,x)=>{
    let k=0
    while(k<rows.length-2&&z>rows[k+1][0])k++
    const p=rows[k],q=rows[k+1],h=q[0]-p[0],s=clamp((z-p[0])/h)
    const s2=s*s,b=s2*(3-2*s),d0=h*s*(1-s)*(1-s),d1=h*s2*(s-1)
    for(let j=1;j<p.length;j++)x[j]=mix(p[j],q[j],b)+d0*D[k][j]+d1*D[k+1][j]
 }
}
// z, native centre, sculpted centre, transverse scale, longitudinal travel,
// height of the dorsal mantle relative to the unedited scan.
// Broad hallux with a single plane change. The three central rays descend
// along independent, slightly converging lines. V returns toward IV.
const tracks=[
 rail([
   [69,31.7,31.2,.97,0,-.13],[80,29.9,29.9,.974,.3,-.24],
   [91,28.8,29.32,.994,1.58,-.06],[99,28.4,28.68,1.036,2.56,-.53],
   [104,27.8,28.29,1.063,3.86,.39],[108,27,27.86,1.065,5.29,1.84],
   [114,25.3,26.93,1.062,6.16,.94],[118,24.1,26.28,1.057,5.56,.62],
   [124,23.7,25.46,1.034,4.03,.36],[128,23.8,25.34,1.018,3.14,.11]]),
 rail([
   [69,7.9,7.9,.987,0,0],[82,6.5,7.02,.96,.46,-.14],
   [91,5.1,6.14,.959,2.73,-.42],[97,4.4,5.65,.97,4.57,-.73],
   [101,4.31,5.32,1.009,5.85,-.14],[105,4.14,5.0,1.048,7.01,1.03],
   [109,3.7,4.78,.983,7.82,1.3],[114,2.99,4.25,.941,8.05,1.08],
   [118,2.69,3.98,.96,7.81,.7],[123,2.74,3.94,.975,7.05,.15]]),
 rail([
   [66,-8.1,-8.1,.98,0,0],[78,-9.92,-8.96,1.018,.46,-.02],
   [87,-10.6,-9.12,1.013,1.72,-.2],[92,-11.24,-9.37,1.021,2.79,-.38],
   [97,-11.36,-9.85,1.064,4.14,.39],[101,-11.66,-10.14,1.078,5.28,1.01],
   [106,-12.43,-10.56,.996,6.25,1.38],[110,-12.62,-10.78,.966,6.53,1.12],
   [116,-12.25,-10.67,.974,5.96,.31]]),
 rail([
   [60,-21.9,-21.9,.952,0,0],[74,-22.72,-21.94,.971,.62,-.05],
   [81,-23.57,-22.77,.975,1.74,-.16],[86,-24.53,-23.34,1.012,2.87,.29],
   [91,-25.13,-23.82,1.087,3.86,.97],[95,-25.82,-23.94,1.032,4.57,1.35],
   [99,-25.89,-23.91,1.002,4.91,1.16],[105,-24.9,-23.42,.979,4.62,.5]]),
 rail([
   [52,-36.3,-35.71,.95,0,0],[65,-37.37,-36.58,.934,.51,0],
   [72,-36.89,-36.14,.937,1.39,.43],[77,-37.58,-36.68,1.01,2.37,1.01],
   [81,-38.08,-36.91,1.115,2.98,1.38],[85,-38.01,-36.88,1.135,3.35,1.24],
   [89,-36.98,-36.12,1.104,3.66,1.06],[93,-36.45,-35.49,1.071,3.28,.24]])
]
const sockets=[
 // centre of plate in the source mesh, half width, half length, side tilt,
 // transverse nail inset and vertical centre of the pad.
 [24.02,115.45,8.37,7.9,-.036,.163,8.4],
 [ 2.52,115.34,5.05,4.69,.035,.069,5.6],
 [-13.08,109.38,4.32,4.27,.048,.053,5.1],
 [-25.91, 99.09,3.81,3.55,.043,.09,4.6],
 [-37.39, 87.60,3.27,2.66,.082,.316,4.7]
]
// Coordinates of the orthogonal chart in the unedited plate. The outer
// side and proximal cuticle are carried by one continuous deformation,
// including skin just outside the rim. Only the last 0.3 mm is enamel.
const beds=[
 //  dx/du, dx/dv, dz/du, dz/dv
 [7.75,-1.75,1.37,7.46],[4.92,-.37,.39,4.59],[4.23,-.34,.22,4.22],
 [3.8,-.03,-.09,3.52],[3.19,.32,-.65,2.46]
]
// The loaded pad rolls from a flattened contact patch to a rounded rim
// under the nail. Blend through the actual section of each digit instead
// of cutting straight across its sides at the last few millimetres.
const pads=[
  // centre, transverse/longitudinal radii, height of widest section,
  // falloff in height, axis lean and tip eccentricity
  [25.91,119.06,13.54,14.32,7.9,14.53,-.129,.035],
  [ 4.02,122.21, 7.93, 7.78,4.8, 9.12,-.108,.016],
  [-10.52,113.42,7.18, 7.96,4.4, 8.31,-.138,.014],
  [-21.92,101.0, 6.47, 7.09,4.0, 7.48,-.067,.018],
  [-32.13,84.61, 6.32, 6.97,4.2, 7.60, .165,.036]]
const rolls=[.23,.19,.142,.097,.068]
const bases=[69.9,68.2,66.6,61.51,54.57]
const plane=[99.,96.7,90.5,83.56,77.3]
// Longitudinal profiles in the finished rest space. The distal pad is the
// leading surface in side view. Keep the hard plate, cuticle and both
// lateral walls together, even while changing the pitch of the nail bed.
// PIP x/z, section radii, nail origin x/y/z, half length, bed pitch/shear,
// bed lift, inset, return of the pulp and dorsal prominence.
const contours=[
 [28.8,104.1,12.4,8.1,24.23,14.9,127.3,6.81,.002, .004,-.06,.994,.51,.63],
 [ 7.2,103.7,7.25,5.3, 2.39,10.4,125.8,3.83,.002,-.038,-.52,.44,.55,.86],
 [-6.6, 95.3,6.64,5.2,-12.0,9.36,117.4,3.62,-.04,-.087,-.22,.54,.54,.76],
 [-19.5,86.9,6.37,4.9,-21.9,8.25,104.1,2.89,.111,-.173,-.32,.29,.36,.69],
 [-33.6,75.4,6.93,4.5,-32.2,7.91, 88.1,2.36,.261,-.056,.13,.48,.14,.34]]
// Section through the front of the uncompressed tip. Only the returning
// arc below the nail needs fairing. The free edge remains on top, and
// must never become a second, square leading edge above the pulp.
// x/y centre, front, x/y/z radii, transverse lean
const rollsAtTip=[
 [24.04,5.75,134.91,13.5,13.36,13.65,-.124],
 [2.84,4.76,130.64,8.61,8.74,8.9,-.13],
 [-11.62,4.15,121.78,7.46,8.2,8.04,-.147],
 [-21.41,3.63,108.38,6.67,7.31,7.21,-.066],
 [-32.09,3.38,91.61,6.81,7.26,7.05,.104]]
// A broad, subtle ridge rises from the instep and flattens into the five
// heads. The outside is lower all the way from the ankle to the little toe.
function extensor(x,y,z){
 if(y<10||z>91||z< -59)return 0
 const high=smooth(10,28,y)*(1-smooth(99,141,y))
 const path=15.4+.174*z
 const crest=1.29*bell(x-path,6.04)*bell(z-12,52)
 const run=bell(z-36,33)
 const tendons= .731*bell(x-5.-.016*z,4.1)+.655*bell(x+3.5+.086*z,3.8)+
     .548*bell(x+8.5+.218*z,3.78)+.372*bell(x+17.6+.249*z,4.25)
 const dip=bell(x-12.8-.109*z,4.02)*bell(z-37,39)
 const throat=.32*bell(z+24-.074*x,9.9)*bell(x-11,25)
 return high*(crest+run*tendons*.79-.48*dip-throat)
}
export function windowForm(s,original,masks,side){
 const d=k=>s[k]-original[k]
 const width=d('width')*.01,arch=d('arch'),crown=d('crown'),round=d('round')
 const ankle=d('ankle')*.01,calf=d('calf')*.01,heel=d('heelWidth')*.01,waist=d('waist')*.01
 const ball=d('ballFull'),big=d('bigToe'),gap=d('toeGap'),taper=d('taper')
 const handed=side===1?1:-1
 const extra=s.lengths.map((v,i)=>v-original.lengths[i]+handed*[-.19,.37,.26,.31,-.16][i])
 const row=new Float64Array(6)
 return (p,x,y,z,id,which)=>{
    const low=1-smooth(45,109,y)
    const shank=smooth(42,95,y)
    const lower=smooth(135,233,y)
    const a=.042+ankle,b=.033+calf
    const leg=shank*mix(a,b,lower)
    const medial=smooth(-24,26,x)
    const w=width*low*(.53+.47*smooth(-36,39,z))
    let X=x+(x-8.9)*leg
    let Y=y
    let Z=z+(z+69.)*leg*.53
    // A soft ankle, with the medial prominence above its lateral partner.
    const inner=bell(y-81,17)*bell(z+57.,19)
    const outer=bell(y-65,15.8)*bell(z+75.,19.)
    X+=1.01*inner*smooth(18,39,x)-1.45*outer*(1-smooth(-23,-5,x))
    X-=3.32*smooth(45,123,y)*(1-smooth(244,344,y))
    Z+=.9*bell(y-100,32)*bell(z+29,12)
    if(y<133){
       const axial=z-.18*x
       const middle=bell(axial+8,38),rear=bell(z+87,30)
       const head=bell(axial-53,23)
       const h=1-smooth(42,94,y)
       const plantar=1-smooth(3,18,y)
       const rise=smooth(2,34,y)*(1-smooth(58,103,y))
       X+=h*((x-4.6)*(-.061+heel)*rear-(x+2.8)*(.003+waist)*middle+
         (x-1.6)*(-.031+ball*.0065)*head+.8*bell(x-40,10)*bell(z-62,19)-
         1.12*bell(x+39,11)*bell(z-49,17)-
         .63*bell(x-32,14)*bell(z+16,28))
       Y+=(1.35+arch)*middle*(1-smooth(2,45,y))*(.19+.81*medial)
       Y+=rise*((-1.18+crown)*bell(z-10,34)+.126*ball*head)+extensor(x,y,z)
       // No round dimples beneath the heads. The transition is a gentle
       // oblique arc which falls away along the little-toe side.
       const web=z-.207*x+.0053*x*x
       const archBand=bell(web-84.6,4.72)*bell(x+2.,41.)
       Y+=plantar*(1.18*archBand-.24*smooth(6,38,z)+.32*bell(web-52,6.)*bell(x-8,18))
    }
    if(z>32&&y<46){
       const u0=x-14.6,u1=x+3.4,u2=x+17.5,u3=x+30.7
       // A shallow, staggered web runs farther forward between II and III.
       const reach=(1-smooth(13,27,y))*(4.45*bell(u0,7.4)*bell(z-90,16.3)+
         5.72*bell(u1,6.89)*bell(z-88,15.61)+3.81*bell(u2,6.09)*bell(z-82.,13.47)+
         2.11*bell(u3,6.24)*bell(z-74,11.93))
       Z+=reach+1.07*bell(u3-.074*(z-75),3.94)*bell(z-75.,7.3)*(1.-smooth(6.,12.,y))
       for(let j=0;j<5;j++){
          const m=which<0?masks[j][id]:+(which===j)
          if(!m)continue
          const [cx,cz,rx,rz,tilt,inset,cy]=sockets[j]
          tracks[j](z,row)
          const n=x-row[1],r=j?7.:12.9
          const t=j===4?smooth(59.5,88.,z):smooth(bases[j]+3,cz-rz,z)
          const u=smooth(cz-rz-11,cz-1,z)
          const dorsal=smooth(cy*.58,cy*1.93,y)
          const tuft=smooth(cz-rz-5,cz+rz*.1,z)
          const bend=tilt*u
          const xoff=x-cx
          const normX=xoff/rx,normZ=(z-cz)/rz
          const seat=bell(normX,1.35)*bell(normZ,1.56)*smooth(.86*cy,1.72*cy,y)
          // Taper the cuticle with the plate. Roll the distal soft tissue
          // only above the supporting pad so the toe remains in contact.
          const side=-(y-cy)*bend*smooth(0,cy,y)
          const lid=-xoff*inset*seat
          const taperX=n*(round*.0055+(j?-.0095*taper*(j*j/16):big*.0075))
          X+=m*(row[2]-row[1]+n*(row[3]-1)+side+lid+
             t*(taperX+gap*[.71,-.29,-.23,-.18,-.14][j]+(j?0:big*.059)))
          const weight=1-smooth(1.,cy*1.5,y)
          const arch=bell(z-plane[j],j?6.18:8.8)
          const root=bell(z-bases[j]-9.7,8.6)
          const turn=rolls[j]*bell(z-cz+rz+.69,.91)*bell(normX,1.12)
          Y+=m*(dorsal*(row[5]+turn)+weight*(.92*arch+.47*root) +
             bend*n*smooth(0,cy,y)+.0074*round*t*y+
             .029*tuft*(y-1.)*bell(n,r)+
             .48*arch*dorsal*bell(n,r*.81)-
             .104*bell(z-plane[j]-.11*n+.77*n*n/(r*r),.69)*dorsal*bell(n,r*.79))
          // Keep a small V at the first web. The bordering shafts stay
          // close in a standing pose, and part only as the ray turns.
          const drift=smooth(bases[j]-9,plane[j]-9,z)
          const flare=mix([.37,1.51,1.37,1.73,2.14][j],[-.71,.5,1.27,2.1,3.18][j],
             smooth(plane[j]-7,cz+2,z))
          const jaw=bell(z-cz-1.3,rx*1.61)
          const face=bell(z-plane[j]+4.2,j?7.1:11.6)
          X+=m*drift*(flare+n*(jaw*[-.005,.03,.028,.017,.014][j]-
               face*[.049,.001,.004,.003,.02][j]))
          const lip=smooth(cz-rz-8,cz-rz+.46,z)
          const topSkin=smooth(cy*.13,cy*1.6,y)
          const ease=smooth(cz+rz-.79,cz+rz+(j?3.31:5.44),z)
          const sweep=tuft*n*[.081,.061,.075,.02,-.075][j]
          const toeEnd=lip*(1-.65*ease)*topSkin*[2.89,1.44,1.36,1.32,.96][j]
          // Carry the nail and its side walls toward the pad along the
          // full width of the digit. A narrow UV-only displacement folds
          // the skin back on itself just below the free edge.
          const slide=m*lip*smooth(.48*cy,1.54*cy,y)*(1.-.48*ease)*
                [.77,1.32,1.27,.89,.42][j]
          Z+=slide
          Y-=slide*(.19+.121*clamp(normZ,-1,1))
          const slope=n/r
          const roundEnd=smooth(cz-4,cz+rz,z)*slope*slope*[.875,.251,.27,.39,.54][j]
          Z+=m*(row[4]+sweep+toeEnd-roundEnd+
                t*(extra[j]+[1.92,-.22,-1.02,-1.97,-4.71][j]))
          Y-=m*lip*topSkin*[1.61,1.04,1.03,.78,.73][j]
          if(y>cy*.37&&z>cz-rz*2.4){
             const [ax,bx,az,bz]=beds[j],inv=1/(ax*bz-az*bx)
             const U=(xoff*bz-(z-cz)*bx)*inv,V=((z-cz)*ax-xoff*az)*inv
             const R=Math.cbrt(Math.abs(U*U*U)+Math.abs(V*V*V))
             const A=m*(1-smooth(.958,j===4?2.05:j?1.82:1.66,R))*smooth(cy*.41,cy*1.3,y)
             if(A>.0001){
                const u=clamp(U,-1.02,1.02),v=clamp(V,-1.02,1.02)
                const gutter=bell(R-1.008,.052)
                const fold=bell(R-1.088,.117)
                const curved=(1-smooth(.371,.944,v))
                const lip=curved*((j===4?.08:.217)*fold-(j===4?.047:.097)*gutter)
                // The small plates have a shorter free edge in proportion
                // to the pad. Compress through the bed, not the enamel.
                const short=[0.,.198,.224,.235,.31][j]
                X+=A*((j===4?-.238:0.)+[-.06,-.165,-.175,-.246,-.462][j]*u)
                Z-=A*(short*(1.29*v-.028)+[.05,.21,.23,.39,.19][j])
                Y+=A*(short*(.724*v+.191*u)+.076*u*u)
                if(!j){
                   X+=A*(.02-.034*u-1.19*v+.17*u*v+.358*v*v)
                   Y+=A*(-.88+.48*u-.09*v+.86*u*u-.13*u*v+lip)
                   Z+=A*(.36-.27*u-.16*v-.026*u*u-.03*u*v+.86*v*v)
                }else{
                   X+=A*((.058+.15*v)*u+[-.1,-.26,.03,.4,.28][j]*v+.09*v*v-(j===4?.15*u:0))
                   Y+=A*(-.54-.01*u+.08*v+.39*u*u+.065*u*v+lip)
                   Z+=A*(j===4?.45*u+.091*v:.41+[0,.211,.279,.42][j]*u-.063*v-.015*u*u+.139*v*v)
                }
             }
          }
       }
    }
    // Shear the front of the foot as a whole so the valleys and pads
    // turn together. This is a rest-space curve, independent of the view.
    const innerArc=1-.77*smooth(-7.,39.,X)
    X+=(2.71*bell(Z-74.5,32.)-1.14*smooth(84.,127.,Z))*innerArc*smooth(34,61,Z)
    X-=.68*bell(X-42.,6.8)*bell(Z-102.,10.3)*smooth(3,11,y)
    // Round over the first pad before its contact patch. The medial
    // border is full at the joint, then falls away towards the free end.
    // Leave the hallux valley open on top. The supporting pulp is
    // much closer to digit II than the neck directly above it.
    const valley=bell(Z-99.8,12.7)*smooth(4.,15.,Y)*bell(X-17.1,9.1)
    X+=valley*1.18*Math.tanh((X-16.35)*.39)
    Y-=valley*.64*bell(X-16.35,4.78)
    // Let the plantar web turn back beneath the last ray, while
    // preserving a shallow, continuous connection on the dorsal side.
    const shelf=bell(X+28.7,7.65)*bell(Z-76.6-.47*(X+29.),7.62)
    Z-=shelf*2.15*(1.-smooth(5.,13.,Y))
    const first=which<0?masks[0][id]:+(which===0)
    if(first&&z>78){
       const outer=smooth(30.,41.5,X)
       const lateral=1.-smooth(11.2,19.,X)
       const tip=smooth(109.,131.,Z)
       X+=first*tip*(-.038*lateral-1.73*outer)
       Z-=first*smooth(105,128,Z)*(1.38*outer+.115*lateral)
       Y+=first*tip*(.36*outer+.29*lateral)*(1.-smooth(2.,13.,y))
    }
    if(z>74&&y<18){
       for(let j=0;j<5;j++){
          const amount=which<0?masks[j][id]:+(which===j)
          if(amount<.85)continue
          const [mx,mz,rx,rz,cy,sy,lean,bias]=pads[j]
          const dz=Z-mz-extra[j],q=dz/rz
          if(q<-.41)continue
          const across=(X-mx-lean*dz)/rx
          const h=(Y-cy)/sy
          const D=Math.sqrt(across*across+q*q)
          const weight=smooth(.55,.94,D)*smooth(-.41,.54,q)*
              (1-smooth(.065,.369,h))*[.79,.63,.65,.6,.73][j]
          const radius=Math.sqrt(max(.28,1.-h*h))+bias*across
          const scale=(radius/max(.38,D)-1.)*weight
          Z+=dz*scale
          X+=(X-mx)*scale
          break
       }
    }
    if(Z>34.){
       // After leaving the heads, II and III follow the first ray in
       // a common fan. A little left/right variation remains at rest.
       X-=(1.36-.34*handed)*smooth(88.,127.,Z)
       X+=1.07*smooth(18.,39.,X)*bell(Z-98.,14.1)
       X-=.89*(1-smooth(-41,-25,X))*bell(Z-78.,14.1)
       // Give each ray a continuous lean. Keep the malleoli and the
       // planted first head still, rather than rotating the whole foot.
       const weak=1-smooth(3.,30.,X)
       X+=weak*(.61*bell(Z-87.3,18.62)+.123*bell(Z-117.,15.2))
       X-=1.09*(1.-smooth(-34.,-9.,X))*bell(Z-90.,17.1)
       // The lateral edge turns over earlier and the pad blends toward
       // the shorter fifth ray. Leave the skin on the fourth side alone.
       const small=bell(X+35.9,6.21)
       X-=.22*bell(Z-81.,9.72)*small
       Y+=.389*bell(Z-77.2,9.42)*small*smooth(4.,10.,y)
       Z-=.53*bell(X+30.4,6.87)*bell(Z-85.7,12.8)*smooth(62.,79.,Z)
       // A short, inward-turning fifth ray. The pad reaches back
       // towards the lateral head before it turns under the nail.
       const fifth=bell(X+32.4,6.13)
       X+=.45*fifth*smooth(74.,90.,Z)
       Z+=.34*fifth*smooth(68.5,88.,Z)
       // A soft oblique fold marks the proximal shelf even on a
       // quiet foot. The pads roll around it on the way to the tips.
       const arc=Z-71.1-.283*(X+32.)+.047*(X+32.)*(X+32.)
       Y+=.39*fifth*bell(arc,1.16)*(1.-smooth(4.,9.,Y))
       // Roll the facing sides of I and II inwards *under* the web.
       // Let the proximal valley remain open above the support area.
       const cradle=bell(Z-107.,9.32)*bell(X-14.,5.63)*(1.-smooth(3.,11.,y))
       X-=.57*cradle*Math.tanh((X-14.)*.51)
       // The three middle pads have a broad, subtly flared distal edge.
       // Their axes stay together below the knuckles.
       X+=first*(.17*bell(Z-118.,12.4)-.49*bell(Z-105.,7.6))*(1.-smooth(19.,37.,X))
       X+=.65*Math.tanh((X-.71)*.363)*bell(X-1.,10.6)*bell(Z-121.3,9.01)
       X+=.535*Math.tanh((X+11.)*.386)*bell(X+11.,8.7)*bell(Z-113.7,8.19)
       X+=.37*Math.tanh((X+22.)*.416)*bell(X+22.,8.9)*bell(Z-100.8,6.24)
       const headFade=smooth(9.,19.,y)*bell(Z-81.-.24*X+.0055*X*X,12.6)
       Y-=headFade*(1.09*bell(X+25.88,3.27)+.19*bell(X+13.18,3.96)-
          .49*bell(X-.82,3.21)+.91*bell(X-16.1,4.28))
       const undulate=bell(Z-95.-.2*X+.0056*X*X,8.78)
       const upper=smooth(9.,19.,y)
       Y+=upper*undulate*(.57*bell(X-5.,5.9)+.369*bell(X+7.6,5.26)+.4*bell(X+20.,4.92))
       // Carry the outside shoulder of V into the transverse head.
       X-=1.04*bell(X+38.2,6.13)*bell(Z-71.1,12.5)
       X+=.28*bell(X+38.,5.78)*bell(Z-85.6,5.65)*smooth(5.,10.,Y)
       Y-=.44*bell(X+29.,3.4)*bell(Z-88.6,4.25)*smooth(3.,9.,Y)
       // The little nail bed extends out over the round tip. Soften
       // the transverse ledge in the original pad below the free edge.
       const shoulder=bell(X+31.3,4.52)*smooth(1.1,4.7,Y)
       Z+=.41*bell(Z-89.13,1.79)*shoulder*bell(Y-6.12,2.53)
       Y-=.36*smooth(89.48,91.81,Z)*shoulder*bell(Y-5.76,2.71)
       Y+=.26*shoulder*bell(Z-89.48,2.53)
       const returnEdge=bell(X+29.93,2.36)*bell(Y-6.5,2.04)
       Y-=.37*returnEdge*Math.tanh((Z-89.7)*.907)
       Z+=returnEdge*.26*bell(Z-89.,2.66)
       X-=1.15*bell(Z-77.4,11.27)*bell(X+34.2,7.5)
       X-=.59*bell(Z-99.1,13.8)*bell(X+8.2,12.6)
       X+=.88*smooth(93.,129.,Z)*bell(X-13.6,27.)
       // The first valley rises behind II. Round the two shoulders
       // where they meet, while leaving the plantar gap open.
       Y+=smooth(7.,14.,y)*bell(Z-87.,16.4)*(
           1.1*bell(X+13.8,3.7)+1.31*bell(X-.65,3.52)-.8*bell(X-16.3,3.71)-
           .59*bell(X+25.,4.25))
       X+=.294*Math.tanh((X-23.1)*.241)*bell(X-26.4,12.5)*bell(Z-125.1,7.21)
       const crest=bell(X-29.,9.7)*bell(Z-99.4-.17*(X-28.),8.2)
       Y+=.39*upper*crest
       const pulp=bell(X-23.,14.3)*bell(Z-64.-.17*X,16.7)+
            .69*bell(X+16.,19.)*bell(Z-56.-.32*X,15.7)
       Y-=.18*pulp*(1.-smooth(2,17.,y))*smooth(34,48,Z)
       if(z>55.&&y<35.){
          for(let j=0;j<5;j++){
             const m=which<0?smooth(.18,.92,masks[j][id]):+(which===j)
             if(!m)continue
             const [ipx,ipz,rx,r,ax,ay,az,len,pitch,tilt,lift,inset,returnZ,height]=contours[j]
             const dx=X-ipx,v=dx/rx
             const d=Z-ipz-.13*dx+.63*v*v-.53*extra[j]
             const dorsal=smooth(ay*.68,ay*1.31,Y)
             // A soft change of plane above the hinge separates the
             // proximal shaft from the shorter, descending next segment.
             const crown=bell(d,r*.89)-.65*bell(d+r*1.42,r*1.14)-.42*bell(d-r*1.22,r*.88)
             const shaft=bell(d-r*1.26,r*.93)
             Y+=m*dorsal*height*bell(v,1.16)*crown
             X+=m*[.258,.181,.185,.16,.13][j]*Math.tanh(v*1.9)*(.7*crown-1.29*shaft)
             // The proximal shaft and the pulp need not be concentric.
             // Let the first four rays converge under the metatarsal arc.
             const onset=smooth(-r*3.3,r*1.4,d)
             const inward=smooth(-r*.91,az-ipz+.09*len,d)
             X+=m*(bell(d,r*1.64)*[.453,.354,.261,-.048,.361][j]+
                 inward*[-.162,.074,.13,.057,-.047][j]+.13*onset*bell(v,.93))
             const bendIn=bell(d-.66*r,r*1.89)*(1-smooth(az-ipz-r,az-ipz,d))
             const nearTip=bell(d-1.68*r,1.64*r)
             X+=m*(bendIn*[-.087,.51,.193,.054,0][j]+nearTip*[.0,.123,.035,-.027,.148][j])
             // The upper edges are just a little fuller over the first
             // joint. Avoid broadening the opposed surfaces by the floor.
             const rim=smooth(.31*ay,ay,Y)*bell(d-.51*r,1.96*r)
             X+=m*rim*Math.tanh(v*1.29)*[.055,.203,.217,.198,.105][j]
             Y-=m*dorsal*bell(v,1.37)*bell(d-r*1.21,r*1.1)*[0,.035,.06,.119,.831][j]
             const dz=Z-az-extra[j]
             if(dz< -len*2.88)continue
             const cap=m*smooth(-2.88*len,-1.11*len,dz)
             const up=smooth(.13*ay,.72*ay,Y)
             const u=clamp(dz/len,-1.27,1.32),across=clamp(X-ax,-.8*rx,.8*rx)
             // Rotate through the whole nail seat. Low vertices retain
             // ground contact and the underside preserves its convex roll.
             Y+=cap*up*(lift+len*u*pitch+tilt*across)
             const returnPad=bell(Y-.38*ay,.372*ay)*smooth(-.26,1.05,u)
             const top=smooth(.41*ay,.86*ay,Y)
             Z+=cap*(returnZ*returnPad-inset*top)
             const shoulder=bell(Y-.64*ay,.237*ay)
             Z+=cap*[.39,.12,.14,.15,.021][j]*shoulder*smooth(.38,1.02,u)
             const [ox,oy,front,wx,wy,wz,lean]=rollsAtTip[j]
             const along=Z-front-extra[j]
             const sx=X-ox-lean*along-gap*[.71,-.29,-.23,-.18,-.14][j]
             const sz=along+wz
             const normal=sx/wx,forward=sz/wz
             const ratio=Math.sqrt(normal*normal+forward*forward)
             const yn=Math.abs(Y-oy)/wy
             const intended=Math.sqrt(max(.25,1-Math.pow(yn,2.28)))
             const under=1-smooth(.705*ay,1.072*ay,Y)
             const round=m*smooth(.195,.83,forward)*under*smooth(-.14,6.36,Y)
             const diff=clamp(intended/max(.41,ratio)-1,-.17,.17)*round
             X+=.5*sx*diff
             Z+=.79*sz*diff
             // Shorter fifth: keep the proximal wall low and let the
             // lateral fat pad roll up to meet the tilted bed.
             if(j===4){
                Y+=cap*smooth(4.,8.2,Y)*(.95*bell(dz+2.13,3.11)+.38*bell(across-2.,2.44)*bell(dz-.41,2.68))
                Y+=m*.67*smooth(6.,10.,Y)*bell(dz+3.08,1.77)*bell(across+.13,5.9)
                Z+=cap*.14*bell(Y-6.12,1.63)*bell(across-2.48,2.22)
                Z-=cap*.43*bell(Y-6.37,2.03)*smooth(.13,.91,u)
             }
          }
       }
    }
    p[0]=X+w*(x-3.)
    p[1]=Y
    p[2]=Z
    if(which<0){
       plantarSection(p)
       plantarDigits(p,x,y,z,id,masks)
    }
 }
}

// Near a shared web the two sets of skinning weights change quickly.
// Diffuse the *change* in rest shape over neighbouring triangles. The
// source curvature, medial arch and entire nail bed are left untouched.
// Build the small stencil once per shared topology, not per slider tick.
const bridges=new WeakMap()
function stencil(rest,triangles){
   const n=rest.length/3,slots=new Int32Array(n).fill(-1)
   const use=[],blend=[],neighbours=[]
   for(let i=0;i<n;i++){
      const x=rest[i*3],y=rest[i*3+1],z=rest[i*3+2]
      if(z<53.||z>105.||y>31.||y<.25)continue
      const near=bell(x-14.,6.2)*bell(z-87.,8.4)+bell(x+3.6,5.2)*bell(z-86.,8.2)+
        bell(x+17.3,5.7)*bell(z-81.,7.4)+bell(x+30.9,6.6)*bell(z-75.,6.35)
      if(near<.033)continue
      slots[i]=use.length
      use.push(3*i)
      blend.push(.76*smooth(.033,.63,near)*smooth(.25,2.4,y)*(1.-smooth(22,31,y)))
      neighbours.push([])
   }
   for(let i=0;i<triangles.length;i+=3)for(let j=0;j<3;j++){
      const k=slots[triangles[i+j]]
      if(k>=0)neighbours[k].push(3*triangles[i+(j+1)%3])
   }
   const h={use,blend,neighbours,temp:new Float32Array(use.length*3)}
   bridges.set(rest,h)
   return h
}
export function settleWeb(p,rest,triangles){
   const {use,blend,neighbours,temp}=bridges.get(rest)||stencil(rest,triangles)
   for(let it=0;it<10;it++){
     for(let i=0;i<use.length;i++){
        const k=use[i],links=neighbours[i]
        let x=0,y=0,z=0
        for(let j=0;j<links.length;j++){
           const a=links[j]
           x+=p[a]-rest[a]
           y+=p[a+1]-rest[a+1]
           z+=p[a+2]-rest[a+2]
        }
        const h=blend[i],s=h/(links.length||1)
        temp[3*i]=x*s+h*(rest[k]-p[k])
        temp[3*i+1]=y*s+h*(rest[k+1]-p[k+1])
        temp[3*i+2]=z*s+h*(rest[k+2]-p[k+2])
     }
     for(let i=0;i<use.length;i++){
        const k=use[i]
        p[k]+=temp[3*i];p[k+1]+=temp[3*i+1];p[k+2]+=temp[3*i+2]
     }
   }
}
