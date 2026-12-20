window.take=(i,j)=>{
 if(!display||current!==i){current=i;state={...defaults[i]};buildLook()}
 const ratio=bakeSpec(i,j)
 renderer.setSize(580,Math.round(580*ratio),false);renderer.render(scene,cam)
 return canvas.toDataURL('image/webp',.964)
}
}
start().catch(e=>console.error(e.stack))
