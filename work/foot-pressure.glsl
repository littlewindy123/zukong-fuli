   float rosyPads=0.;
   float reliefMM=0.;
   float lower=(1.-smoothstep(4.,24.,vFitted.y))*plantarResponse.x;
   vec2 uvSole=vFitted.xz;
   // Rest-space curvature follows the same five distal joints as the mesh.
   // Avoid a screen-fixed pattern when the foot or camera rotates.
   if(plantarResponse.x>0.){
    float u=vFitted.x;
    float v=vFitted.z;
    float compress=clamp(plantarResponse.y,0.,1.);
    float angleFoot=length(fwidth(uvSole));
    float ridgeAA=1.-smoothstep(.67,2.38,angleFoot);
    vec2 trackS=vec2(u+.07*v,v-.16*u);
    float noise1=texture(skinSampleMap,vec3(trackS*.021+.18,0.)).b-skinSampleMean.b;
    float noise2=texture(skinSampleMap,vec3(trackS*.006+skinTone.z*.09,0.)).g-skinSampleMean.g;
    float cloud=clamp(.26*variation.x+noise1*1.4+noise2*1.93,-.155,.155);
    float heelVol=exp(-pow(abs((u-4.)/25.),2.)-pow(abs((v+80.)/29.),2.));
    float ballVol=exp(-pow(abs((v-43.-u*.3)/24.),2.)-pow(abs(u/42.),4.));
    float inner=exp(-pow(abs((v-52.)/23.),2.)-pow(abs((u-26.)/17.),2.));
    float outer=exp(-pow(abs((v-36.)/22.),2.)-pow(abs((u+24.)/18.),2.));
    float waistVol=exp(-pow(abs((v+17.)/41.),2.)-pow(abs((u-5.)/38.),2.));
    float digit=0.,shadeFold=0.,microSkin=0.,roll=0.;
    for(int j=0;j<5;j++){
      vec4 focus=padLandmarks[j];
      vec2 q=(uvSole-focus.xy)/focus.zw;
      float h=q.x,k=q.y;
      float dist=dot(q,q);
      float cushion=exp(-.71*dist);
      digit=max(digit,cushion);
      float t0=(k+1.08-.13*h+.13*h*h)*focus.w+.38*cloud;
      float band0=exp(-t0*t0*.65)+.57*exp(-pow(abs(t0-2.17),2.)*1.7);
      shadeFold+=band0*exp(-h*h*1.44);
      float ripple=length(vec2(q.x*.88-.13,q.y-.12))+noise1*.067;
      microSkin+=pow(.5+.5*sin(ripple*89.+(.55*sin(3.*h)+.5*cos(7.*k))),3.)*cushion;
    }
    float d1=v-65.-.32*u+.0045*u*u+1.65*sin(u*.1+.4)+cloud*.94;
    float d2=v-36.-.22*u-.0052*u*u+cloud*.68;
    float m1=(exp(-d1*d1*.23)+.43*exp(-pow(abs(d1-3.52),2.)*.54))*exp(-pow(abs(u/35.),4.));
    float m2=exp(-pow(abs(d2),2.)*.34)*exp(-pow(abs((u+11.)/24.),2.));
    float transition=v+3.-.44*u-.0048*u*u+1.5*noise1+.45*sin(.27*u+.09*v);
    float arch=0.;
    for(int n=0;n<9;n++){
      float j=float(n);
      float cut=transition+(j-3.8)*6.3+2.05*sin(j*2.85+.061*u)+.0017*(j-4.)*u*u;
      float lane=exp(-cut*cut*(.64+.17*cos(3.1*j)));
      float fade=exp(-pow(abs((u+cos(8.*j)*9.+3.)/21.),2.));
      arch+=lane*fade*(.32+.74*(.5+.5*sin(1.65*j+.94)));
    }
    float flexLine=(shadeFold*1.18+m1*.72+m2*.28+arch*.54*waistVol)*ridgeAA;
    float fingerprint=(1.-smoothstep(.17,.66,angleFoot))*microSkin;
    float warmed=clamp(digit*1.2+.74*ballVol+.67*inner+.37*outer+heelVol*1.06,0.,1.1);
    float spreadRosy=.15+.4*ballVol+.69*digit+.54*heelVol+.38*inner+.23*outer;
    float factor=lower*(.81+.47*compress);
    float groove=flexLine*factor;
    vec3 flushColor=vec3(.165,-.304,-.185)*warmed+vec3(.008,.052,.076)*waistVol;
    sampleFoot.pigment*=exp(lower*(flushColor+vec3(.27,.48,.46)*cloud)-groove*vec3(.241,.367,.29));
    sampleFoot.rough+=lower*(.023-.121*warmed+.05*cloud);
    reliefMM=lower*(cloud*.17+fingerprint*.02)-groove*.18;
    rosyPads=lower*spreadRosy;
   }
