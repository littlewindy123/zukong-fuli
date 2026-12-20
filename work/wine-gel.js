// Keep the fitted plates intact for the five registrations. For the salon
// look, build a short, soft-square finish in the fitted tangent frame of
// each plate. Match the side fold at its foot and crown the gel surface.
const naturalPlates=new WeakMap(),salonPlates=new WeakMap()
function shapeGlaze(g,i){
 if(salonPlates.has(g))return salonPlates.get(g)
 const mod=g.clone(),{position:p,normal:n,nailCoord:q,color:c}=mod.attributes
 if(!q||!p||p.count<54)return g
 const up=new T.Vector3().fromBufferAttribute(n,0).normalize()
 const center=new T.Vector3().fromBufferAttribute(p,0)
 const u0=q.getX(0),v0=q.getY(0)
 const ax=new T.Vector3(),az=new T.Vector3(),delta=new T.Vector3()
 let xx=0,xz=0,zz=0
 // A local least squares derivative avoids using the foot axes for
 // oblique nails. The smaller first ring is close to the tangent plane.
 for(let j=1;j<=56;j++){
   delta.fromBufferAttribute(p,j).sub(center)
   const x=q.getX(j)-u0,z=q.getY(j)-v0
   xx+=x*x;xz+=x*z;zz+=z*z
   ax.addScaledVector(delta,x);az.addScaledVector(delta,z)
 }
 const u=ax.clone().multiplyScalar(zz).addScaledVector(az,-xz).normalize()
 const v=az.clone().multiplyScalar(xx).addScaledVector(ax,-xz).normalize()
 if(up.y<0)up.negate()
 const grip=new T.Vector3(),tip=new T.Vector3(),touch=new T.Vector3()
 const k=.5*(g.groups[0]?.count||g.index.count)
 let minx=10,minz=10,maxx=-10,maxz=-10
 const enamel=new Set()
 for(let j=0;j<k*2;j++){
    const id=g.index.array[j];enamel.add(id)
    const X=q.getX(id),Z=q.getY(id)
    minx=Math.min(minx,X);maxx=Math.max(maxx,X)
    minz=Math.min(minz,Z);maxz=Math.max(maxz,Z)
 }
 for(let j=0;j<p.count;j++){
    const x=(q.getX(j)-minx)/(maxx-minx)-.5,z=(q.getY(j)-minz)/(maxz-minz)-.5
    const gel=enamel.has(j)
    grip.fromBufferAttribute(p,j).sub(center)
    const U=grip.dot(u),V=grip.dot(v)
    const dx=i===0?.099:i<3?.067:.039
    const dy=i===0?.168:i===1?.123:.081
    const shoulder=smooth(-.08,.48,z)*smooth(.09,.33,Math.abs(x))
    const front=smooth(-.13,.48,z)
    const edge=smooth(.31,.53,Math.max(Math.abs(z),Math.abs(x)))
    const fraction=gel?1:.91
    tip.fromBufferAttribute(p,j)
    const corner=smooth(.12,.42,Math.abs(x))*smooth(.11,.42,Math.abs(z))
    const longitudinal=i===0?.115:.067
    const flatten=(i===0?.084:.108)*corner
    // Extend the free lip slightly in its local tangent plane. Curl the
    // distal edge over the pad without widening the proximal cuticle.
    tip.addScaledVector(u,U*(dx+.016*shoulder+.058*corner)*fraction)
    tip.addScaledVector(v,(V*((z>0?dy:longitudinal)+flatten)+(i===0?.81:.38)*front-(i===0?.26:.12)*shoulder)*fraction)
    const crown=(gel?.056:.024)+.055*(1.-edge)-.145*front+.294*shoulder-.046*edge*edge
    tip.addScaledVector(up,crown+.127*corner-.047*front*front)
    if(gel){
      // Adapt the reflection normal to the new crown. Keep the bevel
      // but do not make the centre of the nail look hemispherical.
      const N=new T.Vector3().fromBufferAttribute(n,j)
      const normalAxis=N.dot(up)
      const rimWeight=smooth(.34,.5,Math.max(Math.abs(x),Math.abs(z)))
      if(normalAxis>0){
       const amount=1.23-.71*rimWeight
       const tangent=up.clone().addScaledVector(u,x*(i===0?1.19:1.47)).addScaledVector(v,z*(i===0?.69:.83)).normalize()
       N.lerp(tangent,clamp((amount-.42)*smooth(.17,.66,normalAxis),0,.74)).normalize()
       n.setXYZ(j,N.x,N.y,N.z)
      }
    }
    p.setXYZ(j,...tip.toArray())
    if(c&&!gel){
       touch.fromBufferAttribute(c,j)
       touch.lerp(new T.Vector3(.66,.318,.277),.18)
       c.setXYZ(j,...touch.toArray())
    }
 }
 mod.computeBoundingBox();mod.computeBoundingSphere()
 salonPlates.set(g,mod)
 return mod
}
function showGlaze(rig,use){
 for(const side of rig.sides)for(const [i,o] of side.root.children[1].children.entries()){
    if(!naturalPlates.has(o))naturalPlates.set(o,o.geometry)
    const g=naturalPlates.get(o)
    o.geometry=use?shapeGlaze(g,i):g
 }
}
