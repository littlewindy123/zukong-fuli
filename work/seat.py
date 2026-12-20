exec(open("upgrade.py",encoding="utf8").read().split("patch('original.js'")[0])
patch('original.js',
 ('import {createNailMask}',"import {createNailSeats} from './upstream/src/extremities/nail-seat.js'\nimport {createNailMask}"),
 ('function interpolate(src,dest,d){','function interpolate(src,dest,d,parents=patch.parents){'),
 ('for(let k=0,i=n*d;k<patch.parents.length;k+=2){','for(let k=0,i=n*d;k<parents.length;k+=2){'),
 ('let a=patch.parents[k]*d,b=patch.parents[k+1]*d','let a=parents[k]*d,b=parents[k+1]*d'),
 ('let plates=null','const seats=createNailSeats(body)\nlet finalPatch,indicesBySide\nlet plates=null'),
 ("digits[id+'NailSeat']=28","digits[id+'NailSeat']=43"),
 ('1-.105*u','1-.105*u-.098*smooth(.148,.188,p[j])'),('1-.103*u','1-.103*u-.098*smooth(.148,.188,p[j])'),
 ('bone:82,tendon:66,toeExtensors:32,cushion:12,veins:35','bone:108,tendon:101,toeExtensors:45,cushion:4,veins:51'),
 ('plates.recolor(look)\n for(let k of datum){\n  interpolate(rawGeometry.attributes[k].array,geom.attributes[k].array,4)',"""plates.recolor(look)
 const seated=seats.update({positions:patch.positions.subarray(0,n*3),normals:patch.normals.subarray(0,n*3)},plates.group,patch)
 if(finalPatch!==seated){
  finalPatch=seated
  const extra=new Float32Array(seated.count*3)
  interpolate(body.anchor,extra,3,seated.parents)
  geom.setAttribute('anchor',new T.BufferAttribute(extra,3))
  geom.setAttribute('position',new T.BufferAttribute(seated.positions,3))
  geom.setAttribute('normal',new T.BufferAttribute(seated.normals,3))
  for(let k of datum)geom.setAttribute(k,new T.BufferAttribute(new Float32Array(seated.count*4),4))
  indicesBySide=[1,-1].map(s=>{
   const ids=[],arr=seated.triangles
   for(let j=0;j<arr.length;j+=3)if(extra[3*arr[j]]*s<0)ids.push(arr[j],arr[j+1],arr[j+2])
   return new T.Uint32BufferAttribute(ids,1)
  })
 }
 geom.setIndex(indicesBySide[sign===1?0:1])
 geom.attributes.position.needsUpdate=geom.attributes.normal.needsUpdate=true
 for(let k of datum){
  interpolate(rawGeometry.attributes[k].array,geom.attributes[k].array,4,seated.parents)"""))
patch('skin.js',('v(.58),v(.56),v(.6),v(.64),v(.56)','v(.95),v(.92),v(.88),v(.84),v(.83)'),('f(.36,.09,.41,.39)','f(.50,.19,.61,.56)'),('f(.28,.7,.28,.2)','f(.29,.7,.31,.23)'))
