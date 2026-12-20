// All dimensions are millimetres. The front centre seam lies on +Z.
export function makeSkirt(T,{style=0,skirt=style,waist=1020,hip=840,hem=652}={}){
  const root=new T.Group(), V=T.Vector3
  root.name='Tailored skirt'
  const {sin,cos,abs,pow,exp,PI}=Math, tau=2*PI
  const clamp=t=>Math.max(0,Math.min(1,t))
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
  const bell=t=>exp(-t*t)
  const k=((skirt|0)%5+5)%5
  const silk=k===0,box=k===1,velvet=k===2,knife=k===3,denim=k===4
  const S=(...a)=>a[k]
  const h=waist-hem, vh=(hip-hem)/h, belt=waist-19
  const peach=S(0xfff0d8,0xccae87,0x221d29,0x76727b,0x557894)
  const stitch=S(0xe4ccb0,0xc6a583,0x403745,0x97959d,0xd6a768)
  const rx=S(152,148,149,153,155)
  const angular=S(240,288,208,384,176)

  // Twill / satin weave. One small, seamless tile, mipmapped to avoid moiré.
  function weave(){
    const n=192,data=new Uint8Array(n*n*4)
    let seed=7919
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
    const warp=Array.from({length:n},rand),weft=Array.from({length:n},rand)
    for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++){
      const thread=.40*sin(tau*(x+y)*.25)+.21*cos(tau*(x*2-y)/6)+.23*warp[x]+.12*weft[y]+rand()*.57
      const w=(x+6)%96,c=(y+6)%96
      const check=knife?((w<3||c<3)?.12:(w===6||c===6)?.07:(w<48?-0.046:0)+(c<48?-.04:0)):0
      const val=Math.max(0,Math.min(255,Math.round(212+thread*S(17,33,22,36,55)+check*230)))
      data[i++]=val; data[i++]=val; data[i++]=val; data[i++]=255
    }
    const tex=new T.DataTexture(data,n,n)
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
    tex.anisotropy=4;tex.needsUpdate=true
    return tex
  }
  const tile=weave()
  const material=(color,roughness=.65,metalness=0,extras={})=>new T.MeshStandardMaterial({
    color,roughness,metalness,side:T.DoubleSide,vertexColors:true,...extras
  })
  const cloth=new T.MeshPhysicalMaterial({
    color:peach,side:T.DoubleSide,vertexColors:true,roughness:S(.53,.76,.8,.78,.8),
    map:tile,bumpMap:tile,bumpScale:S(.021,.035,.023,.037,.05),envMapIntensity:.72,
    sheen:S(.51,.23,.94,.29,.19),sheenRoughness:S(.6,.8,.49,.85,.85),
    sheenColor:S(0xf4dfc7,0xc1ac98,0x948396,0xa29fa6,0x8294a7)
  })
  const thread=material(stitch,.69)
  const lining=material(S(0x7e6b5b,0x59483a,0x17131b,0x373641,0x263749),.92)
  const beltMat=material(S(0xf0d1b0,0x643d2c,0x372b3e,0x292933,0x3e607f),.46)
  const metal=material(S(0xf4c27a,0xd8a55e,0xffd484,0xcbced6,0xd19869),.25,.78)
  const pearl=material(0xfff4e4,.23,.14)
  const shadow=material(S(0xb29a81,0x755738,0x17151b,0x38353e,0x243748),.87)

  // Batch all strips and details by material. Stitch the normals across each UV seam.
  const batches=new Map()
  function surface(mat,n,m,fn,join=false){
    if(!batches.has(mat))batches.set(mat,{p:[],uv:[],c:[],idx:[],pairs:[]})
    const {p,uv,c,idx,pairs}=batches.get(mat),base=p.length/3
    for(let j=0;j<=m;j++){
      for(let i=0;i<=n;i++){
        const s=i/n,v=j/m,P=fn(s,v)
        const f=P.light??1
        p.push(P.x,P.y,P.z);uv.push(P.u??s*21,P.v??v*h/61);c.push(f,f,f)
        if(i<n&&j<m){
          const a=base+j*(n+1)+i,b=a+n+1
          idx.push(a,a+1,b,b,a+1,b+1)
        }
      }
      if(join){const a=base+j*(n+1);pairs.push([a,a+n])}
    }
  }
  function path(mat,point,radius,n=48,radial=5){
    const rings=[]
    for(let i=0;i<=n;i++){
      const t=i/n,O=point(t),d=point(Math.min(1,t+.00025)).sub(point(Math.max(0,t-.00025))).normalize()
      const N=new V(O.x*.5,0,O.z).normalize()
      let b=d.clone().cross(N)
      if(b.lengthSq()<.0001)b=d.clone().cross(new V(0,1,0))
      b.normalize()
      rings.push([O,b,b.clone().cross(d).normalize()])
    }
    surface(mat,radial,n,(u,t)=>{
      const [O,b,a]=rings[Math.round(n*t)]
      return O.clone().addScaledVector(b,radius*sin(tau*u)).addScaledVector(a,radius*cos(tau*u))
    },true)
  }
  function dome(mat,at,w,h,d){
    const N=new V(at.x*.48,0,at.z).normalize(), U=new V(N.z,0,-N.x)
    surface(mat,16,8,(s,t)=>{
      const r=sin(PI*t),p=at.clone().addScaledVector(U,w*r*sin(tau*s)).addScaledVector(N,d*r*cos(tau*s))
      p.y-=h*cos(PI*t);return p
    },true)
  }

  // Shape the garment around the two hips, with ease at the thighs and calf.
  // Relief and darkening are driven by the same continuous pattern as the pleats.
  function point(a,y,out=0){
    const t=(y-hem)/h, below=clamp(1-t/vh), above=smooth((t-vh)/(1-vh))
    const w=smooth((.91-t)/.68), gather=smooth((.98-t)/.43)
    const x=sin(a),z=cos(a)
    const center=1.3*sin(a*3+.6)+1.18*sin(a*2-1.5)
    let X=224-(224-rx)*above+S(83,49,21,68,31)*below*below*(1.68-.68*below)
    let Z=158-51*above+S(54,34,17,43,21)*below*below*(1.74-.74*below)
    let ripple=0,shade=1,drop=0
    if(silk){
      const q=a+.065*cos(a*3+.36)*(1-t)-.07*below
      const large=cos(8*q+sin(4*q)+.35*sin(5*q+1.7))
      const small=cos(17*q+1.3*sin(3*q-.61)+t*.9)
      ripple=(14*large+6*small+2.6*sin(25*q-.9)+5*center)*w
      ripple+=2.1*gather*sin(22*q-.6*t)
      drop=8.2*large-4.5*small+3.2*center+6*sin(a-.3)
      shade-=(.06*(1-large)+.037*(1-small))*w
    }else if(box){
      const q=a*12+PI+.23*sin(a*3)*below
      const fold=Math.tanh(4*(cos(q)-.1)), valley=bell((cos(q)-.19)/.25)
      ripple=(fold*8-3.8*valley+1.8*sin(q*2))*smooth((.775-t)*2.21)
      shade-=w*(.058*(1-fold)+.28*valley)
      drop=1.8*center+1.2*cos(q)
    }else if(knife){
      const q=a*24+.34*below-.09*cos(2*a)
      const fold=2/PI*Math.atan2(.88*sin(q),1+.88*cos(q)),valley=bell((fold+.63)/.23)
      const level=smooth((.87-t)*3.3)
      ripple=level*(fold*13.5+1.4*sin(5*a))
      shade-=level*(.064*(1-fold)+.29*valley)
      drop=2.7*sin(2*a)+1.7*fold
    }else if(velvet){
      const diagonal=PI*7*t+1.6*x+1.7*z+.5*cos(3*a)+2.1*t*x
      const wrap=bell((x+.65)/1.03)*smooth((z+.13)/.86)*gather
      ripple+=6.3*wrap*(sin(diagonal)+.36*sin(diagonal*2))
      ripple+=w*(1.25*cos(a*10)+1.5*center)
      shade-=wrap*.20*(1-sin(diagonal))
      drop=8*sin(2*a-.7)+7*sin(a+.4)
    }else{
      const fade=bell((t-.48)/.32)
      const wrinkle=bell((t-.76)/.16)*sin(57*t+5*x*x+.45*sin(6*a))
      shade+=fade*(.09+.18*sin(2*a)**2)+wrinkle*.056
      ripple+=wrinkle*1.12+1.5*sin(7*a)*w
      drop=2.3*sin(a*2)-2*z
    }
    shade-=.095*bell((waist-y-42)/9)
    shade-=.065*bell((y-hem-6)/4)
    const d=out+ripple
    const P=new V((X+d)*x+4*below,(y+drop*below*below)-4*z*smooth(t), (Z+d)*z-5*(1-above))
    P.u=a/tau*21;P.v=(y-hem)/61;P.light=shade
    return P
  }
  const around=(mat,fn,r,n=angular)=>path(mat,s=>fn(s*tau),r,n)
  const ringStrip=(mat,y0,y1,offset,n=angular,m=3)=>{
    surface(mat,n,m,(s,t)=>point(tau*s,y0+(y1-y0)*t,typeof offset==='function'?offset(t):offset),true)
  }
  const fill=(y,mat,offset,brightness)=>{
    surface(mat,angular,1,(s,t)=>{
      const P=point(tau*s,y,offset)
      P.x*=1-t;P.z*=1-t;P.y=P.y*(1-t)+y*t
      P.light=brightness*(1-.19*t)
      return P
    },true)
  }
  ringStrip(cloth,hem,waist,0,angular,42)
  ringStrip(lining,hem+5,hem+52,-5,angular,4)
  fill(hem+51,lining,-2,.47)
  ringStrip(cloth,hem,hem+7,t=>-5*t,angular,2)
  around(cloth,a=>point(a,hem+.4,.1),1.12)
  around(thread,a=>point(a,hem+S(7,13,6,14,11),.35),S(.39,.55,.47,.55,.81))
  if(knife||denim)around(thread,a=>point(a,hem+(knife?20:6),.5),.62)
  // Fitted waist and its reverse facing
  const bandH=S(33,43,32,39,45)
  ringStrip(cloth,waist-bandH,waist,t=>2.8+.52*sin(PI*t),160,6)
  // Recess the opaque lining below the folded waist edge, so a camera looking
  // down sees a fitted waistband with a narrow facing and a dark inner seam.
  const inset=waist-35
  surface(cloth,160,8,(s,t)=>{
    const P=point(tau*s,waist-36*t,-.5-7*smooth(t))
    P.light=.83-.65*pow(t,.67)
    return P
  },true)
  around(thread,a=>point(a,waist-5,-1.06),.48,160)
  fill(inset,lining,-6.7,.36)
  around(cloth,a=>point(a,waist,1.2),2.15,160)
  around(cloth,a=>point(a,waist-bandH,1.6),1.85,160)
  around(thread,a=>point(a,waist-4,3.35),.55,160)
  around(thread,a=>point(a,waist-bandH+4,3.5),.53,160)
  for(const side of [-1,1]){
    const seam=s=>point(PI/2*side,hem+2+(h-bandH-3)*s,.26)
    path(shadow,seam,.57,64)
    path(thread,s=>point((PI/2-.021)*side,hem+2+(h-bandH-3)*s,.38),denim?.8:.4,64)
  }
  if(box||knife){
    const y=waist-h*(knife?.175:.268)
    around(shadow,a=>point(a,y,.45),1.1)
    around(thread,a=>point(a,y+3,.56),.63)
  }
  if(!denim){
    const r=S(10,11,10,8,10)
    ringStrip(beltMat,belt-r,belt+r,t=>5.1+.7*sin(t*PI),160)
    for(let sign of [-1,1]){
      around(beltMat,a=>point(a,belt+sign*r,4.35),1.27,144)
      around(thread,a=>point(a,belt+sign*(r-2),5.61),.36,144)
    }
    const center=velvet?-.62:silk?.32:0
    const fromBuckle=(x,y,d=9)=>point(center+x/154,belt+y,d)
    if(silk||velvet){
      // Double linked gold rings, with a pearl in the smaller setting.
      for(const e of [-1,1]){
        path(metal,t=>fromBuckle(e*9+13*cos(tau*t),12*sin(tau*t),9.2+e*1.48*cos(tau*t+.72)),1.76,44,8)
      }
      dome(pearl,fromBuckle(10,0,10.6),5.6,5.6,5.6)
      if(velvet){
        for(let j=0;j<3;j++){
          path(metal,t=>point(center+.08+.87*t,belt-(j*13+40)*sin(PI*t)-.5,7+sin(PI*t)*7),.77,48)
        }
      }
    }else{
      const q=n=>Math.sign(n)*Math.pow(Math.abs(n),.46)
      path(metal,t=>fromBuckle(21*q(cos(t*tau)),(r+3)*q(sin(t*tau))),2.12,56,8)
      path(metal,t=>fromBuckle(20*t,0,10),1.5,8,8)
      for(let j=0;j<4;j++)dome(shadow,fromBuckle(-38-j*17,0,5.65),1.64,1.54,.35)
    }
  }
  if(denim||knife||box){
    for(const j of [-2.59,-1.51,-.54,.54,1.51,2.59,PI]){
      const p=(s,t)=>point(j+(s-.5)*.075,waist-43+t*41,4.3+4.7*sin(PI*t))
      surface(denim?cloth:beltMat,4,10,p)
      for(let s of [.1,.9])path(thread,t=>p(s,t),.61,12)
    }
  }
  if(denim){
    // Pocket facing, copper rivets and the nested topstitch along the fly.
    for(let side of [-1,1]){
      const pocket=(t,d,extra)=>point(side*(.65+t*.875),waist-45-77*Math.pow(sin(PI*.5*t),.84)-extra,d)
      path(shadow,t=>pocket(t,1,0),2.22)
      for(let layer of [3.6,8.1])path(thread,t=>pocket(t,1.12,layer),.78)
      dome(metal,pocket(.93,2.4,4),4.9,4.8,2.9)
      dome(metal,pocket(.018,2.7,3),4.4,4.3,2.5)
      const rear=(s,t,d)=>point(PI+side*(.28+.65*s+.035*t),waist-114+13*s-114*t-20*t*(1-abs(2*s-1)),d)
      surface(cloth,20,16,(s,t)=>rear(s,t,2.2+sin(PI*s)*sin(PI*t)*1.1))
      for(const j of [.03,.07]){
        for(const s of [j,1-j])path(thread,t=>rear(s,t*(1-2*j)+j,3.2),.77,20)
        for(const t of [j,1-j])path(thread,s=>rear(s,t,3.2),.77,24)
      }
      path(thread,s=>rear(s,.37+.13*sin(PI*s),3.5),.8,32)
      path(thread,s=>point(PI+side*1.57*s,waist-103+38*s,1.1),.95,46)
    }
    for(let a of [0,PI]){
      path(shadow,t=>point(a,hem+t*h,.5),1.4,50)
      for(const d of [.022,.05])path(thread,t=>point(a+d,hem+t*h,.62),.77,50)
    }
    for(let i=0;i<2;i++)path(thread,t=>point((.179+.023*i)*(1-Math.pow(t,7)),waist-45-t*(124+6*i),1.1),.76,46)
    dome(metal,point(.004,belt,5.2),8.2,8.2,3.7)
    dome(shadow,point(.004,belt,8.2),4.3,4.3,1.25)
    dome(metal,point(.004,belt,9.5),3.6,3.6,.85)
  }
  for(const [mat,{p,c,uv,idx,pairs}] of batches){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(c,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx);g.computeVertexNormals()
    const normal=g.attributes.normal,A=new V(),B=new V()
    for(const [i,j] of pairs){
      A.fromBufferAttribute(normal,i).add(B.fromBufferAttribute(normal,j)).normalize()
      normal.setXYZ(i,A.x,A.y,A.z);normal.setXYZ(j,A.x,A.y,A.z)
    }
    const mesh=new T.Mesh(g,mat)
    mesh.castShadow=true;mesh.receiveShadow=true
    mesh.name=mat===cloth?'Skirt outer':mat===lining?'Skirt lining':mat===metal?'Buckles':'Garment trim'
    root.add(mesh)
  }
  root.userData.dispose=()=>{
    tile.dispose()
    root.children.forEach(m=>{m.geometry.dispose();m.material.dispose()})
  }
  return root
}
