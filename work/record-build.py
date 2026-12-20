from pathlib import Path
import base64,re,subprocess
def read(p):return Path(p).read_text(encoding='utf-8-sig')
def icons(s):return re.sub(r'@([-a-z0-9]+)@',lambda m:read('tabler/icons/outline/'+m[1]+'.svg').strip(),s)
def trim(s,start,end):return s[:s.index(start)]+s[s.index(end,s.index(start)):]
a=read("legs.js")
a=a[:a.index("scene.add(new T.Hemisphere")] +a[a.index("const names="):a.index("let extent=1")]
a=trim(a,'const refined=', 'const cap=')
a=trim(a,'const trimPlane=', 'surface.frustumCulled=')
a=a.replace('lines.material.clippingPlanes=[trimPlane];','').replace(' closeTop(sr,seated.positions)','').replace('shadow.scale.x=1;updateShadow();','').replace('scene.add(foot)','foot.visible=false')
a=a.replace('0x392e3a','0x392e3a').replace("import {material}", """import {makeHosiery} from './hosiery.js'
import {makeShoes,heelWarp} from './arch-fix.js'
import {makeSkirt} from './skirts.js'
import {RoomEnvironment} from './three/examples/jsm/environments/RoomEnvironment.js'
import {material}""")
a=a.replace("const nails=['#dc9a91'", "const nails=['#dc9a91'").replace("'#127481'","'#2a80aa'")
a="import {digitAngles} from './upstream/src/extremities/angles.js'\n"+a.replace('const p=frame.positions.slice()', 'activeJoints=frame.joints.slice();activeRotations=frame.rotations.slice();const p=frame.positions.slice()')
a=a.replace('const shin=smooth(.055,.165,y)','const shin=smooth(.055,.165,y)').replace('const grow=1+.01*','const grow=.955+.01*')
a=a.replace('new T.OrthographicCamera(-1,1,1,-1,1,3200)','new T.PerspectiveCamera(32,1,25,6500)')
import sys
app='bake-hook.js' if 'bake' in sys.argv else 'shop.js'
a=a.replace('toePlateSatin:38','toePlateSatin:22').replace('nailTint:c.nail===0?16:90','nailTint:c.nail===0?11:96').replace('skin.roughness=.677-.0026*c.finish','skin.roughness=.645-.0029*c.finish')
a=a.replace('40-c.toeGapScale*.4','66-c.toeGapScale*.59').replace('toePlateContact:61','toePlateContact:68').replace('toeOcclusion:88','toeOcclusion:56').replace('footRelief:','footRelief:')
a+=read('scattering.js')+'\n'+read('softstudio.js')+'\n'+read('runway.js')+'\n'+read('camera.js')+'\n'+read('foot-exercise.js')+'\n'+read('heel-motion.js')+'\n'+read(app).replace('/*PERFORM*/',read('perform.js')).replace('renderer.render(scene,cam)','studioFrame()')
a=a.replace("digits[id+'NailSeat']=43","digits[id+'NailSeat']=48;digits[id+'NailPlateLength']=id==='bigtoe'?6:4;digits[id+'NailThickness']=-.038;digits[id+'NailTilt']=[0,-2,-4,-6,-9][names.indexOf(id)]").replace("digits[id+'NailCorners']=c.rounding??18","digits[id+'NailCorners']=(c.rounding??18)-7")
a=a.replace("const gestureLabels=",read('capture-hook.js')+"\nconst gestureLabels=")
Path('all-looks.js').write_text(a,encoding='utf8')
s=read('v2.py')
tail=s[s.index("subprocess.check_call("):].replace("'entry.js'","'all-looks.js'").replace("forma-studio.html","forma-looks.html").replace("'feet.gz'","'legs.gz'")
exec(tail[:tail.index("doc=icons")])
preview=read("catalog.json") if Path("catalog.json").exists() else '{}'
doc=icons(read('shop.in')).replace('/*CSS*/',read('shop.css')).replace('/*CACHE*/',preview).replace('/*EARLY*/','' if app!='shop.js' else read('early.js')).replace('/*APP*/',s)
if app!='shop.js':tail=tail.replace('../outputs/forma-looks.html','test-bake.html')
if 'dev' in sys.argv:tail=tail.replace('../outputs/forma-looks.html','candidate.html')
exec(tail[tail.index("licenses="):])
