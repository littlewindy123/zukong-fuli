// Keep the intersection library out of the offline app and normal build.
const {execFileSync}=require('node:child_process')
module.exports=async(page,path)=>{
  const vendor=path.resolve(process.env.BIJOU_VENDOR||path.join(__dirname,'../../work'))
  const content=execFileSync(path.join(vendor,'esbuild/esbuild.exe'),[
    '--bundle','--minify','--target=es2021','--alias:three='+path.join(vendor,'three/build/three.module.js')
  ],{cwd:__dirname,encoding:'utf8',input:
    "import {MeshBVH} from 'three-mesh-bvh';"+
    "import {BufferGeometry,BufferAttribute,Matrix4,Line3,Vector3} from 'three';"+
    'window.silkTest={MeshBVH,BufferGeometry,BufferAttribute,Matrix4,Line3,Vector3}'})
  await page.addScriptTag({content})
}
