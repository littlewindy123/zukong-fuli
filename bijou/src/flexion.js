import {TAU, sin, cos, smooth, clamp} from './math.js'

// Side-to-side and long-axis drives are distinct. Preserve old tapes when
// there is no separate edge input. A knit envelope lets the toes slip a
// little, while an insole has no extra clearance beyond its fitting pose.
export function edgeMotion(j,spread,big,small,knit,worn){
   if(worn||(!big&&!small))return 0
   const scale=knit===1?.74:knit?.39:1.
   const a=clamp(big/100), b=clamp(small/100), u=clamp(spread*.01)
   // The neighbouring toe follows each border very slightly. No lateral
   // dislocation of the two middle joints or the transverse arch.
   return .78*scale*([13.4-5.7*u, .96, 0,0,0][j]*a-
                 [0,0, .46,2.06,19.4-5.8*u][j]*b)
}
export const bloomDuration=6.4
// Authored two-foot study from a front-view reference. All
// timings are analytic so a scrub or a reversed take lands on the same frame.
export function bloom(i,t){
   const sign=i?1:-1, theta=TAU*t/bloomDuration
   const pulse=(start,peak,relax,stop,lag=0)=>{
      const q=(t-lag-start)%bloomDuration
      const v=start+(q<0?q+bloomDuration:q)
      return smooth(start,peak,v)*(1.-smooth(relax,stop,v))
   }
   const off=i?.17:0
   const first=pulse(.16,1.08,1.68,2.59,off)
   const fold=pulse(1.86,2.46,2.72,3.34,off*.74)
   const second=pulse(2.91,3.48,3.8,4.56,-off*.46)
   const wave=pulse(4.19,4.83,5.27,6.08,off*.6)
   const digits=[0,1,2,3,4].map(j=>{
      const stretch=pulse(.18,1.04,1.61,2.53,off+j*.071)
      const pinch=pulse(1.92,2.41,2.63,3.33,off*.74+(4-j)*.056)
      const flick=pulse(2.94,3.39,3.7,4.53,off*.37+j*.04)
      const uncurl=pulse(4.06,4.52,4.91,5.88,(4-j)*.11+off*.78)
      return [-7,-11,-13,-14,-17][j]+[22,28,20,13,10][j]*stretch
        -[18,40,43,39,30][j]*pinch+[60,6,-3,-9,-15][j]*flick
        +[17,31,34,37,41][j]*uncurl+2.5*sin(2*theta-.34*j+off)
   })
   // The lateral pad rolls out, briefly hooks and releases before
   // the neighbouring digits. Let the fourth toe follow partway.
   const rock=pulse(.82,1.34,1.48,1.96,off*.45)
   const tip=pulse(1.54,1.91,2.06,2.51,off)
   const echo=pulse(4.38,4.79,4.84,5.34,off)
   digits[4]+=-17*rock+14*tip-26*echo
   digits[3]+=-6*rock+4*tip-9*echo
   digits[0]+=-12*pulse(1.16,1.55,1.72,2.15,off)
   const hallux=68*pulse(.1,.92,1.54,2.39,off)+79*second+37*wave
   const little=68*pulse(.42,1.21,1.75,2.71,off*.6)+5*second+
                88*pulse(3.94,4.42,4.96,5.8,off)-25*tip
   const fan=5+41*first-4*fold+8*second+33*wave
   const sway=sin(theta+off*2), breathe=sin(2*theta-.5+off)
   const bend=-63.3-4.5*first+4.8*fold-2.4*second-3.7*wave+1.28*sway
   // Seen frontally the first metatarsals stay close and the heels
   // travel together. The shins follow the tilt, rather than corkscrewing.
   return {x:sign*(51.65+2.8*first+2.5*second+1.65*wave+.66*sway),z:(i?88:78)+2.6*breathe,
      yaw:sign*(.62+.68*breathe),base:39+3.12*sway+3*first-2.01*fold,
      bend,shin:-49.3-2.4*first+2.86*fold-1.4*second-1.9*wave+.85*sway,
      bank:sign*(1.58+.6*breathe+.22*second),sway:-sign*(3.2+.7*sway),
      twist:sign*(1.6+.82*sway),digits,hallux,little,fan,
      gather:8+63*fold+36*second+4*wave+39*rock+33*echo}
}
