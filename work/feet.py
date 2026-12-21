from pathlib import Path
import sys,json,base64,subprocess,re
def read(p):return Path(p).read_text(encoding='utf-8-sig')
raw=read('boutique.py')
exec(raw.split("a+=read('scattering.js')")[0])
a+=read('scattering.js')+'\n'+read('softstudio.js').replace('/*WINDOW_FILM*/',read('window-film.glsl'))+'\n'+read('runway.js')+'\n'+read('camera.js')+'\n'+read('foot-exercise.js')+'\n'+read('heel-motion.js')+'\n'
exec(raw[raw.index('a=a.replace("digits[id+'):raw.index("Path('all-looks.js').write_text")])
a=a.replace("const defaults=designs.map","const outfitted=designs.map").replace("defaults[","outfitted[").replace("const uniforms=skin.userData.settings",read("bare-bases.js")+"\n"+read("fine-shapes.js")+"\nconst uniforms=skin.userData.settings")
a=a.replace("setLights(0);sun.target", "setLights(0);sun.target")
a=a.replace('cam.focus=clamp(945','portraitLight(a,e);cam.focus=clamp(945').replace('nailTint:c.nail===0?11:96','nailTint:c.nail===0?29:96')
a=a.replace('Math.min(2,support[0])','Math.min(4,support[0])')
a=a.replace('toeBaseFullness:35,littleToeCurve:46','toeBaseFullness:c.baseVolume??45,littleToeCurve:c.pinky??52').replace("skinTone.set(c.relief*.01,c.flush*.012,c.seed,0)","skinTone.set(c.relief*.01,c.flush*.010,c.seed,c.style)")
a=a.replace("digits[id+'NailPlateLength']=id==='bigtoe'?6:4","digits[id+'NailPlateLength']=id==='bigtoe'?7:6").replace('polishPower:24','polishPower:c.nail===0?7:11')
a=a.replace("add(root.children[0]);root.children[2].children.forEach(add)","add(root.children[0]);root.children[2].children.forEach(add)")
a=a[:a.index(" for(let id of names){")]+ " placePlates(digits,c)\n"+a[a.index(" const key=JSON.stringify({...c,extent"):]
a=a.replace('import {makeHosiery}', 'import {makeHosiery,contour as sleeveContour}')
a+=read('nail-rim.js')+'\n'+read('bare-light.js').replace('/*CUTICLE*/',read('cuticle.glsl')).replace('/*PLANTAR_BEND*/',read('plantar-bend.glsl')).replace('/*PLANTAR_LIGHT*/',read('plantar-light.glsl')).replace('/*TOE_COLOUR*/',read('toe-sheen.glsl')).replace('/*BLACKWORK*/',read('blackwork.glsl'))+'\n'+read('bare-motion.js')+'\n'+read('ornament-lib.js').replace('/*INDEX_SKIN*/',read('ornament-picking.js'))+'\n'+read('cross-section.js')+'\n'+read('shoreline.js')+'\n'+read('sleeve.js')+'\n'+read('ornament-works.js')+'\n'+read('choreography.js')+'\n'+read('suspension.js')+'\n'+read('wine-gel.js')+'\n'+read('surface.js').replace('/*LAQUER_HIGHLIGHTS*/',read('lacquer.glsl'))+'\n'+read('horizon.js')+'\n'+read('optics.js')+'\n'
a=a.replace("skin.roughness=.645-.0029*c.finish", "skin.roughness=.665-.00282*c.finish")
a=a.replace('toePlateContact:68','toePlateContact:31').replace('toePlateFold:-10','toePlateFold:-25')
a=a.replace('cuticleWarmth:72,nailOcclusion:54,toeOcclusion:56','cuticleWarmth:28,nailOcclusion:24,toeOcclusion:25,tipWarmth:18,knuckleWarmth:18,soleWarmth:18,warmth:23')
a=a.replace('veinColor:124,veinRelief:86','veinColor:78,veinRelief:68').replace('wrinkles:125,pigment:107','wrinkles:79,pigment:80')
a=a.replace('sample.set(.126,.0106*c.texture,.010*c.texture,.019*c.texture)','sample.set(.118,.0102*c.texture,.0092*c.texture,.0122*c.texture)')
a=a.replace('sun.target.position.set(0,356,0)','sun.target.position.set(0,87,0)')
a=a.replace("ankleHollow:c.relief*.64","ankleHollow:c.relief*.43").replace("tendon:30+c.relief*1.25","tendon:28+c.relief*1.07")
a=a.replace("const shoeGroup=makeShoes(T,info)","const shoeGroup=new T.Group()").replace("const hosiery=makeHosiery(T,info)","const hosiery=new T.Group()")
a=a.replace("const shad=shadowPatch(sole,originalIndex,off,c.shoe)","const shad=new T.Group()")
a=re.sub(r' groupDress=makeSkirt.*',' groupDress=new T.Group();groupDress.userData.dispose=()=>{}',a)
a=a.replace("[0xe0d7cb,0xd6d9d4,0xd3cbc2,0xd4d2d5,0xe1cfbd][c.style]","[0xe0d7cb,0xe1c6b9,0xd3cbc2,0xc2a390,0xb4c3c5][c.style]")
a=a.replace('./dermis.js','./dermis-portraits.js')
a=re.sub(r'stage.innerHTML=.*?;throw Error\("No WebGL 2"\)','throw Error("No WebGL 2")',a)
a+=read('calf-silhouette.js')+'\n'+read('reference-mirror.js')+'\n'
a+=read('free-pads.js').replace('/*SOLE_MARKS*/[]',read('tracking/sole-marks.json'))+'\n'
a+=read('photo-test.js')+'\n'+read('toe-performance.js')+'\n'+read('contact-lock.js')+'\n'
a+=read('motion-library.js').replace('/*REPERTOIRE*/[]',read('motion-list.json'))+'\n'
a+=read('alcove-focus.js')+'\n'+read('motion-saved.js').replace('/*SAVED_TAKES*/{}',read('tracking/saved-tracks.json')).replace('/*ALCOVE*/{}',read('tracking/poise-tracks.json'))+'\n'
a+=read('motion-floor.js').replace('/*FLOOR_TRACKS*/{}',read('tracking/floor-tracks.json'))+'\n'
a+=read('pane-room.js')+'\n'+read('motion-mist.js').replace('/*MIST_TAKES*/{}',read('tracking/dew-tracks.json'))+'\n'
a+=read('motion-parlor.js').replace('/*PARLOR_TAKES*/{}',read('tracking/mirror-tracks.json'))+'\n'
a+=read('onyx.js')+'\n'+read('plush.js')+'\n'+read('wedge.js')+'\n'+read('take-motion.js').replace('/*VIDEO_TAKES*/[]',read('tracking/takes.json'))+'\n'
a+='const photoPostures='+read('photos-final.json')+'\n'+read('pose-viewer.js')+'\n'+read('gesture-camera.js')+'\n'
if 'study' in sys.argv:
 a=a.replace(' portraitLight(0,0);lightStage(cfg.i,0,0,0,w,h)',' if(window.calibratePane)return;\n portraitLight(0,0);lightStage(cfg.i,0,0,0,w,h)')
 a=a.replace('function contactPass(){','function contactPass(){if(window.calibratePane)return;')
 a+=read('hang-hook.js')+'\n'+read('fitting-poses.js')+'\n'+read('posture-solver.js')+'\n'+read('surface-survey.js')+'\n'+read('collision-study.js')+'\n'+read('step-study.js')+'\n'+read('tracking/rig-sample.js')+'\n'+read('tracking/studio-print.js')+'\n'+read('tracking/change-audit.js')+'\n'+read('tracking/contact-probe.js')+'\n'+read('tracking/ground-audit.js')+'\n'+read('tracking/plate-debug.js')+'\n'+read('tracking/sole-calibrate.js')+'\n'+read('tracking/support04.js')+"\n}\nstart().catch(e=>console.error(e.stack))"
 doc='<!DOCTYPE html><meta charset=utf-8><section id="stage"><canvas id="viewport"></canvas></section><script>/*APP*/</script>'
else:
 a+=read('bare-ui.js').replace('/*RECORD*/',read('record-hook.js') if 'record' in sys.argv else '')
 credits=[dict(re.findall(r"(title|author|id|likes|note):'([^']*)'",line)) for line in read('bare-bases.js').splitlines() if line.lstrip().startswith('{title:')]
 assert len(credits)==5
 clips=[base64.b64encode(Path(f'intro{i}.mp4').read_bytes()).decode() for i in range(5)] if Path('intro4.mp4').exists() else []
 controls=read('curator.js').replace('/*MOVE_UI*/',read('library-controls.js').replace('/*MOTION_LIST*/[]',read('motion-list.json')).replace('/*SUMMARY*/[]',read('tracking/matched.json'))).replace('/*PRELUDE*/',read('prelude.js').replace('/*WARM_SCENES*/{}',read('tracking/first-frames.json') if Path('tracking/first-frames.json').exists() else '{}').replace('/*INTRO_DATA*/[]',json.dumps(clips)).replace('/*MOTION_STILLS*/[]',read('motion-stills.json') if Path('motion-stills.json').exists() else '[]'))
 doc=icons(read('bare.in').replace('<!--PROOFS-->',read('library.in')+read('sync.in')+read('pair-dialog.in')).replace('/*CURATOR*/',controls)).replace('/*PROFILES*/',json.dumps(credits,ensure_ascii=False)).replace('/*CSS*/',read('bare.css')+'\n'+read('pair.css')+'\n'+read('pose-viewer.css')+'\n'+read('gesture.css')+'\n'+read('library.css')+'\n'+read('sync.css')).replace('/*CACHE*/',read('shapes.json') if Path('shapes.json').exists() else '{}')
 doc=doc.replace('/*PROOF_JS*/',read('pair.js').replace('/*SLIDES*/[]',read('pair-cards.json')))
 paired=[base64.b64encode(Path(f'tracking/paired{i}.mp4').read_bytes()).decode() for i in range(5)]
 variants={}
 for idx in (1,3,4):
  variants[idx]=len(paired)
  paired.append(base64.b64encode(Path(f'tracking/paired{idx}-clear.mp4').read_bytes()).decode())
 sync=read('sync.js').replace('/*SHOE_LOOKS*/{}',json.dumps(variants)).replace('/*WEDGE_MARKS*/[]',read('tracking/wedge-marks.json')).replace('/*PAIRED*/[]',json.dumps(paired)).replace('/*SUMMARY*/[]',read('tracking/matched.json')).replace('/*TRACKED*/[]',read('tracking/tracked-points.json'))
 doc=doc.replace('/*SYNC_JS*/',sync)
if 'timed' in sys.argv:
 exec(read('tracking/boot_probe.py'))
 a=inject(a)
Path('bare-entry.js').write_text(a,encoding='utf-8')
b=read('v2.py');b=b[b.index("subprocess.check_call("):].replace("'entry.js'","'bare-entry.js'").replace('out.js','bare-out.js').replace("'feet.gz'","'legs.gz'")
exec(b[:b.index("doc=icons")])
doc=doc.replace('/*APP*/',s)
dest='study.html' if 'study' in sys.argv else 'record.html' if 'record' in sys.argv else 'test-feet.html' if 'dev' in sys.argv else '../outputs/forma-feet.html'
if 'timed' in sys.argv:
 import os
 dest=(Path(os.environ['TEMP'])/'bench.html').as_posix()
exec(b[b.index('licenses='):].replace('../outputs/forma-studio.html',dest))
print(dest,Path(dest).stat().st_size)
