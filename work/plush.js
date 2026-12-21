// A pair of fabric ornaments. Everything, including the weave and the pile,
// is in the local shoe frame so the full object survives a free orbit.
function slipperTrim({first,near,root,ribbon,leather,seam,mesh,sx}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
 const bands=[ribbon(10.6,leather),ribbon(10.6,leather)]
 const post=ribbon(3.5,seam,14)
 const teddy=new T.Group()
 root.add(teddy)
 const round=new T.SphereGeometry(1,36,26)
 const ball=(parent,material,x,y,z,a,b,c)=>{
   const m=mesh(parent,round,material)
   m.position.set(x,y,z);m.scale.set(a,b,c)
   return m
 }
 const mat=(rgb,r=.92)=>wedgeMat(rgb,r)
 const pile=mat(0xc4b3b1),velvet=mat(0xfff4e9),pad=mat(0xe5c8c3)
 const glass=mat(0x171922,.146),glint=mat(0xf9fcff,.2),thread=mat(0x493533)
 glass.metalness=.22
 pile.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 hairUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhairUV=position;')
   s.fragmentShader='varying vec3 hairUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec3 tex=hairUV*vec3(39.,34.,42.);
     float streak=sin(tex.z*.83+1.42*sin(tex.x*.91+tex.z*.42));
     vec3 cell=floor(tex*2.4);
     float nap=fract(sin(dot(cell,vec3(95.9,15.3,72.22)))*39657.54);
     diffuseColor.rgb*=.826+nap*.198+.048*streak+.064*hairUV.y;
   `)
 }
 const threads=[],colours=[],shade=new T.Color()
 let state=first?8167:30841
 const random=()=>{state=(16807*state)%2147483647;return state/2147483647}
 function fleece(m,x,y,z,a,b,c,count,len,sweep){
   ball(teddy,m,x,y,z,a,b,c)
   const d=V(),point=V(),tangent=V()
   for(let j=0;j<count;j++){
     const t=random()*Math.PI*2,u=random()*2-1,k=Math.sqrt(1-u*u)
     d.set(k*Math.cos(t),u,k*Math.sin(t))
     point.set(x+a*d.x,y+b*d.y,z+c*d.z)
     const mass=len*(.32+1.04*random())
     tangent.set(d.x+.5*Math.sin(point.x*.56+point.z*.48)+random()*.6-.3,d.y*.66+.21*random(),d.z*.42+sweep+.21*Math.sin(point.x*.64)+.37*random()).normalize()
     threads.push(point.x,point.y,point.z)
     point.addScaledVector(tangent,mass)
     threads.push(point.x,point.y,point.z)
     shade.copy(m.color).multiplyScalar((.81+.55*random())*(.86+.16*d.y))
     colours.push(...shade.toArray(),...shade.multiplyScalar(1.23).toArray())
   }
 }
 fleece(pile,0,0,0,28.4,20.6,22.1,15200,3.24,.76)
 const edge=(pts,thickness,m)=>{
   const curve=new T.CatmullRomCurve3(pts.map(p=>V(...p)))
   return mesh(teddy,new T.TubeGeometry(curve,12,thickness,7,false),m)
 }
 for(const side of [-1,1]){
   fleece(pile,side*23,-.6,-12.6,8.6,7.1,8.4,1250,3.1,.52)
   ball(teddy,pad,side*23.9,5.46,-13.3,5.2,2.05,5.1)
   fleece(velvet,side*9.8,16.64,-.86,10.2,5.36,11.25,1750,.76,.77)
   ball(teddy,glass,side*10,21.61,-1.36,3.14,2.48,3.07)
   ball(teddy,glint,side*10-.66,23.94,-2.27,.58,.32,.56)
   for(let n=0;n<3;n++){
     const q=10+n*.74
     edge([[side*q,21.62,-3],[side*(q+1.1),21.8,-4.1],[side*(q+2.3),21.44,-5.4+n*.57],[side*(q+2.6),21.43,-6.25+n*.8]],.18,thread)
   }
 }
 fleece(velvet,0,19.74,6.1,14.5,8.7,10.4,2400,.72,.61)
 ball(teddy,glass,0,28.1,3.2,3.83,2.55,2.94)
 ball(teddy,glint,-1.07,30.56,2.32,.52,.21,.39)
 edge([[-7.9,26.1,9.55],[-5,26.5,11.24],[0,26.77,12.06],[5,26.5,11.24],[7.9,26.1,9.55]],.35,thread)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(threads,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
 teddy.add(new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.62,depthWrite:false})))
 const bow=new T.Group()
 teddy.add(bow)
 bow.position.set(first?.8:-3.64,first?9.24:10.1,first?-27.2:-23.96)
 bow.scale.set(1.26,1,1.17)
 bow.rotation.set(first?-.21:.01,first?-.437:.014,0)
 const gingham=mat(0xffffff)
 const tint=first?new T.Color(0x80b9f4):new T.Color(0xdf586f)
 gingham.onBeforeCompile=s=>{
   s.uniforms.checkTone={value:tint}
   s.vertexShader='varying vec3 checkAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncheckAt=position;')
   s.fragmentShader='varying vec3 checkAt;uniform vec3 checkTone;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 weave=checkAt.xz+checkAt.y*vec2(.17,-.44);
      vec2 cell=sin(weave*vec2(.697,.72)+vec2(.18,.11)*sin(weave.yx*.36));
      vec2 band=smoothstep(vec2(-.078),vec2(.078),cell);
      float dye=.21+.38*band.x+.32*band.y;
      diffuseColor.rgb=mix(vec3(.88,.892,.94),checkTone,dye)*(.96+.035*sin(weave.x*8.));
   `)
 }
 for(const side of [-1,1]){
   const shape=new T.SphereGeometry(1,40,32)
   const pos=shape.attributes.position
   for(let j=0;j<pos.count;j++){
     const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j)
     const fold=.82*Math.cos(z*5.6)*(1-x)*.5
     pos.setXYZ(j,side*(8.63+9.52*x),6.36*y+2.4*x+fold,z*(8.9+3.76*x)-1.92*x)
   }
   shape.computeVertexNormals()
   mesh(bow,shape,gingham)
 }
 const knot=new T.SphereGeometry(1,26,22)
 knot.scale(4.6,6.84,5.22);knot.translate(0,.65,.48)
 mesh(bow,knot,gingham)
 return function fit(top,high,row,mm){
   function upper(x,z){
     const u=(x+64)/4-.5,t=(z+48)/4-.5
     let mx=5
     for(let j=Math.max(0,Math.floor(t)-3);j<=Math.min(71,Math.ceil(t)+3);j++)
      for(let k=Math.max(0,Math.floor(u)-3);k<=Math.min(sx-1,Math.ceil(u)+3);k++){
       mx=Math.max(mx,high[j*sx+k]-.84*((k-u)**2+(j-t)**2))
      }
     return mx
   }
   const sx0=-near*11.2
   const join=V(sx0,upper(sx0,144)+1.65,144)
   post([V(sx0,-1.3,170),V(sx0,8.9,169),V(sx0,join.y*.84,158),join],true)
   for(let k=0;k<2;k++){
     const s=k?1:-1,outer=s*near>0
     const off=outer?1.54:-1.16
     const anchors=[join]
     for(let m=1;m<=6;m++){
       const t=m/6
       const x=join.x+(s*(48.31+off)-join.x)*Math.sin(t*1.53)
       const z=144-39*t
       const y=t<.79?Math.max(upper(x,z)+2.5,join.y+7*Math.sin(t*3.1)):t<.96?40:26
       anchors.push(V(x,y,z))
     }
     anchors.push(V(s*(48.1+off),14.2,101),V(s*(46.75+off),2,96),V(s*(44+off),-1.35,94))
     bands[k](anchors,false,k*7)
   }
   const ty=upper(0,142)
   teddy.position.set(first?-.37:4.57,ty+12.45,first?157.45:167)
   teddy.rotation.set(first?.927:.906,first?.315:.194,first?-.56:.202,'YXZ')
   teddy.scale.setScalar(first?1.10:1.12)
   beachBends.value[first?28:29].set(...teddy.position.clone().applyMatrix4(root.matrixWorld).toArray(),29)
 }
}
