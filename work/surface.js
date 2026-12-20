// Smoothly varying two-strip specular reflection for the plate uses the
// camera basis. Its nail art stays on the fitted plate in local coordinates.
const bareNail={value:0},gelTint={value:0}
function polishSet(){
 const art=current
 gelTint.value=art
 const holders=new Set()
 for(const root of display.children){
  for(const o of root.children[1].children){
   const g=o.geometry
   const p=g.attributes.position,c=g.attributes.color
   const used=g.index.array,count=g.groups[0].count
   let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity
   const uv=g.attributes.uv
   for(let k=0;k<count;k++){
    const i=used[k]
    u0=Math.min(u0,uv.getX(i));u1=Math.max(u1,uv.getX(i));v0=Math.min(v0,uv.getY(i));v1=Math.max(v1,uv.getY(i))
   }
   let sign=0
   for(let k=0;k<count;k++){
    const i=used[k],q=(uv.getY(i)-v0)/(v1-v0)-.5
    sign+=(p.getZ(i))*q
   }
   if(!g.attributes.nailCoord){
    let i0=0,i1=0,lo=1e6,hi=-1e6
    for(let k=0;k<count;k++){
     const i=used[k]
     if(p.getZ(i)<lo){lo=p.getZ(i);i0=i}
     if(p.getZ(i)>hi){hi=p.getZ(i);i1=i}
    }
    const flip=uv.getY(i1)<uv.getY(i0)
    const xy=new Float32Array(2*p.count)
    for(let k=0;k<p.count;k++){
     xy[2*k]=(uv.getX(k)-u0)/Math.max(1.e-5,u1-u0)
     const v=(uv.getY(k)-v0)/Math.max(1.e-5,v1-v0)
     xy[2*k+1]=flip?1-v:v
    }
    g.setAttribute('nailCoord',new T.BufferAttribute(xy,2))
   }
   const enamel=o.material[0]
   if(holders.has(enamel))continue
   holders.add(enamel)
   enamel.roughness=.322;enamel.clearcoat=.42;enamel.clearcoatRoughness=.26
   enamel.envMapIntensity=.35
   if(enamel.userData.paintStudio)continue
   enamel.userData.paintStudio=true
   const prior=enamel.onBeforeCompile
   enamel.customProgramCacheKey=()=> 'dy-studio-enamel-6'
   enamel.onBeforeCompile=(s,r)=>{
    prior.call(enamel,s,r)
    s.uniforms.digit={value:names.findIndex(v=>o.userData.toeJoint.startsWith(v+'_'))}
    s.uniforms.nature=bareNail;s.uniforms.artwork=gelTint;s.uniforms.underTones={value:uniforms.plantarResponse}
    s.vertexShader='attribute vec2 nailCoord; varying vec2 vNail;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvNail=nailCoord;')
    s.fragmentShader=`
     varying vec2 vNail;uniform float nature,artwork,digit;uniform vec4 underTones;
     float speck(vec2 z){vec3 v=fract(vec3(z.xyx)*vec3(.197,.313,.097));v+=dot(v,v.yzx+41.21);return fract((v.x+v.y)*v.z);}
    `+s.fragmentShader.replace('exp(-vNailContact)','exp(-.46*vNailContact)').replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 qN=vNail-.5;
     float across=qN.x*qN.x;
     float tipN=vNail.y+.46*across;
     float lineN=smoothstep(.557,.598,tipN-.055*step(.5,digit));
     float ovalN=1.-smoothstep(.34,.62,length(qN));
     float nearBed=smoothstep(.0,.14,vNail.y);
     float cuticle=exp(-pow(abs(vNail.y-.055)*9.,2.))*(1.-smoothstep(.04,.38,abs(qN.x)));
     vec3 natural=mix(vec3(.735,.385,.341),vec3(.87,.512,.468),ovalN);
     natural=mix(natural,vec3(.965,.758,.701),.40*cuticle+.58*smoothstep(.87,.95,tipN));
     vec3 hue=natural;
     float gem=0.,mica=0.;
     if(artwork<.5){
      vec3 glaze=mix(vec3(.957,.69,.627),vec3(.997,.803,.744),.45*ovalN);
      float wave=smoothstep(.68,1.,vNail.y)+.29*sin(6.*qN.x);
      vec3 midnight=mix(vec3(.011,.014,.044),vec3(.028,.104,.253),clamp(wave,0.,1.));
      hue=mix(glaze,midnight,lineN);
     }else if(artwork<1.5){
      vec2 rel=vec2(qN.x*.94,(qN.y-.057)*.82);
      float blush=exp(-5.72*dot(rel,rel))*.87+.28*smoothstep(.11,.87,vNail.y);
      hue=mix(vec3(.833,.528,.497),vec3(.805,.081,.203),blush);
      hue+=vec3(.058,.022,.021)*smoothstep(.83,.98,tipN);
     }else if(artwork<2.5){
      hue=mix(vec3(.161,.09,.125),vec3(.377,.272,.345),ovalN);
      gem=1.;
     }else if(artwork<3.5){
      float pearl=(digit>.5&&mod(digit,2.)>.5)?1.:0.;
      vec3 rose=mix(vec3(.686,.143,.205),vec3(.875,.391,.42),.59*ovalN+.17*vNail.y);
      hue=mix(rose,vec3(.574,.503,.472),pearl*.83);
      mica=pearl;
     }else{
      vec2 center=vec2(qN.x+.03,qN.y-.02);
      float blue=.21+.79*exp(-6.9*dot(center,center));
      hue=mix(vec3(.004,.071,.146),vec3(.009,.334,.63),blue);
     }
     if(artwork>4.5){
       float rim=smoothstep(.77,.86,tipN);
       hue=mix(vec3(.007,.008,.012),vec3(.035,.026,.036),.35*ovalN+.37*vNail.y+.2*rim);
     }
     if(artwork>5.5){
      float wineLight=.69*ovalN+.28*vNail.y;
      hue=mix(vec3(.039,.0018,.0066),vec3(.188,.0033,.018),wineLight);
     }
     diffuseColor.rgb=mix(hue,natural,nature)*(.929+.071*ovalN);
    `).replace('#include <opaque_fragment>',`
      vec3 R=reflect(-normalize(vViewPosition),normal);
      float glitter=pow(speck(floor(vNail*78.)),19.)*(1.-smoothstep(.013,.095,length(fwidth(vNail))));
      float specEdge=exp(-pow(abs(R.x+R.y*.276-.259)*14.,2.))*smoothstep(-.05,.36,R.y);
      float sheen=exp(-pow(abs(R.y-.22)*9.,2.))*smoothstep(.15,.94,abs(R.x));
      float variationN=sin(digit*4.19);
      float slope=.089*R.y-.051*R.x+.084*qN.y+step(.5,digit)*(.069*variationN+qN.y*.228*cos(digit*2.77));
      float axis=abs(qN.x+slope);
      float iris=exp(-pow(axis*(4.75+step(.5,digit)*(1.17+1.75*variationN)),2.));
      iris*=.36+.64*exp(-pow(abs(qN.y-.039)*2.62,2.));
      iris*=.82+.18*ovalN;
      float gleam=exp(-pow(abs(R.x+.43*R.y-.31)*2.7,2.));
      float glitz=glitter*(.011+step(1.5,artwork)*.317)*(.23+gleam);
      float cat=gem*(1.-nature);
      vec3 silverBand=mix(vec3(.068,.034,.052),vec3(.25,.217,.289),exp(-pow(axis*2.81,2.)));
      float mercury=1.-smoothstep(2.8,4.6,digit)*.757;
      silverBand+=vec3(.733,.839,1.041)*iris*mercury;
      silverBand+=vec3(.285,.301,.347)*exp(-pow(length(qN-vec2(.071,.16)-.052*R.xy)*6.37,2.))*mercury;
      outgoingLight=mix(outgoingLight,silverBand,.845*cat);
      float pin=exp(-pow(length((qN-vec2(.126,.198)+.081*R.xy)*vec2(16.,8.1)),2.))*(1.-smoothstep(4.5,5.5,artwork));
      outgoingLight+=vec3(.47,.488,.54)*pin*(1.-nature)*(.68+.19*variationN);
      if(artwork>3.5&&artwork<4.5){
       float oceanGlow=exp(-pow(abs(qN.x+.11*R.y)*3.0,2.))*exp(-pow(abs(qN.y+.07)*3.,2.));
       outgoingLight=mix(outgoingLight,outgoingLight*vec3(.68,1.02,1.07)+vec3(.008,.122,.204)*oceanGlow,1.-nature);
      }
      if(artwork>4.5){
       float oblique=abs(R.x-.56*R.y+.316);
       float glint=exp(-pow(oblique*20.,2.))*(1.-smoothstep(.244,.65,length(qN)));
       float windowN=exp(-pow(abs(R.y+.14*R.x-.69)*7.1,2.));
       vec3 piano=vec3(.011,.012,.018)*(.63+.37*ovalN)+outgoingLight*.34+vec3(.233,.239,.267)*windowN+vec3(.58,.56,.52)*glint;
       if(artwork>5.5){
          /*LAQUER_HIGHLIGHTS*/
       }
       outgoingLight=mix(outgoingLight,piano,1.-nature);
       glitz*=.033;
       if(artwork>5.5){specEdge*=.02;sheen*=.35;}
     }
     float strength=mix(.88,.32,step(.5,artwork)*(1.-step(1.5,artwork)));
      outgoingLight+=(1.-.76*nature)*(vec3(1.,.969,.936)*(.12*specEdge+.077*sheen+glitz)*strength+mica*vec3(.35,.407,.489)*iris);
      if(nature>.5&&underTones.x>1.5){
        float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        float freeEdge=smoothstep(.84,.965,tipN-.07*across);
        vec3 edgeColor=mix(vec3(.82,.416,.375),vec3(.91,.692,.622),freeEdge);
        float sky=clamp(.39*normal.y+.49*normal.z+.32,0.,1.);
        float refl=pow(max(0.,dot(R,normalize(vec3(-.23,.612,.71)))),71.);
        vec3 nailBody=mix(outgoingLight,edgeColor*(.654+.252*sky),.33+.28*pow(1.-facing,2.));
        outgoingLight=nailBody+(.112+.138*facing)*refl*vec3(1.,.949,.919);
        if(underTones.x>2.5){
          // Clear, short natural finish. Preserve the free edge while the
          // light banks move across the crown with the direction of view.
          float aa=clamp(length(fwidth(vNail)),.003,.35);
          float outer=pow(max(0.,1.-ovalN),1.38);
          float streak=.02*sin(59.*qN.x+.36*cos(7.3*qN.y))*(1.-smoothstep(.019,.094,aa));
          float fill=clamp(.37+.64*facing+.09*R.y,.0,1.);
          vec3 skinBed=vec3(.713,.335,.284)+vec3(.068,.072,.065)*ovalN;
          float nearRoot=1.-smoothstep(.04,.25,vNail.y+.97*across);
          skinBed=mix(skinBed,vec3(.839,.527,.501),nearRoot*.79);
          skinBed=mix(skinBed,vec3(.865,.639,.528),freeEdge*.58);
          vec3 coat=skinBed*(.54+.34*fill+streak-.168*outer);
          vec2 ab=R.xy-.123*qN+.04*vec2(qN.y,qN.x);
          float phase=ab.x+.33*ab.y;
          float lamp=exp(-pow(abs(phase+.23)*12.22,2.)-pow(abs(ab.y-.29)*2.08,2.));
          float line=exp(-pow(abs(phase-.46)*17.,2.)-pow(abs(ab.y-.66)*4.,2.));
          float peak=pow(max(0.,dot(R,normalize(vec3(.31,.524,.555)))),113.);
          float glaze=(.31*lamp+.11*line+.48*peak)*.063/(.045+aa);
          outgoingLight=mix(outgoingLight,coat,.465)+glaze*vec3(1.,.971,.901);
        }

      }
      #include <opaque_fragment>`)
    reflectTint(s)
   }
   enamel.needsUpdate=true
  }
 }
}
