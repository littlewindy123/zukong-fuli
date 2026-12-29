import {mist} from './mist.js'
import * as T from 'three'
import {reflectionUniforms,varnish} from './mirror.js'
import {knit,netCount} from './silk.js'
import {uni,std,C,V} from './math.js'
const tone=`
float hash21(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
}
float noise2(vec2 p){
 vec2 ip=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash21(ip),hash21(ip+vec2(1,0)),f.x),
            mix(hash21(ip+vec2(0,1)),hash21(ip+1.),f.x),f.y);
}
float sq(float x){return x*x;}
float gaussian(float u,float sigma){return exp(-sq(u/sigma));}
`
// Relief is evaluated in millimetres of rest skin, so the transverse creases
// follow the toe without sliding when the distal joint rotates.
const folds=`
float creasePair(vec3 p,vec2 pivot, float radius, float bias){
    vec2 a=p.xz-pivot;
    float u=a.x/radius;
    float v=a.y-bias*a.x+.82*u*u-.19*sin(.83*a.x);
    float l=gaussian(v,.243)+.42*gaussian(v-1.23-.28*u,.21)+.31*gaussian(v+.98+u*.33,.154);
    return l*(1.-smoothstep(.55,1.19,abs(u)))*smoothstep(11.,19.,p.y);
}
float fineLines(vec3 p){
    vec3 q=p;
    q.z+=.135*noise2(p.xz*1.33);
    float v=creasePair(q,vec2(27.3,98.1),9.47,.114)
      +creasePair(q,vec2(3.8,95.4),5.77,.17)
      +creasePair(q,vec2(-11.53,88.9),5.11,.16)
      +creasePair(q,vec2(-24.8,83.67),4.74,.13)
      +creasePair(q,vec2(-36.5,75.27),4.23,.12);
    return v*(1.-smoothstep(.42,1.37,length(fwidth(q))));
}
// A short asymmetric crease and its finer neighbouring branch. Convolve
// with a pixel footprint so movement doesn't turn the lines into stripes.
float furrow(float v,float width,float pixel){
    float s=sqrt(width*width+.31*pixel*pixel);
    return width/s*gaussian(v,s);
}
float underToe(vec2 q,vec2 root,float halfWidth,float pitch,float pixel){
    vec2 a=q-root;
    float x=a.x/halfWidth;
    float y=a.y-pitch*a.x+1.48*x*x;
    return gaussian(x,.76)*(furrow(y,.48,pixel)+.47*furrow(y+1.46-.68*x,.24,pixel));
}
// Work in the undeformed chart shared with each ray. The second furrow
// is driven by its own distal link, even during a single-toe edit.
// x = crease relief, y = pad area, z = flexion near the pad,
// w = fine ridging in the chart, attenuated above the pixel bandwidth.
vec4 toeSurface(vec2 q,vec2 pivot,vec2 centre,float radius,float pitch,
                vec2 curl,float jointSpacing,float px){
    vec2 a=q-pivot;
    vec2 axis=normalize(centre-pivot);
    float u=dot(a,vec2(axis.y,-axis.x))/radius;
    float v=dot(a,axis);
    float p=v-pitch*a.x+1.17*u*u+.26*sin(3.1*u+pitch);
    float mask=gaussian(u,.78);
    float primary=furrow(p,.34+.11*curl.x,px)
             +.33*furrow(p+1.19-.58*u,.21,px)*gaussian(u+.32,.61);
    float secondary=furrow(p-jointSpacing-.47*u+.24*u*u,.245,px);
    float lines=mask*((.65+.96*curl.x)*primary+
         step(.5,jointSpacing)*(.22+.87*curl.y)*secondary);
    float longitudinal=v-length(centre-pivot);
    float under=gaussian(u,.86)*gaussian(longitudinal,1.12*radius);
    float flow=longitudinal+radius*(.47*u*u-.15*u)+.23*sin(2.9*u+.18*v);
    float ridge=under*sin(flow*10.94+.8*sin(.56*q.x));
    return vec4(lines,under,under*(.68*curl.x+.32*curl.y),ridge);
}
vec4 soleLines(vec3 p,float load,float tension,float cloud){
    vec2 q=p.xz;
    float px=max(.11,length(fwidth(q))*.82);
    q.y+=.48*cloud+.091*sin(.78*p.x+.154*p.z);
    float x=q.x, z=q.y;
    vec4 pads=toeSurface(q,vec2(27.9,98.55),vec2(24.4,115.5),11.4,-.29,jointCurl[0],0.,px)
       +toeSurface(q,vec2(4.15,97.55),vec2(2.48,115.3),7.18,.04,jointCurl[1],9.65,px)
       +toeSurface(q,vec2(-11.4,91.2),vec2(-12.72,109.2),6.44,.15,jointCurl[2],9.12,px)
       +toeSurface(q,vec2(-24.47,84.67),vec2(-25.67,99.5),6.14,.05,jointCurl[3],7.58,px)
       +toeSurface(q,vec2(-37.01,75.58),vec2(-37.18,87.84),5.82,.21,jointCurl[4],5.81,px);
    // Short overlapping lines follow the curved heads. The inner
    // arch compresses into fine diagonals when the toes fold in.
    float arc=z-74.6-.186*x+.0098*x*x+.67*sin(x*.145);
    float fan=gaussian(x+11.,18.)*(furrow(arc,.51,px)+.62*furrow(arc+2.64+.048*x,.28,px));
    fan+=gaussian(x-16.,13.3)*(.87*furrow(arc+.22*x-3.,.42,px)+.52*furrow(arc-3.4,.23,px));
    // Shallow fans run into the arch at slightly different angles.
    // Let the branches die out at the sides instead of striping the sole.
    float span=z-15.4+.32*x+.014*x*x+.56*sin(.141*x+.113*z)+.38*cloud;
    float arch=gaussian(x-11.,16.)*(.82*furrow(span,.35,px)+.37*furrow(span-2.1-.12*x,.19,px))
       +gaussian(x-16.,13.8)*(.66*furrow(span+7.2-.131*x,.35,px)+.34*furrow(span+8.7-.095*x,.18,px))
       +gaussian(x-19.,11.5)*(.56*furrow(span+19.-.4*x,.32,px)+.49*furrow(span+24.-.53*x,.22,px))
       +gaussian(x-5.,12.6)*(.55*furrow(span-10.2+.08*x,.3,px)+.46*furrow(span-14.4+.22*x,.22,px));
    float archTail=z+25.1+.143*x+.009*x*x+.41*sin(.22*x+.175*z);
    arch+=gaussian(x-16.,14.)*(.63*furrow(archTail,.31,px)+.25*furrow(archTail+3.3-.1*x,.22,px))
         +gaussian(x-19.,11.)*(.52*furrow(archTail-8.3+.19*x,.27,px)+.36*furrow(archTail-14.9+.26*x,.28,px));
    // The second set of secondary folds under the long flexors is
    // visible mostly in deep flexion. Leave the heel clean.
    float draw=gaussian(z-43.,30.)*(.73*furrow(x-14.3+.29*(z-48.)+.0033*(z-23.)*(z-23.),.75,px)+
       .66*furrow(x+7.2+.106*(z-59.)-.74*sin(z*.083),.6,px)+
       .51*furrow(x+22.3-.28*(z-53.)+1.28*cos(z*.14),.48,px));
    if(bailu>.5){
       // Three short oblique furrows converge on the compressed pads.
       // Their depth follows each ray, never an identical arch-wide print.
       float a=x-12.2-.139*(z-59.)-.0019*(z-39.)*(z-39.);
       float b=x+3.1+.08*(z-59.)-.42*sin(z*.083);
       float c=x+17.3-.28*(z-53.)+1.28*cos(z*.14);
       draw=(.49+.42*jointCurl[1].x)*gaussian(z-63.,18.6)*furrow(a,.75,px)+
            (.47+.35*jointCurl[2].x)*gaussian(z-61.,16.3)*furrow(b,.60,px)+
            (.26+.29*jointCurl[3].x)*gaussian(z-56.,13.1)*furrow(c,.49,px);
    }
    float rim=underToe(q,vec2(28.1,84.),9.8,-.18,px)+underToe(q,vec2(4.1,83.4),7.6,-.01,px)
       +underToe(q,vec2(-11.,79.6),6.2,.21,px)+underToe(q,vec2(-24.6,73.1),5.61,.19,px)
       +underToe(q,vec2(-35.6,64.),5.28,.46,px);
    pads.x=(1.-smoothstep(1.4,3.8,px))*(pads.x+(.41+.89*tension)*rim+
           mix(1.28,.245+.915*bailu,study)*tension*tension*draw+
           (.32+(.78-.32*study)*tension+.08*load)*fan+(.55+.71*tension)*arch);
    float ridgeFlow=z+.008*x*x-.14*x+1.1*sin(.086*x+.16*z)+.21*cloud;
    pads.w+=.71*sin(11.28*ridgeFlow)*gaussian(z-54.,25.)*gaussian(x,36.)
       +.54*sin(10.82*(z-.012*(x-6.)*(x-6.)+.31*cloud))*gaussian(z+86.,24.)*gaussian(x-5.,26.);
    pads.w*=1.-smoothstep(.146,.316,px);
    return pads;
}
`
// Search for blockers in world units. The window casts soft penumbras but
// beads and toe pads just above a receiver retain their contact shadows.
const pcss=`
float shadeSoft(sampler2D sm, vec2 mapSize, float intensity, float bias, float radius, vec4 sc){
 vec3 p=sc.xyz/sc.w;
 if (p.z>1.||p.z<0.||min(p.x,p.y)<.0||max(p.x,p.y)>1.)return 1.;
 float depth=p.z+bias;
 // Correct the blocker search for the slope of the receiver. Without this,
 // grazing light sees a changing stripe of self-shadow on a curved shin.
 vec3 grad=cross(dFdx(p),dFdy(p));
 vec2 slope=grad.xy*(-sign(grad.z)/max(1.e-15,abs(grad.z)));
 slope/=max(1.,length(slope)/1.6);
 float seed=2.7+.58*fract(52.98207*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec2 turn=vec2(cos(seed),sin(seed));
 mat2 twist=mat2(-.737369,.67549,-.67549,-.737369);
 float hit=0.,count=0.;
 for(int i=0;i<12;i++){
    vec2 at=p.xy+turn*(.00062*float(i)+.000113*float(i*i));
    float d=depth+dot(slope,at-p.xy)-unpackRGBAToDepth(texture2D(sm,at));
    if(d>.000062){hit+=min(d,.13);count+=1.;}
    turn=twist*turn;
 }
 float penumbra=clamp(.00058+.594*hit/max(count,1.),.00067,.032);
 float light=0.;
 for(int j=0;j<32;j++){
   vec2 uv0=p.xy+turn*sqrt((float(j)+.37)/32.)*penumbra;
   float d1=depth+dot(slope,uv0-p.xy)-unpackRGBAToDepth(texture2D(sm,uv0));
   light+=smoothstep(-.00011,.00024+.112*penumbra,d1);
   turn=twist*turn;
 }
 // A broad source still illuminates skin behind a distant occluder.
 float scattered=smoothstep(.004,.029,penumbra);
 #ifdef BIJOU_SKIN_PADS
 // Thin distal tissue scatters locally at a grazing terminator. Keep
 // cast shadows across gaps and where the adjacent toes touch.
 if(digitMask>0.){
   float raisedPulp=digitMask*(1.-smoothstep(4.,14.,refP.y))*smoothstep(.3,13.,worldP.y);
   float localScatter=raisedPulp*(.48+.52*digitDepth)*(1.-smoothstep(.04,.39,padShade));
   float nearbyBlocker=1.-smoothstep(.013,.034,penumbra);
   light*=1.-.94*localScatter*nearbyBlocker;
 }
 #endif
 return 1.-intensity*(1.-.16*scattered)*light/32.;
}
`
function soften(s){
 s.fragmentShader=s.fragmentShader.replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n'+pcss)
   .replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('getShadow( directionalShadowMap','shadeSoft( directionalShadowMap'))
}
const decl=`
uniform sampler2D microMap;
#define BIJOU_SKIN_PADS
uniform float room,webRelease,plantarFlex,study,bailu;
uniform vec2 jointCurl[5];
uniform vec3 baseTone;
// Computed once per fragment. The direct pass accumulates
// short-range scatter after the scene's shadow map has attenuated the key.
float digitMask=0.,digitDepth=0.;
vec3 transmittedDigit=vec3(0.);
uniform float veinAmount, skinGrain,flush,detailMode,coat,textile,density;
uniform vec4 marbles[4];
uniform float ballCount;
uniform vec4 pressP;
uniform float pressRadius;
centroid varying vec4 oField, tissueField;centroid varying vec3 refP,worldP,silkP;
varying float joinID,plantarSide,padShade;
varying vec3 neighbourPad;
`
const skinColor=`
 vec3 p=refP;
 float f=smoothstep(39.,94.,p.z-.249*p.x)*(1.-smoothstep(23.,50.,p.y));
 float toes=smoothstep(42.,79.,p.z-.34*p.x)*(1.-smoothstep(18.,39.,p.y));
 float heel=smoothstep(56.,103.,-p.z)*(1.-smoothstep(21.,47.,p.y));
 float bed=smoothstep(.62,.84,tissueField.b);
 float shortAO=clamp(oField.x,0.,1.), midAO=clamp(oField.y,0.,1.);
 float thin=clamp(oField.z,0.,1.);
 float curve=max(0.,(oField.a-.33)*1.66);
 float crease=max(0.,(.33-oField.a)*2.49);
 float tip=smoothstep(71.,103.,p.z-.414*p.x+.005*p.x*p.x)*(1.-smoothstep(9.,27.,p.y));
 float warmth=clamp(.137*f+.107*toes+.169*heel+.144*thin+.134*bed+.16*(tissueField.b-.27)+.105*curve+.059*crease+.107*tip,0.,1.04)*flush;
 warmth*=1.-study*(.15+.157*toes);
 float joint=gaussian(p.y-76.,17.)*gaussian(p.z+62.,22.);
 if(bailu>.5){
    float med=smoothstep(-9.,25.,p.x);
    float cap=gaussian(p.y-mix(71.,80.,med),13.)*gaussian(p.z+mix(67.,59.,med),15.);
    joint=cap*mix(.34,.74,smoothstep(9.,23.,abs(p.x-8.)));
 }
 float vein=clamp(tissueField.x,0.,1.);
 vec3 geoNormal=normalize(cross(dFdx(refP),dFdy(refP)));
 vec3 weights=pow(abs(geoNormal),vec3(5.));
 weights/=max(.0001,dot(weights,vec3(1.)));
 vec3 scaled=p/114.;
 vec3 ts=texture2D(microMap,scaled.zy+.43).rgb;
 vec3 tt=texture2D(microMap,scaled.xz+.06).rgb;
 vec3 tu=texture2D(microMap,scaled.xy+.872).rgb;
 vec3 rgb=ts*weights.x+tt*weights.y+tu*weights.z;
 float wrinkle=fineLines(p)*(1.-.19*study+.19*bailu);
 // The inside of the arch sits higher even in the unloaded scan. Measure
 // depth from its curved underside, not from the rug. Anatomy is shared
 // by all morphs; using this chart keeps the transition attached to skin.
 float archBed=(2.55+28.2*smoothstep(-16.,41.,p.x))*gaussian(p.z+13.,39.5);
 float plantarDepth=p.y-archBed;
 // Keep the change in the shared skin branch scoped to the Bailu instep.
 float satinZone=bailu*smoothstep(7.,24.,plantarDepth)*(1.-smoothstep(77.,110.,p.z))*
     (1.-smoothstep(100.,146.,p.y))*smoothstep(-104.,-67.,p.z);
 float pad=1.-smoothstep(3.7,13.5,plantarDepth);
 float soleVeil=pad*(.44+.56*smoothstep(11.,79.,p.z));
 float tex=(rgb.r-.5)*skinGrain;
 float cloud=noise2(p.xz*.104+p.y*.036)-.5;
 float contact=1.-smoothstep(.12,8.4-4.2*bailu,worldP.y);
 float veil=1.-smoothstep(6.,24.,plantarDepth);
 vec4 padDetail=soleLines(p,contact,plantarFlex,cloud)*veil;
 float pulp=bailu*veil*(.16+.84*plantarSide);
 // A resting pad carries shallow creases. The transverse fold becomes
 // more distinct only while the toes are gripping.
 wrinkle=wrinkle*(1.-.44*pulp)+padDetail.x*(1.-pulp*(.71-.38*plantarFlex));
 // Keep the unloaded plantar surface continuous. Short folds return
 // when the toe flexes. The plantar gate leaves dorsal detail intact.
 if(bailu>.5){
    float soleFold=smoothstep(62.,81.,p.z-.26*p.x+.004*p.x*p.x)*(1.-smoothstep(9.,21.,p.y));
    wrinkle*=1.-soleFold*smoothstep(.3,13.,worldP.y)*(.94-.63*plantarFlex);
 }
 float spots=noise2(vec2(p.x+p.y*.51,p.z+.32*p.y)*.299)-.5;
 float freckle=noise2(vec2(p.x*.81-p.y*.27,p.z+.17*p.y)*.94)-.5;
 float mottling=(noise2(vec2(p.x*.89+p.y*.31,p.z+p.y)*.066)-.5)*.063;
 vec3 base=baseTone;
 base*=1.+(.36*tex+.048*cloud+.047*spots+.032*freckle+.81*mottling+.008*padDetail.w*skinGrain)*(1.-.49*pulp);
 // Preserve luminance at the distal pad. Tint the scattering, not the shadow.
 warmth*=1.-.29*pulp;
 base*=vec3(1.+.143*warmth,1.-.155*warmth,1.-.104*warmth);
 base*=1.-vec3(.069,.098,.087)*wrinkle-vec3(-.036,.024,.019)*tip;
 // Capillary colour varies across the ball and heel. Avoid a hard line at the pads.
 float inner=gaussian(p.z-61.-.11*p.x,22.)*gaussian(p.x-23.,19.5);
 float outer=gaussian(p.z-55.-.36*p.x,24.)*gaussian(p.x+17.,25.);
 float heelHeart=gaussian(p.z+88.,25.)*gaussian(p.x-5.,24.);
 float cushion=clamp(.91*inner+.85*outer+.83*heelHeart+.34*tip,0.,1.)*pad;
 float archLight=gaussian(p.z+13.,46.)*gaussian(p.x-9.,32.)*veil;
 float pressureColour=(1.-.41*bailu)*cushion*(1.-.54*contact)*(.82+.18*flush);
 base*=1.+vec3(.045,.002,.003)*soleVeil+vec3(.187,-.139,-.106)*pressureColour;
 base*=1.+vec3(.057,.098,.082)*archLight+vec3(.007,.047,.035)*contact*cushion;
 float rosy=gaussian(p.z-.27*p.x-57.,30.)*veil;
 float flexColour=veil*plantarFlex*gaussian(p.z-59.-.25*p.x,31.);
 float medial=gaussian(p.x-21.+p.z*.125,13.6)*gaussian(p.z+8.,51.)*veil;
 float bridge=gaussian(p.z-.32*p.x-86.,13.2)*veil;
 base*=1.+(vec3(.032,-.049,-.022)*rosy+vec3(.027,-.046,-.036)*flexColour+
   vec3(.063,.085,.099)*medial+vec3(-.025,-.051,-.046)*bridge+
   vec3(.03,-.027,.014)*tip)*(.88+.26*cloud);
 base*=1.+vec3(.038,-.054,-.039)*veil*noise2(p.xz*.071)*cushion;
 // Floral gradients from the raised digital pulp to the softer neck.
 float zPad=p.z-.39*p.x+.0094*p.x*p.x;
 float neck=gaussian(zPad-99.,8.)*veil;
 float ends=gaussian(zPad-117.,11.)*veil;
 float pocket=gaussian(p.z-34.-.22*p.x,23.)*gaussian(p.x-5.,17.)*veil;
 base*=1.+vec3(.026,.074,.063)*neck+vec3(.037,-.048,-.039)*ends+
           vec3(.031,.041,.012)*pocket;
 // A loose toe has a lighter transition onto the middle phalanx.
 // Compression adds warmth only to the pulp of the joint being flexed.
 base*=1.+vec3(.085,-.084,-.052)*padDetail.y+vec3(.037,-.074,-.062)*padDetail.z;
 base*=1.-vec3(.016,.065,.076)*joint;
 base*=1.+veinAmount*(vein*(.692+.52*cloud))*vec3(-.311,-.024,.045);
 base*=1.+tissueField.y*(.011+.012*veinAmount);
 base*=1.-.034*crease;
 if(study>.5){
   // The skin is warmer at the supporting pads. The extensor side
   // retains a cooler midtone and a very fine longitudinal grain.
   float back=smoothstep(6.,21.,p.y)*(1.-smoothstep(46.,85.,p.y));
   float printL=gaussian(p.z-19.,62.)*back;
   float bloom=gaussian(p.x-9.-.19*p.z,24.)*printL;
   float pore=noise2(vec2(p.x+.21*p.y,.56*p.z+.43*p.y)*2.28)-.5;
   base*=1.+vec3(-.069,-.05,-.026)*bloom+vec3(.004,.02,.002)*toes;
   base*=1.+.076*pore+.024*cloud+.041*spots+.051*tex;
   base*=1.-vec3(.026,.049,.044)*wrinkle;
 }
 if(bailu>.5){
    // Warmth accumulates on the heel, ball and moving pulp rather than
    // tinting the whole foot. Let the natural undertone show at the arch.
    float flow=smoothstep(57.,102.,zPad)*(1.-smoothstep(11.,29.,p.y));
    float zone=clamp(.65*flow+.28*tip+.3*heelHeart+.27*cushion,0.,1.);
    float pigment=1.+.095*cloud+.035*spots+.11*plantarFlex;
    base*=vec3(1.06,1.025,1.03)+vec3(.12,-.068,-.045)*zone*pigment*flush*.395;
    base+=vec3(.023,.019,.021)*(1.-.6*bed)*smoothstep(2.,35.,p.y)*(1.-.48*satinZone);
    base*=1.-.036*crease;
    // The rest chart keeps this lobe on the distal pad as it curls.
    // oField.z stores inverse thickness. Nail recesses are masked below.
    digitMask=smoothstep(72.,107.,zPad)*(1.-smoothstep(15.,30.,p.y))*(.56+.44*plantarSide);
    digitDepth=smoothstep(.07,.84,thin);
    float pigmentRoll=clamp(.18*flow*(.25+.75*plantarSide)+.82*digitMask,0.,1.);
    base*=1.+vec3(-.011,.119,.125)*pigmentRoll;
 }
 // The bind-pose occlusion was baked between closed digits. When they open,
 // daylight reaches both sides again. Occlusion attenuates fill more than key.
 float openWeb=smoothstep(42.,79.,p.z-.33*p.x)*webRelease;
 float shelter=(.34*shortAO+.73*midAO)*(1.-.64*openWeb);
 vec3 visibility=exp(-vec3(.97,1.13,1.18)*shelter);
 float nearby=1.-smoothstep(.08,5.2,worldP.y);
 float touch=1.-smoothstep(.01,1.78,worldP.y);
 // Constrain contact tint to the underside. A vertical toe face can be
 // millimetres from the floor and should still receive light from the front.
 vec3 surfaceN=normalize(cross(dFdx(worldP),dFdy(worldP)));
 float towardFloor=1.-smoothstep(-.72,.28,surfaceN.y);
 base*=1.-(vec3(.078,.098,.108)*nearby+vec3(.044,.047,.049)*touch)*towardFloor;
 base*=mix(vec3(1.),visibility,.34);
 if(pressP.w>.015){
    float d=length(worldP-pressP.xyz)/pressRadius;
    float press=clamp(pressP.w*.27,0.,1.);
    base+=press*(vec3(.116,.134,.119)*gaussian(d,.66)-vec3(.005,.075,.051)*gaussian(d-1.05,.415));
 }
 if(ballCount>.5){
   for(int j=0;j<4;j++){
      if(float(j)>=ballCount)break;
      vec4 marble=marbles[j];
      float dist=max(0.,length(worldP-marble.xyz)-marble.w);
      base*=1.-vec3(.46,.593,.658)*exp(-dist*.384);
   }
 }
 diffuseColor.rgb=base;
`
const skinBump=`
 // Differentiate the rest-space triplanar sample through the deformed surface.
 vec3 bump=weights.x*vec3(0.,ts.b-.5,ts.g-.5)+weights.y*vec3(tt.g-.5,0.,tt.b-.5)+weights.z*vec3(tu.g-.5,tu.b-.5,0.);
 vec3 dpdx=dFdx(-vViewPosition),dpdy=dFdy(-vViewPosition);
 vec3 R1=cross(dpdy,normal),R2=cross(normal,dpdx);
 float det=dot(dpdx,R1);
 vec2 slope=vec2(dot(bump,dFdx(refP)),dot(bump,dFdy(refP)))*.169*skinGrain*(1.-.53*pulp);
 float relief=(.109+.039*bailu)*wrinkle-(.0029+.0019*bailu)*skinGrain*padDetail.w*(1.-.67*pulp);
 slope-=vec2(dFdx(relief),dFdy(relief));
 vec3 gradient=sign(det)*(slope.x*R1+slope.y*R2);
 normal=normalize(normal-gradient/max(abs(det),.0000001));
`
const finish=`
 vec3 atEye=normalize(vViewPosition);
 vec3 worldN=inverseTransformDirection(normal,viewMatrix);
 float sideRim=pow(1.-clamp(dot(normal,atEye),0.,1.),3.);
 float warmthRim=smoothstep(-.9,.44,worldN.x+worldN.z*.79);
 vec3 transmission=vec3(.091,.026,.016)*thin*(.28+warmthRim*.46+sideRim*.6);
 if(bailu>.5)transmission*=1.-digitMask;
 vec3 tint=vec3(1.,.93,.87);
 vec3 bounced=reflectedLight.indirectDiffuse*(1.-visibility)*.76;
 outgoingLight=max(vec3(0.),totalDiffuse-bounced)+totalSpecular*mix(.46,.91,coat)*(.92-.57*shortAO)+transmission*visibility;
 // Soft, warm light scattered back from neighbouring skin and the ground.
 outgoingLight+=base*(.029*toes+.023*tip+.042*soleVeil+.034*cushion+.052*archLight)*mix(vec3(.96,.88,.81),vec3(1.,.73,.61),midAO);
 outgoingLight+=sideRim*vec3(.037,.028,.022)*(.55+.45*warmthRim)*(1.-.75*digitMask);
 outgoingLight+=base*vec3(.041,.029,.026)*(1.+.35*nearby);
 // Low, broad fill from the front of the desk. It is fixed in the room,
 // so the ball and heel pick it up only as the plantar plane rotates.
 float softBox=max(0.,dot(worldN,normalize(vec3(-.12,-.69,.84))));
 float exposed=smoothstep(3.,48.,worldP.y)*(1.-smoothstep(6.,22.,plantarDepth));
 outgoingLight+=base*vec3(1.,.953,.96)*exposed*(.065+.225*softBox)*(.52+.48*visibility);
 float cut=smoothstep(71.,228.,p.y);
 outgoingLight*=1.-cut*(room<.5?.467:mix(.2,.081,study));
 if(room<.5){
   outgoingLight*=1.-.038*(1.-smoothstep(14.,49.,p.y));
   outgoingLight+=vec3(.032,.021,.02)*tip*visibility*(.61+sideRim*.42);
   outgoingLight+=vec3(.041,.019,.007)*pow(clamp(1.-abs(dot(normal,atEye)),0.,1.),2.2);
 }
 outgoingLight*=1.-(1.-smoothstep(-24.,3.,worldP.x))*.02;
 if(study>.5){
   // Broad grazing reflection on the bridge. Use the world-space
   // reflection direction, so a moving camera never re-tints the albedo.
   vec3 r=reflect(-inverseTransformDirection(atEye,viewMatrix),worldN);
   float strip=gaussian(r.x+.39+.114*r.z,.24)*gaussian(r.z+.27,.46);
   float facing=smoothstep(.21,.69,worldN.y);
   float power=strip*facing*(1.-midAO*.65)*(.069+.131*coat)*(.87+.39*tex);
   outgoingLight+=vec3(1.,.953,.86)*power*(1.-.37*satinZone)*(1.-.81*digitMask);
   outgoingLight+=base*(.076*midAO*(1.-.61*contact)+.043*tip*visibility);
   outgoingLight*=1.-toes*vec3(.033,.021,.035);
   float softRoom=1.-smoothstep(.1,.8,abs(room-1.));
   float wrap=smoothstep(63.,189.,p.y)*mix(.294,1.,softRoom);
   outgoingLight*=mix(vec3(.834,.875,.894),vec3(1.342,1.353,1.375),wrap);
   outgoingLight+=vec3(.023,.026,.018)*wrap*visibility;
   float top=smoothstep(2.3,13.2,p.y);
   float margin=smoothstep(59.,103.,p.z-.23*p.x+.005*p.x*p.x);
   vec3 lightBed=base*(vec3(.054,.076,.048)+vec3(.062,.049,.039)*top);
   outgoingLight+=lightBed*margin*visibility;
   // Soft light returning from the room and floor reaches around the
   // side of the distal pad. Keep contact dark where it actually rests.
   outgoingLight+=margin*vec3(.054,.029,.025)*(1.-towardFloor)*midAO*(.71+.29*top);
   outgoingLight+=vec3(.029,.018,.016)*sideRim*(.51+.49*top)*(1.-.75*digitMask);
   float flank=gaussian(r.x+.16,.155)*gaussian(r.z+.56,.485);
   outgoingLight+=vec3(1.,.964,.921)*flank*top*coat*(.198+.082*tex)*(1.-.48*satinZone)*(1.-.77*digitMask);
   outgoingLight*=1.-.052*joint;
   // Return diffuse light to an unloaded sole in the warm room.
   // This is tied to distance from the rug and the rest anatomy; it
   // never changes when the viewer orbits a stationary foot.
   float freeSkin=smoothstep(3.,31.,worldP.y)*(1.-smoothstep(4.,16.2,plantarDepth));
   float hills=gaussian(p.z-59.-.36*p.x,21.)*gaussian(p.x+21.,19.)+
               gaussian(p.z-64.,23.)*gaussian(p.x-23.,17.);
   float archGlow=gaussian(p.z+12.,43.)*gaussian(p.x-8.,25.);
   float volume=gaussian(p.z-101.+.009*p.x*p.x-.31*p.x,12.8);
   float warmthFlow=.95+.052*cloud+.079*tex-.16*wrinkle;
   vec3 soft=vec3(.037,.028,.026)+vec3(.057,.041,.039)*softRoom;
   soft+=vec3(.014,.019,.022)*archGlow+vec3(.029,.006,.005)*hills;
   soft+=vec3(.041,.013,.012)*volume;
   outgoingLight+=vec3(.014,.013,.012)*archLight+vec3(.028,.014,.011)*soleVeil;
   outgoingLight+=soft*freeSkin*warmthFlow*(.66+.34*visibility);
   // Wide window and floor bounce in world space. Roll the light over
   // the pad as the joint turns, including the hollow on the medial side.
   vec3 source=normalize(vec3(-.71,.95,.61));
   float cosine=dot(worldN,source);
   float wrapLight=smoothstep(-.67,.98,cosine);
   float reflectance=pow(max(0.,dot(r,source)),12.);
   float returnLight=dot(worldN,normalize(vec3(.64,-.58,.88)));
   float support=freeSkin*(1.-.33*midAO)*(1.-.68*pulp);
   outgoingLight*=1.+support*(.43*wrapLight-.386);
   outgoingLight+=base*support*vec3(1.,.989,.978)*(.083+.17*wrapLight+.1*max(0.,returnLight));
   outgoingLight+=vec3(1.,.948,.911)*reflectance*support*(.048+.194*coat)*(1.-.58*bailu)*(.79+.31*tex);
   outgoingLight*=1.-.035*freeSkin*wrinkle;
   // The thinner skin at the medial waist is lighter. Under the ball and
   // calcaneus the colour rolls off before reaching the outer silhouette.
   float midFoot=gaussian(p.z+13.,56.)*gaussian(p.x-6.4,36.);
   float calcaneus=gaussian(p.x-6.+.11*(p.z+87.),25.)*gaussian(p.z+88.,24.);
   float circulation=clamp(.75*hills+1.08*calcaneus+.5*padDetail.y,0.,1.);
   float rose=(1.-.74*bailu)*circulation*(.72+.36*flush)*(.95+.158*cloud);
   outgoingLight+=support*(vec3(.091,.084,.075)*midFoot*(1.-.35*bailu)+
        vec3(.126,-.007,.002)*rose+vec3(.033,.021,.024));
   // A broad window with a softer second lobe, fixed in room coordinates.
   // Only the specular highlight travels as the observer orbits the foot.
   float panel=gaussian(r.x+.28-.15*r.y,.34)*gaussian(r.y-.38,.23);
   float edgeLight=gaussian(r.x-.63,.19)*gaussian(r.y-.08,.55);
   float shine=smoothstep(.18,.81,r.z)*(.72*panel+.39*edgeLight)*(1.-.54*bailu);
   outgoingLight+=vec3(1.,.962,.944)*support*shine*mix(.087+.183*coat,.054+.125*coat,bailu)*
       (.49+.32*circulation+.23*padDetail.y)*(.93+.46*tex+.13*cloud);
 }
 if(bailu>.5){
    // A broad, low-intensity reflection makes the changing curvature
    // of the dorsal surface visible without outlining every knuckle.
    vec3 rr=reflect(-inverseTransformDirection(atEye,viewMatrix),worldN);
    float pane=gaussian(rr.x+.28-.14*rr.z,.34)*gaussian(rr.z-.15,.53);
    float shoulder=gaussian(p.y-18.,23.)*smoothstep(14.,76.,p.z);
    float facing=smoothstep(-.25,.74,worldN.y);
    outgoingLight+=vec3(.052,.048,.043)*pane*shoulder*coat*visibility*facing*(1.-.61*satinZone)*(1.-digitMask);
    outgoingLight+=base*vec3(.045,.031,.024)*tip*(.46+.54*sideRim);
    outgoingLight*=1.-.036*soleVeil*plantarFlex;
    // Replace the extra studio fill on the pads with a single broad
    // lobe, so the light rolls over the whole ball rather than tracing
    // each metatarsal. Attenuate the return inside the interdigital clefts.
    float broad=.5+.5*dot(worldN,normalize(vec3(-.22,.96,.29)));
    float freePad=pulp*smoothstep(.1,14.,worldP.y);
    float underBall=gaussian(p.z-31.-.16*p.x,36.)*gaussian(p.x-1.,38.);
    vec3 diffusePad=base*vec3(1.,1.142,1.072)*(.26+1.38*broad*broad)*(.11+.89*visibility);
    float occluded=smoothstep(66.,84.,p.z-.22*p.x)*shelter*(1.-.59*webRelease);
    diffusePad*=exp(-occluded*vec3(.68,.93,.9));
    diffusePad*=1.-.24*underBall;
    outgoingLight=mix(outgoingLight,diffusePad+transmission*visibility,freePad*(.463+.196*underBall));
    // Do not fill crevices, pressure contacts or the nail seat. Light
    // travels inside skin only, before compositing any of the stockings.
    float screenPad=exp(-1.8*(.52*shortAO+.85*midAO)*(1.-.34*openWeb));
    float digitFree=digitMask*(1.-.86*bed)*screenPad*(1.-.93*touch*towardFloor);
    vec3 lateralFlux=vec3(.157,.077,.062)*transmittedDigit*(.38+.62*digitDepth);
    float radiant=dot(reflectedLight.directDiffuse,vec3(.32,.60,.08));
    float litCap=smoothstep(.004,.254,radiant);
    float shoulderLight=litCap*(1.-.89*smoothstep(.292,.607,radiant));
    outgoingLight*=1.+digitMask*vec3(.048,.203,.202)*shoulderLight*screenPad;
    float recess=digitMask*(1.-.79*litCap)*(.42+.58*digitDepth);
    outgoingLight*=1.-recess*vec3(.114,.21,.167);
    outgoingLight+=digitFree*lateralFlux*visibility;
    // The pale plantar strip between pads receives diffuse bounce
    // from the rounded front of the ball. It disappears on contact.
    float lip=gaussian(zPad-75.,17.)*freePad;
    outgoingLight*=1.+vec3(.225,.311,.30)*lip*screenPad;
    outgoingLight*=1.-.215*underBall*freePad;
    // Return light through the shallow web, not its occluded centre.
    // The pocket follows the diverging phalanx instead of a cross-foot band.
    float ray2=gaussian(p.x-3.6+.10*(p.z-91.),6.1)*gaussian(p.z-93.5,12.9);
    float webZone=.26*gaussian(zPad-89.,14.)+.86*ray2;
    float edgeWeb=gaussian(p.x+36.3,7.8)*gaussian(p.z-73.,12.);
    float contactWeb=1.-smoothstep(.055,.435,padShade);
    outgoingLight*=1.+vec3(.215,.387,.410)*freePad*webZone*screenPad*contactWeb;
    float openPad=smoothstep(.3,13.,worldP.y)*veil;
    vec3 edgeColour=vec3(1.23,1.58,1.62)+openPad*(vec3(.108,.114,.105)-edgeWeb*vec3(.31,.34,.31));
    outgoingLight*=exp(-padShade*edgeColour*(1.-.55*openWeb));
    // Reduce only the overlapping flank's occlusion. The compressed,
    // thin tissue returns more red than blue, in the current lighting.
    if(neighbourPad.z>0.){
       float side=neighbourPad.y*(1.-bed)*veil;
       float delta=.375*min(padShade,neighbourPad.x)*(1.-.55*openWeb)-.346*neighbourPad.y;
       outgoingLight*=exp(delta*edgeColour*(1.-bed)*veil);
       float underNeck=gaussian(zPad-104.5,8.7)*screenPad;
       float litPulp=shoulderLight*gaussian(zPad-115.,12.);
       outgoingLight*=1.+freePad*neighbourPad.z*
             (vec3(.139,.16,.162)*underNeck-vec3(.20,.142,.116)*litPulp);
       outgoingLight+=vec3(.118,.068,.06)*base*side*(.42+.58*litCap)*visibility;
    }
 }
 if(textile>.5){
    vec3 tintYarn=dye(textile);
    vec3 clothShading=(totalDiffuse+.004)/max(vec3(.049),base);
    float ny=lacework(p);
    float den=(textile<1.5?.812:textile<2.5?.789:.965)+.091*ny;
    float overlap=smoothstep(38.,91.,p.z-.2*p.x);
    float edge=pow(1.-clamp(dot(normal,atEye),0.,1.),.83);
    den+=.19*edge-.26*overlap+(density-.56)*.693;
    vec3 outer=tintYarn*min(vec3(1.66),clothShading)*(.91+.136*ny)*visibility;
    outer+=totalSpecular*.45+vec3(.074,.066,.078)*edge;
    if(textile<1.5){
       // A stretched ivory stocking picks up the same broad fill that
       // illuminates the bare sole. Let more skin show at pressure spots.
       float soleLift=exposed*clamp(.49+softBox*.61,0.,1.);
       outer+=tintYarn*vec3(.37,.294,.267)*soleLift*(.78+.22*visibility);
       den-=soleLift*(.275+.12*overlap+.061*cushion);
    }
    if(textile>3.5&&textile<4.5){
       // Soft white jersey. Keep the knit luminous on the shadow side
       // without brightening skin, the floor or the surrounding scene.
       vec3 wrap=max(vec3(.37,.405,.46),clothShading);
       float fold=gaussian(p.y-90.,26.)*gaussian(p.z+30.,29.);
       float rib=sin((p.y+.08*p.x+.33*p.z)*.92+2.*cloud)*fold;
       outer=tintYarn*(.206+.838*wrap)*(.982+.084*ny+.091*edge+.025*rib);
       outer+=totalSpecular*.26+vec3(.071,.069,.085)*edge;
       den=.936+.125*(density-.32);
    }
    if(textile>8.5){
       vec3 strands=meshYarn(silkP,textile,density,bailu);
       // A small amount of light is intercepted by the knit. Keep the
       // response local to the plantar pads and the exposed toe pulp.
       if(bailu>.5){
          float trapped=clamp(.74*soleVeil+.26*tip,0.,1.)*(.6+.4*density);
          outgoingLight*=1.-vec3(.065,.078,.075)*trapped;
       }
       float join=smoothstep(49.,56.,silkP.z-.229*silkP.x);
       // Composite to the original coverage, even if both layers overlap.
       float alpha=strands.x*(.946+.048*strands.z);
       den=alpha*(1.-join)/max(.005,1.-alpha*join);
       outer=meshTint(textile,strands,clothShading,edge)*visibility;
    }else if(textile>4.5){
       // Finish the repeat at the two rows of stitching on the cap.
       float tipBlend=smoothstep(56.,78.,silkP.z-.229*silkP.x);
       den=veilDensity(textile)*(1.-.76*tipBlend)+.072*ny+.16*edge+(density-.56)*.69;
       float handoff=1.-smoothstep(65.,75.,silkP.z-.229*silkP.x);
       figuredSilk(textile,silkP,edge,handoff,outer,den);
    }
    outgoingLight=mix(outgoingLight,outer,clamp(den,0.,1.));
 }
 if(detailMode>.5){
   if(detailMode<1.5) outgoingLight=vec3(.69,.63,.53)*(.36+.65*max(0.,dot(normal,normalize(vec3(-.44,.63,.61)))))+totalSpecular*.27;
   else if(detailMode<2.5)outgoingLight=vec3(.014,.31,.29)+.36*totalDiffuse;
   else outgoingLight=mix(vec3(.025,.45,.59),vec3(1.,.19,.03),clamp(joinID,0.,1.))*(.7+.4*normal.z);
 }
`
export function skinFinish(env,side,study,bailu,netHull){
 const mat=std(0xfff6f4,.516)
 mat.name='Opaline'
 mat.userData.webRelease=uni(0)
 mat.userData.plantarFlex=uni(0)
 mat.userData.jointCurl=uni(new Float32Array(10))
 mat.userData.padAxis=uni(new Float32Array(40))
 mat.customProgramCacheKey=()=>'opaline-v1'
 mat.onBeforeCompile=s=>{
   const u=env.settings
   Object.assign(s.uniforms,u,{study,bailu,netHull,microMap:uni(env.grain),webRelease:mat.userData.webRelease,
     plantarFlex:mat.userData.plantarFlex,jointCurl:mat.userData.jointCurl,padAxis:mat.userData.padAxis})
   s.vertexShader=`
    uniform float textile;
    uniform vec4 netHull[${netCount}];
    attribute vec4 transport,tissue;attribute vec3 anatomy;
    centroid varying vec4 oField,tissueField;centroid varying vec3 refP,worldP,silkP;varying float joinID,plantarSide,padShade;
    uniform vec4 padAxis[10];
    varying vec3 neighbourPad;
    // The shorter tip meets the flank of the longer ray at an oblique
    // angle. Measure clearance to the tapered shaft, not tip to tip.
    float padCoupling(vec4 a,vec4 b,vec4 c){
       vec3 spine=b.xyz-a.xyz;
       float k=clamp(dot(c.xyz-a.xyz,spine)/max(.01,dot(spine,spine)),0.,1.);
       float mm=length(a.xyz+k*spine-c.xyz)-mix(a.w,b.w,k)-c.w;
       return 1.-smoothstep(.87,3.8,mm);
    }
   `+s.vertexShader.replace('#include <project_vertex>',`
    refP=anatomy;
    // Use the underside of the resting mesh. This mask follows the toe
    // around its joint and leaves the nail bed and instep unaffected.
    plantarSide=smoothstep(-.45,.51,-normal.y);
    // The rigid forefoot frame is also used by the outer knit. Read the
    // actual sculpt near its join so a moving print is not stamped twice.
    vec3 localKnit=(transformed-bones[1][3].xyz)*mat3(bones[1]);
    silkP=mix(position,localKnit,smoothstep(9.,41.,position.z));
    // Match the outer fabric in projection across the short overlap.
    // Both orthographic and perspective views use the forefoot frame.
    float band=localKnit.z-.229*localKnit.x;
    if(textile>8.5&&band>27.&&band<72.){
      vec3 eye=isOrthographic?vec3(0.,0.,1.):-normalize((modelViewMatrix*vec4(transformed,1.)).xyz);
      vec3 ray=eye*mat3(modelViewMatrix)*mat3(bones[1]);
      float t=8.;
      for(int j=0;j<${netCount};j++){
        vec4 plane=netHull[j];
        float facing=dot(plane.xyz,ray);
        if(facing>.038)t=min(t,(plane.w-dot(plane.xyz,localKnit))/facing);
      }
      silkP+=ray*clamp(t,0.,8.)*smoothstep(27.,48.,band)*(1.-smoothstep(60.,72.,band));
    }
    worldP=(modelMatrix*vec4(transformed,1.)).xyz;
    // Each moving toe blocks a small solid angle above a neighbouring
    // surface. Evaluate the tapered capsule in deformed foot space, so
    // light returns to the web as soon as the two toes move apart.
    padShade=0.;
    neighbourPad=vec3(0.);
    if(footResponse>.5&&position.z>38.&&position.y<33.){
      vec3 centreRay=vec3(0.);
      vec2 pairWeight=vec2(0.);
      if(position.z>59.&&position.y<25.){
         // Bone IDs 5..10 and 21..23 belong to the middle three toes.
         for(int k=0;k<4;k++){
            float id=ids[k],ray=id>20.5?id-20.:floor(.5*(id-3.));
            centreRay+=ratio[k]*(1.-step(vec3(.5),abs(ray-vec3(1.,2.,3.))));
         }
         if(dot(centreRay,vec3(1.))>.001){
            pairWeight=vec2(padCoupling(padAxis[2],padAxis[3],padAxis[5]),
                            padCoupling(padAxis[4],padAxis[5],padAxis[7]));
            pairWeight*=smoothstep(59.,82.,position.z)*(1.-smoothstep(14.,25.,position.y));
            pairWeight*=smoothstep(vec2(5.),vec2(19.),vec2(padAxis[5].y,padAxis[7].y));
            neighbourPad.z=dot(centreRay,vec3(pairWeight.x,max(pairWeight.x,pairWeight.y),pairWeight.y));
         }
      }
      for(int j=0;j<5;j++){
        vec4 a=padAxis[j*2],b=padAxis[j*2+1];
        vec3 line=b.xyz-a.xyz;
        float t=clamp(dot(transformed-a.xyz,line)/max(dot(line,line),.01),0.,1.);
        vec3 toAxis=a.xyz+t*line-transformed;
        float d=max(length(toAxis),.01);
        float r=mix(a.w,b.w,t);
        // The local axis normally lies behind the surface. Requiring
        // positive incidence also avoids self-shadowing the visible cap.
        float cosine=dot(toAxis,objectNormal)/d;
        float facing=smoothstep(-.39,.67,cosine);
        float gap=max(d-r,0.);
        float cover=r/(r+gap);
        padShade+=facing*cover*cover*(1.-smoothstep(6.,16.,gap));
        if(j>=1&&j<=3){
           float link=j==2?dot(centreRay.xz,pairWeight):centreRay.y*(j==1?pairWeight.x:pairWeight.y);
           float local=link*smoothstep(.06,.58,t);
           float area=(1.-smoothstep(.35,8.7,gap))*smoothstep(-.63,.71,cosine);
           neighbourPad.x+=local*(facing*cover*cover*(1.-smoothstep(6.,16.,gap)));
           neighbourPad.y+=local*area;
        }
      }
      padShade=min(padShade,1.23)*smoothstep(38.,56.,position.z)*(1.-smoothstep(20.,33.,position.y));
    }
    oField=transport;tissueField=tissue;joinID=0.;
    for(int i=0;i<4;i++){float j=ids[i];joinID+=ratio[i]*((j>2.5&&j<12.5)?(.63+.36*mod(j+1.,2.)):(j>20.5?.81:j>12.5?(20.-j)*.097:.51));}
    #include <project_vertex>`)
   const direct=T.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',`
      float mu0=dot(geometryNormal,directLight.direction);
      vec3 spread=vec3(.359,.244,.203)*(.8+oField.z*.38);
      vec3 diffuseWrap=max(vec3(0.),(mu0+spread)/(1.+spread));
      vec3 softIrradiance=mix(vec3(dotNL),diffuseWrap,.84)*directLight.color;
      if(digitMask>0.){
         // Smooth the cosine terminator in the local normal frame. A
         // wider red kernel carries light farther past the terminator.
         vec3 radius=vec3(.56,.385,.323)*(.84+.47*digitDepth);
         vec3 x=mu0+spread*.6;
         vec3 cap=1.+spread*.6;
         vec3 diffuseLobe=(x+sqrt(x*x+radius*radius))/(cap+sqrt(cap*cap+radius*radius));
         softIrradiance=mix(softIrradiance,diffuseLobe*directLight.color,.74*digitMask);
         // Approximate the chord length through an offset pad. The
         // chromatic attenuation is stronger through its thick centre.
         float chord=(1.26-.91*digitDepth)*(.54+max(-mu0,0.));
         vec3 attenuation=exp(-chord*vec3(1.07,2.48,3.03));
         float side=1.-smoothstep(-.38,.39,mu0);
         transmittedDigit+=directLight.color*attenuation*side;
      }
      reflectedLight.directDiffuse+=softIrradiance*BRDF_Lambert(material.diffuseColor);
   `)
   s.fragmentShader=decl+tone+knit+folds+s.fragmentShader
     .replace('#include <lights_physical_pars_fragment>',direct)
     .replace('#include <color_fragment>',skinColor)
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=.603-.248*coat+.118*tex+.041*crease-.009*toes-.022*cushion-.049*archLight+.063*tip*veil+satinZone*(.057+.038*cloud+.029*spots)+.114*pulp;')
     .replace('#include <normal_fragment_maps>',skinBump)
     .replace('#include <opaque_fragment>',finish+'\n outgoingLight=clamp(outgoingLight,vec3(0.),vec3(5.8));\n #include <opaque_fragment>')
   soften(s)
 }
 return mat
}
export function polish(env,i,side,study,bailu){
 const mat=std(0x912444,.235,.18)
 mat.name='Vernis'
 mat.customProgramCacheKey=()=>'glaze'
 mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,env.settings,{study,bailu,which:uni(i)})
   s.vertexShader=`centroid varying vec2 tile;attribute float glaze; centroid varying float enamel;\n`+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      tile=uv;enamel=glaze;`)
   s.fragmentShader=tone+knit+`
      centroid varying vec2 tile;centroid varying float enamel;
      uniform float which,artwork,detailMode,textile,density,study,bailu;
      uniform vec3 colorA,colorB,baseTone;\n`+s.fragmentShader
   .replace('#include <color_fragment>',`
    vec2 nUV=tile-.5;
    float accent=1.-step(.5,abs(mod(which,2.)-1.));
    float pearl=step(6.5,artwork);
    float glint=(1.-step(.5,abs(artwork-0.))+.65*(1.-step(.5,abs(artwork-3.)))+.92*pearl)*accent;
    float edge=pow(pow(abs(nUV.x*2.),2.9)+pow(abs(nUV.y*2.),2.9),1./2.9);
    vec3 paint=mix(colorA,colorB,accent);
    float stripe=gaussian(nUV.y-.225*nUV.x,.218);
    paint*=.71+.52*stripe+.22*nUV.y;
    paint*=1.-.42*smoothstep(.71,1.09,edge);
    if(abs(artwork-2.)<.3){
       float rim=smoothstep(.804,.837,tile.y-.47*sq(nUV.x));
       paint=mix(paint,vec3(.935,.85,.778),rim);
    }
    // A thin natural nail: warm nail bed, faint root crescent and a
    // translucent ivory free edge. No coloured border or metallic flakes.
    float natural=1.-step(.5,abs(artwork-6.));
    if(natural>.5){
       float rim=smoothstep(.807,.922,tile.y-.27*sq(nUV.x));
       float root=1.-smoothstep(.082,.235,tile.y+.62*sq(nUV.x));
       float grain=(noise2(tile*vec2(41.,5.)+which)-.5)*.016;
       vec3 bed=mix(baseTone*vec3(1.065,.82,.861),paint,.58);
       paint=mix(bed,baseTone*vec3(1.018,.98,1.01),.31*root+.83*rim)+grain;
       paint=mix(paint,baseTone*vec3(1.03,.78,.76),smoothstep(.78,1.18,edge)*.27);
       if(study>.5){
         float beyond=tile.y+.16*sq(nUV.x)-.045*step(.5,which);
         float aa=min(.066,.3*fwidth(beyond));
         rim=smoothstep(.883-aa,.973+aa,beyond);
         root=1.-smoothstep(.117-aa,.217+aa,tile.y+.71*sq(nUV.x));
         float side=smoothstep(.23,.516,abs(nUV.x));
         vec3 shell=baseTone*mix(vec3(1.046,.753,.782),vec3(.948,.662,.672),side);
         shell=mix(shell,baseTone*vec3(1.037,.868,.881),root*.59);
         paint=mix(shell,baseTone*vec3(1.127,1.04,.932),rim*.725)+grain;
         paint*=1.-.045*smoothstep(.912,1.017,edge);
         if(bailu>.5){
           // A quiet lunula, a slightly translucent free edge and hairline
           // grain running along the plate. Keep the side walls in shadow.
           float axis=nUV.x-.042*sin(1.72*which+1.8*tile.y);
           float margin=tile.y+.30*sq(axis)+.026*axis*sin(2.17*which)-.012*which;
           float pearlEdge=smoothstep(.82-aa,.935+aa,margin);
           float crescent=1.-smoothstep(.07,.32,tile.y+.9*sq(nUV.x));
           float fibre=noise2(vec2(64.*tile.x,2.6*tile.y+which))-.5;
           vec3 bedTone=baseTone*mix(vec3(1.11,.71,.749),vec3(.992,.652,.693),side);
           bedTone+=vec3(.048,.091,.097)*crescent*(1.-.14*which)+.016*fibre;
           paint=mix(bedTone,baseTone*vec3(1.125,1.033,1.023),.62*pearlEdge);
           paint=mix(paint,baseTone*vec3(1.045,.788,.77),.47*smoothstep(.78,1.04,edge));
         }
       }
    }
    float glimmer=0.;
    vec2 cells=tile*vec2(27.,31.)+which;
    vec2 coord=floor(cells);
    float spot=1.-smoothstep(.06,.49,length(fract(cells)-.5));
    glimmer=glint*(hash21(coord)*.46+.76*spot*hash21(coord+41.4));
    if(pearl>.5){
      paint=mix(paint,paint*vec3(1.18,.93,.96)+vec3(.048,.019,.024),1.-accent);
      paint+=.24*vec3(.86,.91,.99)*accent;
    }
    paint*=.993+glint*(glimmer*1.91-.56);
    diffuseColor.rgb=mix(baseTone*mix(vec3(.91,.689,.655),vec3(1.02,.861,.84),natural),paint,enamel);
    if(detailMode>.5)diffuseColor.rgb=vec3(.614,.613,.569);
   `)
   .replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.605,.214+.04*glint+(.085+.046*study)*natural,enamel);
      if(bailu>.5&&natural>.5)roughnessFactor=mix(.359+.006*which,.526,smoothstep(.63,1.03,edge));`)
   .replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      metalnessFactor=enamel*mix(.145,.57,glint)*(1.-natural);`)
   .replace('#include <opaque_fragment>',`
    float fres=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    vec3 nw=inverseTransformDirection(normal,viewMatrix);
    vec3 re=reflect(-normalize(vViewPosition),normal);
    vec3 wr=inverseTransformDirection(re,viewMatrix);
    float strip=(1.-smoothstep(.028,.067+fwidth(re.x)*.42,abs(re.x+.21*re.y+.34)))*gaussian(re.y-.64,.37);
    float spotLightN=exp(-sq((re.x-.12+.13*re.y)*5.1)-sq((re.y-.76)*14.));
    float pane=(1.-smoothstep(.056,.11,abs(wr.x+.42)))*(1.-smoothstep(.08,.19,abs(wr.z+.219)));
    float shimmer=glimmer*pow(max(0.,sin(hash21(coord)*47.+5.*wr.x+4.*wr.z)),9.);
    if(detailMode<.5)outgoingLight+=enamel*(1.-(.52+.401*study)*natural)*(vec3(.94,.88,.82)*(.54*strip+.49*pane+.092*pow(fres,2.)+.67*spotLightN)+.192*paint+vec3(1.,.892,.76)*shimmer*1.48);
    if(detailMode<.5&&study>.5&&natural>.5){
       float gl=gaussian(wr.x+.39-.127*wr.z,.078)*gaussian(wr.z+.31,.635);
       float vel=gaussian(wr.x-.09,.255)*gaussian(wr.z+.5,.061);
       float gleam=gaussian(wr.x+.31-.069*wr.z,.145)*gaussian(wr.z+.11,.93);
       outgoingLight=totalDiffuse*.984+totalSpecular*.618+
          vec3(.995,.96,.927)*(.386*gl+.15*vel+.051*fres+.118*gleam)*enamel;
       outgoingLight+=paint*vec3(.151,.197,.223);
    }
    if(detailMode<.5){
       outgoingLight+=natural*(1.-enamel)*baseTone*vec3(.145,.113,.108);
       if(bailu>.5&&natural>.5){
          float wall=smoothstep(.62,1.04,edge);
          float streak=gaussian(wr.x+.365-.128*wr.z,.106+.008*which)*gaussian(wr.z+.36,.43);
          float softbox=gaussian(wr.x-.12,.241)*gaussian(wr.z+.58,.102);
          float gloss=(.307*streak+.154*softbox+.043*fres)*(1.-.78*wall);
          outgoingLight=totalDiffuse*.991+totalSpecular*(.71-.27*wall)+paint*vec3(.15,.172,.172)+gloss*vec3(1.,.96,.91);
       }
    }
    // Open mesh leaves the enamel visible through the yarn gaps.
    if(textile<8.5){
       if(textile>4.5)outgoingLight=mix(outgoingLight,dye(textile)*(.61+.26*nw.y),clamp(veilDensity(textile)*.69+.55*(density-.56),.08,.88));
       else if(textile>3.5)outgoingLight=dye(textile)*(.91+.21*nw.y);
       else if(textile>.5)outgoingLight=mix(outgoingLight,dye(textile)*(.54+.24*nw.y),clamp((textile>2.5?.804:.561)+.6*(density-.56),.14,.97));
    }
    outgoingLight=clamp(outgoingLight,vec3(0.),vec3(9.5));
    #include <opaque_fragment>`)
 }
 return mat
}
export function wood(env){
 const mat=std(0xffffff,.455)
 mat.customProgramCacheKey=()=>'walnut'
 mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,env.settings,{boards:uni(env.wood),groundShade:uni(env.ground.texture)})
    s.vertexShader='varying vec3 plank;\n'+s.vertexShader.replace('#include <project_vertex>',`
      plank=(modelMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`)
    s.fragmentShader=tone+knit+reflectionUniforms+`
      ${mist}
      varying vec3 plank;uniform sampler2D boards,groundShade;uniform float room,linen;
    `+s.fragmentShader
    .replace('#include <color_fragment>',`
      vec2 co=plank.xz;
      float row=(co.y+36.)/87.;
      float z=floor(row);
      float plankX=(co.x+143.+727.*hash21(vec2(z,61.)))/777.;
      float x=floor(plankX);
      float r=hash21(vec2(x,z));
      float index=floor(7.99*hash21(vec2(x+z*.16+3.14,z-.41)));
      vec2 tile=vec2(.046+.905*fract(plankX),(.02+.96*fract(row))/8.+index*.125);
      if(r>.5)tile.x=1.-tile.x;
      vec2 du=dFdx(co)*vec2(.905/777.,.96/696.);
      vec2 dv=dFdy(co)*vec2(.905/777.,.96/696.);
      if(r>.5){du.x=-du.x;dv.x=-dv.x;}
      float fibre=textureGrad(boards,tile,du,dv).r;
      float gap=min(abs(fract(row+.5)-.5)*87.,abs(fract(plankX+.5)-.5)*777.);
      float fp=min(3.,.4*length(fwidth(co)));
      float crevice=smoothstep(.04,.57+fp,gap);
      float lip=gaussian(gap-.66,.29+.44*fp);
      vec3 low=vec3(.037,.012,.0045),high=vec3(.385,.162,.071);
      vec3 oak=mix(low,high,clamp(fibre*2.17-.48,0.,1.2));
      oak*=.698+.615*r;
      oak*=.20+.80*crevice+.127*lip;
      vec2 uvs=co/860.+.5;
      vec3 near0=textureLod(groundShade,uvs,1.32).rgb;
      vec3 near1=textureLod(groundShade,uvs,2.89).rgb;
      vec3 near2=textureLod(groundShade,uvs,4.18).rgb;
      vec3 near3=textureLod(groundShade,uvs,5.67).rgb;
      float ao=2.58*near0.r+1.21*near1.g+.74*near2.g+.815*near3.b;
      vec3 groundColor=oak;
      float matWeight=0.,tuft=0.;
      if(room>.5&&room<1.5){
        groundColor=vec3(.166,.136,.128)+oak*1.63;
        if(linen>.5){
          // Linen threads run with the room, not the camera. Filter out
          // the fine weave as its pitch approaches a single pixel.
          vec2 rug=mat2(.9799,-.1996,.1996,.9799)*co;
          float edge=max(abs(rug.x)-422.,abs(rug.y-160.)-284.);
          matWeight=1.-smoothstep(-.43-fp,.43+fp,edge);
          float res=1.-smoothstep(.48,1.46,fp);
          vec2 w=rug*vec2(.986,1.183);
          float n=noise2(rug*.047);
          vec2 twine=sin(w+vec2(n-.5,.52-n)*2.19+vec2(.36,-.28)*noise2(.23*rug));
          float dye=noise2(rug*vec2(.051,.363));
          float lint=noise2(rug*.97);
          float weave=twine.x*twine.y;
          tuft=res*(weave*.136+dot(twine,twine)*.123+lint*.18);
          float light=.44+.294*(dye-.5)+.128*(n-.5)+res*(weave*.121+.353*(lint-.5)+.36*max(twine.x*twine.x,twine.y*twine.y));
          vec3 flax=mix(vec3(.221,.171,.137),vec3(.891,.789,.718),light);
          flax*=1.-.13*gaussian(edge+2.62,.67);
          float screen=co.y-.468*co.x;
          float bar=.11*gaussian(screen-119.,12.)+.094*gaussian(screen+18.,9.)+.13*gaussian(screen+101.,16.);
          float well=smoothstep(-252.,-49.,rug.y);
          vec3 parquet=mix(vec3(.083,.059,.041),vec3(.173,.122,.1),well)+oak*(.625+.638*well);
          groundColor=mix(parquet,flax,matWeight)*(1.-bar);
        }
      }
      if(room>1.5)groundColor=mix(vec3(.028,.036,.057),vec3(.079,.083,.103),smoothstep(-428.,74.,co.y))*(.971+.041*noise2(co*.67));
      if(room>2.5)groundColor=vec3(.364,.42,.494)+vec3(.104,.117,.122)*gaussian(co.x-.39*co.y+34.,180.);
      float warmth=gaussian(co.x-264.,142.)*gaussian(co.y+246.,122.);
      if(room<.5)groundColor+=vec3(.138,.042,.007)*warmth;
      diffuseColor.rgb=groundColor;
    `)
    .replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=(room>2.5?.588:room>1.5?.34:.492+.21*(.5-fibre)+.12*(1.-crevice));
      roughnessFactor=mix(roughnessFactor,.888,matWeight);`)
    .replace('#include <normal_fragment_maps>',`
      float bump=mix(room>1.5?.0:(fibre*.204+.168*crevice+.018*lip),tuft*.324,matWeight);
      vec3 vdx=dFdx(-vViewPosition),vdy=dFdy(-vViewPosition);
      vec3 p1=cross(vdy,normal),p2=cross(normal,vdx);float det=dot(vdx,p1);
      vec3 dg=sign(det)*(dFdx(bump)*p1+dFdy(bump)*p2);
      normal=normalize(normal-dg/max(.00001,abs(det)));`)
    .replace('#include <opaque_fragment>',`
      if(matWeight<.99){${varnish}}
      // Warm room bounce remains in the narrow crevice at a toe. Only
      // the first millimetres of actual contact receive deep occlusion.
      float fall=mix(ao,1.84*near0.r+.84*near1.g+.58*near2.g+.721*near3.b,matWeight);
      outgoingLight*=exp(-vec3(.862,1.,1.076)*fall);
      outgoingLight*=(.32+.68*exp(-dot(co,co)*.0000045))*(room<.5?.95+.148*sin(co.x*.004+co.y*.006+1.3):1.);
      if(room>2.5){
        vec3 haze=pearlSweep(normalize(plank-cameraPosition));
        outgoingLight=mix(outgoingLight,haze,smoothstep(238.,816.,length(co)));
      }
      #include <opaque_fragment>`)
    soften(s)
 }
 return mat
}
