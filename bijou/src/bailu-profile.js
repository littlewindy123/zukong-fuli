// Additional bind-pose contour work on the compact last. Coordinates and
// offsets are in mm. Positive X faces the hallux on either unmirrored mesh.
// The plate, dorsal seat and plantar core are left to their own solvers.
import {smooth,exp} from './math.js'

// Centre at the nail station, fore-aft station, ray slope, half width,
// dorsal clearance, and the small offsets of the opposite last.
const chart=[
 [25.70,108.4,-.135,12.50,12.1, .78,-.35],
 [ 2.59,108.3,-.364, 7.15, 8.3, .67, .66],
 [-10.35,101.4,-.243,6.65, 7.8, .46, .47],
 [-20.66, 90.5,-.137,6.29, 6.5, .36, .53],
 [-32.05, 79.9, .047,6.06, 5.9,-.12,-.24]
]
const bell=(v,w)=>exp(-(v*v)/(w*w))

export function profileBailu(p,masks,lengths,side){
 // Extra distal reach of II relative to III can draw the dorsal
 // shoulders together during passive squeeze. Preserve the low pads.
 const reserve=1.02*Math.tanh(.22*Math.max(0,lengths[1]-lengths[2]))
 const webX=.7+.15*lengths[1],webZ=84.1+.5*lengths[1]+.32*lengths[2]
 const longSecond=smooth(3,8,lengths[1]-lengths[0])
 const shortThird=smooth(4,8,lengths[3]-lengths[2])
 for(let j=0;j<5;j++){
   const [cx,cz,lean,r,bed,lx,lz]=chart[j]
   const ox=cx+(side?lx:0),oz=cz+lengths[j]+(side?lz:0)
   const cover=masks[j]
   for(let k=0;k<cover.length;k++){
     const weight=cover[k]
     if(!weight)continue
     const i=3*k,x=p[i],y=p[i+1],z=p[i+2],h=z-oz
     if(reserve&&(j===1||j===2)&&z>56&&z<113&&y>4&&y<23){
       const web=bell(x-webX,4.8)*bell(z-webZ,7.15)*smooth(4,10,y)*(1-smooth(16,23,y))
       p[i]+=(j===1?1:-1)*reserve*weight*web
     }
     if(h < -29 || h>11 || y<.12 || y>23)continue
     const u=(x-ox-lean*h)/r,a=Math.abs(u)
     if(a<.29 || a>1.64)continue
     const sidewall=smooth(.29,.89,a)*(1-smooth(1.25,1.64,a))
     const seat=smooth(-1.46*r,-.75*r,h)*smooth(bed*.54,bed*.97,y)*(1-smooth(.67,1.04,a))
     const influence=weight*sidewall*(1-seat)*smooth(.12,1.65,y)*
       (1-smooth(15,23,y))*smooth(j===1?-29:-28,j===1?-23:-20,h)*(1-smooth(7.5,11,h))
     if(!influence)continue
     let dx=0
     if(j===0){
       // Spread the sharp I/II shoulder over a longer run; soften the
       // medial contour on its way back toward the joint.
       if(u<0)dx=1.13*bell(h+7.34,3.43)-.25*bell(h+11.7,2.81)
       else dx=-.91*bell(h+16.6,7.89)-.36*bell(h+8.1,8.17)
     }else if(j===1){
       // Taper behind the terminal cushion. Keep the low contact with
       // III by taking most of the neck correction from the other wall.
       if(u>0)dx=-.82*bell(h+10.18,7.1)+.22*bell(h+.98,4.76)-.43*bell(h+16.91,4.67)*smooth(6.4,11.2,y)
       else dx=.24*bell(h+10.1,6.26)*smooth(4.1,9.6,y)-.23*bell(h-.36,3.5)
     }else if(j===2){
       // The high shoulder blends into the side of the phalanx before
       // the undercut; both contact patches run below this correction.
       if(u>0)dx=(-.54*bell(h+6.25,5.33)+.15*bell(h+11.3,3.44))*smooth(3.9,7.55,y)*smooth(-16,-13,h)
       else dx=.38*bell(h+3.7,4.72)*smooth(-8.64,-4.73,h)-.35*bell(h+10.21,5.22)*smooth(4.89,9.1,y)
       if(u>0)dx-=.42*bell(h+16.5,3.93)*smooth(8.6,11.81,y)
     }else if(j===3){
       // Exchange some of the outer terminal flare for a fuller neck.
       if(u<0)dx=.89*bell(h+2.65,4.46)-.39*bell(h+10.63,5.79)
       else dx=.49*bell(h+9.55,3.78)-.24*bell(h+3.7,2.72)*smooth(4.6,7.1,y)-.68*bell(h+14.56,4.26)*smooth(6.3,11.86,y)
     }else{
       // A short continuous lateral arc into the fifth ray. Leave the
       // facing tip clear of IV and support its shoulder farther back.
       if(u<0)dx=-.08*bell(h+3.4,4.32)+.29*bell(h+10.6,4.46)+.20*bell(h-1.25,3.13)
       else dx=-.14*bell(h-.31,3.81)-.33*bell(h+9.26,4.86)
     }
     // Align the two flanks around the shaft. The narrow guards leave
     // the moving contact patches and the plate on their existing seats.
     if(j===1){
        if(u>0)dx-=(side?1.67:1.32)*bell(h+20.72,6.2)*smooth(6.5,10.3,y)+(side?.61:.47)*bell(h+7.42,3.85)
        // Keep dorsal clearance when II lifts before III.
        else dx-=.398*bell(h+20.36,5.07)*smooth(8.6,12.43,y)*smooth(-27.1,-21.6,h)
     }else if(j===2){
        if(u>0)dx+=.49*bell(h+13.3,4.23)*smooth(3.4,6.31,y)*smooth(-19.5,-13.4,h)-.63*bell(h+5.93,3.38)*(1-smooth(-5.84,-2.45,h))
        else dx+=.31*bell(h+14.63,3.72)*smooth(6.35,9.22,y)-.43*bell(h+5.59,3.69)*smooth(-9.4,-5.5,h)*(.16+.84*smooth(3.14,6.62,y))-.21*bell(h+3.85,2.33)
     }else if(j===3){
        if(u>0)dx-=.82*bell(h+5.34,3.65)*(1-smooth(3.2,5.75,y))
        else dx-=.29*bell(h+5.98,3.98)
     }
     // At larger length differences the shared grip also brings I
     // against II and rotates IV toward V. Ease only the facing walls.
     if(j===0&&u<0)dx+=1.1*longSecond*bell(h+1.6,8.7)
     if(j===3&&u>0)dx-=.17*longSecond*bell(h-1.2,5.45)*(1-smooth(4.6,7.4,y))
     if(j===4&&u>0)dx-=.8*shortThird*bell(h+1.8,5.9)
     p[i]+=influence*dx
   }
 }
}
