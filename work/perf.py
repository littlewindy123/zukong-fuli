exec(open("upgrade.py",encoding="utf8").read().split("patch('original.js'")[0])
patch('original.js',
 ('if(!plates||pk!==plateKey&&!dragStart){',"if(!plates||pk!==plateKey&&(!dragStart||dragStart.edge!==c.edge||dragStart.nailWidth!==c.nailWidth)){"),
 ('let finalPatch,indicesBySide','let finalPatch,indicesBySide,lastFitted'),
 ('const seats=createNailSeats(body)','const seats=createNailSeats(body)'),
 ('if(lastKey!==key){','const moved=lastKey!==key; if(moved){'),
 ('plates.update(patch.positions)\n plates.recolor(look)','if(lastFitted!==plates||moved)plates.update(patch.positions)\n plates.recolor(look)\n if(!moved&&lastFitted===plates)return\n lastFitted=plates'),
 ('rawMesh.geometry.setDrawRange(0,0)','rawMesh.geometry.setDrawRange(0,0);rawMesh.layers.disableAll()'),
 ('tipWarmth:30','tipWarmth:28'))
patch('v2.py',("Path('entry.js').write_text", """a=a.replace('function render(){','''let fineTimer=0,wheeling=0
function render(full=false){
 const low=!full&&(dragStart||anim||spin||touches.size||performance.now()<wheeling)
 const target=low?Math.min(1,695/Math.max(width,height)):Math.min(2,devicePixelRatio*1.35)
 if(renderer.getPixelRatio()!==target)renderer.setPixelRatio(target)
 clearTimeout(fineTimer)
 if(low)fineTimer=setTimeout(()=>{if(!spin&&!anim)render(true)},240)
''').replace('e.preventDefault();zoom=','e.preventDefault();wheeling=performance.now()+160;zoom=').replace("$('#save').onclick=()=>{\\n render()","$('#save').onclick=()=>{\\n render(true)").replace('deform();render();historyUI()','if(dragStart){cancelAnimationFrame(inputFrame);inputFrame=requestAnimationFrame(()=>{deform();render()})}else{deform();render()}historyUI()').replace('let fineTimer=0','let inputFrame=0,fineTimer=0').replace('function finish(){if(dragStart){','function finish(){if(dragStart){cancelAnimationFrame(inputFrame);')
a=a.replace('thumbnails();resize();panel();sync();','thumbnails();panel();deform();resize();historyUI();sync();').replace('new ResizeObserver(resize)','new ResizeObserver(()=>{if(stage.clientWidth!==width||stage.clientHeight!==height)resize()})')
Path('entry.js').write_text"""))
patch('skin.js',('float cavity=clamp(vShade.x','''vec3 local=vec3(abs(p.x),p.yz)*1000.;
   vec2 jointCenter=local.x<153.?vec2(137.,182.):local.x<175.?vec2(166.,183.):local.x<189.?vec2(182.5,171.):local.x<201.?vec2(195.,156.):vec2(205.5,138.);
   vec2 d=local.xz-jointCenter;
   float band=exp(-pow(abs(d.x)/(local.x<153.?8.:5.),2.))*smoothstep(10.,19.,local.y);
   float t=d.y+.23*d.x+.028*d.x*d.x+.34*variation.x;
   float folds=exp(-t*t*4.)+.69*exp(-pow(abs(t-1.6),2.)*5.)+.41*exp(-pow(abs(t+1.48),2.)*4.);
   float tissue=band*folds*(1.-smoothstep(.52,1.35,length(fwidth(local))))*skinSample.y;
   sampleFoot.pigment*=1.-tissue*vec3(.10,.16,.13);
   sampleFoot.relief.slope.z+=.14*band*(t*exp(-t*t*4.)*4.+(t-1.6)*exp(-pow(abs(t-1.6),2.)*5.)*3.)*skinSample.y;
   float cavity=clamp(vShade.x'''))
