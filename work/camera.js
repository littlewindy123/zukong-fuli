cam.updateProjectionMatrix=function(){
 const k=this.near/this.focus
 this.projectionMatrix.makePerspective(k*this.left,k*this.right,k*this.top,k*this.bottom,this.near,this.far)
 this.projectionMatrixInverse.copy(this.projectionMatrix).invert()
}
function studioCamera(cam,a,e,w,h,cx,cy,cz){
 // Main softbox follows the view around the vertical axis. Its height stays steady.
 if(lighting===0){
  const c=Math.cos(a),s=Math.sin(a)
  if(Math.abs(sun.position.x-(-575*c+708*s))>.001||Math.abs(sun.position.z-(708*c+575*s))>.001)renderer.shadowMap.needsUpdate=true
  sun.position.set(-575*c+708*s,1910,708*c+575*s)
  back.position.set(6*c-4*s,2,-4*c-6*s)
  sideLight.position.set(c-8*s,4,-8*c-s)
 }else{back.position.set(6,2,-4);sideLight.position.set(1,4,-8)}
 beautyFill.position.set(Math.sin(a+.18),.18+.16*Math.sin(e),Math.cos(a+.18))
 cam.focus=clamp(945+cy*1.86,1050,2480)
 cam.focus+=135*smooth(.64,1.17,e)
 cam.left=-w*.5;cam.right=w*.5;cam.top=h*.5;cam.bottom=-h*.5
 cam.position.set(cx+cam.focus*Math.sin(a)*Math.cos(e),cy+cam.focus*Math.sin(e),cz+cam.focus*Math.cos(a)*Math.cos(e))
 cam.lookAt(cx,cy,cz);cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
function presetCamera(i,j){
 const A=[.57,-.43,.35,-.59,.51][i],H=[0,3,6].includes(state.shoe)?19:0
 const spec=[[A,[.60,.58,.70,.47,.62][i],405,0,94+H,72],[A*.55,.096,[738,685,710,734,696][i],0,[553,499,526,550,514][i],24],[.09,1.09,386,0,38,82],[-1.09,.24,489,0,114,68],[A,.3,466,0,256,59]][j]
 if(j!==1){
 const [size,center]=composition(i,j,spec[0],spec[2])
 const d=center+spec[5]*Math.sin(spec[0])
 spec[2]=Math.max(size, j===0?421:426);spec[3]+=d*Math.cos(spec[0]);spec[5]-=d*Math.sin(spec[0])
 }
 return spec
}
function bakeSpec(i,j){
 const [a,e,w,x,y,z]=presetCamera(i,j)
 const ratio=[1.26,1.84,1.04,1.05,1.56][j]
 studioCamera(cam,a,e,w,w*ratio,x,y,z)
 return ratio
}
