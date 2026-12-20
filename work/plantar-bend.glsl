   // The plantar folds are evaluated in fitted millimetres. Compression
   // at each interphalangeal joint controls its own groove and side pad.
   float soleDepth=0.,bedGrad=0.,heat=0.,broadSole=0.,tissueDetail=0.,grainVol=0.;
   if(plantarResponse.x>1.5){
     vec3 footP=vFitted;
     float ml=footP.x,along=footP.z;
     float underside=1.-smoothstep(5.,27.,footP.y);
     float ballY=along-.24*ml+.0029*ml*ml;
     float ballF=exp(-pow(abs(ballY-49.)*.041,2.))*exp(-pow(abs(ml+1.)/39.,4.));
     float arcSkin=exp(-pow(abs(ballY+6.)*.022,2.))*exp(-pow(abs(ml-3.)*.026,2.));
     float heelF=exp(-pow(abs(along+79.)/30.,2.)-pow(abs(ml-3.)/25.,2.));
     float footprint=length(fwidth(footP));
     float fineScale=1.-smoothstep(.27,1.19,footprint);
     float midScale=1.-smoothstep(.47,2.31,footprint);
     vec2 st1=footP.xz+vec2(.33,.73)*footP.y;
     vec2 bumpTex=st1*mat2(.0162,.0091,-.0091,.0162)+.043*skinTone.z;
     vec3 hiCloud=texture(skinSampleMap,vec3(bumpTex,0.)).rgb-textureLod(skinSampleMap,vec3(bumpTex,0.),5.26).rgb;
     vec3 chroma=texture(skinSampleMap,vec3(bumpTex*.268,0.)).rgb-textureLod(skinSampleMap,vec3(bumpTex*.268,0.),5.).rgb;
     float press=clamp(plantarResponse.y,0.,1.);
     float foldF=0.,rollF=0.,tipMark=0.,padF=0.,junction=0.,pinch=0.,ridgeF=0.,flankF=0.;
     float archWarp=clamp(6.*chroma.g,-.44,.44)+.13*sin(.326*ml+.32*along);
     for(int j=0;j<5;j++){
       vec4 toe=padLandmarks[j];
       vec2 q=(footP.xz-toe.xy)/toe.zw;
       float f=float(j),u=q.x,w=q.y;
       vec4 flex=foldState[(vWithShell>.5?5:0)+j];
       float bearing=flex.x;
       float flexor=clamp(.43*bearing+.57*flex.y,0.,1.);
       float contact0=1.-smoothstep(4.,18.,footP.y);
       float wide=exp(-pow(abs(u-.054)/.891,4.));
       float pad0=exp(-1.52*pow(abs(u+.112*w),2.)-1.57*pow(abs(w-.12),2.));
       float jointAt=(w+(j==0?.85:.99)-(.135+.031*f)*u+.234*u*u)*toe.w;
       float r=jointAt+.33*archWarp+.26*sin(u*5.33+f*.539);
       float fold0=exp(-r*r*.96)+.66*exp(-pow(abs(r-1.74+.21*u),2.)*2.96)+.48*exp(-pow(abs(r+1.41+.12*u),2.)*2.34);
       float side0=wide*exp(-pow(abs(r)*.32,2.));
       float neck=exp(-.57*pow(abs(w+.47),2.));
       float cleft=exp(-pow(abs(abs(u)-.9)*3.61,2.))*neck;
       float sideEdge=(1.-smoothstep(.54,1.17,abs(u)))*exp(-pow(abs(w+.42)/1.12,2.));
       junction+=side0*(.41+.65*flexor);
       pinch+=cleft*(.52+.54*flexor+.2*(1.-flex.w));
       foldF+=fold0*wide*(.48+.77*flexor+.23*flex.z);
       rollF+=pad0*(.09+.48*flexor);
       padF+=pad0;
       tipMark+=sideEdge;
       float edge=length(vec2(u-.17,w-.04)*vec2(.85,1.));
       vec2 ll=q+vec2(.23*sin(1.7*w),.24*cos(1.6*u));
       float direction=length(ll*vec2(.89,1.))+.032*sin(4.*ll.x-2.*ll.y);
       float lines=.5+.5*cos(14.4*toe.z*direction+.82*f+.43*archWarp);
       ridgeF+=pow(lines,3.)*pad0*(1.-smoothstep(.105,.42,footprint));
       float joint1=ballY-47.-8.*sin((f+1.)*.91)-f*1.9;
       float basePad=exp(-pow(abs((ml-toe.x*.878)/max(7.4,toe.z*1.06)),2.)-pow(abs(joint1/14.8),2.));
       flankF=max(flankF,basePad);
     }
     // Transverse creases fan from the inside of the forefoot as the ball
     // flexes. Split the tracing near its ends so the lines do not repeat.
     float m=ballY-62.1+.0021*ml*ml+.64*archWarp+1.42*sin(ml*.102+.49);
     float line0=exp(-m*m*.48)*(.53+.47*smoothstep(10.,30.,abs(ml)));
     float line1=exp(-pow(abs(m-2.04-.013*ml),2.)*1.7)+.53*exp(-pow(abs(m+1.44+.047*ml),2.)*1.34);
     float headBand=exp(-pow(abs(ml/36.3),6.));
     float subtleFold=0.;
     for(int j=0;j<8;j++){
        float stepn=float(j);
        float off=43.-stepn*5.19+1.79*cos(5.35*stepn);
        float groove=along-off-(.29+.047*stepn)*ml-.0054*ml*ml+archWarp;
        groove+=.74*sin(stepn*8.22+ml*.176)+.88*sin(.127*ml+stepn*.647);
        float weight=exp(-pow(abs((ml-5.3+7.4*sin(stepn*1.37))/21.),2.))*smoothstep(-33.,-1.,ml);
        float within=exp(-pow(abs(groove)/.772,2.))+.41*exp(-pow(abs(groove+.886+.023*ml)/.47,2.));
        subtleFold+=weight*within*(.31+.26*sin(stepn*4.91)+.59*press);
     }
     float crease=(.51*line0+.35*line1)*headBand+subtleFold*.908;
     float bandF=.56*crease+.79*foldF;
     float regional=clamp(hiCloud.g*5.22+chroma.y*3.2,-.24,.24);
     float canopy=pow(abs(sin(st1.y*7.1+st1.x*1.68+.5*archWarp)),4.)*(1.-smoothstep(.17,.48,footprint));
     float grain=clamp(dot(hiCloud,vec3(.29,.58,.29)), -.055,.055);
     float micro=ridgeF*.67+canopy*.31*(heelF+ballF)+grain*2.92;
     vec3 fixedInk=vec3(.025,-.059,-.038)*min(1.2,padF+ballF*.75+heelF*.81);
     fixedInk+=chroma*vec3(1.04,1.51,1.64)+vec3(.144,.212,.254)*regional;
     fixedInk+=vec3(.077,.089,.097)*arcSkin-.053*(1.-flankF)*ballF;
     fixedInk+=vec3(.029,-.053,-.031)*rollF;
     fixedInk-=vec3(.138,.227,.197)*junction+vec3(.102,.147,.154)*pinch;
     fixedInk-=vec3(.295,.382,.315)*bandF*midScale;
     sampleFoot.pigment*=exp(underside*clamp(fixedInk,vec3(-.67),vec3(.36)));
     sampleFoot.rough+=underside*(.044-.041*padF+.143*grain-.046*ballF);
     reliefMM+=underside*(-.225*midScale*bandF+.052*micro-.019*junction+.083*regional);
     soleDepth=underside*midScale*bandF;
     heat=underside*min(1.3,.66*ballF+.36*flankF+.91*min(1.,padF)+.91*heelF);
     bedGrad=underside*clamp(.41*junction+.68*pinch+.24*crease,0.,1.1);
     broadSole=underside;
     tissueDetail=clamp(hiCloud.g*3.1+chroma.g*1.31,-.14,.14);
     grainVol=micro;
   }
