import {frames,channels,rest,lens} from './glide-data.js'
import {trajectory} from './trajectory.js'

// The crossed leg was visible in the supplied recording. Only the other
// shin was visible: its planted hindfoot is staged, not tracked.
const cycle=trajectory(frames,30,44)
export const glideDuration=cycle.duration
const [yaw,elev,span,dist,x,height,depth]=lens
export const glideView={yaw,elev,span:span*1.58,dist,x,height:height-8,depth}
export function glide(side,t){
  if(!side)return {...rest,digits:rest.digits.slice()}
  const sample=cycle.at(t)
  const p={}
  for(let i=0;i<channels.length;i++)p[channels[i]]=sample(i)
  p.digits=Array.from({length:5},(_,i)=>sample(channels.length+i))
  return p
}
