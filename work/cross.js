const trimPlane=new T.Plane(new T.Vector3(0,-1,0),145)
renderer.localClippingEnabled=true
skin.clippingPlanes=[trimPlane]
function closeTop(sr,p){
 const z=levels[extent],height=z+(z-.12)*state.legLength*.01
 trimPlane.constant=(height+model.position.y)*1000
 const arr=sr.index.array, contour=[],center=new T.Vector3()
 function segment(i,j){
  const u=p[3*i+1],v=p[3*j+1]
  if((u>height)===(v>height))return
  const t=(height-u)/(v-u)
  const a=new T.Vector3(p[3*i]+t*(p[3*j]-p[3*i]),height,p[3*i+2]+t*(p[3*j+2]-p[3*i+2]))
  center.add(a);contour.push(a)
 }
 for(let k=0;k<arr.length;k+=3){
  let a=arr[k],b=arr[k+1],c=arr[k+2]
  if(Math.max(p[a*3+1],p[b*3+1],p[c*3+1])<height||Math.min(p[a*3+1],p[b*3+1],p[c*3+1])>height)continue
  segment(a,b);segment(b,c);segment(c,a)
 }
 const pos=[]
 center.divideScalar(Math.max(1,contour.length))
 for(let j=0;j<contour.length-1;j+=2)pos.push(...center.toArray(),...contour[j].toArray(),...contour[j+1].toArray())
 cap.geometry.dispose()
 cap.geometry=new T.BufferGeometry()
 cap.geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));cap.geometry.computeVertexNormals()
}
