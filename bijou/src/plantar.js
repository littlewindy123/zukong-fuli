import {smooth,exp} from './math.js'

const g=(x,w)=>exp(-x*x/(w*w))

// A change of section in the adult daylight last, in rest millimetres.
// Only the lower mantle changes. Leave the ankle centre, nail beds and
// points of support on the floor at their existing locations.
export function plantarSection(p){
   const x=p[0],y=p[1],z=p[2]
   if(y>=67||z>=50)return
   const band=(1-smooth(17,62,y))*(1-smooth(26,50,z))
   const waist=g(z+37+.14*x,27)
   const cup=g(z+86-.053*x,23.5)
   const instep=g(z+11-.2*x,36)
   const inside=smooth(-11,26,x)
   const side=(x-4.1)/30
   // Round the sides of the heel into the narrower waist. The outside
   // border has a longer, less concave transition into the forefoot.
   p[0]+=band*(side*(1.74*cup-(1.87+.67*inside)*waist)
                  -.52*cup+.71*inside*instep)
   // Reduce the excessive unweighted rise over the navicular area;
   // the centre of the midfoot and the border turn down together.
   p[1]-=(1-smooth(22,67,y))*smooth(.51,14,y)*instep*
             (.82+3.63*g(x-20,19.4))*(1-smooth(23,50,z))
}

// Additional displacement along the local sole axis, never in screen
// space. The same field drives the live mesh, its normal and picking.
// Only unloaded tissue expands. The independent floor solver and shoe
// fitting still operate on the original compressed contact patches.
export function plantarRebound(x,y,z,released){
   if(y>=22||z>98)return released
   const lower=1-smooth(1.4,16,y)
   const u=x-5.4+.04*(z+85)
   const v=z+84.5-.088*u
   // A rounded heel has a shorter inner shoulder. Spread the change
   // through the lip at the sides, without adding a perimeter seam.
   const cup=g(v,23.5)*g(u,21.5)
   const throat=g(z+53-.13*x,12.7)*g(x-9.4,19.1)
   let restore=lower*(2.63*cup-.56*throat)
   if(z>4){
      const arc=z-.19*x+.0056*x*x
      const blend=smooth(4,26,z)*(1-smooth(84,98,z))
      const inner=g(x-24.7-.065*(z-61),14.5)*g(z-64.6-.13*x,16.8)
      const across=g(x+8.4,23.5)*g(arc-61.9,16.9)
      const valley=g(x-11.2-.233*(z-58.),5.9)*g(arc-59.4,15.)
      const outer=g(x+29.1,10.9)*g(arc-59.7,14.)
      const roll=g(arc-78.5+.88*Math.sin(.17*x),4.15)*g(x+1.2,33.6)
      const trunk=g(x+20.+.204*(z-21.),15.8)*g(z-22,15.)
      restore+=lower*blend*(1.34*inner+1.04*across+.42*outer
                          -.67*valley-.85*roll+.57*trunk)
   }
   return Math.max(0,released+40*restore)
}

// Original chart centres, slopes and half widths at the lower flexion
// creases. A single arc across all five toes would put the outer hinges
// in the wrong place when the toe length sliders are used.
const stations=[
   [27.64,99.26,-.19,12.86,13.1,.072,.47],
   [ 4.12,97.82,-.11, 7.57,11.1,.091,.42],
   [-11.5,91.77,-.11, 6.83,10.2,.088,.38],
   [-24.5,84.11,-.08, 6.29, 9.6,.084,.36],
   [-37.4,76.08, .05, 6.09, 7.7,.049,.24]
]
// A plantar commissure rolls back under the web. Retain the dorsal edge
// and the attachment at the proximal joint while exposing the base of
// each toe. All tapering is applied across the actual ray, in bind space.
export function plantarDigits(p,x,y,z,k,masks){
   if(z<=48||y>=18)return
   const underside=1-smooth(4,16,y)
   const web=2.33*g(x-14.1,6.6)*g(z-89.6,10.9)
        +2.42*g(x+3.8,5.5)*g(z-88.1,10.7)
        +2.54*g(x+17.9,5.4)*g(z-81.3,9.5)
        +2.84*g(x+30.7,5.5)*g(z-74.9,8.35)
   p[2]-=underside*web*smooth(48,62,z)
   for(let j=0;j<5;j++){
      const joint=masks[j][k]
      if(joint<.002)continue
      const [cx,cz,slope,r,h,waist,gain]=stations[j]
      const along=z-cz
      const across=x-cx-along*slope
      const u=across/r
      const band=joint*(1-smooth(.6*h,1.34*h,y))*smooth(-2.1*r,-1.15*r,along)
      const throat=g(along-(j?.69*r:.19*r),.74*r)
      const cap=g(along-(j?2.13*r:1.33*r),1.02*r)
      const line=g(along-.14*across+1.28*u*u,.24*r)
      const dip=j?g(along-(j===4?.87:1.34)*r+.4*u*u,.25*r):0
      const root=g(along+.79*r,.52*r)
      const pulp=g(u,.91)
      p[0]-=band*across*(waist*throat+.031*root+.014*cap)
      p[1]+=band*pulp*(gain*(line+.52*dip)-.59*root-.24*cap)
   }
}
