function studioCamera(cam,a,e,w,h,cx,cy,cz){
 cam.left=-w*.5;cam.right=w*.5;cam.top=h*.5;cam.bottom=-h*.5
 cam.position.set(cx+2050*Math.sin(a)*Math.cos(e),cy+2050*Math.sin(e),cz+2050*Math.cos(a)*Math.cos(e))
 cam.lookAt(cx,cy,cz);cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
function presetCamera(i,j){
 const A=[.57,-.43,.35,-.59,.51][i],H=[0,3,6].includes(state.shoe)?19:0
 const spec=[[A,.60,405,0,98+H,71],[A*.55,.096,708,0,534,24],[.09,1.14,386,0,50,82],[1.31,.21,454,0,114,68],[A,.3,466,0,256,59]][j]
 if(j!==1){
 const [size,center]=composition(i,j,spec[0],spec[2])
 const d=center+spec[5]*Math.sin(spec[0])
 spec[2]=Math.max(size, j===0?392:400);spec[3]+=d*Math.cos(spec[0]);spec[5]-=d*Math.sin(spec[0])
 }
 return spec
}
function bakeSpec(i,j){
 const [a,e,w,x,y,z]=presetCamera(i,j)
 const ratio=[1.26,1.84,1.04,1.05,1.56][j]
 studioCamera(cam,a,e,w,w*ratio,x,y,z)
 return ratio
}
