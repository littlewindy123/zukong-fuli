from pathlib import Path as P
def s(x):return P(x).read_text(encoding='utf-8-sig')
def w(x,t):P(x).write_text(t,encoding="utf8")
r=s('runway-v1.js').replace('0xfff6ec,1.78','0xfff8f1,2.44').replace('0xfffafa,1.04','0xe3efff,1.03').replace('set(-6,5,-4)','set(6,2,-4)').replace('0xfff1f0,.42','0xffefea,.32').replace('0xfff8f6,0xffe7dc,.81','0xe4edff,0xf9d4bd,.52').replace('Intensity=.16','Intensity=.198').replace('Intensity=.22','Intensity=.33').replace('set(690,1470,820)','set(-987,1510,696)').replace('const info={...c,side:1','const info={...c,style:c.shoe===1?2:c.style,side:1').replace('1536,1536','2048,2048').replace('sun.shadow.radius=2.8','sun.shadow.radius=2.8;sun.shadow.intensity=.72').replace('const c=state\n display','const c=state\n floorMat.color.set([0xe0d7cb,0xd6d9d4,0xd3cbc2,0xd4d2d5,0xe1cfbd][c.style]);\n display')
w('runway.js',r)
u=s('boutique.py').replace("a+=read('runway.js')+","import sys\napp='bake-hook.js' if 'bake' in sys.argv else 'shop.js'\na=a.replace('toePlateSatin:38','toePlateSatin:22').replace('nailTint:c.nail===0?16:90','nailTint:c.nail===0?11:96').replace('skin.roughness=.677-.0026*c.finish','skin.roughness=.645-.0029*c.finish')\na+=read('softstudio.js')+'\\n'+read('runway.js')+").replace("read('shop.js')","read(app).replace('renderer.render(scene,cam)','studioFrame()')")
w('boutique.py',u)
w('camera.js',s('camera.js').replace('121+H','98+H'))
