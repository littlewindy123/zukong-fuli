// Local corrections in the compact rest shape, shared by skin, bone
// landmarks and nail seats. All distance parameters are in millimetres.
import {smooth,exp} from './math.js'

// nailX,nailZ,axis slope,half width,front,bed start,mid joint,root,
// tip travel,side bias,neck width change,dorsal correction,bed return,
// asymmetric banking,contact offset,plate taper
const toeRows=[
 [24.14,108.49,-.078,11.70,116.99,10.3,88.7,67,-.71,.46,.21,-.54,.2, .015,.44,.048],
 [ 4.19,102.58,-.213, 8.14,107.34, 6.4,84.7,67,4.86,-.21,.43,-.86,.47,-.042,.3,.037],
 [-10.4, 96.30,-.263, 6.78,100.83, 5.7,79.2,62,4.06,.12,.41,-.81,.52, .005,-.2,.049],
 [-21.5, 87.23,-.184, 5.97, 90.88, 4.8,73.7,57,2.46,.44,.24,-.58,.51, .053,-.26,.086],
 [-31.2, 75.90, .115, 6.11, 79.13, 4.8,65.0,49,1.41,.05,.01,-.43,.23, .01,.09,.089]
]
const bellToe=(x,k)=>exp(-(x*x)/(k*k))
export function refineDigits(p,side,lengths,masks,id,which){
 const [x,y,z]=p
 if(z<45||y>39)return
 let dx=0,dy=0,dz=0
 for(let j=0;j<5;j++){
    const [cx,baseZ,lean,r,front,bed,ip,root,travel,shift,neck,lower,ret,bank,offset,taper]=toeRows[j]
    const adjust=lengths[j]+(side===1?[ -.35,.66,.47,.53,-.24 ][j]:0)
    const h=z-baseZ-adjust
    if(z<root-5||Math.abs(x-cx)>2.7*r||z>front+adjust+1.06*r)continue
    const center=cx+lean*h+(side===1?[.78,.67,.46,.36,-.12][j]:0)
    const u=(x-center)/r,au=Math.abs(u)
    if(au>2.)continue
    // Continuous shoulder controls. The falloff vanishes before its
    // neighbour's nail and moves the opposite side of the same web smoothly.
    const belongs=which<0?masks[j][id]:+(j===which)
    const release=smooth(ip-6.,ip+5.,z-.48*adjust)
    const column=((1-smooth(.71,1.44,au))*(1.-release)+belongs*release*(1.-smooth(1.24,2.,au)))
                   *(1-smooth(front+adjust,front+adjust+1.06*r,z))
    const lowerFoot=column*(1-smooth(23,39,y))
    const tip=smooth(root-5,baseZ-3+adjust,z)*lowerFoot
    const tuft=tip*smooth(-1.80*r,-.48*r,h)
    const knuckle=lowerFoot*bellToe(z-ip-.35*adjust,r*1.22)
    const lid=smooth(bed*.60,bed*1.33,y)
    const cuticle=tuft*lid*(1-smooth(.61,1.19,au))
    const pulp=tuft*bellToe(y-.59*bed,bed*.48)
    // Fill out the side of the phalanx where the section narrows,
    // soften the peak on the dorsal side and gently skew the skin pad.
    const shaft=lowerFoot*bellToe(h+r*1.30,r*.98)
    dx+=tip*shift+neck*shaft*Math.tanh(u*1.82)*smooth(1,7,y)
    dy+=knuckle*lower*smooth(5,15,y)+pulp*.11
    dy+=tuft*lid*bank*(x-center)
    // Let the outer tips turn towards their neighbour at the end.
    const distal=smooth(-.69*r,.44*r,h)
    const flank=Math.tanh(u*1.62)*smooth(.15,1.05,au)
    dx+=tuft*((j>1?[0,0,.31,.38,.26][j]:-.12)*distal-
             [.48,.29,.13,.09,.12][j]*flank*(.36+.64*distal))
    // Flatten only the opposing flanks in contact between I and II.
    // As the pulp rolls back around the bed, keep its central width.
    if(j<2){
       const across=j===0?-u:u
       dx+=tip*(j===0?.83:-.71)*smooth(.51,1.01,across)*
           bellToe(y-4.85,5.84)*bellToe(h+7.,r*1.82)
    }
    // The distal pad is full a few millimetres behind its apex, but
    // narrows on its way back to the joint. Leave the nail side intact.
    const belly=tuft*bellToe(h+.024*r,.83*r)*(1.-smooth(bed*.71,bed*1.12,y))
    const sideFalloff=j===0?smooth(-.58,.10,u):j===1?1.-smooth(.27,.71,u):1
    dx+=belly*flank*sideFalloff*[.76,.37,.31,.25,.23][j]
    dx-=knuckle*Math.tanh(u*2.1)*[.07,.12,.12,.14,.08][j]*(1.-lid)
    // Round the neck of each digit without thickening its nail bed.
    dx-=shaft*(1.-lid)*Math.tanh(1.4*u)*[.21,.26,.26,.16,.14][j]
    dy+=pulp*(.14-.35*u*u)
    dz+=tip*travel+pulp*(j===0?.24:.38)*smooth(-.23,.63,h/r)
    // Shorten and cant the plate along its bed. A smooth 3-D warp
    // also carries the skin under the nail, without hard ID boundaries.
    dz-=cuticle*(ret+taper*r*1.9*au*au*smooth(-.46,.39,h/r)+[.009,-.011,.034,-.041,.017][j]*(x-center))
    dx+=cuticle*((j===0?.35:j===1?.24:0)-taper*(x-center)*(.51+.37*smooth(-r*.57,r*.52,h)))
    if(j===4){
       // V is the only plate that was steeper than one vertical mm per
       // horizontal mm. Reduce its pitch around the whole nail seat.
       const little=tuft*smooth(2.9,8.8,y)*(1-smooth(.64,1.13,au))
       dy+=little*(.283*h-.19)
       dz+=little*.18*(y-8.42)
    }
    // The hallux has a long medial shoulder. The opposing face fills
    // out farther forward, clear of the second digit in flexion.
    const low=1.-smooth(.54*bed,1.24*bed,y)
    const cap=tuft*smooth(-1.03*r,.11*r,h)
    if(j===0){
       // Graduated medial shoulder. The pad carries back to the joint,
       // while the opposite wall remains flat where it meets digit II.
       const outside=smooth(.08,1.1,u)
       dx+=lowerFoot*outside*(1.91-.64*lid)*bellToe(h+10.9,15.5)
       dx-=cap*low*smooth(.07,.85,-u)*.67*smooth(-4.8,2.8,h)
       dz+=cap*(.39+.43*u-.31*u*u)
       dy+=tuft*smooth(5.2,12.8,y)*(.47-.26*u)
    }
    if(j===0){
       dx+=tuft*low*(2.19*bellToe(h+1.12*r,1.51*r)*smooth(-.14,.98,u)
                   -1.53*smooth(-.57*r,.48*r,h)*smooth(.08,.75,-u))
    }else{
       // Roll the pulp up onto the side, with more fullness on the
       // exposed outer face and less where neighbouring pads meet.
       const cheek=tuft*low*Math.tanh(u*1.55)*bellToe(h+.29*r,1.05*r)
       dx+=cheek*(u>0?[0,.12,.16,.26,.18][j]:[0,.31,.36,.37,.42][j])
    }
    // The asymmetry extends under the nail. Carry skin, plate and
    // landmarks together so the free edge stays above its seat.
    const advance=[.75,1.83,2.27,1.91,1.23][j]
    const roll=[.94,-.45,-.38,-.17,.06][j]
    dz+=cap*(advance+u*roll-u*u*[.67,.88,.89,.77,.54][j])
    dx+=cap*[-.27,-.28,-.08,.1,.15][j]
    dx-=cap*lid*(x-center)*[.01,.033,.022,.02,.01][j]
    // Roll the wider underside into its side wall. Keep the neck above
    // the previous joint, leaving the nail itself on the same surface.
    const flankPad=tuft*low*bellToe(h+.42*r,1.6*r)
    const broad=flankPad*Math.tanh(1.85*u)
    if(j===0)dx+=lowerFoot*low*smooth(.28,.93,u)*(1.23*bellToe(h+15.4,10.75)-.69*bellToe(h+5.32,7.3))
    dx+=broad*(u>0?[.94,.09,.35,.53,.34][j]:[0,.25,.42,.44,.46][j])
    dx-=knuckle*low*Math.tanh(1.45*u)*[.04,.27,.19,-.03,-.23][j]
    // Carry the outside pair around the lateral edge of the ball.
    // Continue the plantar contour into the shoulder, keeping the
    // opposite web clear during flexion.
    if(j>=3){
       dx-=lowerFoot*bellToe(h+1.43*r,1.55*r)*smooth(-.25,.93,-u)*(1-lid)*[0,0,0,.31,.56][j]
    }
    // Opposing walls meet at staggered stations: a shorter toe's
    // cheek is level with the preceding digit's neck. Trade convexity
    // near each contact point for support toward its two shoulders.
    if(j>=1&&j<=3){
       const below=1.-smooth(.71*bed,1.39*bed,y)
       const wall=lowerFoot*below*smooth(.26,.94,au)
       const along=h/r
       if(j===1){
          const turn=smooth(-1.05,.56,along)
          dx-=tip*turn*(.36+.53*below)
          if(u<0)dx+=wall*(.44*bellToe(along+.4,.46)-.92*bellToe(along+1.54,.57))
          else dx-=wall*.45*bellToe(along+.63,.85)
       }else if(j===2){
          if(u>0)dx+=wall*(.71*bellToe(along+.84,.62)-.10*bellToe(along-.09,.35))
          else dx+=wall*(.41*bellToe(along+.15,.57)-.49*bellToe(along+1.59,.78))
       }else{
          dx+=cap*.31-.45*wall*smooth(.15,.9,-u)*bellToe(along+.35,.78)
          if(u>0)dx+=wall*(.72*bellToe(along+.76,.75)-.27*bellToe(along-.08,.51))
       }
       // Break up the repeated semicircle across the free edges.
       // No change of skinning weights or joint angles is required.
       dz+=cap*((j===1?.43:j===2?-.24:.17)*u-.38*u*u)
    }
    // Align the fifth ray over its own support. Carry the skin, nail
    // and distal landmarks together so the short end stays seated.
    if(j===4){
       const stem=lowerFoot*smooth(-2.67*r,-1.13*r,h)
       const reach=smooth(-2.01*r,.39*r,h)
       dx-=stem*reach*(1.41+.51*Math.tanh(1.54*u))
       dz+=stem*reach*(1.98+.13*u)
       // Ease the lateral shoulder up to the side of the nail. The
       // outside wall remains continuous along the metatarsal head.
       dx-=stem*.29*smooth(.31,1.,-u)*bellToe(h+.97*r,.68*r)*smooth(3.2,8.3,y)
    }else if(j===3){
       dx-=lowerFoot*low*bellToe(h+1.86*r,.87*r)*.21*smooth(.07,.91,-u)
    }
    // Keep central support, then roll the lateral edge up progressively.
    // Do this before the project's .16-mm ground clamp, never after.
    if(y<2.6&&h>-r*1.80){
       const rim=Math.abs(u-offset/r)
       const pad=tuft*(1-smooth(1.1,2.6,y))*smooth(.23,.62,rim)
       const floor=-.10+2.46*Math.pow(Math.max(0,Math.min(rim,1.08)-.23),2)
       const delta=floor-y
       const excess=delta<=-.18?0:delta>=.18?delta:Math.pow(delta+.18,2)/.72
       dy+=pad*excess
    }
 }
 p[0]+=dx;p[1]+=dy;p[2]+=dz
}

// The toe pad expands into its free volume after losing contact.
// Parameters follow the same centres as the nail seats and phalanges.
export function pulpVolume(p,k,masks,lengths,side){
   const x=p[k],y=p[k+1],z=p[k+2]
   if(z<51||y>11)return 0
   let pad=0
   for(let j=0;j<5;j++){
      const w=masks[j][k/3]
      if(!w)continue
      const [cx,nail,lean,r,,bed,,,travel]=toeRows[j]
      const h=z-nail-lengths[j]-travel-(side===1?[-.35,.66,.47,.53,-.24][j]:0)
      const mid=x-cx-lean*h-(side===1?[.78,.67,.46,.36,-.12][j]:0)
      const tuft=bellToe(mid-[.27,-.4,-.26,.07,-.82][j],1.14*r)*
                 bellToe(h+[.24,.69,.65,.61,.33][j]*r,[1.27,1.65,1.65,1.68,1.7][j]*r)
      const neck=bellToe(h+1.46*r,.52*r)*bellToe(mid,1.24*r)
      // Use each nail seat as the upper limit. A single height for all
      // rays also displaces the dorsal skin below the two smaller nails.
      const free=1-smooth(.26*bed,bed,y)
      pad+=w*free*([3.84,2.34,2.31,2.06,1.52][j]*tuft-[.29,.12,.11,.05,.04][j]*neck)
   }
   return pad*smooth(51,65,z)
}

// Diffuse a sharp transition at the margin of the skinning envelope through
// its own connected surface. Never average through air into the next digit.
// Compact rows keep this pass off the render loop and independent of the rig.
const rimTopology=new WeakMap()
function rimLinks(source,index){
   let links=rimTopology.get(source)
   if(links)return links
   const vertices=[],valence=new Uint8Array(source.length/3)
   for(let j=0;j<index.length;j++)valence[index[j]]++
   const offset=new Int32Array(valence.length+1)
   for(let i=0;i<valence.length;i++){
      offset[i+1]=offset[i]+valence[i]
      if(source[i*3+2]>39&&source[i*3+1]<37)vertices.push(i)
   }
   const adj=new Uint32Array(index.length)
   valence.fill(0)
   for(let j=0;j<index.length;j+=3){
      for(let h=0;h<3;h++){
         const i=index[j+h]
         adj[offset[i]+valence[i]++]=index[j+(h+1)%3]
      }
   }
   links={vertices,offset,adj}
   rimTopology.set(source,links)
   return links
}

export function roundBailu(p,source,index,masks,lengths,side){
 const {vertices,offset,adj}=rimLinks(source,index)
 const temp=new Float32Array(p.length),amount=new Float32Array(p.length/3)
 for(const k of vertices){
    const i=3*k,x=p[i],y=p[i+1],z=p[i+2]
    const u=z-.22*x+.0052*x*x
    let zone=smooth(48,73,u)*(1-smooth(14,28,y))
    if(!zone)continue
    for(let j=0;j<5;j++){
       if(masks[j][k]<.08)continue
       const [cx,nail,slope,r,,height,,,travel]=toeRows[j]
       const h=z-nail-lengths[j]-travel-(side===1?[ -.35,.66,.47,.53,-.24 ][j]:0)
       const across=Math.abs((x-cx-slope*h)/r)
       const bed=smooth(-1.18*r,-.76*r,h)*smooth(height*.58,height*1.24,y)*(1-smooth(.65,1.02,across))
       zone*=1-bed
    }
    amount[k]=zone
 }
 for(let iter=0;iter<22;iter++){
   for(const k of vertices){
      const i=k*3,f=amount[k]
      if(!f)continue
      let sx=0,sy=0,sz=0
      const a=offset[k],b=offset[k+1]
      for(let j=a;j<b;j++){
         const h=3*adj[j]
         sx+=p[h];sy+=p[h+1];sz+=p[h+2]
      }
      const w=f*.62,n=1/(b-a)
      temp[i]=(sx*n-p[i])*w
      temp[i+1]=(sy*n-p[i+1])*w*smooth(.21,1.54,p[i+1])
      temp[i+2]=(sz*n-p[i+2])*w
   }
   for(const k of vertices){
      const i=3*k
      p[i]+=temp[i];p[i+1]+=temp[i+1];p[i+2]+=temp[i+2]
   }
 }
}
