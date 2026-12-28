"""Run with a factory startup after window-check.cjs. Test skin, omit nail beds."""
import bpy,os,json
from pathlib import Path
import numpy as np
from mathutils.bvhtree import BVHTree
base=Path(os.environ['USER_TMP'])
data=json.loads((base/'day-samples.json').read_text())
tri=np.fromfile(base/'day-faces.bin','<u4').reshape(-1,3)
ids=np.fromfile(base/'day-ids.bin','<u4')
assert len(ids)==data['n'] and tri.max()==len(ids)-1
sides=data.get('sides',[1])
pts=np.memmap(base/'day-samples.bin',mode='r',dtype='<f').reshape(-1,len(sides),len(ids),3)
assert len(pts)==len(data['samples'])
report=[]
poly=tri.tolist()
for j,(frames,s) in enumerate(zip(pts,data['samples'])):
    trees=[]
    tests=[]
    for i,p in enumerate(frames):
        tree=BVHTree.FromPolygons((p*.01).tolist(),poly,all_triangles=True)
        trees.append(tree)
        hits=[(a,b) for a,b in tree.overlap(tree) if a<b and not any(k in poly[b] for k in poly[a])]
        evidence=[]
        if hits:
            sample=tri[np.asarray(hits)]
            # Locate collisions on the static first frame, not the curled one.
            v=pts[0,i][sample].mean(axis=(1,2))
            evidence=[np.round(a.astype(float),2).tolist() for a in (v.min(0),v.max(0))]
            print(j,s['mode'],'%.4f'%s['t'],sides[i],len(hits),evidence,flush=True)
        row=dict(side=sides[i],overlaps=len(hits),bounds=evidence)
        if hits:row['triangles']=ids[tri[np.asarray(hits[:4])]].tolist()
        tests.append(row)
    pair=0
    if len(trees)==2:
        pair=len(trees[0].overlap(trees[1]))
        if pair:print('pair',j,s['mode'],'%.4f'%s['t'],pair,flush=True)
    report.append({**s,'overlaps':sum(a['overlaps'] for a in tests)+pair,'feet':tests,'pair':pair})
(base/'day-check.json').write_text(json.dumps(report,indent=1))
print('checked',len(pts),'poses, failures',sum(int(s['overlaps']>0) for s in report),flush=True)
