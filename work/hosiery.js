// The longitudinal section plane turns around the instep, so the same woven
// surface runs from toenails around the heel and up the leg. Distances in mm.
const TAU=2*Math.PI, R=92, elbow=Math.PI*R*.5, Y=111
const sat=x=>Math.max(0,Math.min(1,x))
const smooth=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
const exponent=x=>Math.exp(-x*x)
const dirs=56
const cs=Array.from({length:dirs},(_,i)=>Math.cos(i*TAU/dirs))
const sn=Array.from({length:dirs},(_,i)=>Math.sin(i*TAU/dirs))
export function contour(pts,idx,len,stop){
 const P=len*.05, n=pts.length/3
 const t=new Float32Array(n),v=new Float32Array(n),seen=new Uint8Array(n)
 let t0=1e6,t1=-1e6
 for(const j of idx){
  if(seen[j])continue
  seen[j]=1
  const a=P-pts[j*3+2],b=Y-pts[j*3+1]
  if(b<=0){t[j]=elbow-b;v[j]=Y-a}
  else if(a<=0){t[j]=a;v[j]=Y-b}
  else {t[j]=R*Math.atan2(a,b);v[j]=Y-Math.hypot(a,b)}
  t0=Math.min(t[j],t0);t1=Math.max(t[j],t1)
 }
 const top=Math.min(stop,t1-elbow+Y-22), end=elbow+top-Y
 if(!(end>t0+20))return null
 const rings=[t0+.06]
 while(rings[rings.length-1]<end-.01){
  const x=rings[rings.length-1],step=x<t0+12?.57:x<0?1.35:x<elbow?2.7:4.5
  rings.push(Math.min(x+Math.min(step,end-x<24?1.8:step),end))
 }
 const nr=rings.length, h=new Float32Array(nr*dirs).fill(-Infinity)
 const first=x=>{
  let a=0,b=nr
  while(a<b){let m=(a+b)>>1;if(rings[m]<x)a=m+1;else b=m}
  return a
 }
 // Slice each mesh edge only once. Collect the support function in each
 // direction, then tension the front longitudinally to bridge the toes.
 function edge(a,b){
  if(a>b)return
  if(t[a]>t[b]){let k=a;a=b;b=k}
  if(t[a]>end||t[b]<rings[0]||t[a]===t[b])return
  const dt=1/(t[b]-t[a]),dx=pts[b*3]-pts[a*3],dy=v[b]-v[a]
  for(let i=first(t[a]);i<nr&&rings[i]<=t[b];i++){
   const u=dt*(rings[i]-t[a]),x=pts[a*3]+u*dx,y=v[a]+u*dy
   for(let j=0,k=i*dirs;j<dirs;j++,k++){
    const d=x*cs[j]+y*sn[j]
    if(d>h[k])h[k]=d
   }
  }
 }
 for(let i=0;i<idx.length;i+=3){
  const a=idx[i],b=idx[i+1],c=idx[i+2];edge(a,b);edge(b,c);edge(c,a)
 }
 for(let i=0;i<nr;i++){
  if(isFinite(h[i*dirs]))continue
  let j=i
  while(j<nr&&!isFinite(h[j*dirs]))j++
  if(j===nr)j=i-1
  if(j<0)return null
  h.copyWithin(i*dirs,j*dirs,(j+1)*dirs)
 }
 for(let d=0;d<dirs;d++){
  const stack=[],H=i=>h[i*dirs+d]
  for(let i=0;i<nr&&rings[i]<P-.145*len;i++){
   while(stack.length>1){
    const a=stack[stack.length-2],b=stack[stack.length-1]
    if((H(b)-H(a))*(rings[i]-rings[b])>(H(i)-H(b))*(rings[b]-rings[a]))break
    stack.pop()
   }
   stack.push(i)
  }
  for(let k=1;k<stack.length;k++){
   let a=stack[k-1],b=stack[k]
   for(let i=a+1;i<b;i++)h[i*dirs+d]=H(a)+(H(b)-H(a))*(rings[i]-rings[a])/(rings[b]-rings[a])
  }
 }
 return {top,rings,h,P,end}
}
function sockGeometry(T,p,idx,len,code){
 const silk=code===1||code===2||code===4, lace=code===3
 const data=contour(p,idx,len,lace?149:code===4?566:code===5?281:747)
 if(!data)return null
 const {top,rings,h,P,end}=data
 const n=120,nr=rings.length, stride=n*3
 const positions=[],tex=[],faces=[],shade=[]
 const thick=silk?1.05:1.74
 const lateral=Float32Array.from({length:n},(_,k)=>Math.cos(k*TAU/n))
 const upper=Float32Array.from({length:n},(_,k)=>Math.sin(k*TAU/n))
 const coeff=Float32Array.from({length:n*dirs},(_,i)=>{
  const k=(i/dirs)|0,d=i%dirs,dot=lateral[k]*cs[d]+upper[k]*sn[d]
  return dot>.01?1/dot:10000
 })
 // Build a smooth convex section at a point on the centre line. Unlike a
 // loft of ellipses, the support field retains an asymmetric heel and toe arc.
 function ring(i,t){
  const u=end-t
  const toe=1-smooth(P-len*.32,P-len*.19,t)
  const bound=new Float32Array(dirs),leg=t>=elbow
  const pad=thick+(silk ? .4 : .38)*toe
  for(let d=0;d<dirs;d++){
   const k=i*dirs+d,prev=dirs*Math.max(0,i-1)+d,next=dirs*Math.min(nr-1,i+1)+d
   let val=h[k]
   if(i<nr-1){
    const slope=(h[next]-h[prev])/(rings[i+1]-rings[Math.max(0,i-1)])
    val+=Math.min(1.45,(Math.hypot(1,Math.min(2,Math.abs(slope)))-1)*thick*.94)*smooth(5,21,t-rings[0])
    val=Math.max(h[k]-.1,.55*val+.225*(h[prev]+h[next]))
   }
   // Stay above the convex polish surface, while keeping the sole flat.
   bound[d]=val+pad+(toe*.95)*Math.max(0,sn[d])
  }
  const cx=.5*(bound[0]-bound[dirs/2]),cy=.5*(bound[dirs/4]-bound[3*dirs/4])
  for(let d=0;d<dirs;d++)bound[d]-=cx*cs[d]+cy*sn[d]
  const radius=new Float32Array(n)
  for(let k=0;k<n;k++){
   let dist=1e6
   for(let j=k*dirs,d=0;d<dirs;d++)dist=Math.min(dist,bound[d]*coeff[j+d])
   radius[k]=dist
  }
  const a=t/R
  for(let k=0;k<n;k++){
   const A=k*TAU/n,X=lateral[k],U=upper[k]
   let r=.4*radius[k]+.24*(radius[(k+1)%n]+radius[(k+n-1)%n])+.06*(radius[(k+2)%n]+radius[(k+n-2)%n])
   let offset=0,lum=1
   if(!silk){
    // Cotton holds a few soft compressed folds immediately above the ankle.
    const phase=t-elbow+Y-101+3*Math.sin(2*A+.4)+2*Math.cos(A)
    const fold=exponent(phase/3.3)+.67*exponent((phase-11-2*X)/3.7)+.55*exponent((phase+9-4*U)/4.)
    r+=1.6*fold
    lum-=.085*fold
   }
   if(lace){
    const flounce=1-smooth(0,20,u)
    const wav=Math.cos(15*A+.2)
    r+=flounce*(6.1+2.25*wav+.68*Math.sin(30*A))+1.2*exponent((u-19)/2)
    offset=(2.2*wav+.4*Math.sin(30*A))*flounce
    lum*=.96+.04*wav*flounce
   }else if(code===5){
    r+=1.1*smooth(29,24,u)+.38*smooth(105,145,t-elbow+Y)*Math.cos(40*A)
   }else if(code===4)r+=.8*smooth(53,48,u)
   if(code>=3)r+=.62*exponent((u-1.2)/1.34)
   const x=cx+X*r,w=cy+U*r
   let y,z
   if(t<=0){y=w;z=P-t+(thick+.16)*(1-smooth(1,25,t-rings[0]))}
   else if(!leg){y=Y-(Y-w)*Math.cos(a);z=P-(Y-w)*Math.sin(a)}
   else{y=t-elbow+Y+offset;z=w-Y+P}
   positions.push(x,Math.max(-.88,y),z)
   tex.push(X,U,u)
   shade.push(lum)
  }
 }
 // Offset in the longitudinal direction to keep the closed toe rounded.
 for(let i=0;i<nr;i++)ring(i,rings[i])
 const m=nr
 // Relax fine ridges from triangulation only, preserving the high-frequency
 // cuff geometry and the asymmetric toe profile.
 for(let pass=0;pass<3;pass++){
  const tmp=Float32Array.from(positions)
  for(let row=1;row<m-3;row++){
   const w=row<34?.22:.13
   for(let j=row*stride;j<(row+1)*stride;j++){
    const avg=(tmp[j-stride]+tmp[j+stride])*.5
    positions[j]+=w*(avg-tmp[j])
   }
  }
 }
 let X=0,Y0=0,Z=0
 for(let k=0;k<n;k++){X+=positions[3*k];Y0+=positions[3*k+1];Z+=positions[3*k+2]}
 const pole=positions.length/3
 positions.push(X/n,Y0/n,Z/n+.19)
 tex.push(0,0,end-rings[0]+thick+.37);shade.push(.97)
 for(let k=0;k<n;k++){
  const next=(k+1)%n
  faces.push(pole,k,next)
  for(let row=0;row<m-1;row++){
   let a=row*n+k,b=row*n+next
   faces.push(a,a+n,b,b,a+n,b+n)
  }
 }
 // Turn the upper edge back toward the leg for a real hem thickness.
 if(code>=3){
  const first=(m-1)*n,lip=positions.length/3
  for(let k=0;k<n;k++){
   const a=(first+k)*3
   const depth=lace?1.32:code===4?1.5:2.
   positions.push(positions[a]-depth*lateral[k],positions[a+1]-.38,positions[a+2]-depth*upper[k])
   tex.push(lateral[k],upper[k],.42);shade.push(.88)
   const q=(k+1)%n
   faces.push(first+k,lip+k,first+q,first+q,lip+k,lip+q)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('courses',new T.Float32BufferAttribute(tex,3))
 g.setAttribute('knitAO',new T.Float32BufferAttribute(shade,1))
 g.setIndex(faces);g.computeVertexNormals()
 return g
}

function textile(T,code,len,side){
 const silk=code===1||code===2||code===4,lace=code===3
 const mask=code===1?0x211f24:code===2?0xd5a083:code===3?0xfffbf5:code===4?0x1c1b23:0xfff4dd
 const mat=new T.MeshPhysicalMaterial({
  color:mask,roughness:silk?.50:.81,metalness:0,
  sheen:silk?.56:.36,sheenRoughness:silk?.39:.82,
  sheenColor:new T.Color(silk?(code===2?0xffedd8:0x969396):0xfff8f3),
  specularIntensity:silk?.4:.14,
  transparent:silk||lace,depthWrite:!silk,side:silk?T.FrontSide:T.DoubleSide,
  envMapIntensity:silk?.68:.35
 })
 mat.name=['','Moire noir','Voile','Ivory lace','Smoke welt','Butter rib'][code]
 mat.customProgramCacheKey=()=> 'atelier-knit-v3-'+code
 mat.onBeforeCompile=s=>{
  const vary='varying vec3 vCourses;varying vec3 vClothPos;varying float vKnitAO;\n'
  s.vertexShader=vary+'attribute vec3 courses;attribute float knitAO;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCourses=courses;vClothPos=position;vKnitAO=knitAO;')
  s.uniforms.footSpan={value:len}
  s.uniforms.sockSide={value:side}
  s.fragmentShader=vary+ 'uniform float footSpan;uniform float sockSide;\n#define KNIT_TYPE '+code+'\n'+s.fragmentShader
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>', `
   #include <normal_fragment_maps>
   vec3 cp=vClothPos;
   vec2 radial=normalize(vCourses.xy+vec2(.00001));
   float phi=atan(radial.y,radial.x);
   float px=max(.001,length(fwidth(cp))*0.57);
   float knitAA=1.-smoothstep(.15,.62,px);
   float u=vCourses.z;
   float h=cp.y;
   float footZone=1.-smoothstep(56.,83.,h);
   float shoeToe=cp.z/footSpan+.095*(.5-cp.x*sockSide/100.);
   float toeEdge=smoothstep(.384,.401,shoeToe)*footZone;
   float seam=exp(-pow(abs(shoeToe-.401)*245.,2.))*footZone;
   float strengthened=(1.-smoothstep(-.43,-.31,cp.z/footSpan))*(1.-smoothstep(21.,60.,h));
   float edgeView=pow(1.-abs(dot(normal,normalize(vViewPosition))),.72);

   float yarnId=phi*116.;
   float micro=sin(9.82*u+sin(yarnId))*.55+.45*cos(yarnId+sin(11.*u));
   float stitch=cos(phi*92.+1.32*sin(u*6.2));
   float fleck=fract(sin(dot(floor(cp*3.1),vec3(44.71,8.73,39.23)))*191.31)-.5;
   float lightness=vKnitAO;
   #if KNIT_TYPE == 1 || KNIT_TYPE == 2 || KNIT_TYPE == 4
    float density=.485;
    #if KNIT_TYPE == 2
     density=.28;
    #elif KNIT_TYPE == 4
     density=.675;
    #endif
    float reinforcement=max(toeEdge*.19+.11*seam,strengthened*.16);
    density+=reinforcement+edgeView*.28+.095*micro*knitAA+.07*fleck*knitAA;
    // Knit tension is greatest over the kneecap and top of the toes.
    density-=.038*smoothstep(348.,451.,h)*(1.-smoothstep(486.,536.,h));
    lightness*=1.+(.20*stitch+.24*fleck)*knitAA;
    roughnessFactor=clamp(roughnessFactor+knitAA*micro*.11+.06*reinforcement,.24,.81);
    #if KNIT_TYPE == 4
     float welt=1.-smoothstep(49.,51.,u);
     float trim=1.-smoothstep(.54,1.6,abs(u-44.));
     float braid=cos(phi*34.+.41*sin(u*.71))*cos(u*.48);
     float diamond=abs(fract(phi*5.73+.5)-.5)*2.+abs(fract((u-22.)/18.+.5)-.5)*2.;
     float openwork=(1.-smoothstep(.42,.61,diamond))*smoothstep(4.,8.,u)*(1.-smoothstep(35.,40.,u));
     density=mix(density,.97-.172*openwork+.023*braid,welt);
     lightness*=1.-.18*welt+.28*trim+.12*welt*braid;
     roughnessFactor=mix(roughnessFactor,.67,welt);
    #endif
    diffuseColor.a=clamp(density,.12,.99);
   #else
    float rib=smoothstep(61.,119.,h)*(.52+.48*cos(phi*40.+.22*sin(h*.24)));
    lightness*=.98+.10*stitch*knitAA+.099*fleck*knitAA-.064*seam;
    roughnessFactor=clamp(roughnessFactor+knitAA*micro*.1,.47,.94);
    #if KNIT_TYPE == 3
     float ruffle=1.-smoothstep(17.,20.,u);
     float trim=exp(-pow(abs(u-18.)*.61,2.))+.67*exp(-pow(abs(u-1.)*.8,2.));
     vec2 uvL=vec2((fract(phi*2.38732415+.5)-.5)*1.58,(u-9.)/9.);
     float rose=length(uvL)-.45-.12*cos(5.*atan(uvL.y,uvL.x));
     float rosette=1.-smoothstep(.06,.16,abs(rose));
     float eyelet=1.-smoothstep(.09,.20,length(uvL));
     float net=pow(abs(cos(phi*61.+u*1.4)*cos(phi*61.-u*1.4)),.71);
     float lattice=clamp(.17+.60*net+.69*rosette+.94*trim-.3*eyelet,.035,1.);
     diffuseColor.a=mix(1.,lattice,ruffle);
     lightness*=1.-.055*rib-.13*trim+.1*rosette*ruffle;
     // Alternating rows of pointelle eyelets below the lace.
     vec2 purl=vec2(fract(phi*3.82+.5*floor(h/9.))-.5,fract(h/9.)-.5);
     float hole=(1.-smoothstep(.061,.15,length(purl)))*smoothstep(65.,84.,h)*(1.-ruffle);
     diffuseColor.a*=1.-.49*hole;
     lightness-=.14*hole;
    #else
     float welt=1.-smoothstep(24.,26.,u);
     float pairStripe=(1.-smoothstep(1.1,1.56,abs(u-9.)))+(1.-smoothstep(.71,1.11,abs(u-15.5)));
     diffuseColor.rgb*=mix(vec3(1.),vec3(.22,.14,.11),pairStripe);
     lightness*=1.-.14*rib-.08*welt;
    #endif
   #endif
   diffuseColor.rgb*=max(.5,lightness);
   `)
 }
 return mat
}

export function makeHosiery(T,{side=1,points,indices,length=240,width=92,style=0,sock=0}){
 const group=new T.Group()
 group.name='Hosiery'
 const code=Number(sock)
 if(!code||!points?.length||!indices?.length)return group
 const geom=sockGeometry(T,points,indices,length,code)
 if(!geom)return group
 const mat=textile(T,code,length,side)
 const mesh=new T.Mesh(geom,mat)
 mesh.name=mat.name
 mesh.castShadow=code===3||code===5
 mesh.receiveShadow=true
 group.add(mesh)
 return group
}
