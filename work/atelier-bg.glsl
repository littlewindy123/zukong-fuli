 varying vec2 st;
 uniform float time,aspect,drift;
 uniform vec3 tint[5];
 float h(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.114,.197,.311));
  q+=dot(q,q.yzx+45.31);return fract((q.x+q.y)*q.z);
 }
 float valueNoise(vec2 p){
  vec2 u=fract(p); u=u*u*(3.-2.*u);
  vec2 i=floor(p);
  return mix(mix(h(i),h(i+vec2(1.,0.)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);
 }
 float gauze(vec2 p){
  return .50*valueNoise(p)+.28*valueNoise(2.05*p+23.)+.16*valueNoise(4.1*p)+.06*valueNoise(8.*p);
 }
 float glimmer(vec2 p,float t,float scale){
  vec2 q=(p+vec2(.0009*t,.002*t))*scale;
  vec2 cell=floor(q);
  float star=h(cell);
  vec2 point=fract(q)-.25-.5*vec2(h(cell+.471),h(cell+132.));
  float light=sin(star*89.+time*.91)*.5+.5;
  float blur=.023+.21*pow(star,9.);
  float core=dot(point,point)/(blur*blur);
  return smoothstep(.47,.96,star)*(.018+.35*light*light)*(.76*exp(-core)+.28*exp(-core*.17));
 }
 void main(){
  vec2 p=vec2((st.x-.5)*aspect,st.y);
  vec2 air=p+vec2(.11*drift,.0);
  float v=p.y,dist=abs(p.x);
  float cloth=gauze(air*vec2(6.,2.8)+.03);
  float folds=gauze(air*vec2(10.,1.2)+.14*cloth+2.);
  float sidelight=smoothstep(-.07,.31,-air.x-.146+.21*(v-.5)+.21*(cloth-.5));
  vec3 col=mix(tint[0],tint[1],.61*cloth+.19*folds);
  col=mix(col,tint[3],.58*smoothstep(.25,1.06,v-.27*p.x)*max(0.,.82-air.x));
  col=mix(col,tint[2],sidelight*clamp(1.1*folds+.12,0.,1.));
  float lightpath=air.y-air.x*.28;
  float glow=smoothstep(.13,.43,lightpath)-smoothstep(.42,.69,lightpath);
  float streak=1.-smoothstep(.0,.083,abs(lightpath-.16));
  col=mix(col,tint[2],glow*(.09+.38*cloth)+.085*streak);
  col=mix(col,tint[4],.33*pow(max(0.,1.-v),2.));
  col*=.83+.31*folds;
  col+=glimmer(air,time,4.9)*tint[2]*(.68*sidelight+.08);
  col*=1.-min(.49,p.x*p.x*.36+.11*(1.-v));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }
