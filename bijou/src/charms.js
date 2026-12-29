import * as T from 'three'
import {V,M,std,TAU,cos,sin} from './math.js'

function relief(outline){
  const solid=new T.ExtrudeGeometry(outline,{curveSegments:18,depth:.16,bevelThickness:.074,bevelSize:.045,bevelSegments:3})
  return solid.translate(0,0,-.08)
}
function moon(){
  const s=new T.Shape()
  s.absarc(0,0,1,.92,TAU-.62,false)
  s.bezierCurveTo(-.185,-.901,-.536,.355,cos(.92),sin(.92))
  s.closePath()
  return relief(s)
}
function star(){
  const s=new T.Shape()
  for(let i=0;i<10;i++){
     const angle=TAU*(.25+i/10),r=i%2?.434:1.
     if(i)s.lineTo(cos(angle)*r,sin(angle)*r)
     else s.moveTo(0,1)
  }
  s.closePath()
  return relief(s)
}
function ribbon(){
  // Shape the two folded loops and fishtail ends as one enamel inlay.
  const s=new T.Shape()
  s.moveTo(0,.105)
  s.bezierCurveTo(-.63,.73,-1.08,.66,-.96,-.08)
  s.bezierCurveTo(-.92,-.49,-.57,-.33,-.26,-.22)
  s.lineTo(-.67,-.79);s.lineTo(-.4,-.725);s.lineTo(-.33,-.95);s.lineTo(0,-.19)
  s.lineTo(.33,-.95);s.lineTo(.4,-.725);s.lineTo(.67,-.79);s.lineTo(.26,-.22)
  s.bezierCurveTo(.57,-.33,.92,-.49,.96,-.08)
  s.bezierCurveTo(1.08,.66,.63,.73,0,.105)
  for(const side of [-1,1]){
    const gap=new T.Path()
    gap.absellipse(side*.58,.105,.246,.139,0,TAU,false,side*.334)
    s.holes.push(gap)
  }
  return relief(s)
}

export function charms(batch,metal,gold,balls,links,stamp){
  const enamel=std(0xf27789,.22,.36,{emissive:0x801225,emissiveIntensity:.14})
  const jade=std(0x2a9b79,.183,.19,{emissive:0x196952,emissiveIntensity:.29})
  const mineral=std(0x60cafa,.154,.31,{flatShading:true,emissive:0x1c76be,emissiveIntensity:.34,envMapIntensity:2.66})
  // Facets reflect a broad window and two much smaller strips. Keep the
  // flashes in view space, so they move across a cut as the chain sways.
  mineral.customProgramCacheKey=()=>'bijou-cut'
  mineral.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 sight=normalize(vViewPosition);
       vec3 reflected=reflect(-sight,normal);
       float edge=pow(clamp(1.-abs(dot(sight,normal)),0.,1.),1.45);
       float band=abs(.819*reflected.x+.573*reflected.y-.13);
       float windowLight=smoothstep(.26,.86,reflected.y)*(1.-smoothstep(.38,.76,abs(reflected.x)));
       float flash=(1.-smoothstep(.024,.127,band))*smoothstep(-.5,.66,reflected.z);
       vec3 fire=diffuseColor.rgb*(.35+.53*edge+max(0.,.48-reflected.y)*.26);
       outgoingLight=.835*outgoingLight+fire+vec3(.81,.94,1.)*(.36*windowLight+.77*flash+.127*edge);
       #include <opaque_fragment>`)
  }
  const cuts=batch(new T.IcosahedronGeometry(1,1),mineral,28)
  const greens=batch(new T.SphereGeometry(1,20,12),jade,22)
  const disc=batch(new T.TorusGeometry(.72,.317,16,40),jade,1)
  const silver=batch(moon(),metal,1)
  const bow=batch(ribbon(),enamel,1)
  const stars=batch(star(),metal,4)
  const batches=[cuts,greens,disc,silver,bow,stars]
  let style=-1
  function select(id){
    if(id===style)return
    style=id
    metal.color.set(id===4?0xdbeafe:id===6?0xffb19a:id===7?0xffcc78:0xffdeb6)
    metal.emissive.set(id===4?0xc6deff:id===6?0xff987d:id===7?0xe99226:0xfee2b5)
    mineral.color.set(id===7?0x273171:id===6?0xe57c93:0x43addf)
    mineral.emissive.set(id===7?0x25215b:id===6?0xb74157:0x1c76be)
  }
  function bead(p,index,clasp){
    const accent=index%3===0
    if(style===4){
      if(accent||clasp)stamp(cuts,p,clasp?4.27:3.83)
      else stamp(gold,p,1.81)
    }else if(style===5){
      if(accent)stamp(gold,p,2.78)
      else stamp(greens,p,3.92,3.73,3.92)
    }else if(style===6){
      if(accent)stamp(cuts,p,3.72)
      else stamp(balls,p,2.74)
    }else{
      if(accent||clasp)stamp(cuts,p,3.71)
      else stamp(gold,p,1.94)
    }
  }
  function pendant(end,tangent,grips){
    // Face the front-outside quadrant of each ankle. The clasp, bail and
    // pendant share the same moving frame even during a pointer drag.
    const up=tangent.clone().negate()
    const right=V().crossVectors(up,V(-.612,0,.791)).normalize()
    const normal=V().crossVectors(right,up).normalize()
    const basis=M().makeBasis(right,up,normal)
    const at=(x,y,z=0)=>end.clone().addScaledVector(right,x).addScaledVector(up,y).addScaledVector(normal,z)
    // Reuse the rendered centres so the pick targets follow the swing.
    const grip=(x,y,z=0)=>{
      const p=at(x,y,z)
      grips.push(p)
      return p
    }
    const ring=(x,y,k)=>stamp(links,at(x,y),k,k*1.27,k,basis)
    if(style===4){
      ring(0,1.94,1.66)
      stamp(silver,grip(-.41,-5.35),7.42,7.42,5.86,basis)
      stamp(cuts,grip(2.85,-4.97,.6),2.74,3.33,2.74,basis)
      stamp(gold,at(2.83,-1.58,.29),.91,1.55,.91,basis)
    }else if(style===5){
      ring(0,1.74,1.63)
      stamp(disc,grip(0,-5.95),7.83,7.83,5.16,basis)
      stamp(links,at(0,-5.95),2.81,2.81,3.72,basis)
      stamp(gold,at(0,-.67,.43),1.68,2.23,1.87,basis)
      stamp(gold,grip(0,-14.64),1.39)
    }else if(style===6){
      stamp(bow,grip(0,-.44),10.3,10.3,7.8,basis)
      stamp(balls,at(0,-.31,1.3),2.97)
      ring(0,-4.9,1.54)
      stamp(cuts,grip(0,-10.14),2.87,4.04,2.87,basis)
    }else{
      ring(0,1.64,1.54)
      stamp(stars,grip(0,-5.61),7.3,7.3,5.51,basis)
      stamp(cuts,at(0,-5.61,1.15),2.53)
      for(let k=0;k<4;k++)ring(2.85+.21*k,-10.46-k*2.39,1.09)
      stamp(stars,grip(3.63,-22.17),3.93,3.93,4.42,basis)
    }
  }
  return {batches,select,bead,pendant}
}
