import {mix,clamp,smooth,sin,cos,TAU} from './math.js'
import {trajectory} from './trajectory.js'
import {frames,channels} from './fold-data.js'

// The phone clip is 123 frames with irregular presentation times. Each
// of the 232 samples follows the measured time rather than frame number.
// A separate 0.95 s return lets playback wrap without a hard cut.
const take=trajectory(frames,60,56)
export const lengths={fold:take.duration,lotus:9.6,rock:11.2,point:7.4,unwind:8.8}
export const studyView={lotus:16,fold:17,rock:18,point:19,unwind:14}
export const lenses=[
 {yaw:1.65,elev:4.1,span:592,dist:961,x:1,height:170,depth:37},
 {yaw:0,elev:5.6,span:593,dist:735,x:6,height:159,depth:25},
 {yaw:0,elev:5.2,span:386,dist:616,x:0,height:69,depth:71},
 {yaw:30,elev:9.1,span:537,dist:913,x:3,height:152,depth:4}
]
const wave=(t,a,b,c,d)=>smooth(a,b,t)*(1-smooth(c,d,t))
const each=f=>Array.from({length:5},(_,j)=>f(j))
function folded(i,t){
  if(i){
    const sample=take.at(t)
    const p={digits:each(j=>sample(channels.length+j))}
    for(let j=0;j<channels.length;j++)p[channels[j]]=sample(j)
    return p
  }
  // The unseen leg is staged independently and has a planted heel.
  const a=TAU*t/take.duration,rest=.5-.5*cos(a)
  return {x:-65-1.13*rest,z:-40,yaw:-12.8,base:0,bank:3.5+2*rest,twist:-2.4,
     bend:-47.6-4.6*rest,shin:-33-3.3*rest,sway:2.2,fan:10+6*rest,
     digits:each(j=>-7.-2.3*j+6.3*sin(a-j*.38))}
}

// Staggered portrait. The far leg tilts back first, the two feet answer
// one another. Place the legs at different depths rather than crossing
// the ankles by rotating the feet through the same point.
function lotus(i,s){
  const T=lengths.lotus,t=s%T,a=TAU*t/T,r=i?1:-1
  const p=(a,b,c,d,h=0)=>wave((t+T-h)%T,a,b,c,d)
  const lift=p(.16,1.68,2.34,4.05,i?0:.69)
  const fan=p(.25,1.41,2.02,3.06,i?0:.65)
  const hook=p(2.44,3.21,3.53,4.8,i?0:1.09)
  const roll=p(4.8,6.4,7.21,9.5,i?0:-.34)
  const spread=p(5.65,6.56,7.18,8.7,i?.58:0)
  const trace=p(3.55,4.76,5.06,6.38,i?.64:-.24)
  const follow=sin(a+(i?0:.81)),ease=sin(2*a)
  const digits=each(j=>{
    const open=p(.21,1.36,2.08,3.16,(i?0:.65)+j*.064)
    const close=p(2.42,3.18,3.5,4.65,(i?0:1.09)+(4-j)*.073)
    const release=p(4.51,5.13,5.56,6.19,(i?.14:.62)+j*.139)
    const tip=p(6.11,6.72,7.08,8.59,(i?.56:.04)+(4-j)*.09)
    return [-13,-5,-9,-16,-23][j]+[18,18,10,7,5][j]*open-
       [11,54,58,51,40][j]*close+[41,32,24,18,16][j]*release+
       [16,-9,-6,9,23][j]*tip+2.6*sin(2*a-j*.61+i)
  })
  const base=i?89+9*lift-9.3*hook-22.2*roll:31.5+26.3*lift-2*hook+33*roll
  const bend=(i?-63.1:-57.3)-4.7*lift+6.2*hook+3*follow-6*roll*(i?-.33:1.)
  return {x:r*((i?54.8:51.8)+.94*lift+1.42*roll+1.8*fan-.2*trace)+1.27*follow,
    z:(i?129:17)+r*(13*lift+7*trace)+3.2*ease,base,
    yaw:(i?-2.8:9.2)+r*(5.3*lift-2.8*hook+1.66*ease)+3.55*roll,
    bank:(i?6.1:5.2)-r*(4.68*roll+3*lift)+2.3*ease,
    shin:bend+14.38-1.9*hook+.59*ease,bend,
    sway:-r*(3.9+1.24*follow)+1.88*roll,
    twist:-r*(1.58+2.3*ease),fan:(i?24:29)+19*fan-19.2*hook+17.6*spread,
    digits,hallux:(i?11:22)+44*fan+31*trace+14*spread,little:6+28*lift+52*spread,
    gather:16+58*hook+15*trace+6*spread}
}

// Contact and release times from the first 10.05s of g2zz... Feet are
// balanced on their own heels here. Hand-assisted parts were left out.
function rocker(i,s){
 const t=(s%lengths.rock)*59.6622
 const sign=i?-1:1
 const p=(a,b,c,d)=>wave(t,a,b,c,d)
 const a=TAU*s/lengths.rock
 const left=p(9,30,44,61)+p(62,97,110,122)+p(131,142,157,171)
 const right=p(14,33,38,57)+p(53,77,84,101)+p(102,130,142,154)
 const swivel=p(181,214,276,335)
 const together=p(204,237,260,290)+p(385,449,470,513)
 const tuck=p(255,301,389,439)
 const alternate=i?p(402,439,478,496)+p(503,523,540,567)+p(582,599,611,642):
                     p(419,462,474,502)+p(510,542,581,622)
 const inward=i?p(11,21,27,44)+p(69,83,90,104)+p(146,167,180,198)+
     p(481,498,515,532)+p(545,558,581,604):p(117,131,145,166)+p(458,490,512,536)
 const fan=(i?right:left)+.87*alternate+.76*swivel
 const lift=(i?right:left)+.96*alternate
 const roll=.62*lift+.72*swivel+.8*tuck+.36*together
 const tilt=p(193,241,265,301)+.59*p(410,439,459,496)+.66*p(573,600,608,647)
 const delay=p(134,161,173,188)+p(329,378,397,423)
 const bend=-5.6-7*lift-18.1*tilt-5.1*swivel-6.4*tuck-5*delay
 const bank=sign*(1.63+8.9*roll-4.2*inward+1.43*sin(a*2+i))
 return {x:-sign*(54.2+2.4*tilt+3.1*roll+3.6*together),z:(i?109:121)+4*tilt+1.22*sin(a),
    yaw:sign*(1.31+.9*lift-1.81*roll),bend,bank,base:0,shin:-13.+bend*.37-2.41*roll,
    twist:sign*(-1.46+1.7*roll),sway:sign*(-3.96+2.44*tuck),fan:4+7*fan+6.6*inward,
    hallux:8+7*together,little:5*delay,gather:18+42*tuck,
    digits:each(j=>clamp(j===0?4+50*lift+28*swivel-54*inward-29*tuck+17*together:
      -7-1.7*j+(i?6:4)*lift+(15+6*j)*inward+12*together-27*tuck+
      5.8*sin(6*a-.45*j+i)-4*alternate,-76,76))}
}

// Point / flex from the side-view clip. Both knees follow through a
// short arc. Keep the ankle within the shared constraints of the last.
function point(i,s){
 const a=TAU*s/lengths.point,phase=i?0:1.14
 const t=(s+lengths.point-phase)%lengths.point
 const p=(a,b,c,d,h=0)=>wave(t-h,a,b,c,d)
 const drop=p(.05,.93,1.25,2.37),drop2=p(3.11,4.47,4.84,6.17)
 const pull=p(1.73,2.58,2.83,3.85)+p(5.24,6.16,6.57,7.32)
 const trace=p(2.72,3.69,4.93,6.89),extend=drop+.94*drop2
 const f=sin(a-phase),r=i?1:-1
 const shin=-26.2+3.27*f+3.48*extend
 const bend=shin-3.4+33.8*extend-12.3*pull
 return {x:r*(58.2+6.8*extend+3.1*pull+3.74*f),z:(i?44:82)+13.8*extend+5.14*f,
    yaw:r*(4.3+4.9*trace),base:(i?116:71)+14.4*extend-10.68*pull+6.27*f,
    bend,shin,bank:r*(4.12*trace-2.23*pull),sway:-r*(3.4+1.62*f),
    twist:r*(4.12*trace+3.25*f),fan:7+17*pull-5*extend,
    hallux:8+19*pull,little:13*pull,gather:18+22*extend,
    digits:each(j=>-6-1.86*j+pull*(27-2.26*j)-[13,22,24,19,13][j]*extend+
                       4.39*sin(3*a-.487*j+phase))}
}

// Quiet unloaded study for the window last. Each beat starts in a
// different leg. Use the same bounded ankle and digit chains as manual
// control, with a little lead from the shin before the toe pads turn.
function unwind(i,time){
  const period=lengths.unwind
  const t=((time%period)+period)%period
  const a=TAU*t/period, sign=i?1:-1
  // A minimum-jerk envelope keeps the velocity and acceleration
  // continuous as a toe reverses. A short recovery crosses the loop.
  const S=x=>{const v=clamp(x);return v*v*v*(10+v*(-15+6*v))}
  const arc=(start,peak,end,offset=0)=>{
     const q=(t-start-offset+period)%period
     if(q>=end-start)return 0
     return q<peak-start?S(q/(peak-start)):1-S((q-peak+start)/(end-peak))
  }
  const lead=i?.42:0,reply=i?0:.53
  const lift=arc(-.42,1.16,2.86,lead)
  const open=arc(.08,1.39,2.83,lead)
  const curl=arc(1.96,2.94,4.21,lead*.71)
  const reach=arc(3.31,4.78,6.22,reply)
  const turn=arc(4.18,5.43,6.58,reply)
  const ease=arc(5.76,6.91,8.46,reply*.61)
  const settle=arc(7.09,7.83,8.87,lead*.3)
  const drift=sin(a+(i?1.53:-.29)),rock=sin(2*a-.58+i*.7)
  const digits=each(j=>{
     const extension=arc(.06,1.32,2.71,lead+.069*j)
     const gather=arc(2.01,2.87,4.09,lead*.79+.062*(4-j))
     const reachTip=arc(3.49,4.96,6.14,reply+.046*j)
     const roll=arc(4.46,5.53,6.57,reply+.064*(4-j))
     const last=arc(5.94,6.88,8.42,reply*.6+.092*(4-j))
     return [-4,-9,-11,-11.5,-12][j]+(i?.91:1)*(
       [26,27,24,19,16][j]*extension-[19,39,42,40,31][j]*gather+
       [47,16,-1,-8,-12][j]*reachTip-[6,28,33,29,23][j]*roll+
       [13,23,29,31,24][j]*last-[5,9,11,10,6][j]*settle)+
       1.7*sin(2*a-.47*j+.37*i)
  })
  const shin=-51.3-3.37*lift+2.39*curl-2.64*reach+1.41*turn-1.21*ease+1.17*drift
  return {
     x:sign*(59.1+3.2*open+2.4*reach+1.7*ease+.61*rock),
     z:(i?103:76)+10.2*lift-5.9*curl+14.3*reach+4.15*drift,
     yaw:sign*((i?-5.06:-7.31)+2.38*open+4.23*turn+.96*rock),
     base:(i?34.5:39.3)+3.7*lift-3.9*curl+5.4*reach-2.4*turn+1.2*drift,
     shin,bend:shin-11.78-1.74*open+2.96*curl-1.26*reach+2.64*turn-.87*ease,
     bank:sign*((i?5.21:6.53)-1.37*open-.75*curl+1.7*turn+.79*drift),
     sway:sign*(-3.5-1.2*lift+1.83*turn+.65*rock),twist:sign*(1.3-.91*open+1.25*turn),
     digits,fan:2.4+44*open+6.1*reach+28.3*ease-1.61*curl,
     hallux:33*open+43*reach+13*ease,little:29*open+9*turn+34*ease,
     gather:6.4+48*curl+27*turn+9.4*settle
  }
}
export const studies={fold:folded,lotus,rock:rocker,point,unwind}
