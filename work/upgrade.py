from pathlib import Path
def patch(file,*changes):
 t=Path(file).read_text(encoding='utf8')
 for at,b in changes:
  assert at in t,at
  t=t.replace(at,b)
 Path(file).write_text(t,encoding='utf8')
patch('original.js',
 ('tipWarmth:53,knuckleWarmth:38','warmth:47,tipWarmth:30,knuckleWarmth:35'),
 ('archHeight:c.arch*(c.arch<0?.0625:.11)','archHeight:4+c.arch*(c.arch<0?.11:.07)'),
 ('toePacking:Math.max(0,-c.toeGapScale)*.6','toePacking:40-c.toeGapScale*.4'),
 ('ankleWidth:c.anklePadding*.109','ankleWidth:-3+c.anklePadding*.105'),
 ('nailTint:c.nail===0?19:91','nailTint:c.nail===0?34:95'),
 ('toePlateFold:-28','toePlateFold:-10'),
 ('digits[id+\'NailSeat\']=43',"digits[id+'NailSeat']=28"),
 ('for(let j=1;j<p.length;j+=3)if(p[j]>.139)p[j]=.139+Math.min(.006,(p[j]-.139)*.45)',"""for(let j=1;j<p.length;j+=3)if(p[j]>.118){
    const t=p[j]-.118,u=smooth(.118,.185,p[j]),s=Math.sign(p[j-1])
    p[j-1]=(p[j-1]-s*.125)*(1-.105*u)+s*.125
    p[j+1]=p[j+1]*(1-.103*u)+.003*u
    p[j]=.118+.0265*Math.sin(Math.PI*.5*Math.min(t/.053,1))
  }"""),
 ('closeTop(selected,patch.positions)','''for(let j=1;j<patch.positions.length;j+=3){
   if(patch.positions[j]<.140)continue
   const f=smooth(.14,.1445,patch.positions[j])
   if(patch.positions[j]>.14449)patch.positions[j]=.1445
   const vec=new T.Vector3().fromArray(patch.normals,j-1).lerp(new T.Vector3(0,1,0),f*.98).normalize()
   vec.toArray(patch.normals,j-1)
  }
  closeTop(selected,patch.positions)'''),
 ('cap.material.color.copy(skin.color).multiplyScalar(.93)','cap.material.color.copy(skin.color).multiplyScalar(1.01)'),
 ('const yaw=sign*.17','const yaw=sign*.147'))
patch('skin.js',('vec3(.05,-.09,-.07)*distal','vec3(.025,-.042,-.026)*distal'),('vShade.x*1.14','vShade.x*1.43'))
patch('v2.py',("Path('entry.js').write_text", """a=a.replace('az=.82,el=.625','az=.70,el=.66').replace('[[.82,.625]','[[.70,.66]').replace('[0,-half]]','[0,-half],[.29*state.side,1.07]]').replace('let frameId,last','let frameId,last,focus=0').replace('az,el,dx,dy,zoom]','az,el,dx,dy,zoom,focus]').replace('365*width)):1]', '365*width)):i===5?Math.min(3.75,span()*zoom/146,span()*zoom*height/(147*width)):1,i===5?1:0]').replace('renderer.render(scene,cam);compass()','cam.position.addScaledVector(new T.Vector3(0,14-(51-49*Math.abs(Math.sin(el))**6),state.length*.373),focus);cam.updateMatrixWorld();renderer.render(scene,cam);compass()')
a=a.replace('for(let k=0;k<skinN*3;k+=6)','for(let k=0;k<skinN*3;k+=3)').replace('pos[k]+237-offset,pos[k+2]+237-offset,6,6','pos[k]+236-offset,pos[k+2]+236-offset,8,8')
a=a.replace('if(view===2||view===3)','if(view===2||view===3||view===5)').replace('function setView(i){','function setView(i){')
a=a.replace('skin:1,nail:0,finish:40','skin:1,nail:0,finish:52')
a=a.replace('width:96,arch:0','width:94,arch:0')
Path('entry.js').write_text"""),
 ("licenses='","""doc=doc.replace('<button>足底</button>','<button>足底</button><button>趾部</button>').replace('padding:0 10px}#tools','padding:0 8px}#tools').replace('</style>','@media(max-width:375px){#views button{padding:0 6px}#views svg{display:none}}</style>')
licenses='"""))
