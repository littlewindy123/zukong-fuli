import {samples,strideRate,stance} from './stride-data.js'
import {trajectory} from './trajectory.js'

// Compare the captured interval separately from the one-second loop return.
const cycle=trajectory(samples,strideRate,strideRate)
export const strideDuration=cycle.duration
export function transfer(i,t){
 const sample=cycle.at(t)
 if(!i)return {...stance[0],shin:sample(4)}
 const pitch=sample(0)
 return {...stance[1],heel:Math.max(0,pitch),bend:Math.min(0,pitch),bank:sample(1),
   shin:sample(2),sway:sample(3),digits:[sample(5),sample(6),sample(7),sample(8),sample(9)]}
}
