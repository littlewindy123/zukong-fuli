from pathlib import Path
def r(p):return Path(p).read_text(encoding='utf-8-sig')
def w(p,v):Path(p).write_text(v,encoding='utf8')
a=r('runway.js').replace("const bin=new Set()","").replace("0xfff6ec,1.91","0xfff6ec,1.78").replace('0xfffafa,1.26','0xfffafa,1.04').replace('0xffe7dc,.86','0xffe7dc,.81').replace('scene.environmentIntensity=.28','scene.environmentIntensity=.16').replace('skin.envMapIntensity=.58','skin.envMapIntensity=.22')
a=a.replace("const poses=[",r("shadows.js")+"\nconst poses=[")
a=a.replace('gallery3d.add(groupDress)','''gallery3d.add(groupDress)
 gallery3d.traverse(m=>{
  if(!m.isMesh||m.material?.isMeshBasicMaterial)return
  m.receiveShadow=true;m.castShadow=!m.material?.transparent
 })
 renderer.shadowMap.needsUpdate=true''')
a=a.replace('const h=', 'const h=')
w('runway.js',a)
s=r('camera.js').replace('return [[A,.53,404,0,125+H,71],[A*.55,.104,693,0,530,24],[.09,.96,376,0,58,110],[1.31,.21,454,0,114,68],[A,.3,466,0,256,59]][j]','''const spec=[[A,.60,405,0,121+H,71],[A*.55,.096,708,0,534,24],[.09,1.14,386,0,50,82],[1.31,.21,454,0,114,68],[A,.3,466,0,256,59]][j]
 if(j!==1){
 const [size,center]=composition(i,j,spec[0],spec[2])
 const d=center+spec[5]*Math.sin(spec[0])
 spec[2]=Math.max(size, j===0?392:400);spec[3]+=d*Math.cos(spec[0]);spec[5]-=d*Math.sin(spec[0])
 }
 return spec''')
w('camera.js',s)
w("bake-hook.js",r("shop.js").replace('510','580'))
w("shop.js",r("bake-hook.js"))
