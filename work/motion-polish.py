from pathlib import Path
def read(p):return Path(p).read_text(encoding='utf-8-sig')
def save(p,s):Path(p).write_text(s,encoding='utf8')
save('runway.js',read('runway.js').replace('const uniforms=skin.userData.settings','defaults[0].arch=36;defaults[0].rise=15\nconst uniforms=skin.userData.settings'))
s=read('shop.js').replace('  if(isThong(s))s.sock=0','  if(i===0&&s.arch===84&&s.rise===40){s.arch=defaults[0].arch;s.rise=defaults[0].rise}\n  if(isThong(s))s.sock=0')
s=s.replace('let motionFrame=0','''let motionFrame=0,orbitX=0,orbitY=0,orbitId=0,orbitTime=0
function easeOrbit(t){
 orbitId=0
 if(!pose||editor.hidden){orbitX=orbitY=orbitTime=0;return}
 const dt=orbitTime?clamp(t-orbitTime,1,50):13
 orbitTime=t
 const k=Math.abs(orbitX)+Math.abs(orbitY)<.001?1:1-Math.exp(-dt/18)
 pose[0]+=orbitX*k;pose[1]=clamp(pose[1]+orbitY*k,.055,1.33)
 orbitX*=1-k;orbitY*=1-k
 if(!acting&&!spinning)render(true)
 if(k<1)orbitId=requestAnimationFrame(easeOrbit)
 else orbitTime=0
}
function clearOrbit(){
 cancelAnimationFrame(orbitId);orbitId=orbitX=orbitY=orbitTime=0
}''')
s=s.replace('function stop(){\n spinning=false','function stop(){\n clearOrbit();spinning=false')
s=s.replace('else{pose[0]-=x*.006;pose[1]=clamp(pose[1]+y*.0048,.055,1.33)}','''else{
  orbitX-=x*.006;orbitY+=y*.0048
  if(!orbitId)orbitId=requestAnimationFrame(easeOrbit)
  return
 }''')
s=s.replace('function open(i,fromBook){','function open(i,fromBook,preview=false){').replace('try{refresh(true)}catch','try{refresh(true);if(preview)$(\'#perform\').click()}catch')
s=s.replace("open(window.formaStart[1],true)}","open(window.formaStart[1],true)}\nelse if(new URLSearchParams(location.search).get('motion')==='1')open(0,true,true)")
s=s.replace("function settleSoon(){\n clearTimeout(settle)\n}\n","").replace(';settleSoon()','').replace(' if(touches.delete(e.pointerId)&&!touches.size)settleSoon()', ' touches.delete(e.pointerId)').replace('settle=0,','').replace('clearTimeout(settle);','').replace(';clearTimeout(settle)','')
save('shop.js',s)
save('verify-turn.cjs',read('verify-turn.cjs').replace('await p.mouse.move(x,453);await snap','await p.mouse.move(x,453);await p.waitForTimeout(200);await snap'))
save('shoot-rtx.cjs',read('shoot-final.cjs').replace("'--use-angle=swiftshader'","'--enable-gpu','--use-angle=d3d11'"))
save('record-build.py',read('boutique.py').replace("Path('all-looks.js').write_text",'''a=a.replace("const gestureLabels=",read('capture-hook.js')+"\\nconst gestureLabels=")
Path('all-looks.js').write_text'''))
