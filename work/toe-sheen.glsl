  // The softbox follows the studio eye. Shape the exposed toes with
  // direction, local tissue colour and slight pressure under the open welt.
  if(plantarResponse.z>1.5&&plantarResponse.z<2.5){
    vec3 pos=vFitted;
    float topZone=smoothstep(6.5,19.5,pos.y);
    float firstZone=smoothstep(36.,72.,pos.z-.23*pos.x);
    float weight=0.,grooves=0.,hollow=0.,pinkPad=0.,knuckleD=0.;
    float gRate=length(fwidth(pos));
    float unitAA=1.-smoothstep(.33,1.62,gRate);
    float wav=texture(skinSampleMap,vec3(pos.xz*.028+.117,0.)).r-skinSampleMean.r;
    for(int j=0;j<5;j++){
       vec4 f=padLandmarks[j];
       float dx=pos.x-f.x;
       float dz=pos.z-f.y;
       float sx=dx/f.z,sy=dz/f.w;
       float bendPos=j==0?1.36:1.22;
       float longD=dz+bendPos*f.w-.15*dx+.017*dx*dx;
       longD+=.22*sin(.96*dx+float(j))+.96*wav;
       float zone=exp(-pow(abs(sx)/.798,3.));
       float jointLocal=zone*exp(-longD*longD*.021);
       float lines=exp(-2.09*pow(abs(longD),2.))+.64*exp(-2.98*pow(abs(longD-1.69),2.))+.49*exp(-3.*pow(abs(longD+1.67),2.));
       float halo=zone*exp(-1.33*pow(abs(sy+.12),2.));
       pinkPad+=exp(-1.65*(sx*sx+sy*sy));
       hollow+=exp(-pow(abs(abs(sx)-.96)*3.,2.))*exp(-.39*pow(abs(sy+.7),2.));
       weight+=halo;
       grooves+=jointLocal*lines;
       knuckleD+=jointLocal;
    }
    vec3 lit=normalize(vec3(-.47,.73,.62));
    vec3 vEye=normalize(vViewPosition);
    float nDot=dot(normal,lit);
    float sideRoll=smoothstep(-.55,.92,nDot);
    float mixFoot=.17+.83*firstZone;
    vec3 filteredHue=vec3(.984,1.041,.935);
    vec3 exposureFoot=mix(vec3(.555,.472,.443),vec3(1.068,1.112,1.071),sideRoll);
    vec3 zoneColour=vec3(.011,.029,.018)*topZone+vec3(.049,-.048,-.06)*pinkPad;
    zoneColour+=vec3(.044,-.054,-.05)*knuckleD*topZone;
    zoneColour-=vec3(.15,.194,.167)*unitAA*grooves*topZone;
    zoneColour-=vec3(.139,.191,.184)*min(1.17,hollow)*topZone;
    zoneColour+=vec3(.095,.167,.19)*clamp(wav*5.61,-.16,.16);
    vec2 tileUV=(pos.xz+pos.y*vec2(.41,.73))*.023+skinTone.z*.117;
    vec3 imprint=texture(skinSampleMap,vec3(tileUV,0.)).rgb-texture(skinSampleMap,vec3(tileUV*.15+.66,0.)).rgb;
    zoneColour+=clamp(imprint*vec3(.63,.85,.96),vec3(-.068),vec3(.068));
    outgoingLight*=mix(vec3(1.),filteredHue*exposureFoot*exp(zoneColour),mixFoot);
    float low=smoothstep(.9,11.6,max(vStudioHeight,0.));
    float coverNear=1.-smoothstep(19.,36.,pos.y);
    float depthDiff=clamp(dot(normal,vec3(0.,1.,0.))*.5+.5,0.,1.);
    vec3 bounced=mix(vec3(.532,.393,.373),vec3(1.),low);
    outgoingLight*=mix(vec3(1.),bounced,coverNear*firstZone);
    outgoingLight*=1.-vec3(.084,.098,.104)*(1.-depthDiff)*firstZone;
    float hotspot=pow(max(0.,dot(normalize(lit+vEye),normal)),23.);
    float scatter=pow(max(0.,1.-abs(dot(vEye,normal))),2.);
    outgoingLight+=mixFoot*(vec3(.036,.027,.024)*hotspot+vec3(.026,.008,.004)*scatter*min(weight,1.));
  }
