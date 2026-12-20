 // Toe-free mesh. Cut the canvas on the actual foot sections, including
 // the asymmetric apices of the ankle. A chain follows two skinned splines.
 let loungeGroups=null
 function laceStocking(side,k){
   const geo=side.root.children[0].geometry
   const {position:p,skinIndex:ix,skinWeight:wt}=geo.attributes
   const cut=sleeveContour(p.array,geo.index.array,state.length,452)
   if(!cut)throw Error('Missing ankle section')
   const {rings,h,P,end}=cut
   const dirs=56,elbow=92*Math.PI*.5
   const cv=Array.from({length:dirs},(_,i)=>cos(tau*i/dirs))
   const sv=Array.from({length:dirs},(_,i)=>sin(tau*i/dirs))
   const coeffs=new Float32Array(dirs)
   function edge(u,t,margin=0){
     t=clamp(t,rings[0]+.1,end-.02)
     let lo=0,hi=rings.length-1
     while(hi-lo>1){let m=(hi+lo)>>1;if(rings[m]>t)hi=m;else lo=m}
     const s=(t-rings[lo])/(rings[hi]-rings[lo])
     for(let i=0;i<dirs;i++)coeffs[i]=h[i+lo*dirs]*(1-s)+h[i+hi*dirs]*s
     const ax=cos(u*tau),ay=sin(u*tau)
     const x0=.5*(coeffs[0]-coeffs[28]),y0=.5*(coeffs[14]-coeffs[42])
     let radius=500.
     for(let i=0;i<dirs;i++){
       const d=ax*cv[i]+ay*sv[i]
       if(d>.001)radius=Math.min(radius,(coeffs[i]+margin-x0*cv[i]-y0*sv[i])/d)
     }
     const x=x0+ax*radius,v=y0+ay*radius
     if(t<0)return V(x,v,P-t)
     if(t<elbow)return V(x,111-(111-v)*cos(t/92),P-(111-v)*sin(t/92))
     return V(x,111+t-elbow,P-111+v)
   }
   const edgeMat=pick(0x241f23,.015,.81,.57),frill=pick(0x252226,.014,.82,.67),seam=pick(0x1b181c,.03,.66,.6)
   const accent=pick(0x4a4447,.14,.62,1.03)
   for(const mat of [edgeMat,frill,seam,accent]){
     mat.customProgramCacheKey=()=> 'lounge-mesh-1'
     mat.onBeforeCompile=shader=>{
       shader.vertexShader='varying vec3 vHoop;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHoop=position;')
       shader.fragmentShader='varying vec3 vHoop;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 p=vHoop;
        float shaft=smoothstep(62.,94.,p.y);
        float u=mix(atan(p.y-19.,p.x)*41.,atan(p.z+66.,p.x-8.)*39.,shaft);
        float v=mix(-p.z,p.y,shaft);
        float dp=length(fwidth(p));
        float visible=1.-smoothstep(.18,1.21,dp);
        float rib=pow(.5+.5*sin(u*4.23+sin(.22*v)),2.);
        float rows=cos(4.*u-5.64*v+.37*cos(2.*u))*cos(4.25*u+5.7*v-.4*cos(u));
        float grain=fract(sin(dot(floor(vHoop*1.19),vec3(11.1,8.91,15.8)))*1521.);
        diffuseColor.rgb*=.89+(.35*rib+.3*rows+.31*(grain-.5))*visible+.083*cos(.43*u+.125*v);
       `).replace('#include <opaque_fragment>',`
        float rim=1.-abs(dot(normal,normalize(vViewPosition)));
        outgoingLight+=vec3(.011,.009,.012)*(.25+.64*rim*rim);
        #include <opaque_fragment>`)
       reflectTint(shader)
     }
   }
   const anchors=[]
   const bins=new Set()
   for(let v=0;v<p.count;v++){
     const q=V().fromBufferAttribute(p,v)
     if(q.z>82||q.y>186)continue
     const key=Math.round(q.x/6)*10000+Math.round(q.y/5)*100+Math.round(q.z/5)
     if(bins.has(key))continue
     bins.add(key)
     anchors.push({v:q,ids:ix.array.subarray(v*4,v*4+4),ws:wt.array.subarray(v*4,v*4+4)})
   }
   // Only the upper half has free piping. The lower edge is compressed
   // into the skin shader so its thickness never protrudes into the rug.
   const hem=piece(side,null,anchors)
   const opening=(u,delta=0,off=0)=>{
     let z=62.5,q
     for(let i=0;i<4;i++){
       q=edge(u,P-z,off)
       z=62.5+.284*q.x-.0041*q.x*q.x+.72*sin(.112*q.x+.16*q.y)-delta
     }
     return q
   }
   const U=t=>.5*t
   hem.grid(edgeMat,76,9,(u,v)=>opening(U(u),v*7.2,.28+.27*sin(v*Math.PI)))
   hem.tube(seam,t=>opening(U(t),.67,.53),.56,95,V(0,0,1),7)
   hem.tube(seam,t=>opening(U(t),6.43,.52),.56,95,V(0,0,1),7)
   hem.tube(accent,t=>opening(U(t),5.37,.58),.16,95,V(0,0,1),5)
   for(let i=0;i<49;i++){
     hem.tube(edgeMat,t=>opening(U((i+t*.62)/49),1.95+.8*t,.63),.224,4,V(0,0,1),4)
   }
   hem.finish()
   // Several rolls of cloth pile up above the heel. The shape of each
   // roll varies around the circumference and has its own underside.
   const rolls=piece(side,0)
   const offset=k?1.09:3.1
   const ridge=(u,i)=>{
      const a=tau*u,phi=i*2.38+offset
      const high=4.1*sin(a*2+phi)+6.57*cos(a+.69*phi)+1.67*cos(3*a-phi*.14)+.81*sin(6*a+phi*1.3)
      return 111.6+21.1*i+high
   }
   function ruching(u,v,i,lift=0){
     const a=tau*u,phi=i*2.38+offset
     const crest=.5+.5*sin(a*3+.2*phi)
     const width=(6.8+2.65*cos(2*a+phi)+2.75*crest)*(.78+.245*sin(a+.73*phi))
     const pile=1.28*sin(7*a+phi)+1.32*cos(11*a-.44*phi)+.62*sin(17*a+phi)
     const h=ridge(u,i)-6.15+(21.85+3.1*cos(2*a+phi))*v-6.72*sin(v*Math.PI)+1.28*crest
     const fold=Math.pow(Math.max(0,sin(v*Math.PI)),1.5)
     const extra=2.84+(width+.81*pile)*fold+.91*cos(5*a+phi+1.8*v)+.43*sin(.37*h+a*5)+1.29*sin(4.*Math.PI*v)*crest*fold
     return edge(u,h-111+elbow,extra+lift)
   }
   for(let j=0;j<6;j++){
     rolls.grid(frill,96,13,(u,v)=>ruching(u,v,j),true)
     rolls.grid(seam,96,4,(u,v)=>ruching(u,0,j,.1-v*3.1).add(V(0,v*1.14,0)),true)
     if(j===0||j===3)rolls.tube(edgeMat,t=>ruching(t,.21,j,.21),.59,112,V(0,1,0),7)
   }
   const jacket=(u,v)=>{
     const t=elbow-111+(ridge(u,0)-4.)*(1-v)+(ridge(u,5)+10.8)*v
     return edge(u,t,1.9+.74*cos(u*tau*6+1.28*v))
   }
   rolls.grid(edgeMat,96,36,jacket,true)
   rolls.finish()
   const surface=surfaceFor(side)
   const loop=surface.ring(94.6,2.03,7.46)
   const circ=laceCurve(loop,true)
   const anklet=piece(side,null,loop)
   miniChain(anklet,circ,gold,75,.41,V(0,1,0))
   anklet.finish()
   const xx=(padsPerProfile[which][1][0]+padsPerProfile[which][2][0])*.5
   const seat=surface.anchor(xx+1.11,64,2.22)
   if(seat){
     for(const sign of [-1,1]){
       const corner=loop[sign>0?5:loop.length-5],start=corner.v
       const strip=surface.line(start,seat.v,4.9*sign,2.08)
       if(strip.length<6)continue
       // Fix both ends to the same skin anchors as the clasp and ankle loop.
       strip[0]=corner
       if(strip[1].v.distanceTo(start)>3.1)strip[1].v.lerp(start,.31)
       for(const pt of strip){
          const lift=1.14*Math.exp(-Math.pow((pt.v.z-56.)/8.,2.))
          if(pt!==corner)pt.v.y+=lift
       }
       strip[strip.length-1]=seat
       const link=piece(side,null,strip),spline=laceCurve(strip)
       link.bead(gold,start,.92,.77,.85,0,10)
       miniChain(link,spline,gold,46,.366,V(0,1,1),false)
       for(let s=2;s<46;s+=7){
         const q=spline((s+.49)/46)
         link.bead(pale,q,.87,.68,.92,0,7)
       }
       link.finish()
     }
     const tie=piece(side,null,[seat])
     tie.bead(gold,seat.v,1.97,1.45,2.05,0,12)
     tie.bead(pale,seat.v.clone().add(V(0,1.28,.27)),1.13,.73,1.31)
     tie.finish()
     const zEnd=clamp(padsPerProfile[which][1][1]-23.5,76,86)
     const end=V(xx,21,zEnd)
     const span=surface.line(seat.v,end,0,1.43)
     if(span.length>2){
       span[0]=seat
       const tip=span[span.length-1]
       span.push({...tip,v:tip.v.clone().lerp(end,.64)})
       span.push({ids:[5,7],ws:[.5,.5],v:end.clone().add(V(.0,-6,2.5))})
       span.push({ids:[5,7],ws:[.5,.5],v:end.clone().add(V(.0,-12.,3.2))})
       const cord=piece(side,null,span)
       cord.tube(gold,laceCurve(span),.557,26,V(1,0,0),7)
       cord.finish()
     }
   }
   surface.dispose()
 }
 function showLounge(on,coast,active){
    if(on&&active&&!loungeGroups){
      loungeGroups=rig.sides.map((side,k)=>{
        const parent=side.root.children[2],n=parent.children.length
        laceStocking(side,k)
        return new Set(parent.children.slice(n))
      })
    }
    if(!loungeGroups)return
    for(let k=0;k<2;k++){
       const bag=rig.sides[k].root.children[2]
       for(const group of bag.children){
          if(loungeGroups[k].has(group))group.visible=on&&active
          else if(active)group.visible=false
          else if(!coast)group.visible=on&&!(shoreGroups&&shoreGroups[k].has(group))
       }
    }
 }
