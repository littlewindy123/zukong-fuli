import {V,mix,rad,min,max,smooth,ease,clamp,hypot} from './math.js'
import {profiles} from './motion.js'
export function framing(env,reduced){
 let selection=0,custom=null,w,h,aspect,zoom=1,az=0,el=0,panel=0,pitch=0,dx=0,dy=0
 const view={yaw:38.9,elev:11.85,span:496,focus:V(0,29.7,0),offset:.097,offsetY:0,dist:889,exposure:.572,blur:.024}
 const shift=V(),pivot=V()
 const sheet=()=>matchMedia('(max-width:780px) and (orientation:portrait),(max-width:620px)').matches
 let slot=0,slotTop=0,sideRoom=1,clearTop=0,clearBottom=0
 function size(width,height){
    w=width;h=height;aspect=w/h
 }
 function layout(){
    panel=0;pitch=0;slot=0;sideRoom=1
    clearTop=0;clearBottom=h
    if(!document.querySelector('#hud').hidden){
       const controls=Array.from(document.querySelectorAll('.top'),e=>e.getBoundingClientRect().bottom)
       clearTop=Math.max(0,...controls)+8
       const dock=document.querySelector('.dock')?.getBoundingClientRect()
       clearBottom=(dock?.height?dock.top:h)-10
    }
    if(!document.querySelector('#tray').hidden&&!document.querySelector('#hud').hidden){
       const q=document.querySelector('#tray').getBoundingClientRect()
       if(sheet()&&q.left<w*.34){
          pitch=min(.257,(q.height+60)*.483/h)
          slotTop=max(49,document.querySelector('.top.end').getBoundingClientRect().bottom)+8
          slot=max(116,q.top-slotTop-10)
       }else{
          panel=min(.241,(q.width+18)*.409/w)
          sideRoom=clamp((q.left-6)/w,.48,1)
       }
    }
 }
 function select(id){
    selection=id;custom=null;zoom=1;az=el=0;shift.set(0,0,0);dx=dy=0
 }
 let follow=false
 function advance(dt,force=false){
    const preset=custom||profiles[selection],moment=sheet(),near=selection===0
    // On a tall display the far calf ends closer to the top of frame
    // than the near toes. Set the lens from the viewport shape once so
    // the moving toes stay below the toolbar without a per-frame zoom.
    const raised=!custom&&(selection===16||selection===17)
    const openStudy=!custom&&selection>=16&&slot>0
    const sideStudy=!custom&&selection>=16&&panel>0&&(w<1010||h<610)
    const tall=raised?(openStudy?1.154:sideStudy?clamp(1.36-aspect*.47,.53,1.08):clamp((.883-aspect)/.452,0,1.17)):0
    let distance=mix(preset.dist,1765,tall)
    let elevation=mix(preset.elev,14.8,tall)
    const t=force||reduced?1:ease(follow?22:7.32,dt)
    let base=preset.span
    const short=aspect>1.82?aspect/1.82:1
    if(custom){
      if(custom.window===true){
         // The clean 3:2 plate and the offline working camera share a lens.
         // With controls visible, leave room below the toe pads.
         const clean=document.querySelector('#hud').hidden
         base=max(263,min(602,(clean?preset.span/1.5:315)*aspect))
         if(slot>0)base=max(base,228*w/slot)
         if(panel>0)base=max(base,240/sideRoom)
      }
      base*=1.+.72*panel
    }else if(moment&&aspect<1.48&&!panel){
      base=selection===7?511:selection===4?358:near?311:selection===3?177:selection===2?309:selection===6?322:selection===10?331:selection===12?342:selection===13?306:selection===14?312:selection===15?459:selection===16?289:selection===17?274:selection===18?273:selection===19?405:293
      // A collapsed tray can also mean a short landscape window.
      // Guard the vertical extent for the two raised feet on that layout.
      if(selection>=16){
         const fit=[274,275,307,382][selection-16]
         base=max(fit,min(preset.span,aspect*[348,354,234,321][selection-16]))
      }
    }else{
      if(aspect<1.55)base*=.968
      if(panel>.13)base*=1.+(panel-.13)*3.35
      if(near&&panel===0)base*=.948
      if(selection===4)base*=1.+panel*.79
    }
    // Reserve exactly the unobstructed area between the two toolbars.
    // Full-width controls used to put the raised toe under the shutter.
    if(openStudy)base=max(base,w*[235,220,173,254][selection-16]/slot)
    if(sideStudy){
       const fit=[280,290,307,392][selection-16]/sideRoom
       base=max(fit,aspect*[378,374,259,342][selection-16])/short
    }
    // The sole study has a full-width fan and a receding calf. Pick a
    // single lens for the entire motion. On portrait screens a low lens
    // reveals the cut at the knee and forces the aperture to crop toes.
    const fanView=!custom&&selection===14
    let fanOffset=0
    if(fanView){
       const top=slot>0?slotTop:clearTop,bottom=slot>0?slotTop+slot:clearBottom
       const visible=max(110,bottom-top)
       const width=max(237/sideRoom,aspect*max(257,244*h/visible))
       const reach=smooth(291,535,width/aspect)
       distance=mix(1440,1950,reach)
       elevation=mix(6.25,18.6,reach)
       base=width/short
       fanOffset=.5-(top+bottom)*.5/h+mix(5.1,10.2,reach)*aspect/width
    }
    const span=clamp(base*short/zoom,105,min(1237,max(base*short,aspect*(selection===4?726:764))))
    const angle=preset.yaw+az
    const up=preset.height+(custom?0:((near?(aspect<1?35:0):0)+(selection===4?3:0)))
    const center=moment&&!custom?(selection===16?-6:selection===17?5:selection===19?-19:0):0
    pivot.set(preset.x+center*(1-smooth(.78,1.32,aspect)),up,preset.depth).add(shift)
    // A low camera can look up while keeping the lens off the floor.
    const floorAngle=Math.asin(clamp((12-pivot.y)/max(distance,span*1.05),-.22,.8))/rad
    const elev=clamp(elevation+el,max(-11,floorAngle),custom?.window===true?60:49)
    let offsetY=fanView?fanOffset:openStudy?.5-(slotTop+slot*.5)/h:sideStudy?0:max(pitch,.078*tall)+(moment&&pitch===0&&selection===4?.052:0)
    if(custom?.window&&clearBottom<h){
       // With the HUD shown put the front edge of the resting pads
       // above the dock. The clean 3:2 export has no offset. Never
       // counteract a user's deliberate zoom or orbit adjustment.
       const limit=slot>0?slotTop+slot:clearBottom
       offsetY=max(offsetY,.5+133.2*aspect/(base*short)-(limit-12)/h)
    }
    const target={yaw:angle,elev,span,dist:max(distance,span*1.05),offset:sideStudy||fanView?(1-sideRoom)*.5:panel,offsetY}
    let change=0
    for(const name in target){
       const delta=target[name]-view[name]
       const x=name.startsWith('offset')?1280:1
       if(Math.abs(delta)*x>.002)change+=Math.abs(delta)*x
       view[name]=Math.abs(delta)*x<.002?target[name]:mix(view[name],target[name],t)
    }
    change+=view.focus.distanceTo(pivot)
    if(view.focus.distanceToSquared(pivot)<.000002)view.focus.copy(pivot)
    else view.focus.lerp(pivot,t)
    if(change<.005)follow=false
    return change>.003
 }
 function travel(x,y){
    // Vertical drag turns the view around the instep. Pitch never passes below the floor.
    const ref=custom||profiles[selection]
    follow=true;az=az-x*.254;el=clamp(el+y*.186,-11-ref.elev,(custom?.window===true?60:49)-ref.elev)
 }
 function pan(x,y){
    follow=true
    const u=V(1,0,0).applyQuaternion(env.camera.quaternion),v=V(0,1,0).applyQuaternion(env.camera.quaternion)
    shift.addScaledVector(u,-x*view.span/w).addScaledVector(v,y*view.span/w)
    shift.clamp(V(-136,-76,-130),V(136,109,130))
 }
 function dolly(s,clientX=w*.5,clientY=h*.5){
   const prev=zoom
   const factor=clamp(zoom*s,.748,3.99)
   zoom=factor;follow=true
   if(factor===prev)return
   const q=1-prev/factor
   pan(-q*(clientX-w*(.5-view.offset)),q*(h*(.5-view.offsetY)-clientY))
 }
 return {view,select,advance,size,layout,pan,dolly,travel,sheet,
   frame(id){
      select(id)
      custom={yaw:view.yaw,elev:view.elev,span:view.span/max(1,aspect/1.82),height:view.focus.y,
          depth:view.focus.z,x:view.focus.x,dist:view.dist}
   },
   capture(){return {selection,zoom,el,az,position:shift.toArray(),custom:custom&&{...custom}}},
   restore(data){
      select(data.selection);zoom=data.zoom;az=data.az;el=data.el
      shift.fromArray(data.position);custom=data.custom&&{...data.custom}
   },
   get selected(){return selection},get panel(){return panel}}
}
export function gestures(canvas,env,feet,controller,camera,app){
 const active=new Map(),down=V(),a=V(),b=V()
 let hit=null,lastTap=0,drag=null,last=0
 function pick(x,y){
    const w=innerWidth,h=innerHeight,cam=env.camera
    const choices=[]
    function test(id,digit,v,r,anchor=v){
       const p=v.clone().project(cam)
       const dx=(p.x+1)*.5*w-x,dy=(1-p.y)*.5*h-y
       const dist=hypot(dx,dy)
       if(p.z<1&&dist<r)choices.push({id,digit,dist,pos:anchor,depth:p.z})
    }
    const span=camera.view.span
    for(let i=0;i<2;i++){
      const {pickPos,rings,root,ankle}=feet[i]
      if(rings.container.visible&&env.settings.jewel.value&&!env.settings.footwear.value){
        const end=rings.end.clone().applyMatrix4(root.matrixWorld)
        test(i,-1,end,clamp(w*9/span,16,45))
        // A grab on the pendant still moves the chain from its suspension point.
        for(const grip of rings.grips)test(i,-1,grip.clone().applyMatrix4(root.matrixWorld),clamp(w*6/span,10,36),end)
      }
      pickPos.forEach((p,j)=>test(i,j,p,clamp(w*(j?6.8:11)/span,11,50)))
      if(app.limbMode()&&!choices.some(c=>c.id===i)){
        for(const t of [0,.22,.43,.61]){
           const pt=ankle.clone().lerp(pickPos[1],t)
           test(i,-2,pt,clamp(w*30/span,16,131))
        }
      }
    }
    choices.sort((a,b)=>a.dist-b.dist)
    return choices[0]||null
 }
 const record=e=>({x:e.clientX,y:e.clientY})
 const dist=()=>{const [a,b]=active.values();return hypot(a.x-b.x,a.y-b.y)}
 const release=()=>{
   if(hit?.digit===-1){feet[hit.id].rings.drag(null);app.wake(1.55)}
   hit=drag=null
 }
 canvas.addEventListener('pointerdown',e=>{
   app.dismiss()
   active.set(e.pointerId,record(e));canvas.setPointerCapture(e.pointerId)
   if(active.size>1){release();last=dist();return}
   const pan=e.shiftKey||e.button===2||e.button===1
   hit=pan?null:pick(e.clientX,e.clientY)
   drag={...record(e),t:performance.now(),dx:0,dy:0,pan}
   if(hit&&hit.digit>=0)drag.begin=controller.state[hit.id].digits[hit.digit]
   if(hit?.digit===-2){
      drag.limb={...controller.edits[hit.id]};drag.scale=camera.view.span/innerWidth
   }
   app.wake()
 })
 canvas.addEventListener('pointermove',e=>{
    app.touch()
    if(!active.has(e.pointerId)){
       if(e.pointerType==='mouse'){
          const choice=pick(e.clientX,e.clientY)
          canvas.style.cursor=choice?(choice.digit<0?'grab':'ns-resize'):'grab'
          canvas.title=choice?(choice.digit===-2?'拖动脚背调整位置':choice.digit<0?'拖动脚链吊坠':'横拖张合，上下拖动调节'+(choice.id===0?'右':'左')+'脚'+['拇趾','二趾','三趾','四趾','小趾'][choice.digit]):''
       }
       return
    }
    const old=active.get(e.pointerId),pt=record(e)
    active.set(e.pointerId,pt)
    if(active.size>1){
       const d=dist(),[a,b]=active.values()
       if(last>0)camera.dolly(d/last,(a.x+b.x)*.5,(a.y+b.y)*.5)
       last=d;app.wake();return
    }
    if(!drag)return
    const dx=pt.x-old.x,dy=pt.y-old.y
    drag.dx+=dx;drag.dy+=dy
    if(hit?.digit===-2){
       const dir=hit.id?1:-1
       const amount=drag.scale
       const axis=V(drag.dx*amount,-drag.dy*amount,0).applyQuaternion(env.camera.quaternion)
       app.moveLeg(hit.id,{
          lift:clamp(Math.round((drag.limb.lift||0)+axis.y),0,122),
          out:clamp(Math.round((drag.limb.out||0)+dir*axis.x),0,75),
          reach:clamp(Math.round((drag.limb.reach||0)+axis.z),-67,62)
       })
    }else if(hit?.digit===-1){
       const ndc=hit.pos.clone().project(env.camera)
       ndc.x+=2*drag.dx/innerWidth;ndc.y-=2*drag.dy/innerHeight
       feet[hit.id].rings.drag(ndc.unproject(env.camera))
    }else if(hit){
       if(hypot(drag.dx,drag.dy)<3)return
       if(!drag.locked){
          app.hold()
          const foot=feet[hit.id],edited=controller.edits[hit.id]
          const axis=V(1,0,0).transformDirection(foot.root.matrixWorld)
          const eye=V(1,0,0).applyQuaternion(env.camera.quaternion)
          const side=axis.dot(eye)*(hit.digit<=1?1:-1)
          drag.locked=true
          drag.spread=Math.abs(drag.dx)>Math.abs(drag.dy)*1.55&&Math.abs(side)>.19
          drag.direction=Math.sign(side)
          drag.edge=hit.digit===0?'hallux':hit.digit===4?'little':null
          drag.begin=drag.spread?(edited[drag.edge||'fan']||0):edited.digits[hit.digit]
       }
       if(drag.spread)app.flex(hit.id,drag.edge||5,clamp(Math.round(drag.begin+drag.direction*drag.dx*(drag.edge?1.56:1.17)),drag.edge?0:-19,100))
       else app.flex(hit.id,hit.digit,clamp(Math.round(drag.begin-drag.dy*.85),-80,80))
    }else if(drag.pan)camera.pan(dx,dy)
    else camera.travel(dx,dy)
    app.wake()
 })
 function end(e){
   if(e.type==='pointerup'&&drag&&hypot(drag.dx,drag.dy)<4&&performance.now()-drag.t<400){
      if(hit?.digit===-1)feet[hit.id].rings.tap()
      if(!hit){
         const t=performance.now()
         if(t-lastTap<305){app.goto(controller.mode==='cross'?4:0);lastTap=0}else lastTap=t
      }
   }
   active.delete(e.pointerId)
   release()
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,end)
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
 canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    camera.dolly(Math.exp(-clamp(e.deltaY*(e.deltaMode?22:1),-160,160)*.00156),e.clientX,e.clientY)
    app.wake()
 },{passive:false})
}
