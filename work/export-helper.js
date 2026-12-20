window.grabFrame=([i,u,w,h,plain=false,kind='cover',format='webp',quality=.949])=>{
 fixedShot(i,u,w,h,plain,kind)
 return canvas.toDataURL('image/'+format,quality)
}
