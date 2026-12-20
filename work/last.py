from pathlib import Path as P
def s(x):return P(x).read_text(encoding='utf-8-sig')
def w(x,t):P(x).write_text(t,encoding="utf8")
# Build test previews in the private work folder while the interactive version stays available.
b=s('boutique.py').replace('Path(\'all-looks.js\')',"""a=a.replace("digits[id+'NailSeat']=43","digits[id+'NailSeat']=48;digits[id+'NailPlateLength']=id==='bigtoe'?6:4;digits[id+'NailThickness']=-.038;digits[id+'NailTilt']=[0,-2,-4,-6,-9][names.indexOf(id)]").replace("digits[id+'NailCorners']=c.rounding??18","digits[id+'NailCorners']=(c.rounding??18)-7")
Path('all-looks.js')""").replace("exec(tail[tail.index(\"licenses=\"):])","""if app!='shop.js':tail=tail.replace('../outputs/forma-looks.html','test-bake.html')
exec(tail[tail.index("licenses="):])""")
w('boutique.py',b)
w('shoot-final.cjs',s('shoot.cjs').replace('../outputs/forma-looks.html','test-bake.html'))
u=s('shoes.js')
w('shoes-prev.js',u)
u=u.replace('const wrap=[]','''const wrap=[]
  // Intersect the ankle with oblique support planes for a fitted coil.
  // A circular support alone would float in front of a tapered ankle.
  const normals=[]
  for(let j=-6;j<=6;j++)normals.push([cos(j*.128),sin(j*.128)])''')
u=u.replace('wrap.push(V(ax+(distance+2.45)*cc,y,az+(distance+2.45)*ss))','''for(const [co,si] of normals){
    const u=co*cc-si*ss,v=co*ss+si*cc
    let large=-1e8
    for(const p of ankle){
     const d=abs(p.y-y)
     if(d>8.5)continue
     large=max(large,u*(p.x-ax)+v*(p.z-az)-max(0,d-2.6)*.68)
    }
    if(large>10)distance=min(distance,(large+.4)/co)
   }
   const ext=sock?3.35:1.76
   wrap.push(V(ax+(distance+ext)*cc,y,az+(distance+ext)*ss))''')
w('shoes.js',u)
w('softstudio.js',s('softstudio.js').replace('occ=contact(Z,randVal)*.76*','occ=contact(Z,randVal)*.76*(1.-smoothstep(410.,1050.,Z-uRange))*'))
