from pathlib import Path as P
def s(x):return P(x).read_text(encoding='utf-8-sig')
def w(x,t):P(x).write_text(t,encoding="utf8")
j=s('shop.js')
r=s('runway.js')
header=r[r.index('const styleTable='):r.index('const defaults=')]
early=j[j.index('const photos='):j.index('const slots=')]+j[j.index('function album()'):j.index("$('#switch').innerHTML")]
w('early.js',"""(()=>{
 const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
 let sheet=0
 const same=()=>true,slots=[],defaults=[]
 const open=i=>{window.formaStart=[sheet,i];$('#notify').hidden=false;$('#notify').textContent=window.formaProblem?'当前浏览器可浏览图册。交互编辑需要 WebGL 2。':'正在准备 3D 试穿…'}
 """+header+early+"""
 album()
})()
""")
j=j.replace('album()\n})()','''if(window.formaStart)sheet=window.formaStart[0]
else sheet=Math.max(0,all('#chooser button').findIndex(b=>b.classList.contains('active')))
album()
if(window.formaStart){$('#notify').hidden=true;open(window.formaStart[1],true)}
})()''').replace(' console.error(e.stack)',' window.formaProblem=true; console.error(e.stack)')
j=j.replace('const touches=new Map()',"""const touches=new Map()
let lighting=0
$('#light').onclick=()=>{
 lighting=(lighting+1)%3
 $('#light span').textContent=['窗边日光','柔和阴天','暖色夕阳'][lighting]
 const [x,y,z,p,clr,rim,fill,amount]=[[-987,1510,696,2.24,0xfff8f1,1.03,.61,.63],[610,1210,1530,1.52,0xf2f4ff,.74,1.09,.41],[-1450,1023,689,2.64,0xffe4ca,.94,.72,.81]][lighting]
 sun.position.set(x,y,z);sun.intensity=p;sun.color.setHex(clr);sun.shadow.intensity=amount;back.intensity=rim
 scene.children.find(c=>c.isHemisphereLight).intensity=fill
 renderer.shadowMap.needsUpdate=true
 render()
}""").replace("const spanY=[411,1242,387,392,709]","const spanY=[417,1256,438,392,734]")
j=j.replace("pose[1]+y*.007,.035,1.49","pose[1]+y*.007,.055,1.33")
j=j.replace("document.getElementById('notify')","document.getElementById('notify')").replace('无法启动 3D 预览，请检查浏览器的 WebGL 2 图形加速。','图册可正常浏览。3D 编辑需要支持 WebGL 2 的浏览器。')
w('shop.js',j)
w('shop.in',s('shop.in').replace('<script>/*APP*/', '<script>/*EARLY*/</script><script>/*APP*/').replace('选择一套即可旋转查看、换装与调整腿型。','点入任意一套，旋转 3D 模型、换装或调整腿脚。').replace('<div id="toolrow">','<button id="light" title="切换光线">@sun@ <span>窗边日光</span></button><div id="toolrow">').replace('鞋型和配饰参考下列公开作品的可见画面。','图册展示由同一网页渲染器生成的静态预览。进入编辑器后可实时查看模型，拖动时降低采样，松开后恢复高画质。使用 Humanoit 足型系统、Epic 身体网格和皮肤纹理，仅供本机试用。鞋型和配饰参考下列公开作品的可见画面。'))
w('shop.css',s('shop.css')+'''
#light{position:absolute;top:21px;right:23px;min-height:41px;border:1px solid #e3dcd5;border-radius:10px;color:#4f413a;background:#fffdfaf2;box-shadow:0 4px 15px #4431240d;font-size:13px}
#light:hover{background:#fff}
@media(max-width:800px){#light{top:11px;right:10px;font-size:12px;min-height:36px;padding:0 9px}}
@media(max-width:355px){#light span{display:none}}
''')
w('boutique.py',s('boutique.py').replace(".replace('/*APP*/',s)",".replace('/*EARLY*/','' if app!='shop.js' else read('early.js')).replace('/*APP*/',s)"))
