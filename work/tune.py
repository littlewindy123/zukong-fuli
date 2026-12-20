from pathlib import Path
f=Path('legs.py')
s=f.read_text(encoding='utf-8-sig')
s=s[:s.index('swap("function openStudy(i){","function openStudy(i){")')]+'''swap("let previewNatural=false","let previewNatural=true")
swap("setup5();thumbnails();deform();resize();openStudy(0);", """setup5();thumbnails();width=stage.clientWidth;height=stage.clientHeight;renderer.setSize(width,height,false);panel();""")
swap("const prevBare=previewNatural","const prevBare=previewNatural")
swap("target.hidden=false","target.hidden=false;target.scrollTop=0")
swap("const saved=state,other=","const saved=state,other=")
swap("if(boardBusy)return;if(stage.clientWidth", "if(boardBusy)return;if(!$('#gallery').hidden){width=stage.clientWidth;height=stage.clientHeight;renderer.setSize(width,height,false);return}if(stage.clientWidth")
swap("previewNatural=prevBare;current=i;", "previewNatural=prevBare;current=i;")
swap("const viewState=", "const viewState=") if 'const viewState=' in a else None
swap("if(view===2||view===3||view===5)", "if([2,3,5,6,7].includes(view))") if 'if(view===2||view===3||view===5)' in a else None
swap("当前款", "当前款") if '当前款' in a else None
swap("$('#sourceNote').innerHTML=designs[i].basis+designs[i].fit", "$('#sourceNote').innerHTML=designs[i].basis+designs[i].fit")
swap("const surface=swatches('skin',colors,'模型肤色')","const surface=swatches('skin',colors,'模型肤色')")
''' +s[s.index("Path('legs.js').write_text"):]
s='\n'.join(l for l in s.splitlines() if not any(k in l for k in ['const prevBare=previewNatural','const saved=state,other=','previewNatural=prevBare;current=i;', 'const viewState=', "in a else None", 'sourceNote\').innerHTML=', 'surface=swatches']))
f.write_text(s,encoding='utf8')
