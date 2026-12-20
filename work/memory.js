// Store each fitted, rigged pair once. No refitting on a cut, orbit or replay.
const profileCache=new Map()
function prepareProfile(i,params={}){
 const key=i+JSON.stringify(params)
 if(display)gallery3d.remove(display)
 if(groupDress)gallery3d.remove(groupDress)
 current=i
 const got=profileCache.get(key)
 if(got){
  ;({display,groupDress,rig,state}=got)
  gallery3d.add(display,groupDress)
  floorMat.color.copy(got.floor)
  skin.color.copy(got.color);skin.roughness=got.roughness
  uniforms.skinSample.copy(got.fine);uniforms.skinTone.copy(got.pigment)
  gelTint.value=i
  return
 }
 display=null;groupDress=null;rig=null
 state={...defaults[i],...params}
 buildLook()
 rig=stageRig();polishSet();rig.jewels=createJewels(rig,i)
 profileCache.set(key,{display,groupDress,rig,state,
  color:skin.color.clone(),roughness:skin.roughness,floor:floorMat.color.clone(),
  fine:uniforms.skinSample.clone(),pigment:uniforms.skinTone.clone()})
}
