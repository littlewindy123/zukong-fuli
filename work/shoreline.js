 // Fitted jewellery for the low, oblique view. Build lazily so that users
 // opening a different collection have no extra geometry to prepare.
 let shoreGroups=null
 function shellSet(side){
  const surface=surfaceFor(side)
  const anchors=surface.ring(113,3.2,6.4)
  if(anchors.length<15){surface.dispose();return}
  const loop=laceCurve(anchors,true)
  const shell=piece(side,null,anchors)
  const shellBase=pick(0xf6deba,.095,.295,1.18)
  const shellLip=pick(0xfff3d5,.08,.248,1.13)
  const shadowInlay=pick(0x926341,.095,.47,.6)
  const mid=anchors.reduce((x,r)=>x.add(r.v),V()).divideScalar(anchors.length)
  const f=t=>loop((1+t)%1)
  const length=anchors.reduce((x,a,i)=>x+a.v.distanceTo(anchors[(i+1)%anchors.length].v),0)
  const count=10,span=length/count
  shell.tube(gold,f,.78,116,V(0,1,0),9)
  for(let j=0;j<count;j++){
    const t=(j+.23)/count
    const o=f(t),a=f(t+.008).sub(f(t-.008)).normalize()
    const n=o.clone().sub(mid);n.y=0;n.normalize()
    const b=n.clone().cross(a).normalize()
    n.copy(a).cross(b).normalize()
    const h=.23*sin(j*7.91),r=.95+.041*sin(5.12*j)
    const along=a.clone().multiplyScalar(cos(h)).addScaledVector(b,sin(h))
    const across=b.clone().multiplyScalar(cos(h)).addScaledVector(a,-sin(h))
    const w=Math.min(8.35,span*.37)*r,v=5.57*r
    function local(x,y,z){
      return o.clone().addScaledVector(along,x*w).addScaledVector(across,y*v).addScaledVector(n,z*3.51+1.24)
    }
    // Continuous nacre back and two curled, serrated lips running the
    // length of the opening. All ten shells follow the ankle skin.
    function outer(u,r){
      const tx=sin(Math.PI*(u-.5)),rad=Math.sqrt(Math.max(0,1-tx*tx))
      const angle=r*tau
      const bud=.99+.049*tx+.032*cos(4.3*tx)
      return local(tx,cos(angle)*rad*bud,sin(angle)*rad)
    }
    shell.grid(shellBase,26,16,outer)
    const wedge=(x,s,z)=>{
      const p=Math.sqrt(Math.max(.01,1.-x*x))
      const slit=.075+.053*sin(2.6*x)+.12*x*x
      return local(x,slit+s*(.058+.36*z)*p,(1.03+.13*sin(2.71*z))*p)
    }
    shell.grid(shadowInlay,23,4,(u,t)=>{
      const x=1.9*u-.95,k=Math.sqrt(1-x*x)
      return local(x,.075+.053*sin(2.6*x)+.12*x*x+(t-.5)*.24*k,1.015*k)
    })
    for(const s of [-1,1]){
      shell.grid(shellLip,28,7,(u,t)=>wedge((u-.5)*1.87,s,t))
      shell.tube(shellLip,u=>wedge((u-.5)*1.87,s,.12),.235,27,n,6)
      for(let d=-7;d<=7;d++){
        const x=d/8
        shell.tube(shellLip,z=>wedge(x+.018*z,s,z*.89),.135,4,along,5)
      }
    }
    shell.bead(gold,f(t+.446/count),1.76,1.91,1.76,0,12)
    shell.bead(pale,f(t+.575/count),.966)
  }
  shell.finish()
  surface.dispose()
 }
 function facetBand(side,toe){
  const nail=side.root.children[1].children[toe].geometry
  if(!nail.boundingBox)nail.computeBoundingBox()
  const box=nail.boundingBox
  const x=(box.max.x+box.min.x)*.5+[0,1.1,.58,.3,.2][toe]
  const z=box.min.z-[0,9.7,8.4,6.6,5.9][toe]
  const {ring,curve}=fitBand(side,toe*2+3,z,x,[0,8.6,7.69,7.3,6.81][toe],.46)
  const hoop=piece(side,null,ring)
  function arc(t,rise=0){
    const a=(t-.5)*.77
    return curve((a+1)%1).add(V(0,0,rise+.37*sin(tau*t)))
  }
  if(toe===4)hoop.tube(gold,t=>arc(t,.3),.59,52,V(0,0,1),9)
  else{
    for(const s of [-1,1])hoop.tube(s>0?silver:pale,t=>arc(t,s*(.86+.19*cos(tau*2*t))),.495,54,V(0,0,1),8)
    for(let j=-4;j<=4;j++){
      const p=arc(.5+j*.041,.03)
      hoop.bead(j%2?pearl:silver,p,.721,.89,.76)
    }
  }
  hoop.finish()
 }
 function foldedDenim(side,isLead){
  const seam=pick(0x544d47,.02,.83,.49)
  const thread=pick(0x8b7e6d,0,.82,.61)
  const denim=pick(0x25262a,0,.86,.67)
  const facing=pick(0x393839,0,.88,.65)
  const inner=pick(0x16171a,.01,.93,.38)
  for(const mat of [denim,facing]){
    mat.customProgramCacheKey=()=> 'indigo-tek-2'
    mat.onBeforeCompile=shader=>{
     shader.vertexShader='varying vec3 vCloth;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCloth=position;')
     shader.fragmentShader='varying vec3 vCloth;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       vec2 uvWeave=vec2(vCloth.x+.68*vCloth.z,vCloth.y);
       float dp=max(length(dFdx(uvWeave)),length(dFdy(uvWeave)));
       float moire=1.-smoothstep(.2,1.49,dp);
       float twill=sin(6.67*uvWeave.y-8.32*uvWeave.x)*sin(3.6*uvWeave.x+4.2*uvWeave.y);
       float lint=fract(sin(dot(floor(uvWeave*2.),vec2(43.31,17.6)))*1137.);
       diffuseColor.rgb*=.93+moire*(.181*twill+.24*lint)+.11*sin(.06*vCloth.y+.13*vCloth.x);
     `)
    }
  }
  const cloth=piece(side,0)
  const y0=isLead?149.:155.
  const height=1170
  const blend=(a,b,w)=>a+(b-a)*w
  const drape=(u,h,offset=0)=>{
    const a=tau*u,r=h-y0
    const low=1-smooth(48,110,r),above=smooth(350,649,h)
    const cuff=cos(a+.51)*6.1+3*sin(a*2+.27)+1.4*sin(3*a-.84)
    const x0=7-9*smooth(150,368,h)-37*above
    const z0=-68+3*smooth(150,389,h)
    const shape=54.+10.7*smooth(150,283,h)+34.2*above+13*smooth(542,831,h)
    const pinch=8.9*Math.exp(-Math.pow((r-51+8*cos(a*2)-11*sin(a+1.7))/11,2))
    const gather=10.6*Math.exp(-Math.pow((r-73+10*sin(a*2)-19*cos(a-.3))/15,2))
    const ripples=(2.9+low*1.4)*sin(a*6+.59*cos(.04*r)+r*.012)+2.4*sin(a*9+.022*r)
    const seamLine=1.66*Math.exp(-Math.pow(cos(a)*15,2))
    const r0=shape+offset+ripples+seamLine+gather-pinch*.67+3.6*sin(3*a+.029*r)
    const h0=h+cuff*low+2.1*sin(a*2+.033*h)
    return V(x0+(.903+.081*above)*r0*sin(a),h0,z0+r0*cos(a))
  }
  const dh=t=>y0+height*(.092*t+.908*t*t)
  cloth.grid(inner,84,5,(u,t)=>drape(u,y0+18.,-.4).lerp(V(7,y0+20.,-68),t),true)
  cloth.grid(denim,84,70,(u,t)=>drape(u,dh(t)),true)
  cloth.grid(inner,84,7,(u,t)=>drape(u,y0+14*t,-6+7*t),true)
  cloth.grid(facing,84,10,(u,t)=>drape(u,y0+23.2*t,1.8+1.47*sin(3.14*t)),true)
  cloth.grid(facing,84,8,(u,t)=>drape(u,y0-2.3*sin(3.14*t),-6+7.85*t),true)
  cloth.grid(denim,84,6,(u,t)=>drape(u,y0+23.2+1.1*sin(t*Math.PI),2.2-3*t),true)
  for(const delta of [1.46,20.92])cloth.tube(seam,u=>drape(u,y0+delta,2.5),.56,108,V(0,1,0),7)
  for(let j=0;j<78;j++)cloth.tube(thread,t=>drape((j+t*.71)/78,y0+18.58,2.942),.23,3,V(0,1,0),5)
  for(const u of [.25,.75]){
    cloth.tube(denim,t=>drape(u,y0+23+470*t,.58),1.47,109,V(0,0,1),7)
    cloth.tube(seam,t=>drape(u-.0067,y0+23+470*t,.45),.49,109,V(0,0,1),7)
  }
  cloth.finish()
  cloth.group.userData.keptCuff=true
  for(const mesh of cloth.group.children){
    mesh.layers.enable(3)
    if(!isLead){
      // Preserve every original vertex for the duration of the loop.
      // Only the lower edge of the loose denim can reach the floor.
      const pos=mesh.geometry.attributes.position
      const rest=pos.array.slice(),m=side.root.matrixWorld.elements
      let touched=false
      sways.push(()=>{
        if(!cloth.group.visible)return
        let active=false
        const bent=playKey()==='overpass'
        const theta=1.13,radius=96,start=347
        for(let v=0;v<rest.length;v+=3){
           const x=rest[v],y=rest[v+1],z=rest[v+2]
           // Continue the trouser over the folded knee in the low shot.
           // Preserve the cloth length, rotating each cross section together.
           if(bent&&y>start){
             const arc=Math.min(theta,(y-start)/radius),cs=Math.cos(arc),sn=Math.sin(arc)
             const tail=Math.max(0,y-start-theta*radius)
             pos.setXYZ(v/3,(x-radius)*cs+radius+sn*tail,start+(radius-x)*sn+tail*cs,z)
             active=true
             continue
           }
           const alt=m[1]*x+m[5]*y+m[9]*z+m[13]
           if(alt<4.3){
             const shift=(4.3-alt)*(4.3-alt)/(8.6-2.*Math.min(0.,alt))+.096
             const lift=Math.max(.085-alt,shift)
             pos.setXYZ(v/3,x+lift*m[1],y+lift*m[5],z+lift*m[9]);active=true
           }else if(touched)pos.setXYZ(v/3,x,y,z)
        }
        if(touched||active){
          pos.needsUpdate=true
          if(mesh.userData.kneeBend!==bent){
            mesh.userData.kneeBend=bent
            mesh.geometry.computeVertexNormals()
            mesh.geometry.computeBoundingSphere()
          }
        }
        touched=active
      })
    }
  }
 }
 function setCoast(on,clothed){
   if(clothed&&!shoreGroups){
      shoreGroups=[]
      for(let k=0;k<2;k++){
        const side=rig.sides[k],p=side.root.children[2],n=p.children.length
        foldedDenim(side,k===1)
        if(k===1){
         shellSet(side)
         for(const toe of [1,2,4])facetBand(side,toe)
        }
        shoreGroups.push(new Set(p.children.slice(n)))
      }
   }
   for(let k=0;k<2;k++){
      const p=rig.sides[k].root.children[2]
      p.visible=on||clothed
      if(shoreGroups)for(const g of p.children)g.visible=shoreGroups[k].has(g)?!!clothed&&(on||!!g.userData.keptCuff):!clothed&&on
   }
 }
