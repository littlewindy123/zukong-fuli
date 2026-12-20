renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.00018;sun.shadow.normalBias=.47;sun.shadow.radius=2.8
sun.position.set(690,1470,820);sun.target.position.set(0,356,0);scene.add(sun.target)
Object.assign(sun.shadow.camera,{top:735,bottom:-660,left:-534,right:534,near:10,far:2900});sun.shadow.camera.updateProjectionMatrix()
renderer.shadowMap.autoUpdate=false
function composition(i,j,a,w){
 let min=1e6,max=-1e6
 const C=Math.cos(a),S=Math.sin(a)
 for(let root of display.children){
  const map=new T.Matrix4().compose(root.position,root.quaternion,root.scale)
  const v=new T.Vector3()
  const add=mesh=>{
   const p=mesh.geometry.attributes.position.array
   for(let k=0;k<p.length;k+=9){
    if(j!==1&&p[k+1]>245)continue
    v.fromArray(p,k).applyMatrix4(map)
    let X=v.x*C-v.z*S
    min=Math.min(min,X);max=Math.max(max,X)
   }
  }
  add(root.children[0]);root.children[2].children.forEach(add)
 }
 return [Math.max(w*.86,(max-min)*1.17),.5*(max+min)]
}
