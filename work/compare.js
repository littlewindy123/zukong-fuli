window.neutralPlate=i=>{
 prepareProfile(i)
 rig.jewels.show(false);bareNail.value=1
 const {x,y,z}=rig.tibia
 rig.sides[1].root.visible=false
 rig.sides[0].pose({point:[x,y-.4,z],flex:0})
 sizePortrait(459,820)
 studioCamera(cam,.047,.903,154,275,0,31,9)
 lightStage(1,.047,.903,0,154,275)
 plinth.visible=true;floorMat.color.set(0xd7cec4)
 renderer.shadowMap.needsUpdate=true
 contactPass()
 if(highQuality)studioFrame();else studioRender(scene,cam)
 rig.sides[1].root.visible=true
 return canvas.toDataURL('image/webp',.982)
}
