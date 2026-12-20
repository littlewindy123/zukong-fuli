// QA only. This path uses the very same transforms as interactive playback.
window.auditLedge=([key,i,shots,hand=0,stepped=false])=>{
 window.trialMove=key
 viewPhotoPose(i,false,432,540,0,0,1,0,0,0,0,0,2)
 const cfg=isParlorScene(key)?parlorScene(i,key):floorScene(i,key),stance=referenceReady.stance
 let skin=[Infinity,Infinity],nail=[Infinity,Infinity],bits=[Infinity,Infinity],loCloth=[Infinity,Infinity]
 let glass=[Infinity,Infinity],glN=[Infinity,Infinity],glD=[Infinity,Infinity],match=0,maxgap=[0,0],start=null,last=null
 const v=new T.Vector3(),q=new T.Matrix4()
 const heights=(j,object,axis=1)=>{
    const p=object.geometry.attributes.position,e=object.matrixWorld.elements
    let y=1e5
    if(object.isSkinnedMesh){
     for(let k=0;k<p.count;k+=2){
        v.fromBufferAttribute(p,k)
        object.applyBoneTransform(k,v)
        const d=e[axis]*v.x+e[4+axis]*v.y+e[8+axis]*v.z+e[12+axis]
        y=Math.min(y,d)
     }
    }else{
     for(let k=0;k<p.count;k++){
        const d=e[axis]*p.getX(k)+e[4+axis]*p.getY(k)+e[8+axis]*p.getZ(k)+e[12+axis]
        y=Math.min(y,d)
     }
    }
    return y
 }
 let plateFrame=0
 for(let t=0;t<=shots;t++){
   let press=hand
   if(stepped)press={release:((t/shots)*5)%2.91-1,elapsed:1.72,from:-1}
   playStance(cfg,stance,t/shots,press,key)
   for(let j=0;j<2;j++){
     const s=stance[j].side,r=s.root
     r.updateMatrixWorld(true)
     const mid=t===Math.floor(shots/2)
     const a=floorAltitude(s,true)
     if(cfg.parlor){
       glass[j]=Math.min(glass[j],floorAltitude(s,true,2))
       const mapped=pairedReflection.children[rig.sides.indexOf(s)]
       const virtual=mapped.matrixWorld.elements
       for(let n=0;n<16;n++)match=Math.max(match,Math.abs(virtual[n]-r.matrixWorld.elements[n]*(n%4===2?-1:1)))
     }
     skin[j]=Math.min(skin[j],a);maxgap[j]=Math.max(maxgap[j],a)
     for(const o of r.children[1].children){
        const h=heights(j,o)
        if(cfg.parlor)glN[j]=Math.min(glN[j],heights(j,o,2))
        if(h<nail[j]){nail[j]=h;plateFrame=t/shots}
     }
     if(t%3===0||t===shots){
       for(const g of r.children[2].children){
        if(!g.visible)continue
        for(const o of g.children)if(o.isMesh){
           const h=heights(j,o)
           if(cfg.parlor)glD[j]=Math.min(glD[j],heights(j,o,2))
           const set=g.userData.keptCuff?loCloth:bits
           set[j]=Math.min(set[j],h)
        }
       }
     }
   }
   const inspect=()=>stance.flatMap(({side})=>[...side.root.matrixWorld.elements,...side.matrices.flatMap(m=>m.elements)])
   if(t===0)start=inspect()
   if(t===shots)last=inspect()
 }
 return {glass,glN,glD,match,skin,maxgap,nail,loCloth,bits,plateFrame,loop:Math.max(...start.map((x,j)=>Math.abs(x-last[j])))}
}
window.testFloorFrame=([key,i,p,W,H,y,t,z=1,cl=0,plain=false])=>{
 window.trialMove=key
 viewPhotoPose(i,plain,W,H,y,t,z,0,0,cl,p,0,2)
 return canvas.toDataURL('image/webp',.978)
}

// Full-resolution audit of the skin, cropped nail plates and estimated window.
window.inspectPane=([i,n,variant=0])=>{
 window.trialMove='mist'
 viewPhotoPose(i,false,300,382,0,0,1,0,0,0,0,0,2)
 const stance=referenceReady.stance,cfg=paneScene(i,'mist')
 let min=[1e5,1e5,1e5,1e5],maxY=0,xf=0,reference=null
 const plate=s=>{
   let y=1e5,g=1e5
   for(const obj of s.root.children[1].children){
      const e=obj.matrixWorld.elements,p=obj.geometry.attributes.position.array
      for(let k=0;k<p.length;k+=3){
         y=Math.min(y,e[1]*p[k]+e[5]*p[k+1]+e[9]*p[k+2]+e[13])
         g=Math.min(g,-(e[2]*p[k]+e[6]*p[k+1]+e[10]*p[k+2]+e[14]))
      }
   }
   return [y,g]
 }
 for(let k=0;k<=n;k++){
    const phase=k/n,drift=phase*9.013,edit=paneEdit('mist',phase)
    const cue=!variant?0:variant===1?1:{elapsed:Math.min(1.63,drift%3.47),from:-1,release:(drift%3.47)-1.63}
    playStance(cfg,stance,phase,cue,'mist')
    for(const [j,s] of rig.sides.entries()){
       s.root.updateMatrixWorld(true)
       const y=floorAltitude(s,true),g=floorAltitude(s,true,2,-1)
       const [yn,gn]=plate(s)
       min[0]=Math.min(min[0],y);min[1]=Math.min(min[1],g)
       min[2]=Math.min(min[2],yn);min[3]=Math.min(min[3],gn)
       if(j!==(edit.k&1))maxY=Math.max(y,maxY)
    }
    if(k===0||k===n){
      const series=rig.sides.flatMap(({root,matrices})=>[...root.matrixWorld.elements,...matrices.flatMap(a=>a.elements)])
      if(reference)xf=Math.max(...series.map((x,j)=>Math.abs(x-reference[j])))
      else reference=series
    }
 }
 return {min,maxY,xf}
}
window.paneCoverage=([i,phase,turn,lift,cl,w=335,h=364])=>{
 window.trialMove='mist'
 window.calibratePane=true
 viewPhotoPose(i,false,w,h,turn,lift,1,0,0,cl,phase,0,2)
 window.calibratePane=false
 const edit=paneEdit('mist',phase)
 const focus=rig.sides[edit.k&1].root
 const skin=focus.children[0]
 const C=new T.Matrix4().multiplyMatrices(cam.matrixWorldInverse,focus.matrixWorld)
 const {position:p}=skin.geometry.attributes
 let x0=1e5,y0=1e5,x1=-1e5,y1=-1e5,inside=0,total=0,cap=0,near=0
 const v=new T.Vector3()
 for(let j=0;j<p.count;j+=12){
    const q=p.getY(j)
    v.fromBufferAttribute(p,j)
    skin.applyBoneTransform(j,v).applyMatrix4(C)
    if(v.z>-37&&v.length()<89)near++
    const front=v.z<-25
    v.applyMatrix4(cam.projectionMatrix)
    const inGate=front&&Math.max(Math.abs(v.x),Math.abs(v.y))<1
    if(q>=710&&inGate)cap++
    if(q>=39||p.getZ(j)<52)continue
    x0=Math.min(x0,v.x);x1=Math.max(x1,v.x)
    y0=Math.min(y0,v.y);y1=Math.max(y1,v.y)
    total++;if(inGate)inside++
 }
 return {box:[x0,y0,x1,y1],near,cap,cover:inside/total}
}
