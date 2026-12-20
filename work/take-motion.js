const videoTakes=/*VIDEO_TAKES*/[]
function atTake(i,phase){
 const src=videoTakes[i],f=clamp(phase*src.n,0,src.n-1)
 const lo=Math.floor(f),hi=Math.min(src.n-1,lo+1),a=f-lo
 function linear(values){
   if(a<1e-5)return values[lo]
   const L=values[lo],H=values[hi]
   return L.map((v,j)=>v+a*(H[j]-v))
 }
 return {src,frame:f,tracks:src.tracks.map(linear),camera:linear(src.camera)}
}
function performTake(i,row,phase,press){
 const clip=atTake(i,phase)
 const n=row.first?0:1
 const x=clip.tracks[n]
 const control=handBlend(press)
 const base=press?toeScore(i,row.key,0,press,true):null
 const gesture=Array.from({length:5},(_,k)=>{
   const xyz=[k===0&&x.length===27?x[26]:0,x[10+k],x[15+k],x[20+k]]
   return base?xyz.map((v,j)=>v*(1-control)+base[k][j]):xyz
 })
 return {gesture,dx:x[0],dy:x[1],dz:x[2],flex:x[3],twist:x[4],bank:x[5],ballPitch:x[6],roll:x[7],sway:x[8],rock:x[9],axis:clip.src.axes[n],turn:x[25],unlocked:true}
}
function measuredCamera(i,phase,w,h){
 const data=atTake(i,phase)
 const [a,b,x,c,d,y]=data.camera
 const dx=x+(a-1)*w*.5+b*h*.5,dy=y+c*w*.5+(d-1)*h*.5
 return {scale:Math.hypot(a,c),roll:Math.atan2(c,a),dx:dx/w,dy:dy/h}
}
