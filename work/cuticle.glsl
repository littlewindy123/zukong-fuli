   // In the crown frame, estimate the groove occlusion at the edge,
   // the raised nail fold just outside, and the thinner distal skin.
   float surfacePixel=length(fwidth(vFitted))*.68;
   float foldAA=1.-smoothstep(.47,1.72,surfacePixel);
   if(vFitted.z>46.&&vFitted.y>3.2){
    float shadeRim=0.,lipRim=0.,shellRim=0.,blushRim=0.;
    for(int j=0;j<5;j++){
      vec4 bed=rimFrame[3*j],uN=rimFrame[3*j+1];
      vec3 d=vFitted-bed.xyz;
      if(dot(d,d)>uN.w*uN.w||bed.w==0.)continue;
      vec3 along=rimFrame[3*j+2].xyz;
      vec2 q=vec2(dot(d,uN.xyz),dot(d,along));
      float h=dot(d,cross(uN.xyz,along));
      float a=fract(atan(q.y,q.x)*.159154943)*128.;
      int ix=int(floor(a));
      vec3 bank=mix(texelFetch(rimField,ivec2(ix%128,j),0).xyz,texelFetch(rimField,ivec2((ix+1)%128,j),0).xyz,fract(a));
      float signedD=(length(q)-bank.x)*bank.z/bed.w;
      float depth=h-bank.y;
      float zone=smoothstep(-5.,-1.6,depth)*(1.-smoothstep(1.,2.4,depth));
      float trim=smoothstep(.26,.83,q.y/max(.1,length(q)));
      float arc=1.-.92*trim;
      float r=signedD+.09*variation.r;
      float fissure=exp(-pow(abs((r+.065)*2.41),2.))*zone;
      float life=exp(-pow(abs((r-.59)*1.92),2.))*zone*arc;
      float wall=exp(-pow(abs((r-.37)*.68),2.))*zone;
      float narrow=exp(-pow(abs((r-.46)*4.1),2.))*arc*zone;
      shadeRim+=fissure*(.61+.46*arc);
      shellRim+=narrow;lipRim+=life;
      blushRim+=wall;
    }
    vec3 darkLine=vec3(.30,.475,.405)*shadeRim*foldAA;
    vec3 blood=vec3(.017,-.129,-.088)*blushRim;
    vec3 pale=vec3(.043,.105,.093)*lipRim+vec3(.077,.098,.081)*shellRim;
    sampleFoot.pigment*=exp(blood+pale*foldAA-darkLine);
    sampleFoot.rough+=.072*blushRim+.038*shellRim;
    reliefMM+=foldAA*(.176*lipRim-.105*shadeRim+.036*shellRim);
   }
