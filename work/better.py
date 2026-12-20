from pathlib import Path
def get(f):return Path(f).read_text(encoding="utf-8-sig")
def save(f,s):Path(f).write_text(s,encoding="utf8")
a=get('morph.js')
a=a[:a.index('  if(y>reach')] + a[a.index('  p[j]=s*u'):]
a=a.replace('*.000085','*.000125').replace('*.000071','*.000090')
a=a[:a.index('  if(Math.max(ref')]+' }\n return {index:new T.Uint32BufferAttribute(ids,1)}\n}\n'
save('morph.js',a)
s=get('legs.py').replace('v3-cache','v4-cache').replace("Path('legs.js').write_text",'''a=cut(a,'function closeTop(','surface.frustumCulled=',read('cross.js')+'\\n')
swap('lines.frustumCulled=false','lines.material.clippingPlanes=[trimPlane];lines.frustumCulled=false')
swap("cap.material.color.copy(skin.color).multiplyScalar(1.01)","cap.material.color.copy(skin.color).multiplyScalar(.95)")
swap("bank.size>45","bank.size>95")
swap("previewNatural=neutral;sync();setView","previewNatural=neutral;sync();setView")
swap("$('#backToEdit').onclick=()=>{$('#gallery').hidden=true;openStudy(current)}","$('#backToEdit').onclick=()=>{$('#gallery').hidden=true;previewNatural=neutral;openStudy(current);setView([0,1,2,5,6,7][boardAngle])}")
swap("{$('#gallery').hidden=true;openStudy(+e.key-1)}","{const visible=!$('#gallery').hidden;$('#gallery').hidden=true;if(visible)previewNatural=neutral;openStudy(+e.key-1);if(visible)setView([0,1,2,5,6,7][boardAngle])}")
swap("if(view===2||view===3||view===5)","if([2,3,5,6,7].includes(view))")
swap("$('#compare').onclick=compare","$('#compare').onclick=()=>{neutral=previewNatural;boardAngle=extent?extent+3:([0,1,2,2,0,3][view]||0);compare()}")
swap("openStudy(+b.dataset.i);previewNatural=neutral;sync();","previewNatural=neutral;openStudy(+b.dataset.i);")
swap("function openStudy(i){","function openStudy(i){")
swap("let previewNatural=false","let previewNatural=true")
swap("const editing=state;if(previewNatural&&!boardBusy)","const editing=state;if(previewNatural&&!boardBusy)")
swap("else if(", "else if(") if "else if(" in a else None
swap("if(filtered)", "if(filtered)") if 'if(filtered)' in a else None
a=a.replace("all('#gallery [data-i]').forEach", "all('#gallery [data-i]').forEach")
Path('legs.js').write_text''')
save('legs.py',s)
s=get('legs-test.cjs').replace('v3-cache','v4-cache').replace("snap('leg","snap('final").replace("1420,height:922","1420,height:990")
save("final-test.cjs",s)
