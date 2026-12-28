import {smooth,exp} from './math.js'

// Each ray has its own centre line and sections in the unloaded mesh.
// Keep these in local model coordinates. No camera, timestamp or curl inputs.
const sections=[
 //    root x,     IP x,     tip x,   root z, IP z, DIP z, tip z, half-width
        [ 30.2,     29.4,     25.0,      84.7, 102.7, 102.7,129.1, 12.6],
        [  5.4,      5.3,      2.8,      85.3, 101.6, 113.6,130.4,  7.6],
        [ -9.0,    -10.1,    -12.0,      80.8,  94.9, 106.1,122.0,  6.5],
        [-22.0,    -23.8,    -24.6,      73.4,  87.1,  95.3,109.4,  6.25],
        [-35.1,    -35.6,    -34.3,      62.2,  77.8,  82.8, 93.0,  6.2]]
const g=(x,s)=>exp(-x*x/(s*s))
const web=[
   [14.7,90.8,6.1,4.6],[-3.15,88.7,5.25,5.75],
   [-16.15,80.3,5.7,4.36],[-28.75,75.9,6.24,7.43]]
export function relax(out,j,p,y,z,mask){
   const [bx,hx,tx,base,ip,dip,tip,r]=sections[j]
   const load=mask*smooth(base-23,base-5,z)
   if(load<.00001)return
   const head=smooth(ip-4,tip-5,z),root=smooth(base-6,ip,z)
   const mid=bx+(hx-bx)*root+(tx-hx)*head
   const u=(p-mid)/r
   // Taper into the shaft, retain a small lateral condyle and broaden
   // again in the distal tuft. Keep the fifth digit on its own axis.
   const where=z-ip-[.124,-.054,-.092,.17,.245][j]*(p-mid)
   const knuckle=g(where,[5.8,4.3,4.1,3.75,3.57][j])
   const waist=g(z-(base+ip)*.5,[6.8,6.3,5.5,5.5,5.7][j])
   const neck=g(z-dip+(j?.52:-2.7),[6.,4.21,3.95,3.88,3.6][j])
   const belly=g(z-tip+[13.7,8.21,8.35,7.13,6.73][j],j?7.1:10.1)
   const dx=(j===0?3.37*head-1.15*knuckle-.65*root-.57*waist:
             j===1?1.07*head-.06*knuckle+.27*root:
             j===2?.48*head-.43*knuckle:
             j===3?-.37*head-.12*root:-1.49*head-.82*knuckle-.22*root)
   const side=([.001,-.019,.018,.054,-.105][j]*knuckle-
              [.077,.122,.079,.082,.147][j]*waist-
              [.012,.082,.084,.074,.083][j]*neck+
              [.049,.038,-.025,-.026,.035][j]*belly)
   out[0]+=load*(dx+side*(p-mid))
   // Move the whole nail bed with the tuft. Length comes from either
   // side of the middle shaft. Avoid stretching the plate at the tip.
   const extra=[2.76,.04,.99,2.41,3.84][j]
   out[2]+=load*extra*smooth(base-2,dip+1.25,z)
   // Two small ridges follow the flexor side of the lesser digits.
   const sole=(1-smooth(2.8,11.5,y))*g(u,1.06)
   const upper=smooth([10,9,8,7,7][j],[20,17,16,14,12][j],y)*g(u,.84)
   const ridge=g(where+.72*u*u,1.64)
   const hinge=j?(.85*g(z-dip-.38*u+.38*u*u,1.61)):0
   const pulp=g(z-tip+(j?9.25:14.8),j?6.12:10.9)
   out[1]+=load*(upper*(1.85*knuckle+.56*neck-1.07*waist-.83*g(where-5.9,3.67))+
             sole*(.76*ridge+hinge-1.02*waist-1.35*pulp-.79*g(where-5.62,3.62)))
}
export function sulcus(out){
   const [x,y,z]=out
   if(z<29||y>41)return
   const bottom=1-smooth(5,19,y)
   let webCut=0,valley=0
   for(const [cx,cz,r,deep] of web){
      const v=g(x-cx,r)*g(z-cz,14.2)
      webCut+=deep*v
      valley+=.42*g(x-cx,2.95)*g(z-cz+5.,13.6)
   }
   out[2]-=(.79+.21*bottom)*(1-smooth(18,35,y))*webCut
   // One continuous load line running around the ball and into V.
   // Individual joints change its arc, without cutting dimples into the web.
   const rimZ=84.8+.196*x-.0107*x*x-.95*g(x-16.,6.)+.78*g(x-2.,8.)
   const rimX=smooth(-47,-33,x)*(1-smooth(35,46,x))
   const body=rimX*(1.8*g(z-rimZ,3.18)-.67*g(z-rimZ-6.15,5.71))
   // Three elevations and the oblique transition into the transverse
   // head. They merge at the margins instead of forming five dimples.
   const arch=z-.26*x+.00471*x*x
   const fore=g(arch-67.,19.)
   const head1=g(x-27.4,14.4)*g(z-64.5+.09*(x-26),15.)
   const head2=g(x-4.1,13.4)*g(arch-72.7,10.4)
   const border=g(x+26.1,15.8)*g(arch-60.2,13.2)
   const saddle=1.81*g(x-13.9-.31*(z-67.),4.95)*g(z-65.,13.8)
   const rim=1.21*g(arch-52.1-.19*x,4.4)*g(x+5.,26.)
   const under=bottom*(body+.49*valley+saddle+rim-3.39*head1-3.71*head2-3.08*border)
   out[0]+=1.49*g(x-37.,10.7)*head1-.95*border*g(x+37.,12.4)
   const tendon=g(x-28.+.348*(65.-z),5.2)+g(x-7.,3.73)+.86*g(x+7.-.123*(65.-z),3.04)+
         .73*g(x+21.-.18*(65.-z),3.06)+.59*g(x+32.-.24*(65.-z),3.95)
   const top=smooth(9,22,y)*(1-smooth(31,47,y))
   out[1]+=under+top*(tendon*(1.32*fore+1.16*g(arch-42.,26.))-valley-.46*fore)
}
