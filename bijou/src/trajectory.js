// Shape-preserving Hermite interpolation. A zero endpoint velocity
// permits a separate return interval without an impulse at the loop.
export function trajectory(samples,rate,returnFrames){
 const last=samples.length-1
 const duration=(samples.length+returnFrames)/rate
 const slopes=samples.map((row,i)=>row.map((v,j)=>{
    if(!i||i===last)return 0
    const a=v-samples[i-1][j],b=samples[i+1][j]-v
    return a*b<=0?0:2*a*b/(a+b)
 }))
 function at(seconds){
    const t=(seconds%duration)*rate
    const i=Math.min(last,Math.max(0,Math.floor(t))),j=i===last?0:i+1
    const r=j?t-i:(t-i)/(duration*rate-i)
    const a=r*r*(3-2*r),b=r*(r-1)*(r-1),c=r*r*(r-1)
    return k=>samples[i][k]*(1-a)+samples[j][k]*a+slopes[i][k]*b+slopes[j][k]*c
 }
 return {at,duration}
}
