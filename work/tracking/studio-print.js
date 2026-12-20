
// Frame-locked studio output. No video source or user metadata is composited.
const captionBuffer=document.createElement('canvas'),filmContext=captionBuffer.getContext('2d',{alpha:false})
let leadBuffer=null
const catalogueCN=['花影','桃露','银雾','贝光','海蓝']
window.bookShot=([key,look,p,W,H,id,count,useTitles=true,blend=1,keep=false,detail=0,natural=false])=>{
 window.trialMove=key
 viewPhotoPose(look,natural,W,H,0,0,1,0,0,detail,p,0,2)
 const c=filmContext
 if(c.canvas.width!==W||c.canvas.height!==H){c.canvas.width=W;c.canvas.height=H}
 c.drawImage(canvas,0,0,W,H)
 if(!useTitles)return canvas.toDataURL('image/webp',.96)
 const scale=W/1080,y=H/scale
 c.save();c.scale(scale,scale)
 const g=c.createLinearGradient(0,y-230,0,y)
 g.addColorStop(0,'rgba(44,29,24,0)')
 g.addColorStop(.7,'rgba(44,29,24,.32)')
 g.addColorStop(1,'rgba(44,29,24,.51)')
 c.fillStyle=g;c.fillRect(0,y-230,1080,230)
 c.fillStyle='#fffcf7'
 c.font='italic 46px Georgia,serif';c.fillText('Forma',54,y-61)
 c.font='29px "Microsoft YaHei",sans-serif'
 c.letterSpacing='3px'
 c.fillText(clipFor(key)[1],252,y-63)
 c.fillStyle='rgba(255,251,246,.79)'
 c.font='23px "Microsoft YaHei",sans-serif'
 c.fillText(catalogueCN[look],419,y-64)
 c.letterSpacing='2px';c.textAlign='right'
 c.font='27px Georgia,serif'
 c.fillText(('0'+(id+1)).slice(-2)+'   /   '+('0'+count).slice(-2),1024,y-65)
 c.fillStyle='rgba(255,250,245,.38)';c.fillRect(218,y-93,1.5,37)
 c.fillStyle='rgba(255,250,245,.36)'
 const A=972/count
 for(let k=0;k<count;k++)c.fillRect(54+k*A,y-30,A-6,2.4)
 c.fillStyle='rgba(255,251,246,.94)'
 c.fillRect(54+id*A,y-30,(A-6)*p,2.4)
 c.restore()
 if(leadBuffer&&blend<1){c.globalAlpha=1-blend;c.drawImage(leadBuffer,0,0);c.globalAlpha=1}
 if(keep){
  if(!leadBuffer){leadBuffer=document.createElement('canvas');leadBuffer.width=W;leadBuffer.height=H}
  leadBuffer.getContext('2d').drawImage(c.canvas,0,0)
 }
 return c.canvas.toDataURL('image/jpeg',.986)
}


// Record a generous film gate. The player crops this frame to the same
// coordinates as its 3D camera while the first material compiles.
window.bookPrelude=([key,i,phase,W,H,w0,h0,natural=false,kind='webp',quality=.86])=>{
 window.trialMove=key
 const width=Math.max(w0,h0*W/H)*(isPaneScene(key)||isParlorScene(key)||isFloorSequence(key)||inSavedSequence(key)?1.04:1.035)
 const zoom=width/(Math.max(w0*1.41,h0*2.56))
 viewPhotoPose(i,natural,W,H,0,0,zoom,0,0,0,phase,0,2)
 return canvas.toDataURL('image/'+kind,quality)
}

// One file for one gesture, straight from the final 3D framebuffer. The player adds its own UI.
window.bookClean=([key,i,phase,W,H,detail=0,natural=false])=>{
 window.trialMove=key
 viewPhotoPose(i,natural,W,H,0,0,1,0,0,detail,phase,0,2)
 return canvas.toDataURL('image/jpeg',.985)
}
