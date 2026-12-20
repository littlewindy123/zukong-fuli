  if(plantarResponse.x>1.5){
    vec3 fromEye=normalize(vViewPosition);
    vec3 stripA=normalize(vec3(-.36,.695,.684));
    vec3 stripB=normalize(vec3(.52,.535,.191));
    float angleB=clamp(dot(normal,stripA)*.58+.44,0.,1.);
    float cosineV=max(0.,dot(normal,fromEye));
    float hemisphere=smoothstep(.0,1.,angleB);
    float web=1.-.34*bedGrad;
    float sideLamp=max(0.,dot(stripB,normal));
    float fres=pow(1.-cosineV,3.1);
    vec3 skinKey=mix(vec3(.642,.514,.492),vec3(1.17,1.146,1.1),hemisphere);
    float sideLimit=smoothstep(-.5,.95,normal.y);
    float towardY=smoothstep(0.,.99,sideLamp);
    float soft0=pow(max(0.,dot(normal,normalize(stripA+fromEye))),49.);
    float hard0=pow(max(0.,dot(normal,normalize(stripB+fromEye))),88.);
    float motes=clamp(1.+1.52*tissueDetail+.11*grainVol,.58,1.39);
    vec3 specFilm=motes*vec3(1.,.933,.866)*(.041*soft0+.051*hard0);
    vec3 subsurface=vec3(.081,.023,.013)*fres*(.31+.69*sideLimit)*(.33+.67*heat);
    vec3 amber=vec3(.007,.003,.003)*towardY;
    vec3 dim=vec3(.08,.136,.13)*soleDepth+vec3(.086,.138,.119)*bedGrad;
    vec3 transfer=vec3(.028,-.02,-.012)*heat;
    vec3 pigment=exp(transfer-dim)*mix(vec3(.81,.8,.774),skinKey,.42+.58*broadSole);
    pigment*=vec3(.99,1.,.999)*clamp(1.+.51*tissueDetail, .91,1.08);
    outgoingLight=outgoingLight*pigment+subsurface+amber+specFilm*(.39+.68*broadSole)*web;
    if(plantarResponse.z>2.5&&vPaneDistance<8.){
      float clear=1.-smoothstep(.22,2.46,vPaneDistance);
      float outer=exp(-pow(abs(vPaneDistance-2.35)*.71,2.));
      float stripe=pow(.5+.5*sin(13.1*vFitted.x-6.7*vFitted.z+.28*vFitted.y),3.)*(1.-smoothstep(.19,.47,length(fwidth(vFitted))));
      vec3 blanch=vec3(.135,.155,.109)-vec3(.042,.096,.073)*stripe;
      outgoingLight*=exp(paneDensity.x*(blanch*clear+vec3(.021,-.047,-.028)*outer));
    }
    if(plantarResponse.z<2.5&&plantarResponse.w>.5){
      // Faint, gauzy warm white on the out-of-focus ankle. Derivatives
      // filter the yarn at distance, leaving broad knit folds.
      vec3 fit=vFitted;
      float j=atan(fit.z+63.,fit.x-9.);
      float edge=145.+3.23*cos(j*2.9)+1.71*sin(j*5.9);
      float band=1.-smoothstep(edge-1.3,edge+.32,fit.y);
      float cuff=smoothstep(edge-26.,edge-22.,fit.y);
      float y0=fit.y+1.4*sin(2.*j+fit.y*.09);
      float sock=smoothstep(45.,85.,fit.y)*sin(.671*y0+.77*sin(3.*j-.11*fit.y));
      float rib=cos(45.*j)*(.5+.5*cuff)*(1.-smoothstep(.7,3.,length(fwidth(fit))));
      float cotton=clamp(dot(outgoingLight,vec3(.28,.52,.2)),.19,.82);
      vec3 voile=vec3(1.17,1.11,1.027)*(.21+cotton*.858+.052*sock+.051*rib);
      outgoingLight=mix(outgoingLight,voile,(.657+.19*cuff)*band);
    }
  }
