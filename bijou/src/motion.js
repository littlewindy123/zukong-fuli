import {V,PI,TAU,sin,cos,rad,ease,clamp,mix,smooth,exp,max,min} from './math.js'
import {studies,lengths as studyLengths,lenses} from './studies.js'
import {glide,glideView,glideDuration} from './glide.js'
import {bloom,bloomDuration} from './flexion.js'
import {transfer,strideDuration} from './stride.js'

const zero=()=>[0,0,0,0,0]
export const legControls=['lift','pitch','roll','turn','reach','out']
export const borders=['hallux','little','gather']
export const captureRays=['trace','ray0','ray1','ray2','ray3','ray4','knuckle','distal']
export const manual=()=>({digits:zero(),fan:0,heel:0,hallux:0,little:0,gather:0})
export const moods=[
 {digits:zero(),fan:0,heel:0},
 {digits:[11,9,7,5,6],fan:94,heel:0},
 {digits:[-46,-73,-76,-71,-58],fan:16,heel:9},
 {digits:[60,-18,-22,-23,-14],fan:40,heel:0},
 {digits:[26,8,6,2,0],fan:11,heel:22}
]
const empty=()=>({x:0,z:0,yaw:0,base:0,bend:0,shin:0,bank:0,sway:0,twist:0, ...manual()})
export function initial(){
 return [
   {...empty(),x:-55,z:42,yaw:9.8,shin:-2.35,sway:.35},
   {...empty(),x:44,z:55,yaw:-6.2,shin:1.2,sway:.1},
 ]
}
export const blend=(a,b,k)=>{
 let p=empty()
 for(const key in p)p[key]=key==='digits'?a.digits.map((v,i)=>mix(v,b.digits[i],k)):mix(a[key]||0,b[key]||0,k)
 if(a.trace||b.trace)for(const key of captureRays)p[key]=mix(a[key]||0,b[key]||0,k)
 if(a.foldRetake||b.foldRetake)p.foldRetake=mix(a.foldRetake||0,b.foldRetake||0,k)
 return p
}
function suspended(f,t){
 // One leg crosses in front of the other. Keep their knee planes separated in depth.
 // Phase offsets propagate from the ankle to the outer three toe joints.
 const a=TAU*t/5.6,step=.5+.5*cos(a-.32)
 const beat=(at,band)=>exp((cos(a-TAU*at/5.6)-1.)*band)
 const lift=beat(.59,9.1),sweep=beat(2.12,5.2),back=beat(3.12,3.26)
 const quiet=beat(4.62,4.45)
 const reach=.5-.5*cos(a*2+.12)
 const phase=f?1.4:.11
 const curl=sin(a*2+phase+.43)
 const wave=zero().map((_,j)=>clamp((j===0?34:4)+18.*sin(2*a-.34*j+phase)-28*curl+6*cos(a+.22*j),-49,61))
 return f?{
   ...empty(),x:-61+8.5*sin(a-.21)-17*back,z:-43+12*cos(a-.3)+26*back,
   base:1.2+.82*sin(a*2+.3)+5.2*back,yaw:-4.9+3.24*sin(a)-13*back,
   bend:2.1-34*back+2.9*cos(a-.4),heel:(1.-back)*(5+2.9*cos(a-.4)),
   bank:1.6*sin(a)+12.5*back,shin:-6-9*back-1.71*sin(a),sway:-17.8+1.75*sin(a-.62),twist:-1.2,
   fan:10+7*reach+46*back,digits:wave.map((x,j)=>x*.25+back*(19-j*3)+11*beat(2.91+j*.11,9))
 }:{
   ...empty(),x:80+10*sin(a-.14)+12*sweep,z:128+6*sin(a),
   base:96+5.6*sin(a-.14)+4*cos(a*2)+9*sweep+6*lift,yaw:18+5.1*sin(a-.63)+9*sweep-11*lift,
   bend:2.48+4.16*sin(a+.91)-32*lift-15*sweep-9*quiet,
   bank:13.9+5.2*cos(a-.1)+5*lift-5*back,shin:-13.6-1.98*cos(a)-2*lift,sway:26.6+2.83*sin(a-.33),
   twist:-7.3-3.4*sin(a+.38),fan:14+58*step+18*back,digits:wave.map((v,k)=>v+12*lift-14*quiet-7*sweep)
 }
}
function swayPair(i,t){
 const s=i?1:-1,w=TAU*t/6.4,k=w-i*1.13,q=.5-.5*cos(k)
 const rise=smooth(.02,.86,q)
 // A soft rocking motion at the ankle, followed by delayed toe flexion.
 return {...empty(),x:s*(62+7*sin(k*2+.36)),z:53+12*cos(k),
   base:53+18*sin(k+.33)+15*rise,
   yaw:-s*(8.3+9*cos(k)),bend:2.2-32.4*rise,
   shin:-9.86-6.87*rise,sway:s*(2.3+1.88*cos(k-.15)),
   twist:s*sin(k)*4.,bank:-s*(2+5.3*sin(k-.5)),
   fan:11+43*rise+13*cos(k*2-.5),
   digits:zero().map((_,j)=>clamp(19*sin(k*2-j*.32)+5*cos(k*3+j*.46)+rise*(19-4*j),-48,47))}
}
// A quiet weight transfer, lift, reach, heel strike, then toe-off to
// return. The planted leg never advances horizontally during its stance.
function promenade(i,t){
 const period=7.2,u=((t+(i?0:period/2))%period+period)%period,side=i?1:-1
 const p=initial()[i]
 const phase=(a,b)=>smooth(a,b,u)
 const window=(a,b,c,d)=>phase(a,b)*(1-phase(c,d))
 const go=window(.27,1.22,2.11,3.25)
 const up=window(.22,.65,.79,1.28),back=window(2.04,2.47,2.71,3.31)
 const push=window(0,.34,.39,.87)+window(1.81,2.24,2.31,2.84)
 // The forefoot starts descending before the heel settles. Ease the last
 // few degrees more slowly so the distal pads meet the floor in sequence.
 const landing=phase(.929,1.326)
 const tap=phase(.616,.95)*(1.-landing)*(.84+.16*(1-landing))
 const roll=window(2.71,3.07,3.1,3.39)
 const counter=window(3.72,4.33,6.48,7.1)
 p.base=31*up+38*back
 p.x+=side*(go*9+5*up+4*back)
 p.z+=go*58
 p.yaw+=side*(go*7.8+up*5.3+back*4.15)
 p.heel=12.9*push+3.4*roll
 p.bend=-9.87*tap+2.93*back+2.3*roll
 p.bank=-side*(up*3.4+back*5.2)
 p.shin+=4.82*push-7.91*go+counter*2.34+2.19*roll
 p.sway-=side*(1.24*counter+.23*go+.68*up+.62*back)
 p.twist+=side*(up*3.4+back*2.15)
 p.fan=12*up+16*back+9*go+5*counter
 p.digits=p.digits.map((_,j)=>12*push+tap*(29-4*j)-back*(10+2*j)+up*(6.8-2*j)-6*roll)
 return p
}
// Seated release. The shin follows most of the pitch, so lifting the sole
// toward the viewing angle only needs a small flexion through the ankle.
function relaxSole(i,t){
 const d=i?1:-1,phase=TAU*t/5.92-.77*i
 const open=.5-.5*cos(phase),settle=sin(phase-.44)
 const spread=smooth(.03,.91,open)
 const digits=zero().map((_,j)=>{
    const extend=.5-.5*cos(phase-.127*j)
    return -[17,37,43,48,47][j]+[32,43,44,43,38][j]*extend+2.8*sin(2*phase-j*.28)
 })
 const tilt=(i?-63.3:-59.8)-3.4*settle
 return {...empty(),x:d*(66+4.1*sin(phase)),z:i?26:54,
    base:(i?23:49)+4*cos(phase+.32),yaw:d*(3.3+2*sin(phase)),
    shin:tilt+17.5-1.46*settle,bend:tilt,bank:-d*(9+2.14*cos(phase)),
    sway:-d*(1.7+.72*cos(phase)),twist:d*(3.2+2*cos(phase)),
    fan:7+49*spread,digits}
}
// A separate authored seated study. Keep the heel seats on the floor.
// Shift from a relaxed curl to a hallux-led extension and then let the
// other toes follow. Both legs keep a small amount of sagittal motion.
function seated(i,t){
 const d=i?1:-1,cycle=6.8
 const phase=(t%cycle)/cycle
 const pulse=(delay,length)=>{
   const u=((phase-delay)%1+1)%1
   if(u>length)return 0
   const q=u/length
   return smooth(.02,.41,q)*(1-smooth(.53,1,q))
 }
 const turn=TAU*phase
 const lag=i?0:.148
 const first=pulse(lag+.036,.476)
 const second=pulse(i?.564:.51,i?.26:.49)
 const pull=pulse(i?.385:.57,.278)
 const settle=pulse(i?.704:.82,.265)
 const digits=zero().map((_,j)=>{
   const a=pulse(.033+lag+.014*j,.462-.006*j)
   const b=pulse((i?.573:.54)+.013*(4-j),i?.255:.388)
   const close=pulse((i?.386:.508)+.008*(4-j),.323)
   return [-8,-17,-21,-24,-22][j]+a*[48,43,40,36,32][j]*(i?1:.79)+
      b*(i?[39,18,12,9,5]:[14,29,33,34,29])[j]-close*[16,22,23,27,24][j]+
      1.7*sin(turn*2+.47*j-.25*i)
 })
 const yaw=d*(i?3.8:5.6),sx=-d*7.2
 const hx=d*(i?49:50),hz=i?34:-29
 const bend=(i?-59.4:-55.1)-6.95*first+4.93*pull-4.21*second+2.04*settle+1.05*sin(turn+2*i)
 return {...empty(),x:hx-sx*cos(yaw*rad)+144*sin(yaw*rad),
   z:hz+sx*sin(yaw*rad)+144*cos(yaw*rad),yaw,bend,
   bank:(i?-2.:3.1)+1.77*first-2.83*second+1.33*sin(turn-.46*i),
   shin:(i?-46.9:-43.1)-3.17*first+2.9*pull-1.83*second+.65*sin(turn+.61*i),
   sway:-d*(1.26+.91*first+.88*second),twist:d*(1.83+2.11*first-1.49*second),
   digits,fan:4+(i?62:54)*first+(i?22:48)*second-4*pull}
}
function take(mode,i,t){
 if(Object.hasOwn(studies,mode)){
   const p={...empty(),...studies[mode](i,t)}
   if(mode==='fold'&&i===1)p.foldRetake=1
   return p
 }
 let p=initial()[i]
 if(mode==='still')return p
 if(mode==='stride')return {...empty(),...transfer(i,t)}
 if(mode==='seated')return seated(i,t)
 if(mode==='glide')return {...empty(),...glide(i,t)}
 if(mode==='bloom')return {...empty(),...bloom(i,t)}
 const a=TAU*t/(mode==='fan'?4.18:mode==='wave'?3.83:5.86)
 const shift=i?.0:.48
 if(mode==='cross')return suspended(i,t)
 if(mode==='pair')return swayPair(i,t)
 if(mode==='sole')return relaxSole(i,t)
 if(mode==='step')return promenade(i,t)
 if(mode==='wave'){
   p.digits=p.digits.map((_,k)=>{
     let wave=sin(a-.79*k-1.1*shift)
     return 51*wave+8*sin(a*2+1.18*k)-4
   })
   p.heel=i?3.3+3.3*sin(a-.4):1.8+1.8*sin(a-.42)
   p.shin+=p.heel*.56
   p.fan=15+12*cos(a-.31)
 }else if(mode==='rise'){
   let amount=.5-.5*cos(a-shift*3.2)
   p.heel=amount*23
   p.digits=p.digits.map((_,j)=>-18*amount+sin(a+.22*j)*12)
   p.shin+=8.2*amount
   p.sway-=2.8*amount
   p.fan=6*amount
 }else if(mode==='fan'){
   let open=.5-.5*cos(a-shift)
   p.x+=i?3.2:-3.2
   p.fan=88*smooth(.05,.91,open)
   p.digits=p.digits.map((_,j)=>open*(26.-3.37*j)+10*sin(a-.28*j-shift))
   p.shin+=1.4*sin(a-.41)
   p.bank=.29*sin(a)
 }
 return p
}
export const profiles=[
 {yaw:38.9,elev:11.85,span:496,height:29.7,depth:0,dist:889,x:0},
 {yaw:7.1,elev:33,span:372,height:31,depth:34,dist:752,x:0},
 {yaw:77.1,elev:10.4,span:394,height:46,depth:-2,dist:880,x:13},
 {yaw:28,elev:27,span:222,height:24,depth:58,dist:770,x:25},
 {yaw:3,elev:7.5,span:797,height:106,depth:-4,dist:1101,x:16},
 {yaw:5,elev:8.7,span:543,height:108,depth:0,dist:997,x:0},
 {yaw:0,elev:14,span:651,height:83,depth:40,dist:1036,x:-5},
 {yaw:9.6,elev:20.7,span:698,height:64,depth:19,dist:1234,x:-4},
 {yaw:19.6,elev:10.4,span:613,height:98,depth:4,dist:972,x:-4},
 {yaw:44.3,elev:11.8,span:541,height:62,depth:16,dist:952,x:4},
 {yaw:4,elev:6.2,span:511,height:133,depth:20,dist:993,x:0},
 {yaw:27,elev:-5.4,span:515,height:89,depth:2,dist:660,x:0},
 {yaw:50,elev:16.8,span:442,height:70,depth:1,dist:681,x:0},
 {yaw:6,elev:2.7,span:460,height:116,depth:38,dist:849,x:0},
 {yaw:0,elev:1.5,span:484,height:156,depth:26,dist:800,x:0},
 glideView,...lenses
]
export function poseController(){
 let restPlacement=null
 let state=[manual(),manual()],poses=initial(),from=initial(),motion='still',previous='still',elapsed=0
 let hold=null
 let playing=false,speed=1,clock=0,fade=0,span=.5,dirty=true,fading=false,clip=null
 // Keep an editable keyframe independent of the original loop. Returning to
 // playback blends out the edits, without changing the user's standing pose.
 function latch(saved=null){
   if(motion==='still'||(hold&&!saved))return
   const sample=structuredClone(saved?.sample||poses)
   const basis=sample.map((p,i)=>({
      digits:p.digits.map(x=>clamp(Math.round(x),-80,80)),
      gather:clamp(Math.round(p.gather||0),0,100),
      hallux:clamp(Math.round(p.hallux||0),0,100),little:clamp(Math.round(p.little||0),0,100),
      heel:clamp(Math.round(p.heel),0,25),fan:clamp(Math.round(p.fan),-19,100),
      lift:clamp(Math.round(p.base),0,122),pitch:clamp(Math.round(p.bend),-28,20),
      roll:clamp(Math.round((i?-1:1)*p.bank),-12,14),turn:0,reach:0,out:0
   }))
   hold={basis,sample,edit:structuredClone(saved?.edit||basis)}
   playing=fading=false;dirty=true
 }
 function paused(i){
    const a=hold.basis[i],b=hold.edit[i],origin=hold.sample[i],p={...origin},side=i?1:-1
    p.digits=p.digits.map((x,k)=>clamp(x+b.digits[k]-a.digits[k],-84,84))
    p.fan=clamp(p.fan+b.fan-a.fan,-19,100)
    for(const key of borders)p[key]=clamp((p[key]||0)+(b[key]||0)-a[key],0,100)
    const up=b.lift-a.lift,tilt=b.pitch-a.pitch,bank=b.roll-a.roll,heel=b.heel-a.heel
    p.heel=clamp(p.heel+heel,0,30);p.base=max(0,p.base+up)
    p.z+=b.reach;p.x+=side*(b.out+2.24*b.turn+.43*Math.abs(bank))
    p.yaw+=side*b.turn;p.twist+=side*b.turn*.29
    p.bend+=tilt;p.bank-=side*bank
    p.shin+=.47*heel+.44*tilt-.065*b.reach-.021*up
    p.sway+=side*(.049*b.out+.017*up)-.048*heel
    return p
 }
 function setMode(m,at=0,reduced=false){
    hold=null
    previous=motion;motion=m
    from=structuredClone(poses)
    const arc=m==='glide'||previous==='glide'
    span=(m==='cross'||previous==='cross')?(arc||studies[m]||studies[previous]?2.34:1.49):arc?1.41:(['sole','seated','bloom','glide'].some(x=>x===previous||x===m)||studies[m]||studies[previous])?1.17:(m==='pair'||previous==='pair')?.9:.51
    fade=reduced?span:0;fading=fade<span
    elapsed=at;playing=m!=='still';dirty=true
 }
 function update(dt){
   clock+=dt
   if(playing&&!((motion==='stride'||motion==='glide'||motion==='fold')&&fading))elapsed+=dt*speed
   let moved=dirty||playing||fading
   if(fading){fade=min(fade+dt,span);fading=fade<span}
   const ext=motion==='cross',leaving=previous==='cross'&&!ext
   const source=motion==='still'
   const custom=motion==='custom'&&clip
   for(let j=0;j<2;j++){
     let p=custom?clip.read(j,elapsed):take(motion,j,elapsed)
     if(source&&restPlacement)Object.assign(p,restPlacement[j])
     if(hold)p=paused(j)
     else if(source){
       const edit=state[j];p.digits=edit.digits.slice()
       p.heel=edit.heel;p.fan=edit.fan
       for(const key of borders)p[key]=edit[key]||0
       const dir=j?1:-1,lift=edit.lift||0,pitch=edit.pitch||0,roll=edit.roll||0
       const turn=edit.turn||0,dist=edit.out||0,reach=edit.reach||0
       // The foot pivots around the ankle when yawing. Slide the ball to
       // compensate for the changing centre while the toe contact solver runs.
       p.base=lift;p.z+=reach;p.x+=dir*(dist+2.24*turn+.43*Math.abs(roll))
       p.yaw+=dir*turn;p.twist=dir*turn*.29
       p.bend=pitch;p.bank=-dir*roll
       p.shin+=.47*p.heel+.44*pitch-.065*reach-.021*lift
       p.sway+=dir*(.049*dist+.017*lift)-.048*p.heel
     }else if(ext||studies[motion]||motion==='pair'||motion==='sole'||motion==='seated'||motion==='bloom'||motion==='glide'||motion==='stride'){
       const edit=state[j];p.digits=p.digits.map((q,k)=>clamp(q+edit.digits[k],-84,84))
       p.fan=clamp(p.fan+.46*edit.fan,-10,100)
       for(const key of borders)p[key]=clamp((p[key]||0)+(edit[key]||0),0,100)
     }
     if(fading){
       const q=fade/span,k=smooth(0,1,q)
       const trans=(ext||leaving)&&previous!==motion&&!(motion==='custom'||previous==='custom')
       const flight=previous!==motion&&(motion==='glide'||previous==='glide')
       const towards=motion==='glide',time=towards?q:1-q
       // Cross passes over the right side, glide over the left. At a
       // change of sides recover a separated stance before crossing back.
       const bridge=trans&&!!(studies[motion]||studies[previous])
       const enterCross=ext?q:1-q
       const through=flight&&trans
       if(flight&&(!through||time>=.47)){
          const u=through?(time-.47)/.53:time
          const a=through?initial()[j]:towards?from[j]:p,b=towards?p:from[j]
          const wave=sin(PI*u)**2,up=smooth(.03,.81,u),travel=smooth(.31,.998,u)
          const v=blend(a,b,smooth(0,1,u))
          if(j){
             v.x=mix(a.x,b.x,travel)+24*wave
             v.z=mix(a.z,b.z,smooth(.08,.72,u))+25*wave
             v.base=mix(a.base,b.base,up)+16*wave
             v.sway=mix(a.sway,b.sway,smooth(.13,.86,u))-4.3*wave
             v.shin=mix(a.shin,b.shin,smooth(.13,.89,u))
          }else{
             v.x=mix(a.x,b.x,smooth(.48,1,u))-35*wave
             v.z=mix(a.z,b.z,smooth(.02,.57,u))
             v.bend=mix(a.bend,b.bend,smooth(.02,.55,u))
             v.shin=mix(a.shin,b.shin,smooth(.03,.57,u))
             v.base=mix(a.base,b.base,smooth(.1,.74,u))+21*sin(PI*smooth(0,.7,u))**2
             v.sway+=4.75*wave
          }
          p=v
       }else if(bridge&&enterCross<.42){
          // An elevated foot must pass behind the other toes before
          // crossing the legs. Keep the first portion fully separated.
          const v=enterCross/.42
          const a=ext?from[j]:p,b=initial()[j]
          p=blend(a,b,smooth(0,1,v))
          p.x+=(j?1:-1)*14.4*sin(PI*v)**2
       }else if(trans){
          const enter=through?1-time/.47:bridge?(enterCross-.42)/.58:enterCross
          const a=through||bridge?initial()[j]:ext?from[j]:p,b=ext?p:from[j]
          const u=smooth(.14,.96,enter),v=smooth(.02,.69,enter)
          const s=blend(a,b,u)
          // Lower a raised forefoot before the legs trade sides. Use the
          // starting angle so hand-edited and paused poses get the same arc.
          const steep=smooth(15,53,-a.bend)
          const unfold=mix(u,smooth(.02,.76,enter),steep)
          // Keep the passing heel ahead of the other toe box. A lifted
          // sole can occupy this corridor even at a modest ankle angle.
          // Both additions vanish with zero velocity at either end.
          const arcHeight=sin(PI*enter)**2
          const clearance=steep*arcHeight,raised=smooth(5,39,a.base)*arcHeight
          s.bend=mix(a.bend,b.bend,unfold)
          s.shin=mix(a.shin,b.shin,unfold)
          if(j===0){
            s.z=mix(a.z,b.z,smooth(0,.6,enter))+31*sin(PI*enter)+38*clearance+10*raised
            s.x=mix(a.x,b.x,smooth(.24,.95,enter))
            s.base=mix(a.base,b.base,v)+45*sin(PI*enter)+5*clearance
            s.sway=mix(a.sway,b.sway,smooth(.32,.99,enter))+3.6*sin(PI*enter)
          }else{
            s.z=mix(a.z,b.z,smooth(.02,.41,enter))-22*clearance-16*raised
            s.x=mix(a.x,b.x,smooth(.26,.91,enter))
            s.sway=mix(a.sway,b.sway,smooth(.38,.95,enter))-2.6*sin(PI*enter)
            s.base+=12*sin(PI*enter)
          }
          p=s
       }else p=blend(from[j],p,k)
     }
     poses[j]=p
   }
   // When the two medial borders share the same space, a planted
   // hallux has little room to fan toward its opposite. Release this
   // constraint gradually as the feet move apart or to different levels.
   if(restPlacement&&source){
     const [a,b]=poses
     const dx=b.x-a.x,dz=Math.abs(b.z-a.z)
     const near=(1-smooth(94.8,108.3,dx))*(1-smooth(5.1,52,dz))*
              (1-smooth(1,16,Math.abs(a.base-b.base)))
     a.adjacent=b.adjacent=near
   }
   dirty=false
   return moved
 }
 function change(i,key,value){
    state[i][key]=value;dirty=true
 }
 return {state,poses,setMode,change,update,latch,
   set placement(value){restPlacement=value?structuredClone(value):null;dirty=true},
   get edits(){return hold?.edit||state},
   get held(){return !!hold},
   archive(){return hold?structuredClone({sample:hold.sample,edit:hold.edit}):null},
   get mode(){return motion},get transitioning(){return fading},get moving(){return playing||fading},
   get playing(){return playing},set playing(v){
      if(v&&hold){
        from=structuredClone(poses);previous=motion;span=.39;fade=0;fading=true;hold=null
      }
      playing=!!v;dirty=true
   },
   get time(){return elapsed},set time(t){elapsed=t;hold=null;dirty=true},
   get speed(){return speed},set speed(amount){speed=amount},
   get duration(){return motion==='custom'?clip?.duration||0:({...studyLengths,cross:5.6,wave:3.83,rise:5.86,fan:4.18,sole:5.92,pair:6.4,step:7.2,stride:strideDuration,seated:6.8,bloom:bloomDuration,glide:glideDuration})[motion]||0},
   set clip(data){clip=data}, get clip(){return clip},
   mark(){dirty=true}
 }
}
