  if(plantarResponse.z>1.5&&plantarResponse.z<2.5&&plantarResponse.w>.5){
    // The taut layer is evaluated in the rest coordinates of the skin.
    // The open welts, ruffles and chain are separate rigged surfaces.
    vec3 p=vFitted;
    float instepZ=62.5+.284*p.x-.0041*p.x*p.x+.72*sin(.112*p.x+.16*p.y);
    float welt=instepZ-p.z;
    float cover=smoothstep(-.45,.37,welt);
    float A=atan(p.z+68.,p.x-7.);
    float shaft=smoothstep(64.,126.,p.y);
    float ds=length(fwidth(p));
    float longV=mix(14.-p.z+.76*p.y,p.y+36.,shaft);
    float wideV=mix(p.x*(1.+.0031*p.z),33.*A,shaft);
    float flank=abs(normalize(vNormal).x);
    float grain=.42*sin(1.76*wideV+.71*sin(longV*.23))+.52*sin(2.68*longV+.23*cos(.17*wideV));
    float weaveAA=length(fwidth(vec2(longV,wideV)));
    float fine=1.-smoothstep(.09,.69,max(ds,weaveAA));
    float cross1=cos(6.04*longV+5.14*wideV+.51*grain);
    float cross2=cos(5.04*longV-4.96*wideV-.34*grain);
    float net=.5*(cross1+cross2)*fine;
    float tie=exp(-pow(abs((welt-3.1)/3.6),4.));
    float hem=exp(-pow(abs((welt-6.9)/.82),2.))+exp(-pow(abs((welt-.54)/.69),2.));
    float density=.172+.018*grain*(1.-smoothstep(.2,1.2,weaveAA))+.014*sin(.28*longV+.07*wideV);
    density*=1.-.69*glancing-.77*tie-.64*hem;
    density=max(.009,density)*mix(1.,.44,shaft);
    vec3 litThreads=vec3(.012,.011,.012)*(.52+grazing*.6+crestAmount*.53);
    vec3 silk=(outgoingLight*vec3(.89,.93,.986)*density+litThreads)*(1.+.41*net);
    float highBand=smoothstep(304.,363.,p.y);
    float knit=pow(.5+.5*sin(2.94*wideV),3.)*(1.-smoothstep(.18,2.,ds));
    silk*=1.+highBand*.45*knit;
    float contact=exp(-pow(abs((p.x+3.5+.11*(p.z-62.))/1.7),2.))*smoothstep(13.,27.,p.y)*exp(-pow(abs((welt+5.)/14.),2.));
    float indent=exp(-pow(abs((welt+1.26)*.61),2.));
    outgoingLight=mix(outgoingLight*exp(-vec3(.187,.256,.247)*indent),silk,cover);
    outgoingLight*=1.-.43*contact;
  }
