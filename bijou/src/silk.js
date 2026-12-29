import * as T from 'three'
import {V,M,clamp,smooth,cos,sin,PI,TAU,max,min,sqrt,mesh,uni} from './math.js'

// A knit toe box cannot descend into five individual gaps. Measure a posed
// transverse support function in the moving forefoot frame, then remove
// concavities along each strand before weaving the closed toe.
const K=52,N=120,L=88,cosT=Array.from({length:K},(_,i)=>cos(i*TAU/K)),sinT=Array.from({length:K},(_,i)=>sin(i*TAU/K))
// Allow for the loaded skin below the foot without inflating the top.
const easeUnder=sinT.map(y=>.67+.29*max(0,-y))
const cx=Array.from({length:N},(_,j)=>cos(j*TAU/N)),sy=Array.from({length:N},(_,j)=>sin(j*TAU/N))
// Store just the half-circle of support planes facing each yarn ray.
const planes=new Uint8Array(N*K/2),co=new Float32Array(planes.length)
for(let i=0;i<N;i++){
 const start=Math.floor(i*K/N-K*.25)+1+K
 for(let j=0;j<K/2;j++){
   const k=i*K/2+j,d=(start+j)%K
   planes[k]=d;co[k]=1/Math.max(.0001,cx[i]*cosT[d]+sy[i]*sinT[d])
 }
}
// The rows get closer near the tip. Index their exact rounding boundaries
// once, then finish from the lower bin without taking a power per probe.
const station=r=>1-(1-r/(L-1))**1.43
const az=Array.from({length:L},(_,i)=>station(i))
const cuts=Float64Array.from({length:L},(_,i)=>i===L-1?Infinity:station(i+.5))
const bins=512,firstRow=new Uint16Array(bins+1)
for(let i=0,r=0;i<=bins;i++){
 while(i/bins>=cuts[r])r++
 firstRow[i]=r
}
const gradient=`
vec3 dye(float code){
 if(code>9.5)return vec3(.158,.071,.049);
 if(code>8.5)return vec3(.019,.009,.012);
 if(code>7.5)return vec3(.038,.023,.048);
 if(code>6.5)return vec3(.861,.586,.335);
 if(code>5.5)return vec3(.079,.186,.305);
 if(code>4.5)return vec3(.285,.026,.069);
 if(code>3.5)return vec3(.931,.938,1.);
 if(code<1.5)return vec3(.907,.857,.823);
 return code<2.5?vec3(.128,.112,.133):vec3(.023,.018,.024);
}
float lacework(vec3 p){
 float w=length(fwidth(p));float aa=1.-smoothstep(.093,.49,w*.83);
 float a=(p.x+.38*p.y)*11.5,b=p.z*10.45+.56*p.x-9.8*p.y;
 float row=sin(b+sin(a)*1.2)*.48+cos(a+.9*sin(b))*.47;
 float wool=fract(sin(dot(floor(p*2.51),vec3(44.71,8.73,39.23)))*191.31)-.5;
 return row*aa+.43*wool*(.44+.56*aa);
}
// Follow the curved foot-to-calf axis in material space. An integral
// number of repeats closes the print on the back, including when mirrored.
// Use unwrapped gradients for filtering, so the angle seam stays invisible.
vec2 repeatUV(vec3 p,float code){
 float y=p.y-14.-15.*(1.-smoothstep(12.,64.,p.z)),z=p.z+71.;
 float shin=smoothstep(-76.,45.,y-z);
 float face=(y+z-sqrt((y-z)*(y-z)+790.))*.5;
 float x=p.x-mix(2.,8.,shin);
 float turn=atan(x+.00001,face*mix(1.41,1.,shin))*.15915494309;
 // Unroll opposite sides of the sole in opposite directions. Follow the
 // arch centreline and move the angular seam away from the laid pattern.
 // The lateral arch turns down before the flat sole. Extend the diamond
 // transition over that curve so adjacent columns do not double back.
 float lower=-10.;
 if(code>5.5&&code<6.5)lower-=10.*smoothstep(18.,30.,-x)*(1.-smoothstep(34.,55.,p.z));
 float planar=sign(x)*mix(.5-abs(x)/212.,abs(x)/212.,smoothstep(lower,10.,y));
 float unroll=smoothstep(-59.,37.,p.z)*(1.-smoothstep(70.,108.,p.y));
 turn=mix(turn,planar,unroll);
 float onFoot=mix(.42,.873,smoothstep(5.,44.,p.z));
 return vec2(turn,.873*(p.y-p.z-85.)-onFoot*y*unroll);
}
float threadLine(float offset,float halfWidth,float aa){
 return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(offset));
}
float netting(vec2 st,float width,float aa){
 vec2 d=abs(fract(vec2(st.x+st.y,st.x-st.y)+.5)-.5);
 return threadLine(min(d.x,d.y),width,aa);
}
// Two continuous families of yarn. Around the shin the angular chart
// closes after a whole number of repeats. Around the ball, unroll the
// flattened cross section and let the toe sheet span the gaps as one piece.
vec2 fishnetUV(vec3 p,float softNet){
 float y=p.y-(29.7-14.8*smoothstep(-60.,45.,p.z));
 float z=p.z+68.;
 float d=z-y;
 float stem=1.-smoothstep(-78.,84.,d);
 float x=p.x-mix(1.5,6.1,stem);
 float face=(y+z-sqrt(d*d+510.))*.5;
 // Keep weft length monotone around the outside of the heel. An even
 // repeat count mirrors the same pair of strands around the underside.
 float turnRadius=65.+max(0.,-face)*1.36;
 float lon=d+face*d/sqrt(d*d+turnRadius*turnRadius);
 float flatten=smoothstep(-73.,44.,p.z)*(1.-stem);
 float band=p.z-.212*p.x+.0039*p.x*p.x;
 // Ease the fold of the flattened toe instead of reflecting the chart
 // through a sharp corner at the outside of the metatarsal heads.
 float radius=5.4*smoothstep(24.,51.,band);
 float angle=atan(x+.00001,sqrt(face*face+radius*radius)*(1.+1.12*flatten));
 float turn=(angle+.146*flatten*sin(2.*angle))*.15915494309;
 float toe=smoothstep(25.,82.,band);
 float cap=smoothstep(68.,104.,band);
 float mid=p.y-7.36-.047*p.x;
 float across=x/195.;
 // Carry the columns right around the edge where a tube is sealed flat.
 // Absolute height folds the chart without switching the diamond phase.
 turn=mix(turn,across,toe);
 lon=mix(lon,z-.055*y,toe)+cap*(5.6-.73*sqrt(mid*mid+2.25));
 if(softNet>.5){
    // On the compact last the foot turns into the calf sooner. Give
    // the heel extra rows, retaining the phase at the flatter toe cap.
    lon+=16.7*(tanh(d/71.)-1.)*(1.-toe);
    // Maintain row spacing around the arch. A chart based on the
    // changing height of the inside arch pinches at its highest point.
    float sheet=smoothstep(38.,90.,band);
    float waist=(p.z+9.-.10*p.x)/43.;
    float bridge=(3.25+7.45*smoothstep(-14.,29.,p.x))*exp(-waist*waist);
    float acrossFace=mix(face-bridge,mid,sheet);
    float theta=atan(x+.00001,acrossFace*(1.+.45*flatten));
    float wrap=(theta+.122*flatten*sin(2.*theta))*.15915494309;
    float panel=acrossFace>=0.?across:sign(x+.00001)*.5-across;
    turn=mix(wrap,panel,sheet);
    float arch=smoothstep(-96.,-26.,p.z)*(1.-smoothstep(19.,60.,p.y));
    lon=mix(lon,z-.055*y,.77*arch*(1.-sheet));
 }
 return vec2(turn,lon);
}
// Analytic coverage retains fine strands when the camera pulls away.
// The minima of the signed distances are the interlocking knots.
vec3 meshYarn(vec3 p,float code,float weight,float softNet){
 bool fine=code>9.5;
 vec2 pitch=fine?vec2(18.,.0815):vec2(12.,.057);
 if(softNet>.5)pitch=fine?vec2(18.,.0875):vec2(14.,.065);
 vec2 q=fishnetUV(p,softNet)*pitch;
 vec2 phase=vec2(q.x+q.y,q.x-q.y);
 vec2 d=abs(fract(phase+.5)-.5);
 vec2 px=clamp(fwidth(d)*.60,.004,.255);
 float w=mix(.014,fine?.047:.039,weight);
 float knot=(1.-smoothstep(.009,.081,max(d.x,d.y)));
 vec2 size=vec2(w+.009*knot);
 if(softNet>.5){
   // The two strands have different longitudinal coordinates. Modulate
   // their radii gently in cloth space, keeping all crossings fixed.
   vec2 run=phase.yx;
   vec2 twist=sin(9.425*run+.45*sin(3.14*run));
   size*=1.+.044*twist+.049*knot;
   // Sub-pixel AA plus a short, physical feather at inspection distance.
   px=min(vec2(.255),sqrt(px*px+size*size*.17));
 }
 vec2 cover=clamp((min(d+px,size)-max(d-px,-size))/(2.*px),0.,1.);
 float fill=1.-(1.-cover.x)*(1.-cover.y);
 float filament=1.-smoothstep(.002,w+.5*min(px.x,px.y),min(d.x,d.y));
 float seam=p.y-7.36-.047*p.x;
 float seamAA=clamp(.6*fwidth(seam),.04,2.);
 float hem=threadLine(seam,.29+weight*.22,seamAA)*smoothstep(78.,103.,p.z-.15*p.x+.0043*p.x*p.x);
 if(softNet>.5){
   // A low-opacity, warm contact shadow. It follows the same UV chart
   // across the skin/knit seam. Leave the centre of every diamond open.
   vec2 sd=d/max(size,vec2(.012));
   float nearLine=1.-smoothstep(.72,3.35,min(sd.x,sd.y));
   float close=1.-smoothstep(.052,.155,max(px.x,px.y));
   float penumbra=nearLine*close*(fine?.089:.11);
   float core=max(fill,hem)*(fine?.929:.873);
   fill=core+(1.-core)*penumbra;
   filament*=.86+.14*sin(8.*(phase.x+phase.y));
   return vec3(fill,filament,knot);
 }
 return vec3(max(fill,hem),filament,knot);
}
vec3 meshTint(float code,vec3 strands,vec3 light,float rim){
 vec3 tint=dye(code);
 float shine=.016*strands.y+.026*rim+.006*strands.z;
 return (tint*(.69+.24*strands.y-.14*strands.z)+vec3(shine,shine*.87,shine*.8))*
        (.38+.62*min(vec3(1.45),light));
}
// x is the local density of the pattern, y the fraction of glinting yarn.
vec2 motif(float code,vec3 p){
 vec2 uv=repeatUV(p,code);
 float footprint=max(.012,length(fwidth(p)));
 float aa=clamp(footprint*.046,.008,.22);
 if(code<5.5){
   vec2 q=uv*vec2(18.,.07692);
   q.x+=.5*mod(floor(q.y),2.);
   float d=length(fract(q)-.5);
   float dotMask=threadLine(d,.129,aa);
   return vec2(dotMask,threadLine(d-.122,.018,aa)*.41);
 }
 if(code<6.5){
   vec2 q=uv*vec2(12.,.034);
   float band=netting(q,.045,aa);
   float pin=threadLine(length(fract(q)-.5),.076,aa);
   return vec2(band,max(pin,netting(q+vec2(.115,0.),.013,aa)*.57));
 }
 if(code<7.5){
   float rib=cos(301.592895*uv.x+.052*uv.y);
   vec2 cell=uv*vec2(82.,.31);
   float fleck=fract(sin(dot(floor(cell),vec2(39.1,17.2)))*241.9);
   float sparkle=threadLine(length(fract(cell)-.5),.162,aa*2.)*smoothstep(.76,1.,fleck);
   return vec2((.5+.5*rib)*(1.-smoothstep(.54,2.4,footprint)),
             sparkle*(1.-smoothstep(1.2,3.1,footprint)));
 }
 vec2 q=uv*vec2(10.,.032);
 vec2 tile=fract(q)-.5;
 float vine=threadLine(tile.x-.185*sin(q.y*6.2831853),.026,aa*.65);
 vec2 bud=tile+vec2(.077,-.018);
 float radius=length(bud),petal=.162+.065*cos(5.*atan(bud.y,bud.x)+.5);
 float bloom=threadLine(radius-petal,.044,aa*.67);
 float heart=threadLine(radius,.077,aa*.66);
 vec2 leaf=tile*vec2(1.,1.19)+vec2(-.226,.318);
 float vein=threadLine(length(vec2(leaf.x+leaf.y,(leaf.x-leaf.y)*.38)),.071,aa*.67);
 float tulle=netting(q*3.,.052,aa*1.5)*(1.-smoothstep(1.,3.,footprint));
 return vec2(max(max(vine,vein),max(bloom,heart))+.186*tulle,heart*.56+vine*.18);
}
void figuredSilk(float code,vec3 p,float edge,float strength,inout vec3 yarn,inout float density){
 vec2 m=motif(code,p)*strength;
 if(code<5.5){
    density+=.34*m.x;
    yarn=yarn*(1.-.81*m.x)+vec3(.174,.065,.069)*m.y;
 }else if(code<6.5){
    density+=.29*m.x;
    yarn=yarn*(1.-.58*m.x)+vec3(.171,.211,.266)*m.y;
 }else if(code<7.5){
    density+=.062*m.x;
    yarn+=vec3(1.,.784,.409)*(.054*m.x+(.44+1.81*edge)*m.y+.119*edge);
 }else{
    density+=.418*m.x;
    yarn=yarn*(1.-.622*m.x)+vec3(.128,.12,.159)*m.y;
 }
}
float veilDensity(float code){
 return code<5.5?.645:code<6.5?.534:code<7.5?.411:.579;
}
`
export const knit=gradient
export const netPlanes=()=>uni(new Float32Array(K*4))
export const netCount=K
export function stockings(root,last,matrices,uniforms){
 const {g,nails}=last
 const P=g.attributes.position.array,W=g.attributes.ratio.array,B=g.attributes.ids.array
 const D=g.attributes.tissuePose.array,tissue=uniforms.tissueDrive.value
 const probes=[]
 for(let k=0;k<P.length/3;k++){
    const x=P[k*3],y=P[k*3+1],z=P[k*3+2]
    if(z<=17)continue
    // Retain the whole tip of a released pad. In the bind mesh its
    // height under load can be indistinguishable from the sole around it.
    const freeY=y-.025*g.attributes.recoil.array[4*k+3]
    // The little toe's outer ridge sits lower than the other knuckles.
    const ridge=y>12||(x<-30&&y>8)
    // A single missing sample at a loaded edge can leave the whole
    // chord inside the pad, especially during a bank or toe-off.
    const edge=Math.abs(x)>30&&y<3
    // During a deep curl the upper pads become the front of the
    // silhouette. A single skipped ridge can pierce the next yarn row.
    const crest=z>72&&y>15
    if(crest||edge||freeY<-5||(z<62&&k%2===0)||k%9===0||(y<.3||ridge)&&k%3===0)probes.push(k)
 }
 const count=probes.length+5*126
 const pts=new Float32Array(count*3)
 let num=0
 let hull=new Float32Array(K*L),stack=new Uint16Array(L)
 const geometry=new T.BufferGeometry(),points=new Float32Array((N*L+1)*3)
 let indices=[]
 for(let r=1;r<L;r++){
   for(let i=0;i<N;i++){
     const j=(i+1)%N,a=r*N,b=a-N
     indices.push(b+i,b+j,a+i,a+i,b+j,a+j)
   }
 }
 for(let i=0;i<N;i++)indices.push(L*N,(L-1)*N+i,(L-1)*N+(i+1)%N)
 geometry.setAttribute('position',new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage))
 geometry.setAttribute('yarn',new T.BufferAttribute(points.slice(),3).setUsage(T.DynamicDrawUsage))
 const normals=new Float32Array(points.length)
 geometry.setAttribute('normal',new T.BufferAttribute(normals,3).setUsage(T.DynamicDrawUsage))
 geometry.setIndex(indices)
 const material=new T.MeshStandardMaterial({color:0xffffff,roughness:.589,transparent:true,depthWrite:false})
 material.customProgramCacheKey=()=>'knit'
 material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,uniforms)
   s.vertexShader='attribute vec3 yarn;varying vec3 vYarn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvYarn=yarn;')
   s.fragmentShader=gradient+'uniform float textile,footwear,density,footResponse;varying vec3 vYarn;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     float omega=lacework(vYarn);
     float fall=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),.83);
     float line=abs(vYarn.y-6.3-.042*vYarn.x+1.22*sin(vYarn.x*.081+.55));
     float yarn=sin(5.45*vYarn.x+.324*vYarn.z);
     float reach=smoothstep(59.,86.,vYarn.z-.32*vYarn.x);
     float seam=(exp(-line*line*1.22)+.38*exp(-pow(abs(line-1.13)*2.7,2.)))*reach;
     float opaque=step(3.5,textile)*(1.-step(4.5,textile));
     seam*=(.92+.08*yarn)*mix(.23,.105,opaque);
     float a=smoothstep(36.,mix(72.,64.,opaque),vYarn.z-.229*vYarn.x);
     // Ease the visible outer layer out from under the leather bridge.
     if(footwear>.5)a*=smoothstep(69.,80.,vYarn.z-.29*vYarn.x-.31*vYarn.y);
     if(a<.025)discard;
     vec3 thread=dye(textile);
     float cloud=.85+.14*omega+.16*fall;
     outgoingLight=totalDiffuse*thread*cloud+totalSpecular*.21+thread*seam*.62;
     outgoingLight+=vec3(.09,.084,.08)*seam;
     outgoingLight+=vec3(.099,.081,.085)*fall*(.71+.25*omega);
     outgoingLight=clamp(outgoingLight,vec3(0.),vec3(5.));
     float stretch=textile<1.5?(1.-smoothstep(4.,21.,vYarn.y)):0.;
     outgoingLight+=thread*vec3(.195,.158,.147)*stretch;
     if(opaque>.5){
       vec3 light=max(totalDiffuse,vec3(.43,.466,.498));
       outgoingLight=thread*(.219+light*.787)*(.962+.103*omega+.122*fall)+totalSpecular*.24+seam*.19;
     }
     diffuseColor.a=a*mix(clamp(.487-.139*stretch+.149*omega+.218*fall+.139*seam+(density-.56)*.641,.109,.91),clamp(.89+.161*density,.89,.999),opaque);
     if(textile>8.5){
       vec3 threadMask=meshYarn(vYarn,textile,density,footResponse);
       outgoingLight=meshTint(textile,threadMask,totalDiffuse,fall);
       float join=smoothstep(49.,56.,vYarn.z-.229*vYarn.x);
       if(footwear>.5)join*=a;
       diffuseColor.a=threadMask.x*join*(.946+.048*threadMask.z);
     }else if(textile>4.5){
       float band=vYarn.z-.229*vYarn.x;
       float cap=smoothstep(75.,86.,band);
       float rim=exp(-.69*abs(band-76.))+.48*exp(-1.24*abs(band-79.));
       float veil=veilDensity(textile)+.071*omega+.139*fall+(density-.56)*.64;
       veil+=.161*cap+.106*rim;
       // The fitted layer carries the print. The top layer is a plain
       // reinforced cap, so the pattern cannot double at oblique angles.
       veil*=mix(.123,1.,smoothstep(56.,78.,band));
       outgoingLight*=1.-.128*rim;
       outgoingLight+=thread*(.082*cap+.07*rim);
       diffuseColor.a=a*clamp(veil,.048,.987);
     }
     #include <opaque_fragment>`)
 }
 const sock=mesh(root,geometry,material,0,0,0,false)
 sock.visible=false;sock.frustumCulled=false;sock.renderOrder=2
 // Keep the transparent layer's coverage in the off-screen colour buffer.
 // The focus pass can use it to avoid defocusing silk over distant scenery.
 // Preserve skin depth under the veil, including at the soft upper seam.
 material.blendSrc=T.SrcAlphaFactor;material.blendDst=T.OneMinusSrcAlphaFactor
 material.blendSrcAlpha=T.ZeroFactor;material.blendDstAlpha=T.OneMinusSrcAlphaFactor
 const inv=matrices.map(M)
 const snapshot=matrices.map(M),previousTissue=tissue.clone(),free=M()
 let version=-1,lastWear=-1
 function setNormals(m){
   // The yarn is a regular lattice. Its two finite differences give the
   // actual normal across the wrap, avoiding a full indexed mesh traversal.
   for(let row=0;row<L;row++)for(let j=0;j<N;j++){
      const i=3*(row*N+j)
      const left=j===0?i+3*(N-1):i-3,right=j===N-1?i-3*(N-1):i+3
      const before=row?i-3*N:i,after=row===L-1?N*L*3:i+N*3
      const ax=points[right]-points[left],ay=points[right+1]-points[left+1],az=points[right+2]-points[left+2]
      const bx=points[after]-points[before],by=points[after+1]-points[before+1],bz=points[after+2]-points[before+2]
      const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx
      const r=1/Math.sqrt(Math.max(.0000001,x*x+y*y+z*z))
      normals[i]=x*r;normals[i+1]=y*r;normals[i+2]=z*r
   }
   normals[N*L*3]=m[8];normals[N*L*3+1]=m[9];normals[N*L*3+2]=m[10]
   geometry.attributes.normal.needsUpdate=true
 }
 function update(code){
   sock.visible=code>0&&uniforms.footwear.value<2.5
   const side=code>8?T.DoubleSide:T.FrontSide
   if(material.side!==side){material.side=side;material.needsUpdate=true}
   material.depthWrite=code===4
   material.blending=code===1?T.CustomBlending:T.NormalBlending
   if(!sock.visible)return
   if(lastWear===uniforms.footwear.value&&version===last.version&&previousTissue.equals(tissue)&&
      snapshot.every((p,i)=>p.equals(matrices[i])))return
   version=last.version;lastWear=uniforms.footwear.value;snapshot.forEach((p,i)=>p.copy(matrices[i]))
   previousTissue.copy(tissue)
   free.copy(matrices[1]).invert()
   for(let j=0;j<matrices.length;j++)inv[j].multiplyMatrices(free,matrices[j])
   let end=0;num=0
   for(let v=0;v<probes.length;v++){
      // Match form.js restPoint() before skinning. The plantar pads bulge
      // during a curl even when their joint transforms have barely moved.
      const j=probes[v],p=3*j,d=4*j,drive=tissue.getComponent(D[d+3])*.025
      const x=P[p]+(D[d]-128)*drive,y=P[p+1]+(D[d+1]-128)*drive,z=P[p+2]+(D[d+2]-128)*drive
      let X=0,Y=0,Z=0
      for(let k=d;k<d+4;k++){
        if(!W[k])break
        const m=inv[B[k]].elements,w=W[k]/255
        X+=(m[0]*x+m[4]*y+m[8]*z+m[12])*w
        Y+=(m[1]*x+m[5]*y+m[9]*z+m[13])*w
        Z+=(m[2]*x+m[6]*y+m[10]*z+m[14])*w
      }
      const pad=g.attributes.recoil.array[d+3]
      if(!lastWear&&pad){
        const line=matrices[1].elements
        const height=line[1]*X+line[5]*Y+line[9]*Z+line[13]
        const lift=pad*.025*smooth(.18,13.4,height)
        for(let k=d;k<d+4;k++){
          if(!W[k])break
          const m=inv[B[k]].elements,q=lift*W[k]/255
          X-=m[4]*q; Y-=m[5]*q; Z-=m[6]*q
        }
      }
      // Compare in the same precision as pts. A point exactly on the
      // boundary can otherwise switch rows after the inverse transform.
      if(Math.fround(Z)<21)continue
      pts[num++]=X;pts[num++]=Y;pts[num++]=Z;end=max(end,Z)
   }
   for(const {g,j} of nails){
     const a=g.attributes.position.array,m=inv[j].elements
     for(let k=0;k<654;k+=6){
       const x=a[3*k],y=a[3*k+1],z=a[3*k+2]
       pts[num++]=m[0]*x+m[4]*y+m[8]*z+m[12]
       pts[num++]=m[1]*x+m[5]*y+m[9]*z+m[13]
       const Z=m[2]*x+m[6]*y+m[10]*z+m[14]
       pts[num++]=Z;end=max(end,Z)
     }
   }
   const start=22
   hull.fill(-999)
   for(let k=0;k<num;k+=3){
      const x=pts[k],y=pts[k+1],z=pts[k+2]
      const f=clamp((z-start)/(end-start))
      let r=firstRow[Math.floor(f*bins)]
      while(f>=cuts[r])r++
      const row=r*K
      // Opposite support planes share one projection with opposite signs.
      for(let j=0;j<K/2;j++){
         const h=x*cosT[j]+y*sinT[j]
         if(h>hull[row+j])hull[row+j]=h
         if(-h>hull[row+j+K/2])hull[row+j+K/2]=-h
      }
   }
   // A taut silk membrane skips hollows between toes, including during a fan.
   for(let j=0;j<K;j++){
      let n=0
      for(let r=0;r<L;r++){
         if(hull[r*K+j]<-990)hull[r*K+j]=r===0?hull[K+j]:hull[(r-1)*K+j]
         while(n>1){
            const a=stack[n-2],b=stack[n-1]
            if((hull[b*K+j]-hull[a*K+j])*(az[r]-az[b])>(hull[r*K+j]-hull[b*K+j])*(az[b]-az[a]))break
            n--
         }
         stack[n++]=r
      }
      for(let k=1;k<n;k++){
        const a=stack[k-1],b=stack[k]
        for(let l=a+1;l<b;l++)hull[l*K+j]=hull[a*K+j]+(hull[b*K+j]-hull[a*K+j])*(az[l]-az[a])/(az[b]-az[a])
      }
   }
   // Tangent planes at the oblique join of the fitted and suspended
   // textile. A ray from the skin hits the same yarn as the outer shell.
   // Read the absolute supports before translating each row to its centre.
   const netHull=uniforms.netHull.value
   for(let j=0;j<K;j++){
      const z=52.5+.229*39*cosT[j]
      let i=firstRow[Math.floor(clamp((z-start)/(end-start))*bins)]
      i=clamp(i,2,L-3)
      const slope=(hull[(i+2)*K+j]-hull[(i-2)*K+j])/((az[i+2]-az[i-2])*(end-start))
      const at=start+(end-start)*az[i]+1.18*az[i]**5
      const t=4*j
      netHull[t]=cosT[j];netHull[t+1]=sinT[j];netHull[t+2]=-slope
      netHull[t+3]=hull[i*K+j]+easeUnder[j]-at*slope
   }
   const rpx=geometry.attributes.yarn.array
   let q=0,mx,my,mz
   for(let r=0;r<L;r++){
      const base=r*K
      mx=.5*(hull[base]-hull[base+K/2])
      my=.5*(hull[base+K/4]-hull[base+K*3/4])
      mz=start+(end-start)*az[r]+1.18*az[r]**5
      for(let j=0;j<K;j++)hull[base+j]+=easeUnder[j]-mx*cosT[j]-my*sinT[j]
      for(let i=0;i<N;i++){
         let span=150
         const arc=i*K/2
         for(let l=arc;l<arc+K/2;l++)span=min(span,hull[base+planes[l]]*co[l])
         rpx[q++]=mx+cx[i]*span;rpx[q++]=my+sy[i]*span;rpx[q++]=mz
      }
   }
   rpx.set([mx,my,mz+.16],q)
   // Compress only the contact strip. Its lowest point remains below
   // the skin (.023 mm) and above the floor. Offset along the moving
   // last's up axis to keep the weft rows ordered even at high pitch.
   // The short tail keeps distinct vertices off the same plane.
   const m=matrices[1].elements
   for(let k=0;k<rpx.length;k+=3){
      const x=rpx[k],y=rpx[k+1],z=rpx[k+2]
      const h=m[1]*x+m[5]*y+m[9]*z+m[13]
      const u=h-1.52*(1-smooth(1.52,5,h))
      const level=u>.013?u:.013/(1+(.013-u)*.22)
      const offset=(level-h)/max(m[5],.35)
      points[k]=m[0]*x+m[4]*(y+offset)+m[8]*z+m[12]
      points[k+1]=level
      points[k+2]=m[2]*x+m[6]*(y+offset)+m[10]*z+m[14]
   }
   geometry.attributes.position.needsUpdate=geometry.attributes.yarn.needsUpdate=true
   setNormals(m)
 }
 return {sock,update}
}
