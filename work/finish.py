exec(open('refine.py',encoding='utf8').read().split("patch('model.py'")[0])
patch("app.js",
 ('const plane=new','const underside=new T.DirectionalLight(0xfff4ee,0);underside.position.set(3,-6,2);scene.add(underside)\nconst plane=new'),
 ('const r=span()/2','underside.intensity=2.6*smooth(0,-.96,el)\n const r=span()/2'),
 ('smooth(joint+1,joint+14,z)','smooth(joint-1,joint+17,z)'),
 ('gap*(.8+2.75*q)+dilation*18','gap*(.68+2.2*q)+dilation*16'),
 ('const gap=(gapFactor(c,Math.min(3,i))-1)','let gap=gapFactor(c,Math.min(3,i))-1;if(gap<0)gap*=.42'),
 ('cam,az,el,r,dx*r*2/width,(dy+(height>490?15:6))*r*2/width','cam,az,el,r,dx*r*2/width,(dy+(height>490?14:4))*r*2/width'),
 ('const renderer=new','if(!canvas.getContext("webgl2",{alpha:true,antialias:true,preserveDrawingBuffer:true})){stage.innerHTML="<div style=\'margin:15% 10%\'>此视图需要 WebGL 2。请在桌面 Chrome 或 Edge 中开启图形加速后重新打开。</div>";throw Error("No WebGL 2")}\nconst renderer=new'))
patch('index.in',('#views button{height:34px','#views button{transition:none;height:34px'))
