const glassFade={value:1}
const reflectionPlane={value:new T.Vector4(0,0,0,1)}
function reflectTint(s){
 s.uniforms.glassPlane=reflectionPlane
 s.uniforms.glassFade=glassFade
 s.vertexShader='varying float inGlass;uniform vec4 glassPlane;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n inGlass=dot(glassPlane,modelMatrix*vec4(transformed,1.));')
 s.fragmentShader='uniform float glassFade;varying float inGlass;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float throughGlass=1.-smoothstep(-3.5,.00,inGlass);
   vec3 tempered=outgoingLight*vec3(.639,.562,.617)+vec3(.016,.018,.021);
   outgoingLight=mix(outgoingLight,tempered,throughGlass*glassFade);
   #include <opaque_fragment>`)
}
// A virtual image in a plane fitted to the tips in the silver portrait.
// Keep shared skinning data, but detach the reflected meshes from shadow passes.
let reflectedRoot=null,reflectedSource=null
function clearReflection(release=false){
 if(pairedReflection){pairedReflection.removeFromParent();pairedReflection=null}
 parlorGlass.value=0
 reflectionPlane.value.set(0,0,0,1)
 if(reflectedRoot)reflectedRoot.removeFromParent()
 if(release){reflectedSource=null;reflectedRoot=null}
}
function mountReflection(spec){
 glassFade.value=spec.glass??.8
 const {normal,depth,side=1}=spec
 const source=rig.sides[side].root
 if(reflectedSource!==source){
  clearReflection(true)
  reflectedRoot=new T.Group();reflectedRoot.matrixAutoUpdate=false
  const other=source.clone(true)
  other.traverse(o=>{o.castShadow=o.receiveShadow=false;o.layers.disable(3)})
  reflectedRoot.add(other)
  reflectedSource=source
 }
 copyReflection()
 const n=new T.Vector3().fromArray(normal).normalize()
 const {x,y,z}=n,m=new T.Matrix4().set(
  1-2*x*x,-2*x*y,-2*x*z,2*x*depth,
  -2*y*x,1-2*y*y,-2*y*z,2*y*depth,
  -2*z*x,-2*z*y,1-2*z*z,2*z*depth,0,0,0,1)
 const wn=n.clone().applyQuaternion(cam.quaternion)
 reflectionPlane.value.set(wn.x,wn.y,wn.z,-depth-wn.dot(cam.position))
 reflectedRoot.matrix.copy(cam.matrixWorld).multiply(m).multiply(cam.matrixWorldInverse)
 reflectedRoot.matrixWorldNeedsUpdate=true
 reflectedRoot.visible=true
 scene.add(reflectedRoot)
}

function copyReflection(){
 const source=reflectedSource
 const other=reflectedRoot.children[0]
 const copy=(a,b)=>{
    b.position.copy(a.position);b.quaternion.copy(a.quaternion);b.scale.copy(a.scale)
    b.matrix.copy(a.matrix)
    b.visible=a.visible
    if(a.geometry)b.geometry=a.geometry
    for(let i=0;i<a.children.length;i++){
      if(!b.children[i]){
        const q=a.children[i].clone(true)
        q.traverse(o=>{o.castShadow=o.receiveShadow=false;o.layers.disable(3)})
        b.add(q)
      }
      copy(a.children[i],b.children[i])
    }
 }
 copy(source,other)
 other.updateMatrixWorld(true)
}
