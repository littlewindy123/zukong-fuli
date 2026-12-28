module.exports = async ({page, fs, path, dir, test}) => {
  // Run with tests/inspect.cjs and ENTRY=#window-unwind on an offline build.
  // Test the actual armature and the game camera. Never advance the local
  // clock during capture: the same frame must match after seeking.
  const report=await page.evaluate(async()=>{
    const c=window.captureTest
    c.freeze()
    const {ctrl,ui,pose,feet,env,cam}=c
    const check=(condition,message)=>{if(!condition)throw Error(message)}
    check(ctrl.mode==='unwind'&&ui.tab==='motion','Wrong entry')
    check(feet.every(f=>f.last.shape.cast==='daylight'),'Missing window model')
    const button=document.querySelector('[data-motion="unwind"]')
    check(button.getAttribute('aria-pressed')==='true','Action not selected')
    const bounds=el=>el.getBoundingClientRect()
    const panel=bounds(document.querySelector('#motion')), b=bounds(button)
    check(b.top>=panel.top-1&&b.bottom<=panel.bottom+1,'Hidden active action')
    ctrl.playing=false
    const duration=ctrl.duration,steps=Math.round(60*duration),dt=duration/steps
    const dock=bounds(document.querySelector('.dock'))
    cam.layout();cam.advance(0,true)
    const first=[],previous=[],sample=feet[0].ankle.clone()
    let top=Infinity,below=Infinity,loop=0,tipStep=0,axis=0,frames=0
    const pack=(f)=>[...f.obj.material.userData.jointCurl.value]
    let minCurl=1,maxCurl=0
    for(let k=0;k<=steps;k++){
      ctrl.time=k*dt;ctrl.update(0)
      const screen=k%8===0||k===steps
      if(screen){
        c.draw(k*dt,dt)
        frames++
      }else{
        feet.forEach((f,i)=>f.update(pose[i],k*dt,dt,false,true))
        env.resolveLegs(pose)
      }
      for(const [i,f] of feet.entries()){
        const at=f.last.joints[1].clone().applyMatrix4(f.matrices[20]).applyMatrix4(f.root.matrixWorld)
        axis=Math.max(axis,f.ankle.distanceTo(at))
        const folds=pack(f)
        minCurl=Math.min(minCurl,folds[4]);maxCurl=Math.max(maxCurl,folds[4])
        if(!k)first[i]=f.pickPos.map(p=>p.clone())
        if(k)f.pickPos.forEach((p,j)=>{
          tipStep=Math.max(tipStep,p.distanceTo(previous[i][j]))
          if(k===steps)loop=Math.max(loop,p.distanceTo(first[i][j]))
        })
        previous[i]=f.pickPos.map(p=>p.clone())
        if(!screen)continue
        const a=f.last.g.attributes.position
        for(let j=0;j<a.count;j+=31){
          if(a.getY(j)>42)continue
          const v=f.vertex(j,sample).project(env.camera)
          const x=(v.x+1)*innerWidth*.5,y=(1-v.y)*innerHeight*.5
          top=Math.min(top,y)
          below=Math.min(below,Math.min(dock.top,innerHeight)-y)
          check(x>0&&x<innerWidth&&y>0&&y<innerHeight,'Clipped sole '+k)
          check(x<panel.left||x>panel.right||y<panel.top||y>panel.bottom,'Covered by tray '+k)
        }
      }
    }
    check(loop<1e-4&&axis<1e-4,'Ankle drift or loop seam')
    check(tipStep<4&&maxCurl-minCurl>.42,'Toe movement outside expected range')
    check(below>0,'Dock occlusion')
    const f=feet[0]
    const single=(d)=>{
      const p={...pose[0],digits:[d,0,0,0,0],gather:0,fan:0}
      f.update(p,0,dt,false,true)
      return pack(f)
    }
    const a=single(0),q=single(-68)
    check(q[0]-a[0]>.45&&Math.abs(q[8]-a[8])<.001,'Joint response coupled across the entire foot')
    return {viewport:[innerWidth,innerHeight],duration,steps,frames,top,below,loop,axis,tipStep,minCurl,maxCurl,isolated:[a,q]}
  })
  fs.writeFileSync(path.join(dir,test+'.json'),JSON.stringify(report,null,2))
  console.log('unwind',JSON.stringify({...report,isolated:undefined}))
}
