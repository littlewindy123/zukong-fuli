function shapeBody(p,c,level){
 const g=t=>Math.exp(-t*t),reach=levels[level]
 for(let j=0;j<p.length;j+=3){
  let x=p[j],y=p[j+1],z=p[j+2],s=Math.sign(x),u=Math.abs(x)
  const plantar=1-smooth(.055,.127,y),mid=g((z-.059)/.049),hind=g((z+.014)/.045),axis=.131+.147*z
  const medial=1-smooth(axis-.034,axis+.015,u)
  const band=smooth(.011,.046,z)*(1-smooth(.074,.121,z))
  const raised=g((y-.035)/.047)
  u+=(u-axis)*plantar*(mid*c.waist*.010+hind*c.hind*.010)
  u+=medial*band*c.arch*.000052*plantar
  y+=band*medial*plantar*c.arch*.000125*(1-smooth(.018,.048,y))*smooth(-.002,.012,y)
  y+=c.rise*.000090*mid*plantar*smooth(.02,.065,y)
  const shin=smooth(.055,.165,y)
  if(y>.044){
   const ankle=g((y-.124)/.074),lower=g((y-.31)/.118),upper=smooth(.471,.69,y)
   const centerX=.132-.008*smooth(.14,.31,y)-.027*smooth(.32,.68,y)
   const centerZ=-.006-.004*g((y-.31)/.1)+.038*smooth(.345,.64,y)
   const grow=1+.01*(ankle*c.ankleSize+lower*c.calf+upper*c.thigh)
   u=centerX+(u-centerX)*((1-shin)+shin*grow*(.5+47/c.width))
   z=centerZ+(z-centerZ)*((1-shin)+shin*grow*(.5+122/c.length))
   z-=.0007*c.calf*lower*shin
  }
  p[j]=s*u;p[j+1]=y+Math.max(0,y-.12)*c.legLength*.01;p[j+2]=z
 }
}
function activeIndex(arr,ref,which,s){
 const ids=[],rim=new Map(),upper=edgeLimits[which]
 for(let j=0;j<arr.length;j+=3){
  let a=arr[j],b=arr[j+1],c=arr[j+2]
  if(ref[3*a]*s>=0||Math.max(ref[a*3+1],ref[b*3+1],ref[c*3+1])>upper)continue
  ids.push(a,b,c)
 }
 return {index:new T.Uint32BufferAttribute(ids,1)}
}
