// Approximate a thin rough cover with spherical beads. Scene distance sets
// the circle of confusion and the refraction. Never sample a remote image.
uniform vec4 uDew,uPaneWindow;
uniform vec3 uPaneEye;
uniform mat3 uPaneRotation;
vec3 mistSeed(vec2 v){
 vec3 p=fract(v.xyx*vec3(.1079,.1371,.1197));
 p+=dot(p,p.yzx+23.68);
 return fract((p.xxy+p.yzz)*p.zyx);
}
float mistNoise(vec2 p){
 vec2 g=floor(p),s=fract(p);
 s=s*s*(3.-2.*s);
 return mix(mix(mistSeed(g).x,mistSeed(g+vec2(1.,0.)).x,s.x),
        mix(mistSeed(g+vec2(0.,1.)).x,mistSeed(g+1.).x,s.x),s.y);
}
vec4 beads(vec2 p,float grid,float rnd,float dropRate,float linger){
 vec2 q=p/grid+vec2(rnd,rnd*.236);
 vec2 sub=floor(q);
 vec3 h=mistSeed(sub+rnd*.47);
 vec3 hw=mistSeed(sub*.219+vec2(15.,73.));
 vec2 delta=(fract(q)-(.227+.546*h.xy))*grid;
 float size=(.047+.118*pow(hw.x,2.6))*grid;
 float amt=step(h.z,dropRate);
 float ecc=hw.y;
 float weight=(.09+ecc*ecc*.26)*linger;
 delta.x+=.11*delta.y*(hw.z-.5);
 delta.y*=1.-weight;
 vec2 a=delta/max(.001,size);
 a.x*=1.+(.039+.119*linger)*a.y;
 return vec4(a,size,amt);
}
vec4 wetter(vec4 a,vec4 b){
 float u=dot(a.xy,a.xy)+(1.-a.w)*96.;
 float v=dot(b.xy,b.xy)+(1.-b.w)*96.;
 return v<u?b:a;
}
vec3 wetPane(vec3 c,float eyeDepth){
 vec3 ray=uPaneRotation*vec3(uPaneWindow.xy+st*uPaneWindow.zw,-1.);
 float slope=max(.049,-ray.z);
 float flight=uPaneEye.z/slope;
 vec2 at=uPaneEye.xy+flight*ray.xy;
 float filmGap=(eyeDepth-flight)*slope;
 float useGlass=smoothstep(-.2,1.7,filmGap)*smoothstep(-.5,8.,at.y);
 float px=max(.014,length(fwidth(at))*.712);
 float camera=uDew.x;
 // Splashes have an irregular distribution. Condensation is thinner in a
 // few long, slightly twisting wiped lanes. Edges gather more condensate.
 float broad=mistNoise(at*.0152+vec2(.174,0.));
 float ripple=mistNoise(at*.23);
 float alet=sin(at.y*.021)*.77+mistNoise(at*vec2(.237,.039));
 float band=mistNoise((at+vec2(alet,0.))*vec2(.049,.0041));
 float stroke=mistNoise(at*vec2(.75,.016));
 float wiped=1.-smoothstep(.42,.75,band+.06*(stroke-.5));
 float edge=smoothstep(18.,109.,abs(at.x));
 float rate=.22+.39*broad+.21*edge-.116*wiped;
 vec4 r0=beads(at,15.14,37.,rate*.73,1.);
 vec4 r1=beads(at+vec2(1.37,9.21),7.68,14.12,rate+.073,.66);
 vec4 r2=beads(at+vec2(-7.33,1.17),4.1,44.33,rate+.167,.35);
 vec4 r3=beads(at,2.3,82.73,rate+.14,.1);
 vec4 bead=wetter(wetter(r0,r1),wetter(r2,r3));
 vec2 large=at-vec2(74.3,102.65-uDew.z*.36);
 large.x+=.036*large.y;
 vec2 q=large/vec2(2.64,3.68);
 q.x*=1.+.131*q.y+.043*sin(2.8*q.y);
 bead=wetter(bead,vec4(q,2.86,1.));
 vec2 uv=bead.xy;
 float r=length(uv);
 float aa=clamp(px/bead.z,.038,1.38);
 float coverage=bead.w*(1.-smoothstep(1.-aa*.72,1.+aa*.57,r))*smoothstep(.16,.92,bead.z/px);
 float away=smoothstep(4.,215.,max(0.,filmGap));
 float nearClear=1.-smoothstep(0.,8.,max(0.,filmGap));
 float distanceBlur=clamp(away*.88+smoothstep(210.,785.,filmGap)*.18,0.,1.);
 float veil=useGlass*clamp(.036+.062*broad+.066*band+.019*stroke+.066*edge-.056*wiped,.016,.27);
 vec2 uvUnit=1./max(vec2(.5),uPaneWindow.zw*flight);
 float blur=.256+.52*distanceBlur+.818*distanceBlur*distanceBlur+veil*1.12;
 blur*=smoothstep(1.43,30.,filmGap);
 blur+=uDew.y*5.68;
 vec2 delta=vec2(1.,0.);
 vec3 soft=c;float denom=1.;
 const mat2 rotor=mat2(-.737369,.67549,-.67549,-.737369);
 if(blur>.11){
    for(int j=0;j<17;j++){
       float rd=(float(j)+.51)/17.;
       vec2 p=clamp(st+uvUnit*delta*(sqrt(rd)*blur),uStep,1.-uStep);
       float d=z(p)-eyeDepth;
       float weight=(1.04-.64*rd)*(.11+.89*smoothstep(-106.,-2.,d));
       weight+=.15*rd*distanceBlur;
       soft+=texture2D(uBase,p).rgb*weight;denom+=weight;
       delta=rotor*delta;
    }
 }
 vec3 milk=vec3(.577,.605,.628);
 vec3 base=mix(c,soft/denom,clamp(.11+distanceBlur*.834+2.1*veil+uDew.y,0.,1.));
 base=mix(base,milk,veil*(.17+.466*distanceBlur)*(.75+.25*edge));
 float grey=dot(base,vec3(.288,.548,.164));
 float dust=mix(broad,ripple,.743)-.5;
 float windowLight=exp(-pow(abs(at.x+62.-.055*at.y)/16.,2.));
 vec3 tint=vec3(.972,.983,1.);
 base*=mix(vec3(1.),tint*(1.+.039*dust),useGlass);
 base+=useGlass*vec3(.021,.021,.021)*windowLight*(.72+.28*wiped);
 float fogs=mistNoise(at*vec2(1.03,1.23))-.5;
 base+=milk*fogs*.046*useGlass*(.63+edge)*(.63+.37*grey)*(1.-smoothstep(.38,.96,px));
 // A front surface highlight and the inverted lower caustic are filtered
 // by the footprint of a pixel. Suppress beads on a contact patch.
 if(coverage>.002&&useGlass>0.){
    float rr=min(1.,dot(uv,uv));
    float sz=bead.z;
    float curve=.61+.29*rr;
    vec3 N=normalize(vec3(uv*curve,sqrt(max(.001,1.-rr*.77))));
    float field=smoothstep(3.,118.,filmGap);
    vec2 nudge=uvUnit*N.xy*(sz*(1.5+field*2.91)+field*2.2);
    vec3 behind=texture2D(uBase,clamp(st-nudge,uStep,1.-uStep)).rgb;
    float rim=smoothstep(.67-aa*.22,1.+aa*.31,r);
    float bright=pow(max(0.,dot(N,normalize(vec3(-.317,.374,.864)))),max(11.,119./(1.+19.*aa*aa)));
    float cap0=exp(-pow(abs((uv.y+.53)*3.19),2.)-.48*uv.x*uv.x);
    float cap1=pow(max(0.,dot(N,normalize(vec3(.317,-.43,.879)))),15.);
    float glint=pow(max(0.,dot(N,normalize(vec3(.447,.023,.79)))),37.);
    vec3 color=mix(base,behind,.42+.24*field)*(.98-.19*rim-.064*uv.y);
    float airy=1./(1.+aa*.92);
    color+=vec3(1.02,1.08,1.11)*airy*(.41*bright+.095*cap0+.113*cap1+.048*glint+.071*rim);
    color*=1.-.176*exp(-pow(abs((uv.y-.42)*2.64),2.)-.53*uv.x*uv.x);
    base=mix(base,color,coverage*useGlass*(1.-nearClear)*(.68+.312*field));
 }
 return mix(c,base,camera);
}
