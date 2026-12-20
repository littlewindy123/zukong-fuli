def inject(a):
 a=a.replace("async function start(){", """const stampNow=s=>{(window.timers=window.timers||[]).push([s,Math.round(performance.now())])}
stampNow('loaded JS')
async function start(){stampNow('started')""")
 def put(marker,name,suffix=''):
    nonlocal a
    assert marker in a, marker
    a=a.replace(marker,"stampNow('"+name+"'"+suffix+");"+marker,1)
 for marker,name in [("const renderer=new T.WebGLRenderer","start GL"),("const body=JSON.parse","GL context"),("body.nailMask=","rig decoded"),("const skin=await material()","dermis start"),("const initialBuild=skin.","dermis end"),("const ui=window.portraitUI","setup done"),("await openExhibition()","open"),("const compiled=renderer.compileAsync","compile"),("const waiting=[...new Set","submit"),("await compiled","wait shader"),("appTime=ui.previewTime()","shader ready"),("updateSize()\n updatePose(1/60)","first render"),("const preview=ui.previewTime()","first frame"),("ui.ready({change","ready")]:
    put(marker,name)
 a=a.replace(" buildLook()\n rig=stageRig();polishSet();rig.jewels=createJewels(rig,i)",""" stampNow('fit '+i);buildLook()
 stampNow('rig '+i);rig=stageRig();polishSet();stampNow('jewel '+i);rig.jewels=createJewels(rig,i);stampNow('profile '+i)""")
 a=a.replace("laceStocking(side,k)\n        return","stampNow('garment '+k);laceStocking(side,k);stampNow('fitted '+k)\n        return")
 return a
