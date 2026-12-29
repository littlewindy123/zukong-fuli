import * as T from 'three'
import {segmentWeights,curlRay,count,middle} from './phalanges.js'
import {articulate} from './digit-chain.js'
import {approach} from './bailu-contact.js'
import {ankleRig,ankleWeights,supportHeight} from './ankle.js'
import {gunzipSync} from 'fflate'
import {V,M,mix,clamp,abs,cos,sin,max,min,rad,uni,exp,smooth,turn,move,RX,RY,RZ,group,mesh} from './math.js'
import {skinFinish,polish} from './surface.js'
import {anklet} from './pearls.js'
import {stockings,netPlanes} from './silk.js'
import {salon,angle as heelAngle} from './couture.js'

const read=data=>Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),s=>s.charCodeAt(0))
export function loadLast(){
 const raw=gunzipSync(read('@@MESH@@')).buffer,model=JSON.parse('@@META@@')
 const fixed=([offset,size])=>Float32Array.from(new Int16Array(raw,offset,size),v=>v/58)
 const idx=([offset,size])=>new T.BufferAttribute(new Uint32Array(raw,offset,size),1)
 const packed=([offset,size],channels=4,unit=true)=>new T.BufferAttribute(new Uint8Array(raw,offset,size),channels,unit)
 const g=new T.BufferGeometry(),spec=model.geometry
 const p=fixed(spec.p),b=packed(spec.b,4,false),w=packed(spec.w)
 let recoil=packed(spec.recoil,4,false)
 if(spec.fine){
   const low=packed(spec.fine,2,false).array,extra=Float32Array.from(recoil.array)
   for(let i=0;i<p.length/3;i++){
     const a=low[2*i],d=low[2*i+1]
     p[3*i]+=((a>>4)-8)/870;p[3*i+1]+=((a&15)-8)/870;p[3*i+2]+=((d>>4)-8)/870
     extra[4*i+3]+=((d&15)-8)/15
   }
   recoil=new T.BufferAttribute(extra,4)
 }
 const joints=model.joints.map(a=>V(...a)),ankle=joints[1]
 const samples=Array.from({length:6},()=>[]),grad=new Float32Array(2*p.length/3)
 // Redistribute shin influences over a fan of frames centred on the ankle.
 // This preserves the Achilles thickness and separates shin tilt from forefoot roll.
 for(let k=0;k<p.length/3;k++){
   const x=p[3*k],y=p[3*k+1],z=p[3*k+2],u=4*k
   if((z<30&&y>25)||y>95){
     const [f,dy,dz]=ankleWeights(y,z)
     grad[2*k]=dy;grad[2*k+1]=dz
     const lower=min(6,Math.floor(f))
     b.array.set([13+lower,14+lower,0,0],u)
     const gain=Math.round((f-lower)*255)
     w.array.set([255-gain,gain,0,0],u)
   }else{
     let sm=0
     for(let c=0;c<4;c++)sm+=w.array[u+c]
     w.array[u]+=255-sm
   }
   if(y<12){
     const id=b.array[u]
     if(id>=3&&id<=12&&w.array[u]>130){
       if(k%5===0||y<.14&&k%2===0)samples[(id-3)>>1].push(k)
     }else if(y<3)samples[5].push(k)
   }
   // At a high toe-up angle the contact moves up the back of the
   // calcaneus, beyond the small patch used for neutral standing.
   if(z<-83&&y>=3&&y<44)samples[5].push(k)
 }
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(idx(spec.i))
 g.setAttribute('ids',b);g.setAttribute('ratio',w)
 g.setAttribute('blendSlope',new T.BufferAttribute(grad,2))
 g.setAttribute('transport',packed(spec.a));g.setAttribute('tissue',packed(spec.t))
 g.setAttribute('recoil',recoil)
 g.setAttribute('tissuePose',packed(spec.tissuePose,4,false))
 g.setAttribute('tissueNormal',packed(spec.tissueNormal,3,false))
 g.computeVertexNormals()
 const nails=model.nails.map((q,i)=>{
   const a=new T.BufferGeometry()
   a.setAttribute('position',new T.BufferAttribute(fixed(q.p),3));a.setIndex(idx(q.f));a.setAttribute('uv',packed(q.uv,2))
   const surf=new Float32Array(a.attributes.position.count)
   surf.fill(1,0,674)
   a.setAttribute('glaze',new T.Float32BufferAttribute(surf,1));a.computeVertexNormals()
   return {g:a,j:q.j,center:V().fromBufferAttribute(a.attributes.position,0)}
 })
 segmentWeights(p,b.array,w.array,joints,nails)
 return {g,nails,joints,samples,slices:model.slices}
}
const bind=`
uniform mat4 bones[${count}];
uniform vec4 pressP,marbles[4];
uniform vec3 pressAxis;
uniform float pressRadius,ballCount;
attribute vec4 ids;
attribute vec4 ratio,recoil;
attribute vec2 blendSlope;
attribute vec3 weightDy,weightDz,weightDw;
attribute vec4 tissuePose;
attribute vec3 tissueNormal;
uniform vec4 tissueDrive;
attribute vec4 cheek;
uniform vec2 pressurePair;
float cushionWeight(){
 return cheek.w<.5?0.:cheek.w<1.5?pressurePair.x:pressurePair.y;
}
uniform float heelPress;
uniform float footResponse;
float response(){
 return tissueDrive[int(tissuePose.w+.01)];
}
vec3 restPoint(){
 return position+(tissuePose.xyz-128.)*(response()*.025)+(floor(cheek.xyz/256.)-128.)*(.01*cushionWeight());
}
// The blended orientation alone is not the normal of a bending surface.
// Add the skin weight derivatives to the two moving tangent directions.
vec3 skinNormal(mat4 deform,vec3 n){
 mat3 jac=mat3(deform);
 if(dot(blendSlope,blendSlope)>1.e-12){
    vec3 diff=((bones[int(ids.y+.01)]-bones[int(ids.x+.01)])*vec4(restPoint(),1.)).xyz;
    jac[1]+=diff*blendSlope.x;jac[2]+=diff*blendSlope.y;
 }else if(dot(weightDy,weightDy)+dot(weightDz,weightDz)+dot(weightDw,weightDw)>1.e-12){
    vec4 p=vec4(restPoint(),1.);
    vec3 parent=(bones[int(ids.x+.01)]*p).xyz;
    jac+=outerProduct((bones[int(ids.y+.01)]*p).xyz-parent,weightDy);
    if(ratio.z>0.)jac+=outerProduct((bones[int(ids.z+.01)]*p).xyz-parent,weightDz);
    if(ratio.w>0.)jac+=outerProduct((bones[int(ids.w+.01)]*p).xyz-parent,weightDw);
 }else return normalize(jac*n);
 vec3 lifted=cross(jac[1],jac[2])*n.x+cross(jac[2],jac[0])*n.y+cross(jac[0],jac[1])*n.z;
 return normalize(dot(lifted,lifted)>1.e-12?lifted:mat3(deform)*n);
}
uniform float footwear;
mat4 poseMatrix(){
 ivec4 i=ivec4(ids+.01);
 return bones[i.x]*ratio.x+bones[i.y]*ratio.y+bones[i.z]*ratio.z+bones[i.w]*ratio.w;
}
// A compressible surface under a finger or a marble. Evaluate displacement
// and its analytical derivative against the same kernel so the small bevel
// of displaced tissue is visible in the moving specular response.
void pressure(inout vec3 p,inout vec3 n){
 if(abs(pressP.w)<.001&&ballCount<.5)return;
 vec3 world=(modelMatrix*vec4(p,1.)).xyz;
 mat3 toLocal=transpose(mat3(modelMatrix));
 float dorsal=smoothstep(60.,90.,position.z-.47*position.x)*smoothstep(6.,13.,position.y);
 float pliable=(1.-.97*dorsal)*(1.-.41*smoothstep(52.,121.,position.y));
 if(abs(pressP.w)>.001){
    vec3 q=world-pressP.xyz;
    float scale=1./(pressRadius*pressRadius);
    float d2=dot(q,q)*scale;
    if(d2<18.){
       float m=pressP.w*pliable;
       float h=exp(-d2),rim=exp(-d2*.337);
       vec3 v=toLocal*pressAxis;
       p+=v*(h-.138*rim)*m;
       vec3 slope=toLocal*q*(-2.*scale*m*(h-.0465*rim));
       n=normalize(n-dot(n,v)*slope);
    }
 }
 for(int j=0;j<4;j++){
    if(float(j)>=ballCount)break;
    vec4 b=marbles[j];
    vec3 u=world-b.xyz;
    float d=length(u)-b.w;
    if(d<9.){
       float softness=min(1.,exp(-.327*max(0.,d)))*pliable;
       vec3 v=normalize(toLocal*u);
       p+=v*(.8*softness);
       n=normalize(n-v*.24*softness);
    }
 }
}
// Rebound along the *posed* local sole axis. A shoe remains a supporting
// surface when it lifts. Position, normals, picking and the textile share it.
float unloaded(float height){
 return (1.-step(.5,footwear))*smoothstep(.18,13.4,height);
}
// Smooth contact of a seated heel with the floor. Its rounded lower
// surface settles into a short, widening patch as the load increases.
float floorY(float y){
 float regular=max(.023,y-.13*(1.-smoothstep(.0,3.6,y)));
 if(heelPress<.001)return regular;
 float u=clamp((y+2.)*.25,0.,1.);
 return mix(regular,.023+(y>2.?y:2.*u*u),heelPress);
}
vec3 loaded(mat4 pose){
 vec3 p=(pose*vec4(restPoint(),1.)).xyz;
 p-=pose[1].xyz*(unloaded(p.y)*recoil.w*.025);
 vec3 fake=vec3(0.,1.,0.);
 pressure(p,fake);
 p.y=floorY(p.y);
 return p;
}
`
function fit(mat,matrices,settings){
 const update=mat.onBeforeCompile
 const signature=mat.customProgramCacheKey()
 mat.customProgramCacheKey=()=>signature+'-studio-bind'
 mat.onBeforeCompile=function(s,r){
   update.call(this,s,r)
   s.uniforms.bones=uni(matrices)
   for(const name of ['pressP','pressAxis','pressRadius','marbles','ballCount','footwear','tissueDrive','heelPress','footResponse','pressurePair'])s.uniforms[name]=settings[name]
   s.vertexShader=bind+s.vertexShader.replace('void main() {','void main() { \nmat4 deform=poseMatrix();')
      .replace('#include <begin_vertex>','vec3 transformed=loaded(deform);')
      .replace('#include <beginnormal_vertex>',`
        vec3 atPress=(deform*vec4(restPoint(),1.)).xyz;
        float u=unloaded(atPress.y);
        vec3 tissueSlope=(tissueNormal-128.)*(response()/300.);
        vec3 objectNormal=skinNormal(deform,normal+tissueSlope+(recoil.xyz-128.)*(u/127.)+(mod(cheek.xyz,256.)-128.)*(cushionWeight()/360.));
        // The release varies with world height. Apply its derivative
        // to the normal as a pad comes off the ground, before the heel
        // contact correction. Endpoints keep the original normal.
        if(footResponse>.5&&u>0.&&u<1.){
           float h=clamp((atPress.y-.18)/13.22,0.,1.);
           float k=recoil.w*.025*6.*h*(1.-h)/13.22;
           objectNormal.y+=k*dot(objectNormal,deform[1].xyz)/max(.05,1.-k*deform[1].y);
        }
        atPress-=deform[1].xyz*(u*recoil.w*.025);
        pressure(atPress,objectNormal);
        objectNormal.xz*=mix(1.,clamp((atPress.y+2.)*.25,.05,1.),heelPress);
        objectNormal=normalize(objectNormal);`)
 }
 return mat
}

import {edgeMotion} from './flexion.js'
// Signed bending about the local transverse axis. Ignore transverse fan,
// whole-foot rotation and camera motion. The distal and proximal skin
// folds respond to the actual transforms after grip and floor correction.
function jointAngle(parent,child){
   const a=parent.elements,b=child.elements
   const sinPitch=a[8]*b[4]+a[9]*b[5]+a[10]*b[6]
   const cosPitch=a[4]*b[4]+a[5]*b[5]+a[6]*b[6]
   return Math.atan2(sinPitch,cosPitch)/rad
}
export function makeFoot(env,last,side){
 const {scene,footprint}=env,sg=side?-1:1
 const tissue=new T.Vector4(0,0,0,0),heelPress=uni(0),settings={...env.settings,tissueDrive:uni(tissue),heelPress}
 const {g,nails,joints:J,samples}=last
 const root=group(scene),shadeRoot=group(footprint)
 root.scale.x=sg;shadeRoot.scale.x=sg
 const matrices=Array.from({length:count},M)
 const study=uni(0),bailu=uni(0)
 settings.footResponse=bailu
 settings.pressurePair=uni(last.pressure)
 const settle=approach(last,matrices,tissue)
 settings.netHull=netPlanes()
 const material=fit(skinFinish(env,side,study,bailu,settings.netHull),matrices,settings)
 const obj=mesh(root,g,material);obj.frustumCulled=false
 obj.customDepthMaterial=fit(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),matrices,settings)
 const footDepth=new T.ShaderMaterial({
   uniforms:{bones:uni(matrices),...settings},side:T.DoubleSide,
   vertexShader:bind+`
     varying float height;
     void main(){
       vec4 p=modelMatrix*vec4(loaded(poseMatrix()),1.);
       height=p.y;gl_Position=projectionMatrix*viewMatrix*p;
     }`,
   fragmentShader:`varying float height;
     void main(){
      float a=max(0.,height);
      gl_FragColor=vec4(exp(-a/2.05),exp(-a/13.4),exp(-a/51.3),1.);
     }`
 })
 const patch=mesh(shadeRoot,g,footDepth,0,0,0,false);patch.frustumCulled=false
 const rings=anklet(root,last,side,env),silk=stockings(root,last,matrices,settings)
 const shoe=salon(root,last,env,matrices)
 const covers=nails.map(({g,j},i)=>{
   const m=mesh(root,g,polish(env,i,side,study,bailu))
   m.matrixAutoUpdate=false;m.matrix=matrices[j];m.frustumCulled=false
   return m
 })
 const P=g.attributes.position.array,B=g.attributes.ids.array,W=g.attributes.ratio.array
 const D=g.attributes.tissuePose.array,cheek=g.attributes.cheek.array
 if(!env.apertureLimits)env.apertureLimits=[]
 const rim=[]
 for(let k=0;k<P.length;k+=3)if(P[k+1]>523){
    const dst=V()
    rim.push({k,dst})
    env.apertureLimits.push(dst)
 }
 const pickPos=Array.from({length:5},V)
 const mval=new Float32Array(count*4)
 const stamp=id=>{
   const m=matrices[id].elements;let u=id*4
   mval[u]=m[1];mval[u+1]=m[5];mval[u+2]=m[9];mval[u+3]=m[13]
 }
 function low(id,clearance=0,stableHead=false){
   const ray=samples[id]
   let least=1e7,heel=1e7
   for(let j=0;j<ray.length;j++){
     const k=ray[j],x=P[3*k],y=P[3*k+1],z=P[3*k+2]
     let sy=0
     for(let i=k*4;i<k*4+4;i++){
       if(!W[i])continue
       // A few old support samples at the edge of the ball share
       // weights with an adjacent digit. Evaluate them on the head
       // frame so curling one free digit cannot lift the entire ankle.
       // Independent contact corrections below still use the real skin.
       const b=B[i]
       const v=4*(stableHead&&((b>=3&&b<=12)||b>=21)?2:b)
       sy+=(mval[v]*x+mval[v+1]*y+mval[v+2]*z+mval[v+3])*W[i]
     }
     if(clearance>0&&z<0){if(sy<heel)heel=sy}
     else if(sy<least)least=sy
   }
   return clearance>0?supportHeight(heel/255,least/255,clearance):least/255
 }

 // A short last with a broad hallux can still meet its opposite. Reserve
 // room for the loaded inner edge at the neutral toe-in (~8 degrees).
 // Refit only when the user changes the shape, never during a toe wave.
 let widthVersion=-1,knitAllowance=0
 function medialEdge(){
   if(widthVersion===last.version)return knitAllowance
   widthVersion=last.version
   knitAllowance=0
   for(let j=0;j<P.length;j+=3){
     const z=P[j+2]
     if(z>20&&P[j+1]<49)knitAllowance=max(knitAllowance,P[j]+.14*(z-60)-47)
   }
   return knitAllowance
 }
 const A=J[1],O=V(0,0,60)
 const anchor=V(),crossAxis=V(),relative=M()
 const padPoint=V()
 function respond(heel,drive,base,worn,bend){
   const turns=relative.copy(matrices[1]).invert().multiply(matrices[20]).elements
   const flex=Math.atan2(turns[6],turns[5])/rad
   const roll=smooth(.8,19.,heel)*(1.-smooth(1.,30.,base))
   const toes=.51*drive[0]+.30*drive[1]+.19*drive[2]
   // Arch tension, anterior compression and the posterior calf respond
   // to the achieved pose. No timer, so pausing/seeking is deterministic.
   tissue.x=worn?0:clamp(.81*roll+.44*smooth(1,59,toes)+.39*smooth(3,60,-toes)+.24*smooth(3,30,base))
   tissue.y=worn?0:smooth(1.8,17.5,flex)
   tissue.z=clamp(.96*roll+.51*smooth(3.,31.,-flex))
   const tension=-.19*drive[0]-.3*drive[1]-.26*drive[2]-.16*drive[3]-.09*drive[4]
   tissue.w=worn?0:smooth(9,68,tension)*max(smooth(3,26,base),smooth(22,57,-bend))
 }
 // Each authored pose specifies the support angle, ankle and a direction
 // towards the knee. Rotation rolls off in under 100mm so the calf stays straight.
 function update(s,t,dt,fitting=false,deferDress=false){
   const worn=fitting?0:settings.footwear.value
   if(worn&&shoe.needs(worn)){
      fitShoe(worn)
   }
   if(!fitting)shoe.enable(worn)
   const {z,base=0,yaw,bank=0,sway=0,digits,fan=0,twist=0}=s
   // Broader welts need extra support spacing. Fade across the centre
   // during a crossing instead of swapping the offset in a single frame.
   // Allocate room once from the shape, never from the current toe fan.
   // Opening the toes on a planted foot must not slide the ankle sideways.
   const {width,lengths,round}=last.shape
   const extra=.52*max(0,width)+.19*max(0,lengths[0],lengths[1]-2)+.067*max(0,round)
   const margin=worn===3?13.9+.49*max(0,width):!worn&&settings.textile.value?max(extra,medialEdge()):extra
   const x=s.x+(2*smooth(-37,37,s.x)-1)*margin-(worn&&worn!==3?sg*5.5:0)
   const heel=worn?heelAngle:(s.heel||0)
   const {b,q0,q1,end}=ankleRig(s,sg,heel,worn,A,O,fitting)
   matrices[1].copy(b)
   // During a heel pivot share a small amount of torsion across the
   // metatarsals. Do not concentrate the lateral rise at the big toe.
   const freeBall=worn?0:smooth(1.6,10.,-(s.bend||0)-heel)*(1-smooth(2,22,base))
   const spreadRoll=sg*clamp(bank*.48,-5.6,5.6)*freeBall
   matrices[2].copy(b).multiply(turn(J[2],RZ(spreadRoll).multiply(RX(-heel*.34))))
   for(let k=0;k<=7;k++){
      const rot=M().makeRotationFromQuaternion(q0.clone().slerp(q1,k/7))
      matrices[13+k].copy(move(end.x,end.y,end.z)).multiply(rot).multiply(move(-A.x,-A.y,-A.z))
   }
   matrices[0].copy(matrices[20])
   // A small shared drive for the lesser toes keeps alternating inputs
   // from producing a rigid fork. Preserve individual controls and the
   // stronger independent lift of the hallux.
   const [d0,d1,d2,d3,d4]=digits
   const drive=[.94*d0+.06*d1,.10*d0+.72*d1+.18*d2,
                .21*d1+.58*d2+.21*d3,.22*d2+.54*d3+.24*d4,.28*d3+.72*d4]
   // A capture has measured transverse motion at each MTP, in addition
   // to the manual fan. Fade out that small correction in a shoe.
   const track=worn?0:clamp(s.trace||0)*(settings.textile.value?.61:1.)
   if(track)for(let j=0;j<5;j++)drive[j]+=track*(digits[j]-drive[j])*[.56,.38,.36,.47,.54][j]
   const apart=max(abs(drive[0]-drive[1]),abs(drive[1]-drive[2]),abs(drive[2]-drive[3]),abs(drive[3]-drive[4]))
   material.userData.webRelease.value=clamp(max(0,fan)*.0105+apart*.007+(worn?0:.0056*max(s.hallux||0,s.little||0)),0,1)
   material.userData.plantarFlex.value=clamp(.18-.0044*(d0+d1+d2+.65*d3+.39*d4)-.014*heel,0,1)
   if(!fitting)respond(s.heel||0,drive,base,worn,s.bend||0)
   const open=[6.45,2.24,-1.52,-4.85,-7.32]
   // The closer, shorter daylight last has less lateral clearance than
   // the captured one. As it leaves the floor and curls, let the arc
   // widen through the heads, well before the nail beds pass each other.
   const compact=last.shape.cast==='bailu'
   study.value=last.chain?1:0
   bailu.value=compact?1:0
   const quiet=!worn&&study.value>0
   // On a loaded heel pivot III may flex ahead of IV. Let the two outer
   // rays yield together, before floor correction lifts their pads.
   const relief=compact&&!worn&&!fitting&&!settings.textile.value?
     smooth(2,7,abs(bank))*smooth(3,12,drive[3]-drive[2])*
     smooth(2,6,-(s.bend||0))*(1-smooth(.5,9,base)):0
   const reach=quiet?max(track,.49*smooth(19,54,-min(...drive))*
       max(smooth(8,27,base),smooth(12,38,-(s.bend||0)))):0
   const opening=quiet&&fan<0?fan*.33:fan
   // A deep unsupported curl can roll the fourth pad under III when
   // the fan closes. Leave a small clearance at its metatarsal pivot.
   const curlRoom=compact&&!worn&&!fitting&&!settings.textile.value?
      (1-track)*smooth(9,28,base)*smooth(50,65,s.gather||0)*
      smooth(20,40,-max(drive[2],drive[3]))*(1-smooth(8,24,opening)):0
   // At the limit of an airborne spread the straighter hallux needs
   // slightly less abduction. Keep the ankle and the support pose fixed.
   const halluxLimit=compact&&!worn&&!fitting&&!settings.textile.value?
      2.5*smooth(10,29,base)*smooth(39,73,s.hallux||0):0
   // The rays release together so a lifted neighbour cannot drag one
   // side wall into the next during an independent toe movement.
   let passive=0
   if(compact&&!worn&&!fitting&&!settings.textile.value){
      // A continuous fourth-power mean follows the leading toe without
      // snapping the derivative when another digit overtakes it.
      const effort=Math.sqrt(Math.sqrt(.2*drive.reduce((sum,v)=>sum+v*v*v*v,0)))
      passive=(1-smooth(9,33,effort))*(1-smooth(12,41,s.gather||0))
   }
   let relaxed=1
   for(let j=0;j<5;j++){
     const knit=settings.textile.value
     const q=drive[j]*(knit===1?.83:knit?.66:1.),up=max(q,0),curl=-min(q,0)
     const h=j*2+3
     const adjacent=quiet?(s.adjacent||0):0
     const requested=edgeMotion(j,fan,s.hallux||0,s.little||0,knit,worn)
     const spread=requested*(1.-adjacent*[.76,.61,0,0,0][j])
     const drift=track*clamp(s['ray'+j]||0,-12,12)
     // Keep spreading through the outer rays when the first toes
     // meet. Never translate a planted ankle to solve this contact.
     const pivot=open[j]-(opening>0?adjacent*[3.67,1.73,1.21,1.09,1.25][j]:0)
     const lateral=opening*(knit===1?.0082:knit?.006:.01)*pivot*(1-track*[0,0,.02,.16,.69][j])+
                   (up*.009-curl*.005)*(2-j)+spread+drift+
                   reach*[2.0,.26,-1.17,-1.96,-2.65][j]
     // A free curl gathers at both joints. Don't apply this extra drive to a
     // planted or encased toe. Ease the ends to keep a soft pad in profile.
     const gathering=(worn?0:(s.gather||0)*.01)*(knit?.63:1.)*
        max(smooth(1,25,base),smooth(18,41,-(s.bend||0)))
     const close=gathering*smooth(0,49,curl)
     // When pivoting on the heel a gripping hallux can lower at its
     // base independently. On the floor keep the short distal curl.
     const grip=worn?0:smooth(1.2,7.6,-(s.bend||0)-heel)*(1-smooth(15,31,base))*
                      (1.-.84*smooth(22,46,-(s.bend||0)))
     const held=track*close*(j?smooth(21,65,curl):smooth(9,34,curl))
     const rocker=j?0:track*clamp(s.knuckle||0,-12,20)*smooth(13,40,base)
     const trail=track*(1.-smooth(.42,.84,gathering))*smooth(14,40,base)
     const hinge=-(up*[.322,.281,.261,.237,.206][j]+curl*.042)-heel*.68+
                 grip*curl*[.357,.208,.178,.164,.139][j]+close*[20,25,24.6,21.5,18][j]+
                 close*smooth(49,75,curl)*[6.4,-.8,-9.4,-3.9,7.42][j]+
                 held*[-15.7,-1.15,-1.55,-1.9,1.3][j]+rocker+trail*[0,0,0,1.2,5.5][j]
     const tip=curl*([.39,.468,.466,.436,.362][j]-grip*[.341,.247,.204,.178,.15][j])+
               up*[.023,.082,.098,.117,.121][j]+close*[7.8,12,13,14,13.9][j]
     const release=track*smooth(14,40,base)*clamp(s.distal||0,-26,24)*[0,.62,.71,.91,1.25][j]
     const endBend=tip-.32*rocker-trail*[0,0,0,1.9,7.9][j]
     const flexion=track?clamp(endBend+release,-8.5,61):endBend
     if(last.chain){
        const free=max(smooth(1,25,base),smooth(18,41,-(s.bend||0)))
        // The recorded second ray leads the third on a strong grip.
        // Preserve that difference after the independent drive is smoothed.
        const lead=compact&&!knit&&!worn&&s.foldRetake&&(j===1||j===2)?
          s.foldRetake*smooth(18,61,s.gather||0)*smooth(16,61,-d2)*
          (.537*smooth(16,89,-d1)+.286*smooth(7,17,s.knuckle||0)*smooth(32,59,base)+
            .055*smooth(40,65,base))*
          (j===1?1:-1)*clamp(36.5/last.chain[j].length,.74,1.13):0
        // Passive digital flexion follows an elevated, relaxed foot.
        // A deliberate fan, active grip or captured motion takes over.
        const softness=knit>8?.62:knit?0:1
        const rest=compact&&!worn?softness*(1-track)*smooth(6,28,base)*smooth(19,48,-(s.bend||0))*
          (1-smooth(17,46,opening))*(1-smooth(12,43,s.gather||0))*
          (1-smooth(11,28,up))*(1-smooth(19,43,curl)):0
        if(j>=1&&j<=3)relaxed=min(relaxed,rest)
        // A suspended relaxed toe carries less flexion at its root.
        // Fade before the active grip, toe spread or textile fit takes over.
        const ease=rest*passive
        const driftIn=rest*[-.34,.89,1.63,2.29,6.4][j]-ease*[-0.14,0,0,0.12,0.88][j]
        const lift=rest*[3.92,6.51,7.21,7.76,7.03][j]-ease*[5.05,11.2,11.7,11.75,10.45][j]
        const bend=rest*[9.31,15.46,15.15,14.13,13.68][j]-ease*[14.6,15.6,19,22.5,23.1][j]
        const ray=lateral-1.08*lead+driftIn-relief*[0,0,0,.68,.54][j]-
          (j===3 ? .72*curlRoom : j===0 ? halluxLimit : 0)
        articulate(matrices,j,last.chain[j],{lateral:ray,hinge:hinge+5*lead+lift,tip:flexion+4*lead+bend,curl,up,close,held,grip,reach,spread,trail,free,worn,compact,rest})
        // Keep a small terminal turn around the real DIP pivot, including
        // the rigid socket of the nail, instead of hanging the whole tip.
        if(ease&&j){
           const q=last.chain[j],a=ease*[0,7.7,8.95,9.5,10.8][j]
           matrices[h+1].multiply(turn(q.dip,RY(q.distalAxis).multiply(RX(a)).multiply(RY(-q.distalAxis))))
        }
        continue
     }
     matrices[h].copy(matrices[2])
     if(reach)matrices[h].multiply(move(reach*[.84,0,-1.32,-2.85,-3.94][j],0,0))
     // The border rays move with the soft edge of the transverse arch.
     // Carry the proximal pad a little with them, tapering toward the
     // middle. Keep the nail on its parent and load the same skin weights
     // in rendering, the picking surface, cloth probes and depth passes.
     if(!worn&&(spread||gathering)){
       const free=smooth(.2,16,base)
       const rootX=spread*[.054,.132,.087,.29,.132][j]
       const pad=free*(abs(spread)*.065+gathering*[1.35,.74,.47,.89,1.38][j])
       // Differential travel of the metatarsal heads. The outer edge
       // draws in later, not on the same arc as the hallux.
       const cup=close*track*free
       const flare=trail*smooth(17,56,s.little||0)
       matrices[h].multiply(move(rootX+.054*drift+cup*[-.64,-.22,0,.42,.89][j],
          -pad-cup*[1.66,.37,.32,1.17,1.74][j]-flare*[0,0,.32,2.25,2.85][j],
          -.28*close-.039*abs(spread)-cup*[.06,1.63,-.58,-.95,-.25][j]))
     }
     matrices[h].multiply(turn(J[h],RY(lateral).multiply(RX(hinge)).multiply(RZ(-lateral*.18))))
     if(held&&j>1)matrices[h].multiply(turn(J[h],RZ(held*[0,0,2.1,10.8,19.7][j])))
     // As the lateral ray spreads, the tip turns back slightly rather
     // than extending the same straight line through both joints.
     // Preserve the intermediate turn of the nail even when the tip
     // briefly disappears behind the distal pad in the reference.
     curlRay(matrices,last,j,flexion,close,curl,spread,grip,held)
   }
   settle(compact&&!worn&&!fitting&&!settings.textile.value?relaxed:0,opening)
   matrices.forEach((_,j)=>stamp(j))
   // Clamp the root to the broad pad or heel before the individual toe contacts.
   let dy=-low(5,worn?0:base,quiet&&!fitting)
   dy+=base
   if(!fitting){
     const pitch=Math.atan2(-b.elements[9],b.elements[10])/rad
     heelPress.value=worn?0:smooth(15.,54.,-pitch)*(1-smooth(.1,5.,base))
     dy-=2.96*heelPress.value
   }
   for(let j=0;j<5;j++){
     const h=j*2+3
     if(fitting){
       const rays=samples[j].filter(k=>P[3*k+2]>J[h+1].z+1)
       // Fit each toe to the inclined insole before placing the leather.
       for(let pass=0;pass<5;pass++){
         let closest=1e4,farthest=0
         const pivot=J[h].clone().applyMatrix4(matrices[h])
         for(const k of rays){
           const q=V()
           for(let i=4*k;i<4*k+4;i++)if(W[i]>0)q.addScaledVector(V().fromArray(P,3*k).applyMatrix4(matrices[B[i]]),W[i]/255)
           if(q.y<closest){closest=q.y;farthest=q.z}
         }
         if(closest>1e3)break
         const target=[.59,.66,.41,.34,.32][j]
         const delta=clamp(Math.atan2(closest+dy-target,max(18,farthest-pivot.z))/rad,-8,11)
         const correction=turn(pivot,RX(delta))
         for(let k=h;k<=h+1;k++){matrices[k].premultiply(correction);stamp(k)}
         if(j){matrices[middle(j)].premultiply(correction);stamp(middle(j))}
       }
     }
     for(let it=0;it<3;it++){
        const below=low(j)+dy
        if(below>-.27)break
        const error=min(-below-.08,12)
        const rise=-Math.atan2(error,[43,41,36,31,23][j])/rad
        const corrective=turn(J[h].clone().applyMatrix4(matrices[h]),RX(rise))
        for(let k=h;k<=h+1;k++){matrices[k].premultiply(corrective);stamp(k)}
        if(j){matrices[middle(j)].premultiply(corrective);stamp(middle(j))}
     }
   }
   // On a strong heel raise the ball frame can sit below every real
   // support point. Keep that stable frame for the joint solve above,
   // then seat the lowest actual pad. Never pull a swinging foot down.
   if(compact&&!worn&&!fitting&&!settings.textile.value&&heel>1.6&&base<2){
      let gap=low(5)+dy
      for(let j=0;j<5;j++)gap=min(gap,low(j)+dy)
      dy-=smooth(1.6,6.6,heel)*(1-smooth(0,2,base))*clamp(gap-.06,0,2.5)
   }
   if(worn){
      dy=shoe.support(base,s)
      if(!last.chain)for(let j=1;j<5;j++)matrices[middle(j)].copy(matrices[4+2*j])
   }
   for(const m of matrices)m.elements[13]+=dy
   if(fitting)return
   const compression=material.userData.jointCurl.value
   for(let j=0;j<5;j++){
      const h=3+2*j
      const mid=j?matrices[middle(j)]:matrices[h+1]
      compression[2*j]=smooth(-4,33,jointAngle(matrices[h],mid))
      compression[2*j+1]=j?smooth(-2,19,jointAngle(mid,matrices[h+1])):0
      if(compact){
         // The proximal and terminal links carry interior shadow samples.
         // Use the final joint solve so floor correction moves them too.
         const q=last.chain[j],data=material.userData.padAxis.value,o=8*j
         padPoint.copy(q.ip).lerp(q.base,.32)
         padPoint.y-=[4.6,5.5,5.4,4.8,4.4][j]
         padPoint.applyMatrix4(matrices[h]).toArray(data,o)
         data[o+3]=[9.4,6.35,5.8,5.4,5.1][j]
         padPoint.copy(q.end)
         padPoint.y-=[2.4,2.6,2.7,2.4,2.1][j]
         padPoint.applyMatrix4(matrices[h+1]).toArray(data,o+4)
         data[o+7]=[10.6,7.32,6.29,5.35,5.08][j]
      }
   }
   if(worn)shoe.sync()
   root.rotation.y=yaw*rad
   root.position.set(x,0,z)
   // Register the ankles to the staging mark. Keep the support point still while rising.
   anchor.copy(s.anchor||O);anchor.x*=sg;anchor.applyQuaternion(root.quaternion)
   // Pin the bearing point, not the ankle. Both the shoe and the bare
   // foot roll from the heel seat to the ball, then release in swing.
   if(base<31){
      const plane=worn?shoe.mount.matrix:b
      const e=plane.elements
      const pitch=Math.atan2(-e[9],e[10])/rad
      const toe=smooth(-2.7,-.01,pitch)
      const z0=mix(worn?-69.1:-84,worn?88:60,toe)
      const x0=mix(worn?4.15:7.2,0,toe)
      const pivot=V(x0,worn===3?-14:0,z0).applyMatrix4(plane)
      // Roll over the heel pad instead of sliding a fixed flat patch.
      // The arc/chord correction is negligible during a small forefoot lift.
      if(!worn&&pitch<0){
         const theta=pitch*rad
         pivot.z-=31.3*(theta-sin(theta))
      }
      pivot.set(sg*(pivot.x-x0),0,pivot.z-z0).applyQuaternion(root.quaternion)
      anchor.addScaledVector(pivot,1.-smooth(.05,31,base))
   }
   root.position.sub(anchor)
   root.updateMatrixWorld(true)
   if(worn)shoe.contactMap()
   for(const {k,dst} of rim)dst.fromArray(P,k).applyMatrix4(matrices[20]).applyMatrix4(root.matrixWorld)
   shadeRoot.position.copy(root.position);shadeRoot.rotation.copy(root.rotation)
   for(let j=0;j<5;j++){
     pickPos[j].copy(nails[j].center).applyMatrix4(matrices[4+j*2]).applyMatrix4(root.matrixWorld)
   }
   obj.matrixWorldNeedsUpdate=true
   for(const o of covers)o.matrixWorldNeedsUpdate=true
   crossAxis.copy(A).applyMatrix4(matrices[1]).applyMatrix4(root.matrixWorld)
   if(!deferDress)dress(s,t,dt)
 }
 function dress(s,t,dt){
   if(settings.footwear.value){
     if(rings.container.visible)rings.reset()
     rings.container.visible=false
   }else rings.update(matrices,t,dt,s)
   silk.update(settings.textile.value)
 }
 function refreshShin(){
   if(shoe.mount.visible){shoe.sync();root.updateMatrixWorld(true);shoe.contactMap()}
   for(const {k,dst} of rim)dst.fromArray(P,k).applyMatrix4(matrices[20]).applyMatrix4(root.matrixWorld)
 }
 const vertex=(k,v=V())=>{
    v.set(0,0,0)
    const offset=4*k,weight=tissue.getComponent(D[offset+3])*.025
    const channel=cheek[offset+3]
    const press=channel?last.pressure.getComponent(channel-1)*.01:0
    for(let i=4*k;i<4*k+4;i++)if(W[i]>0){
       const q=V().fromArray(P,3*k)
       if(press){
          q.x+=((cheek[offset]>>8)-128)*press;q.y+=((cheek[offset+1]>>8)-128)*press;q.z+=((cheek[offset+2]>>8)-128)*press
       }
       if(weight){
          q.x+=(D[offset]-128)*weight;q.y+=(D[offset+1]-128)*weight;q.z+=(D[offset+2]-128)*weight
       }
       v.addScaledVector(q.applyMatrix4(matrices[B[i]]),W[i]/255)
    }
    const pad=last.g.attributes.recoil.array[k*4+3]
    if(!settings.footwear.value&&pad){
       const h=pad*.025*smooth(.18,13.4,v.y)
       for(let i=4*k;i<4*k+4;i++)if(W[i]>0){
          const m=matrices[B[i]].elements,l=h*W[i]/255
          v.x-=m[4]*l;v.y-=m[5]*l;v.z-=m[6]*l
       }
    }
    const y=v.y
    v.y=max(.023,y-.13*(1-smooth(0,3.6,y)))
    if(heelPress.value>=.001){
      const u=clamp((y+2)*.25)
      v.y=mix(v.y,.023+(y>2?y:2*u*u),heelPress.value)
    }
    return v.applyMatrix4(root.matrixWorld)
 }
 function fitShoe(type){
    if(!shoe.available(type))update({x:0,z:60,base:0,yaw:0,heel:heelAngle,shin:3,digits:[0,0,0,0,0]},0,1/60,true)
    shoe.assemble(type)
 }
 function prepare(){
    const keep=matrices.map(m=>m.clone())
    fitShoe(2);fitShoe(1)
    matrices.forEach((m,j)=>m.copy(keep[j]));shoe.enable(false)
 }
 function shift(dx,dz){
    if(!dx&&!dz)return
    root.position.x+=dx;root.position.z+=dz
    root.updateMatrixWorld(true);shadeRoot.position.copy(root.position)
    if(shoe.mount.visible)shoe.contactMap()
    for(const point of pickPos){point.x+=dx;point.z+=dz}
    for(const {dst} of rim){dst.x+=dx;dst.z+=dz}
    crossAxis.x+=dx;crossAxis.z+=dz
 }
 return {root,obj,last,update,shift,refreshShin,dress,prepare,matrices,vertex,pickPos,rings,silk,shoe,covers,ankle:crossAxis,sg,tissue,heelPress}
}
