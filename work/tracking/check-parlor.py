from pathlib import Path
import json,sys
import numpy as np
base=Path(__file__).resolve().parent
def read(s):
 return json.loads((base/(s+'.json')).read_text(encoding='utf-8-sig'))
q=read('parlor-qa')
assert len(q)==30, len(q)
floor0,glass0={},{}
for cat,keys in [('ground', ['skin','nail','bits']),('mirror',['glass','glN','glD'])]:
 for j,name in enumerate(['skin','nails','accessories']):
    v=np.asarray([entry[keys[j]] for entry in q])
    assert np.min(v)>.025,(cat,name,v)
    (floor0 if cat=='ground' else glass0)[name]=round(v.min(),4)
    print(cat,name,'minimum clearance %.4f'%v.min())
err=max(entry['loop'] for entry in q if not entry['args'][2])
match=max(entry['match'] for entry in q)
assert err<.0002 and match<.000001,(err,match)
f=sum(f['args'][0]+1 for f in q)
duration=read('mirror-tracks')
assert set(duration)=={'unison','velvet'}
for name,act in duration.items():
 poses=np.asarray(act['takes'])
 assert np.max(np.abs(poses[:,:,0]-poses[:,:,-1]))<.0002
 assert np.isfinite(poses).all()
 print(name,len(poses),'looks',poses.shape[2],'control frames for each foot',act['duration'],'seconds')
print(f,'samples on both sides. Maximum loop error',err,'reflect error',match)
(base/'parlor-safety.json').write_text(json.dumps(dict(poses=f,maxLoopDifference=err,reflectedMatrixError=match,floor=floor0,mirror=glass0),indent=2))
