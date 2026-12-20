import re,base64,subprocess,pathlib
from pathlib import Path
def icons(s):
 return re.sub(r'@([-a-z0-9]+)@',lambda m:Path('tabler/icons/outline/'+m[1]+'.svg').read_text().strip(),s)
Path('main.js').write_text(icons(Path('app.js').read_text(encoding='utf8')+Path('events.js').read_text(encoding='utf8')),encoding='utf8')
subprocess.check_call(['esbuild/esbuild.exe','main.js','--bundle','--minify','--outfile=bundle.js'])
script=Path('bundle.js').read_text(encoding='utf8').replace('MESH_DATA',base64.b64encode(Path('mesh.bin').read_bytes()).decode())
licenses='\n'.join(Path(f+'/LICENSE').read_text(encoding='utf8') for f in ['upstream','three','tabler'])
doc=icons(Path('index.in').read_text(encoding='utf8')).replace('/*APP*/',script)
Path('../outputs/forma.html').write_text(doc+'\n<!--\nHumanoit 29ef3b4 / Three.js / Tabler Icons\n'+licenses+'\n-->',encoding='utf8')
