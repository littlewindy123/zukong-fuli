// Exercise the actual deformed forefoot, including the web between toes 2
// and 3. A convex stocking can hide intersections within a single foot.
module.exports=async({page,fs,path,dir,test})=>{
  await require('./bvh.cjs')(page,path)
  const result=await page.evaluate(async()=>{
    const {MeshBVH,BufferGeometry,BufferAttribute,Matrix4,Line3,Vector3}=window.silkTest
    const c=window.captureTest,{feet,env,ctrl,pose,ui}=c
    c.freeze()
    ui.bare(0);ui.jewel(0);ui.wear(0,false)
    ui.sculpt.pick(13,[0,1])
    await new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f)))
    if(feet.length!==2||feet.some(f=>f.last.shape.cast!=='bailu'||f.last.chain?.length!==5))
      throw Error('Wrong foot or digit chain')
    // During a vertical lift the free pad subtracts r*smoothstep(.18,13.4,y)
    // from the height. The derivative peaks halfway through the release.
    // A larger rebound makes the pad initially move back towards the floor.
    for(const f of feet){
      const recoil=f.last.g.attributes.recoil
      let peak=0
      for(let i=0;i<recoil.count;i++){
        const r=.025*recoil.getW(i)
        if(!Number.isFinite(r)||r<0||r*1.5>=13.4-.18)
          throw Error('Non-monotone Bailu pad release at vertex '+i+', '+r+' mm')
        peak=Math.max(peak,r)
      }
      if(!(peak>0))throw Error('Missing Bailu pad rebound')
    }
    const samples=[
      ['still',0],['fold',574/600],['fold',1.89],['bloom',2.64],['unwind',3.03],
      ['sole',2.31],['unwind',6.5],['bloom',4.15],['fold',3.24],['fold',1375/600],
      ['glide',1.73],['fan',1.96],['wave',1.4],['rise',3.6],['cross',2.64],
      // The inner walls of I and II approach twice during unwind. Test
      // both sides, as their closest moments differ even in the same clip.
      ['unwind',.05],['unwind',.42],['unwind',.6],['unwind',1.4],['unwind',4.1],
      ['bloom',.16],['bloom',.58],['bloom',1.7],['unwind',.84],
      // II and III pass closest on the return, before the next opening.
      ['unwind',3.83],['unwind',3.91],['unwind',3.96],['unwind',4.04],
      // The third ray flexes before IV on the loaded foot in stride.
      ['stride',.92],['stride',.95],['stride',.98],['stride',1.],
      // V6: web compression, deep curl, and the closest instant during
      // the transition from an elevated splay to crossing the legs.
      ['unwind',4.84],['unwind',4.93],['unwind',2.97],['bloom',3.03],
      ['bloom',3.83],['bloom',3.81,'cross',4],
      ['sole',.71],['rise',1.94],['rise',2.24],['rise',2.93]
    ]
    const v=new Vector3(),identity=new Matrix4(),line=new Line3()
    const trees=[]
    function forefoot(f,side){
      const {g}=f.last,bind=g.attributes.anatomy,index=g.index.array
      const map=new Map(),faces=[]
      // Select in bind space. All three corners of a boundary triangle can
      // move into the affected region. Preserve a private BVH index.
      const outside=i=>bind.getZ(i)<42||bind.getY(i)>38
      for(let i=0;i<index.length;i+=3){
        if(outside(index[i])&&outside(index[i+1])&&outside(index[i+2]))continue
        for(let j=i;j<i+3;j++){
          if(!map.has(index[j]))map.set(index[j],map.size)
          faces.push(map.get(index[j]))
        }
      }
      if(!faces.length)throw Error('No forefoot triangles')
      const source=Array.from(map.keys()),geom=new BufferGeometry()
      const positions=new Float32Array(3*source.length)
      geom.setAttribute('position',new BufferAttribute(positions,3))
      geom.setIndex(faces)
      const ids=geom.index.array
      let tree
      return ()=>{
        for(let k=0;k<source.length;k++)f.vertex(source[k],v).toArray(positions,k*3)
        if(!positions.every(Number.isFinite))throw Error('Invalid Bailu vertex')
        if(!tree)tree=new MeshBVH(geom,{maxLeafTris:3,setBoundingBox:false})
        else tree.refit()
        trees[side]=tree
        let hits=0
        const examples=[]
        tree.bvhcast(tree,identity,{intersectsTriangles(a,b,i,j){
          if(i>=j)return false
          i*=3;j*=3
          for(let u=i;u<i+3;u++)for(let w=j;w<j+3;w++)if(ids[u]===ids[w])return false
          // Exclude a zero-length touch. Distances in this scene are mm.
          if(!a.intersectsTriangle(b,line,true)||line.distance()<.0001)return false
          if(++hits<=4)examples.push([source[ids[i]],source[ids[j]]])
          return false
        }})
        // The inner underside ring and its centre (617..673) are the
        // seat of each plate. The outer free edge may extend past the
        // toe. Source triangles keep their winding on the mirrored foot.
        const a=new Vector3(),b=new Vector3(),c=new Vector3(),p=new Vector3()
        const surface=geom.attributes.position,hit={point:new Vector3()}
        function distance(n,k){
          p.fromBufferAttribute(n.g.attributes.position,k)
            .applyMatrix4(f.matrices[n.j]).applyMatrix4(f.root.matrixWorld)
          tree.closestPointToPoint(p,hit)
          const i=3*hit.faceIndex
          a.fromBufferAttribute(surface,ids[i])
          b.fromBufferAttribute(surface,ids[i+1]).sub(a)
          c.fromBufferAttribute(surface,ids[i+2]).sub(a)
          return f.sg*p.sub(hit.point).dot(b.cross(c))>0?hit.distance:-hit.distance
        }
        let seat=-Infinity,crown=Infinity
        for(const n of f.last.nails){
          if(n.g.attributes.position.count!==674)throw Error('Unexpected nail topology')
          for(let k=617;k<674;k++)seat=Math.max(seat,distance(n,k))
          crown=Math.min(crown,distance(n,0))
        }
        return {hits,examples,seat,crown}
      }
    }
    // Check the actual skinned plantar surface, independently of the
    // sparse contact probes used to seat the ankle. A heel raise is
    // supported throughout, even while load shifts to the distal pads.
    function support(f){
      const p=f.last.g.attributes.position
      let lowest=Infinity
      for(let i=0;i<p.count;i++)if(p.getY(i)<22)
        lowest=Math.min(lowest,f.vertex(i,v).y)
      return lowest
    }
    // Use the metatarsal frame instead of the view or world axes.
    function articulation(f){
      const inv=f.matrices[2].clone().invert()
      return f.last.chain.map((q,j)=>{
        const t=3+2*j
        const point=(v,k)=>v.clone().applyMatrix4(f.matrices[k]).applyMatrix4(inv)
        const base=point(q.base,t),ip=point(q.ip,t)
        const next=q.dip?point(q.dip,20+j):point(q.end,t+1)
        const tip=point(q.end,t+1)
        const pitch=(a,b)=>Math.atan2(a.y-b.y,b.z-a.z)*180/Math.PI
        return {dx:tip.x-base.x,flex:pitch(ip,next)-pitch(base,ip)}
      })
    }
    const probes=feet.map(forefoot)
    function inspect([motion,time,to,frames],edit){
      ctrl.setMode(motion,time,true);ctrl.playing=false;ctrl.update(0)
      if(to){
        ctrl.setMode(to,0,false)
        for(let i=0;i<frames;i++)ctrl.update(1/60)
      }
      feet.forEach((f,i)=>f.update(pose[i],ctrl.time,1/60,false,true))
      env.resolveLegs(pose)
      const pressure=feet.map(f=>f.last.pressure.toArray())
      const row={motion,time,to,frames,edit,feet:probes.map(read=>read()),pressure}
      row.between=trees[0].bvhcast(trees[1],identity,{intersectsTriangles(a,b){
        return a.intersectsTriangle(b,line,true)&&line.distance()>=.0001
      }})
      if(!edit&&motion==='unwind'&&(time===.6||time===2.97))row.axes=feet.map(articulation)
      if(motion==='rise')row.support=feet.map(support)
      return row
    }
    const results=samples.map(sample=>inspect(sample))
    // Change one actual slider at a time. Restore its original value
    // before the next change so two independent edits cannot cancel out.
    const edits=[
      [.6,'digit-1',2],[.6,'digit-2',-2],[3.91,'digit-2',-4],
      [3.91,'toeGap',0],[.6,'width',8],[3.91,'width',8],
      [.6,'digit-1',8],[3.96,'digit-1',8],[3.91,'digit-2',-8]
    ]
    function slide(input,value){
      input.value=value
      input.dispatchEvent(new Event('input'))
    }
    for(const [time,id,value] of edits){
      const input=document.getElementById('sk-'+id),before=input.value
      slide(input,value)
      await new Promise(done=>requestAnimationFrame(done))
      for(const f of feet){
        const shape=f.last.shape
        const applied=id.startsWith('digit-')?shape.lengths[Number(id.slice(6))]:shape[id]
        if(applied!==value)throw Error('Failed to apply Bailu slider '+id)
      }
      results.push(inspect(['unwind',time],{id,value}))
      slide(input,before)
    }
    await new Promise(done=>requestAnimationFrame(done))
    return results
  })
  fs.writeFileSync(path.join(dir,test+'.json'),JSON.stringify(result,null,2))
  const pressure=result.flatMap(r=>r.pressure.flat())
  if(pressure.some(p=>!Number.isFinite(p)||p<0||p>1))
    throw Error('Invalid adjacent pad load')
  const closed=result.find(r=>r.motion==='unwind'&&r.time===.6)
  const opened=result.find(r=>r.motion==='unwind'&&r.time===1.4)
  if(!closed.pressure[0].every(w=>w>.25)||opened.pressure[0].some(w=>w>.01))
    throw Error('Expected both pairs of pads to gather and release')
  if(result.some(row=>row.between))throw Error('Opposing Bailu forefeet intersect')
  const curl=result.find(r=>r.motion==='unwind'&&r.time===2.97)
  for(const [side,rays] of closed.axes.entries()){
    if(!(Math.abs(rays[1].dx)<2))throw Error('Second ray falls to the side')
    for(const j of [1,2,3,4]){
      const bend=rays[j].flex
      if(!(bend>3&&bend<19&&curl.axes[side][j].flex>bend+8))
        throw Error('Rest and curl no longer distinct on digit '+(j+1))
    }
  }
  const all=result.flatMap(s=>s.feet),bad=all.filter(f=>f.hits)
  console.log('Bailu, posed feet',all.length,'with forefoot intersections',bad.length)
  if(bad.length)throw Error('Bailu forefoot intersects itself. See '+test+'.json')
  const gap=Math.max(...all.map(f=>f.seat)),tip=Math.min(...all.map(f=>f.crown))
  console.log('Nail seat maximum, crown minimum (mm)',gap,tip)
  if(!(gap<=0&&tip>0))throw Error('Bailu nail lost contact with the bed. See '+test+'.json')
  const heights=result.flatMap(r=>r.support||[])
  if(!heights.length||heights.some(h=>!Number.isFinite(h)||h<0||h>.15))
    throw Error('Bailu lost support during heel raise. See '+test+'.json')
  console.log('Heel raise, maximum sole clearance (mm)',Math.max(...heights))
}
