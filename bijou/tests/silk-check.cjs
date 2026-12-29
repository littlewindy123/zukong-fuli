// Independent triangle test on rendered surfaces, independent of the fit
// probes. Keep the BVH dependency out of the offline viewer and normal build.

function selection(value,first,last,label){
  if(value==='all')return Array.from({length:last-first+1},(_,i)=>first+i)
  const ids=value.split(',').map(s=>/^\d+$/.test(s.trim())?Number(s):NaN)
  if(ids.some(i=>!Number.isInteger(i)||i<first||i>last))throw Error('Invalid '+label)
  return [...new Set(ids)]
}

module.exports = async ({page,fs,path,dir,test})=>{
  const socks=selection(process.env.SOCK||'2',1,10,'SOCK')
  const shapes=selection(process.env.SHAPES||'12',0,13,'SHAPES')
  const rate=Number(process.env.RATE||60)
  if(!Number.isInteger(rate)||rate<1||rate>240)throw Error('Invalid RATE')
  const switches=process.env.SWITCHES||''
  const motions=process.env.MOTIONS||(switches?'':'bloom,unwind')
  const phases=selection(process.env.PHASES||'all',0,4,'PHASES')
  const self=process.env.SELF==='1'
  await require('./bvh.cjs')(page,path)
  async function check({shape,sock,rate,motions,switches,phases,self}){
    const {feet,ctrl,env,pose,ui}=window.captureTest
    const {MeshBVH,BufferGeometry,BufferAttribute,Matrix4,Line3,Vector3}=window.silkTest
    window.captureTest.freeze()
    // The picker updates the UI before morph.js applies the geometry.
    const button=document.querySelector('button[data-last="'+shape+'"]')
    if(!button)throw Error('Unknown shape '+shape)
    const name=button.textContent.trim()
    ui.sculpt.pick(shape,[0,1])
    await new Promise(resolve=>requestAnimationFrame(resolve))
    if(button.getAttribute('aria-pressed')!=='true'||feet.some(f=>f.last.shape.name!==name))throw Error('Wrong shape '+shape)
    if(shape===12&&feet.some(f=>f.last.shape.cast!=='daylight'))throw Error('Expected the window model')
    if(shape===13&&feet.some(f=>f.last.shape.cast!=='bailu'||f.last.chain?.length!==5))throw Error('Expected the Bailu rig')
    const versions=feet.map(f=>f.last.version)
    ui.bare(sock)
    if(env.settings.textile.value!==sock||env.settings.footwear.value!==0)throw Error('Wrong textile or shoes')
    const identity=new Matrix4(),line=new Line3(),v=new Vector3(),bary=new Vector3()
    // The BVH can permute its triangles. It gets a private copy of the index.
    function mesh(count,indices,knit=false){
      const g=new BufferGeometry(),p=new BufferAttribute(new Float32Array(3*count),3)
      g.setAttribute('position',p);g.setIndex(indices)
      const edge=knit?new Float64Array(count):null
      return {p,edge,index:g.index.array,update(){
        if(!p.array.every(Number.isFinite))throw Error('Invalid mesh coordinates')
        if(!this.tree)this.tree=new MeshBVH(g,{maxLeafTris:3,setBoundingBox:false})
        else this.tree.refit()
      }}
    }
    let low=0,high=1
    for(let i=0;i<48;i++){
      const t=(low+high)/2
      if(t*t*(3-2*t)<.025)low=t
      else high=t
    }
    const cut=36+(sock===4?28:36)*high
    function surfaces(f){
      const cloth=f.silk.sock.geometry,{g,nails}=f.last
      const indices=Array.from(g.index.array),skinCount=g.attributes.position.count
      let count=skinCount
      for(const nail of nails){
        for(const i of nail.g.index.array)indices.push(count+i)
        count+=nail.g.attributes.position.count
      }
      const body=mesh(count,indices),shell=mesh(cloth.attributes.position.count,Array.from(cloth.index.array),true)
      const bone=new Matrix4()
      return {body,shell,update(){
        if(!f.silk.sock.visible)throw Error('Missing knit')
        const {position,yarn}=cloth.attributes,world=f.root.matrixWorld
        for(let i=0;i<position.count;i++){
          v.fromBufferAttribute(position,i).applyMatrix4(world).toArray(shell.p.array,3*i)
          shell.edge[i]=yarn.getZ(i)-.229*yarn.getX(i)-cut
        }
        for(let i=0;i<skinCount;i++)f.vertex(i,v).toArray(body.p.array,3*i)
        let offset=skinCount
        for(const nail of nails){
          const p=nail.g.attributes.position
          bone.multiplyMatrices(world,f.matrices[nail.j])
          for(let i=0;i<p.count;i++)v.fromBufferAttribute(p,i).applyMatrix4(bone).toArray(body.p.array,3*offset++)
        }
        body.update();shell.update()
      }}
    }
    // Clip the common segment by the interpolated discard threshold of
    // each piece of cloth. Do not classify it from a deformed world axis.
    let lo,hi
    function visible(m,tri,i){
      if(!m.edge)return true
      const {edge,index}=m,x=edge[index[i]],y=edge[index[i+1]],z=edge[index[i+2]]
      if(Math.max(x,y,z)<0)return false
      if(Math.min(x,y,z)>=0)return true
      // Coplanar triangles return a zero segment. Keep ambiguous contacts.
      if(!line.start.lengthSq()&&!line.end.lengthSq())return true
      function distance(p){
        if(!tri.getBarycoord(p,bary))return 0
        return bary.x*x+bary.y*y+bary.z*z
      }
      const l=distance(line.start),r=distance(line.end)
      if(l<0&&r<0)return false
      if(l<0)lo=Math.max(lo,l/(l-r))
      if(r<0)hi=Math.min(hi,l/(l-r))
      return lo<=hi
    }
    // BVH leaves enclose several faces. Near-parallel yarn rows can
    // produce an unreliable line in the triangle test. A strict gap on
    // any axis proves separation, while touching bounds still get tested.
    function apart(a,b,c,d,e,f){
      return Math.max(a,b,c)<Math.min(d,e,f)||Math.max(d,e,f)<Math.min(a,b,c)
    }
    function contacts(m,n){
      let hits=0
      m.tree.bvhcast(n.tree,identity,{intersectsTriangles(a,b,i,j){
        i*=3;j*=3
        if(m===n){
          if(i>=j)return false
          const ids=m.index
          for(let u=i;u<i+3;u++)for(let w=j;w<j+3;w++)if(ids[u]===ids[w])return false
        }
        if(apart(a.a.x,a.b.x,a.c.x,b.a.x,b.b.x,b.c.x)||
           apart(a.a.y,a.b.y,a.c.y,b.a.y,b.b.y,b.c.y)||
           apart(a.a.z,a.b.z,a.c.z,b.a.z,b.b.z,b.c.z))return false
        if(!a.intersectsTriangle(b,line,true))return false
        lo=0;hi=1
        if(visible(m,a,i)&&visible(n,b,j))hits++
        return false
      }})
      return hits
    }
    const pair=feet.map(surfaces),[l,r]=pair,results=[]
    const builtins=[...new Set(Array.from(document.querySelectorAll('button[data-motion]'),
      b=>b.dataset.motion).filter(id=>id!=='custom'))]
    const all=builtins.concat('still','window')
    const mode=id=>id==='window'?'still':id
    const frames=()=>Math.max(1,Math.ceil(ctrl.duration*rate-1e-7))
    const rest=[{x:-45.07,z:48.73,yaw:4.76,shin:2.2,sway:-2.1},{x:49.58,z:51.14,yaw:-6.87,shin:6.15,sway:-5.73}]
    function run(id,src=null,phase=0){
      const dest=mode(id),dt=1/rate
      ctrl.placement=src==='window'||id==='window'?rest:null
      let start=0
      if(src){
        ctrl.setMode(mode(src),0,true)
        start=phase===4?frames()-1:Math.round(ctrl.duration*rate*phase/4)
        ctrl.setMode(mode(src),start/rate,true);ctrl.playing=false;ctrl.update(0)
      }
      ctrl.setMode(dest,0,!src)
      if(!src)ctrl.playing=false
      if(ctrl.mode!==dest||(src&&!ctrl.transitioning))throw Error('Missing motion or transition '+id)
      const length=frames(),failures=[]
      let k=0
      while(src?ctrl.transitioning:k<length){
        if(k>rate*60)throw Error('Unbounded motion '+id)
        const t=(src?k+1:k)/rate
        if(src)ctrl.update(dt)
        else{ctrl.time=t;ctrl.update(0)}
        feet.forEach((f,i)=>f.update(pose[i],t,dt,false,true))
        env.resolveLegs(pose)
        feet.forEach((f,i)=>{f.dress(pose[i],t,dt);pair[i].update()})
        const hits=[contacts(l.shell,l.body),contacts(r.shell,r.body)]
        const across=[contacts(l.shell,r.body),contacts(r.shell,l.body),contacts(l.shell,r.shell)]
        const legs=contacts(l.body,r.body)
        const folds=self?[contacts(l.shell,l.shell),contacts(r.shell,r.shell)]:[]
        if(legs||hits.some(Boolean)||across.some(Boolean)||folds.some(Boolean))
          failures.push({frame:k,time:t,hits,across,legs,folds})
        k++
      }
      if(feet.some((f,i)=>f.last.version!==versions[i])||env.settings.textile.value!==sock)throw Error('Changed preset')
      const key=src?src+'>'+id+'@'+phase:id
      results.push({mode:key,frames:k,affected:failures.length,failures,...(src?{start}:{})})
    }
    const list=s=>s?[...new Set(s.split(',').map(t=>t.trim()))]:[]
    for(const id of motions==='all'?all:list(motions)){
      if(!all.includes(id))throw Error('Invalid MOTIONS entry '+id)
      run(id)
    }
    const routes=switches==='all'?all.flatMap(s=>all.filter(d=>mode(d)!==mode(s)).map(d=>s+'>'+d)):list(switches)
    for(const route of routes){
      const [s,d,extra]=route.split('>')
      if(!all.includes(s)||!all.includes(d)||mode(s)===mode(d)||extra!==undefined)throw Error('Invalid SWITCHES entry '+route)
      for(const p of mode(s)==='still'?[4]:phases)run(d,s,p)
    }
    return {shape,name,sock,rate,self,results}
  }
  const failed=[]
  for(const shape of shapes)for(const sock of socks){
    const report=await page.evaluate(check,{shape,sock,rate,motions,switches,phases,self})
    // Keep the original default paths, with a separate file for extended checks.
    const name=shape!==12?test+'-shape-'+shape+'-'+sock+'-'+rate:
      sock===2&&rate===60?test:test+'-'+sock+'-'+rate
    const file=motions==='bloom,unwind'&&!switches&&!self?name:name+'-extended'
    fs.writeFileSync(path.join(dir,file+'.json'),JSON.stringify(report,null,2))
    const rows=report.results
    for(const r of rows)if(rows.length<=25||r.affected)
      console.log(report.name,'sock',sock,r.mode,'affected frames',r.affected,'/',r.frames)
    if(rows.length>25)console.log(report.name,'sock',sock,'cases',rows.length,'frames',rows.reduce((n,r)=>n+r.frames,0))
    if(rows.some(r=>r.affected))failed.push(file)
  }
  if(failed.length)throw Error('Intersection in '+failed.join(', '))
}
