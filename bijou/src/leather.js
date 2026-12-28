import * as T from 'three'
import {V,M,std,mesh,group,TAU,PI,clamp,abs,cos,sin,min,max,mix,smooth,sqrt,uni,C} from './math.js'

export function finishes(light=false){
 function enamel(main,intensity,rough=.223,grain=.01,clear=.64){
   const mat=new T.MeshPhysicalMaterial({
     color:main,roughness:rough,metalness:.156,clearcoat:clear,
     clearcoatRoughness:.113,envMapIntensity:intensity,
     side:T.DoubleSide,sheen:.39,sheenRoughness:.54,sheenColor:0x816f5e
   })
   mat.customProgramCacheKey=()=>'silk-patent'
   mat.onBeforeCompile=s=>{
     s.uniforms.strength=uni(grain)
     s.vertexShader='varying vec3 hideP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhideP=position;')
     s.fragmentShader=`
       uniform float strength;
       varying vec3 hideP;
       float salt(vec3 a){
         a=fract(a*.1031);
         a+=dot(a,a.yzx+33.33);
         return fract((a.x+a.y)*a.z);
       }
       `+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float dye=(salt(floor(hideP*4.6))-.5)+.53*(salt(floor(hideP*12.1))-.5);
        float fine=1.-smoothstep(.34,1.3,length(fwidth(hideP)));
        diffuseColor.rgb*=1.+strength*(1.3+.9*fine)*dye;
     `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor+=strength*dye*(.45+.44*fine);
     `).replace('#include <opaque_fragment>',`
        float v=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.2);
        outgoingLight+=vec3(.063,.053,.046)*v;
        outgoingLight=min(outgoingLight,vec3(12.));
        #include <opaque_fragment>`)
   }
   return mat
 }
 const trim=std(0xf8cd85,.216,.805,{envMapIntensity:3.69,emissive:0xd9944c,emissiveIntensity:.08,side:T.DoubleSide})
 const gold=std(0xfbd794,.143,.74,{envMapIntensity:3.26,emissive:0xdd9334,emissiveIntensity:.166,side:T.DoubleSide})
 const pearl=std(0xfff6e2,.16,.178,{envMapIntensity:2.88,emissive:0xe3b99e,emissiveIntensity:.26})
 const upper=enamel(light?0xeaceb0:0x151018,2.79,light?.293:.208,light?.142:.057,light?.25:.69)
 const edging=enamel(light?0x9d6d49:0x181018,2.22,.256,.092,.49)
 const lining=enamel(light?0xe6bc9a:0x38232a,1.11,.574,.127,.089)
 const bed=enamel(light?0xf1d5bc:0xb87e64,.659,.72,.194,.07)
 const red=enamel(light?0xb9815e:0x6d0d20,1.243,.295,.063,.44)
 const bottom=std(0x20181a,.75,.19,{side:T.DoubleSide})
 const thread=std(light?0xb3815c:0xb68566,.655,.1,{side:T.DoubleSide})
 return {gold,trim,pearl,upper,edging,lining,bed,red,bottom,thread,light}
}
export const tangent=(a,i)=>a[Math.min(a.length-1,i+1)].clone().sub(a[Math.max(0,i-1)]).normalize()
export function patch(parent,material,N,K,point,{cast=true,flip=false,wrap=false}={}){
   const g=new T.BufferGeometry(),pts=[],idx=[],uv=[]
   for(let j=0;j<=K;j++)for(let i=0;i<=N;i++){
      const v=point(i/N,j/K,i,j)
      pts.push(v.x,v.y,v.z);uv.push(i/N,j/K)
      if(i&&j){
         const n=j*(N+1)+i,a=n-N-2,b=n-N-1,c=n,d=n-1
         if(!flip)idx.push(a,b,d,b,c,d)
         else idx.push(a,d,b,b,d,c)
      }
   }
   g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setIndex(idx);g.computeVertexNormals()
   if(wrap){
      const normal=g.attributes.normal,w=V(),v=V()
      for(let j=0;j<=K;j++){
         const n=j*(N+1),m=n+N
         w.fromBufferAttribute(normal,n).add(v.fromBufferAttribute(normal,m)).normalize()
         normal.setXYZ(n,...w.toArray());normal.setXYZ(m,...w.toArray())
      }
   }
   return mesh(parent,g,material,0,0,0,cast)
}
export function cord(parent,mat,points,r=.54,closed=false,count=0,sides=7,cast=true){
   const c=new T.CatmullRomCurve3(points,closed,'centripetal')
   return mesh(parent,new T.TubeGeometry(c,count||Math.max(14,points.length*2),r,sides,closed),mat,0,0,0,cast)
}
export function bead(parent,m,centre,r,y=r,z=r){
   const a=mesh(parent,new T.SphereGeometry(1,20,13),m,centre.x,centre.y,centre.z)
   a.scale.set(r,y,z)
   return a
}
export function dart(parent,mat,v,n,r=1.44,h=.57){
   const q=mesh(parent,new T.CylinderGeometry(r*.86,r,h,19),mat,v.x,v.y,v.z)
   q.quaternion.setFromUnitVectors(V(0,1,0),n)
   return q
}
export function sample(table,x){
   let i=0
   while(i<table.length-2&&table[i+1][0]<x)i++
   const [a,b]=table[i],[c,d]=table[i+1]
   const t=clamp((x-a)/(c-a)),s=t*t*(3-2*t)
   const slope=j=>{
      const p=table[max(0,j-1)],q=table[min(table.length-1,j+1)]
      return (q[1]-p[1])/(q[0]-p[0])
   }
   return mix(b,d,s)+(c-a)*t*(1-t)*((1-t)*slope(i)-t*slope(i+1))
}
// Infer the bearing curve in shoe coordinates after setting the MTP angle.
// The toe spring is a design choice. The arch and rear seat follow the foot.
export function bearing(last,nodes){
   const arch=last.shape.arch*.33+3.48
   const lift=(x,z)=>Math.exp(-((z*.032)**2))*smooth(-13,30,x)*arch
   const nodesZ=new Float32Array(220).fill(500)
   for(let k=0;k<nodes.length;k+=3){
      const x=nodes[k],y=nodes[k+1],z=nodes[k+2]
      if(y>123||z<-85||z>99)continue
      const i=Math.round(z)+94
      const slope=.54*(1-smooth(57,82,z))
      const level=y-lift(x,z)+(z+94-i)*slope
      nodesZ[i]=min(level,nodesZ[i])
   }
   const heights=[]
   for(let z=-78;z<84;z+=4){
      let sum=0,w=0
      for(let j=-6;j<=6;j++){
         const a=nodesZ[z+94+j]
         if(a>199)continue
         const q=Math.exp(-j*j*.086)
         sum+=q*a;w+=q
      }
      if(w>0)heights.push([z,sum/w-.18])
   }
   const end=heights[0][1]
   heights.unshift([-97,end+4.39],[-89,end+3.53],[-83,end+2.02])
   return (x,z,base)=>{
      const y=mix(sample(heights,z),base,smooth(66,82,z))
      return max(8.09,y)+lift(x,z)
   }
}
export function makeSole(parent,last,colors,support,nodes){
   const {upper,lining,bed,edging,gold,trim,bottom,red,thread}=colors
   const slim=last.shape.width*.01,L=last.shape.lengths
   const wide=z=>1.+slim*(.52+.48*smooth(-50.,42.,z))
   const longest=max(L[0],L[1]-4,L[2]-10,L[3]-23)
   const extra=1+longest*.72
   const from=-94.4,to=140.5+extra
   const medial=[[from,4.2],[-93.,13],[-89,21.6],[-79,31.5],[-60,36.95],[-41,35.5],[-16,29.57],
     [0.,28.2],[18,33.5],[43,43.6],[60,46.5],[83,45.7],[104,43.45],[118,40.8],[to-11,36.6],[to-4,30.3],[to-1,24.18],[to,18.6]]
   const lateral=[[from,4.2],[-93.,-4.72],[-86.,-17.8],[-69.,-27.26],[-49,-30.52],[-22.,-33.43],[2,-37.69],[28,-44.47],
     [46,-46.62],[67,-46.5],[82,-45.21],[97,-41.5-.29*L[4]],[111,-34.05-.54*L[3]],
     [to-16,-22.75-.44*L[2]],[to-8,-10.13-.25*L[1]],[to-3,1.62],[to-1,9.31],[to,18.6]]
   const bottomProfile=[[from,79.1],[-81,78.5],[-69,76.5],[-56,73.87],[-45,69.11],[-31,61.05],
     [-12,51.32],[8.,39.76],[24,30.03],[40,20.16],[55,12.81],[65,9.36],[74,8.11],[86,8.24],[106,8.88],[123,9.41],[135,11.53],[to+4,14.21]]
   const fitted=bearing(last,nodes)
   const seat=(x,z)=>fitted(x,z,sample(bottomProfile,z))
   function pair(z){
      const mult=wide(z)
      let x=sample(medial,z),a=sample(lateral,z)
      if(z>130&&x-a<0.)x=a
      return [(a-4)*mult+4,(x-4)*mult+4]
   }
   const count=132
   function top(t,k,amt=0,drift=0){
      const z0=mix(from,to,.5-.5*cos(PI*t)),x=mix(...pair(z0),k)
      const v=V(x,0,z0)
      if(drift!==0){
         const near=mix(from,to,.5-.5*cos(PI*clamp(t-.001)))
         const far=mix(from,to,.5-.5*cos(PI*clamp(t+.001)))
         const dx=mix(...pair(far),k)-mix(...pair(near),k)
         const normal=V(far-near,0,-dx).normalize()
         v.addScaledVector(normal,drift*(k*2-1))
      }
      v.y=max(.052,seat(v.x,v.z)+amt)
      return v
   }
   // Continuous rolled edge and leather layers. The toe spring turns up above
   // the flat contact zone. The rear of the shank flares into the heel stem.
   const rock=(t,k,gain)=>{
     const v=top(t,k),a=smooth(26,64,v.z)
     return max(.072,v.y-(1.-gain)*(7.8+.31*a))
   }
   const rim=[]
   for(let i=0;i<count;i++)rim.push(top(i/count,0))
   for(let i=count;i>0;i--)rim.push(top(i/count,1))
   const tangent2=rim.map((p,i)=>{
      const v=rim[(i+1)%rim.length].clone().sub(rim[(i+rim.length-1)%rim.length])
      return V(-v.z,0,v.x).normalize()
   })
   function point(i,k,h){
      const a=i%rim.length
      const p=rim[a].clone().addScaledVector(tangent2[a],k)
      p.y=max(.042,seat(p.x,p.z)+h)
      return p
   }
   const layers=[
     [bed,-.68,.058,-.12,.009],
     [lining,-.12,.009,.51,-.46],[lining,.51,-.46,.63,-1.8],
     [trim,.63,-1.8,.58,-2.31],[upper,.58,-2.31,.45,-5.79],
     [edging,.45,-5.79,.37,-6.12],[red,.37,-6.12,.28,-7.21],
     [bottom,.28,-7.21,-.01,-8.09]]
   for(const [m,k1,h1,k2,h2] of layers)patch(parent,m,rim.length,1,(_,v,i)=>point(i,mix(k1,k2,v),mix(h1,h2,v)),{wrap:true,flip:true})
   patch(parent,bed,24,count,(s,t)=>{
      const p=top(t,s,.056)
      p.y+=.26*(1.-(2*s-1)**4)
      return p
   })
   patch(parent,red,22,count,(s,t)=>{
     const p=top(t,s,-8.09)
     if(p.y<3||p.z<0&&t*count%3===0)support.push(p.clone())
     return p
   },{flip:true})
   // Slightly recessed cushion, double welt and individual running stitches.
   function contour(rad,h=0){
      return rim.map((_,id)=>point(id,rad,h))
   }
   cord(parent,lining,contour(-.78,.079),.29,true,rim.length,5,false)
   const stitch=new T.CatmullRomCurve3(contour(-2.27,.271),true)
   const n=224,stitchBatch=new T.InstancedMesh(new T.SphereGeometry(1,7,5),thread,n)
   const mat=M(),q=new T.Quaternion(),tangent=V(1,0,0),size=V(1.01,.126,.151)
   for(let j=0;j<n;j++){
      const v=stitch.getPointAt(j/n),t=stitch.getTangentAt(j/n)
      q.setFromUnitVectors(tangent,t)
      stitchBatch.setMatrixAt(j,mat.compose(v,q,size))
   }
   stitchBatch.frustumCulled=false;parent.add(stitchBatch)
   for(let k=0;k<rim.length;k++)support.push(point(k,0,-8.09))
   // Sweep the curved shank into a steel-reinforced patent heel.
   const specs=[[.054,4.33,4.67,-69.1],[1.,4.51,4.79,-69.1],[4.06,4.57,4.9,-69.1],[5.67,4.62,5.,-69.0],
      [8.7,4.51,4.93,-68.85],[23,4.73,5.4,-68.1],[37,5.36,7.19,-67.3],[46,6.68,9.63,-66.1],
      [53,9.16,13.58,-64.78],[58,12.8,18.64,-63.95],[62.83,19.4,23.83,-63.66],[69.55,24.4,25.97,-62.62],[74.,27.6,27.07,-62.31]]
   const curve=i=>specs.map(a=>[a[0],a[i]])
   const rx=curve(1),rz=curve(2),z0=curve(3)
   function shaft(u,h){
      const a=u*TAU
      const X=4.15+sample(rx,h)*cos(a)*wide(-65)
      const Z=sample(z0,h)+sample(rz,h)*sin(a)
      const target=seat(X,Z)-5.4
      const stretch=h+(target-74)*smooth(34,74,h)
      const y=mix(h,min(stretch,target),smooth(31,43,h))
      return V(X,y,Z)
   }
   for(const [m,a,b,n] of [[bottom,.054,4.06,4],[gold,4.06,5.67,2],[upper,5.67,74,49]]){
       patch(parent,m,48,n,(s,t)=>shaft(s,mix(a,b,t)),{wrap:true,flip:true})
   }
   const tip=mesh(parent,new T.CircleGeometry(1,48),bottom,4.15,.056,-69.1)
   tip.rotation.x=PI*.5;tip.scale.set(4.33,4.67,1)
   for(let i=0;i<32;i++)support.push(shaft(i/32,.054))
   return {seat,pair,wide}
}
