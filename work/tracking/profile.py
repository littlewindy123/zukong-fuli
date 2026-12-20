from pathlib import Path
def read(f):return Path(f).read_text(encoding='utf-8-sig')
def write(f,s):Path(f).write_text(s,encoding='utf-8')
raw=read('feet.py')
raw=raw[:raw.index("Path('bare-entry.js').write_text")]
exec(raw)
spots=[
'const renderer=new T.WebGLRenderer','const body=JSON.parse','body.nailMask=createNailMask','const sculpt=createDigitSculpt(body)','const n=body.anchor','const skin=await material()', 'const datum=', 'const seats=createNailSeats(body)','const probe=new T.PMREMGenerator', 'const textile=','const lut=diffusionLut', 'async function openExhibition(){',
' const frame=sculpt(restFrame,digits)','  sculptDetail.update({positions:p,digits})','  shapeBody(p,c,extent)','  const nn=normals','  reconstruct(patch,p,nn,fade)','  plates=createToePlates',' const seated=seats.update',' const ix=sign===1?0:1',' studioFit();',' const p=geom.attributes.position.array,mat=model.matrixWorld', ' pressInsole(originalPoints);', ' const sole=warp(originalPoints.slice()', ' buildLook()\n rig=stageRig();',' rig=stageRig();','polishSet();rig.jewels','rig.jewels=createJewels(rig,i)',' profileCache.set(key,','  const old=renderer.getRenderTarget()\n  if(highQuality)','  await compiled',' if(ui.failed)return\n await waitPaint()',' updatePose(1/60)\n await waitPaint()',' const preview=ui.previewTime()', ' ui.ready({change:cut']
for k,spot in enumerate(spots):
 if spot not in a:print('missing',k,spot)
 else:a=a.replace(spot,('\nbench('+str(k)+');' if spot[0] in ' ac' else 'bench('+str(k)+');')+spot,1)
a=a.replace("async function start(){","async function start(){\nconst bench=i=>{console.log('B',i,Math.round(performance.now()))};bench(-1)\n")
write('tracking/markers.txt','\n'.join([str(k)+' '+x.replace(chr(10),' ').strip()[:19] for k,x in enumerate(spots)]))
b=read('feet.py')
b=b[b.index("Path('bare-entry.js').write_text"):].replace("dest='study.html'","dest='profile.html'").replace("else 'test-feet.html'","else 'profile.html'")
exec(b)
