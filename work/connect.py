from pathlib import Path as P
def s(n):
 b=P("render-stable")
 b.mkdir(exist_ok=True)
 if not (b/n).exists():(b/n).write_bytes(P(n).read_bytes())
 return (b/n).read_text('utf-8-sig')
def w(n,t):P(n).write_text(t,encoding='utf8')
u=s('boutique.py').replace("read('foot-exercise.js')+","read('foot-exercise.js')+'\\n'+read('heel-motion.js')+").replace("read(app).replace('renderer.render", "read(app).replace('/*PERFORM*/',read('perform.js')).replace('renderer.render")
w("boutique.py",u)
u=s("shop.in").replace('<button>肤色与甲色</button>','<button>肤色与甲色</button><button>动作</button>').replace('id="toolrow"', 'id="toolrow"')
u=u.replace('<div id="views"', '<button id="perform" title="播放或暂停足部动作">@player-play@<span>播放动作</span></button><div id="views"')
w("shop.in",u)
w("shop.css",s("shop.css")+"""
#perform{position:absolute;right:23px;top:73px;min-height:40px;border:1px solid #e3dcd5;border-radius:10px;color:#4f413a;background:#fffdfaf2;box-shadow:0 4px 15px #4431240d;font-size:13px}
#perform:hover{background:#fff}#perform.active{background:#493733;color:white}
#perform.active svg{display:none}#perform.active:before{content:'';height:12px;width:5px;border:solid currentColor;border-width:0 3px}
#scrub{margin:28px 0 18px;padding:16px;background:#f6f0eb;border-radius:12px}
#scrub .row{margin:0 0 10px}
#scrub output{font-variant-numeric:tabular-nums}
.player{display:grid;grid-template-columns:1fr 1.2fr 1fr;gap:3px;margin-top:14px}.player button{font-size:13px;padding:0 4px}
#tabs button{padding:0 3px}
#playRate,#toStart{min-height:32px;padding:0 12px}
@media(max-width:800px){#perform{right:10px;top:55px;padding:0 9px;font-size:12px;min-height:34px}}
@media(max-width:480px){#perform{right:9px;top:57px}#perform span{display:none}#perform.active{width:38px}}
""")
u=s("shop.js").replace('function settings(){','/*PERFORM*/\nfunction settings(){').replace('box.innerHTML=tab===0?', 'box.innerHTML=tab===4?motionHTML():tab===0?')
u=u.replace('function rebuild(){\n needsBuild','function rebuild(){\n if(raiseFoot||acting||shoeSnapshot){stopAction();if(tab===4)settings()}\n needsBuild')
u=u.replace(' commit();tab=i;settings()', ' if(tab===4&&i===4)return\n if(tab===4)stopAction()\n commit();tab=i;settings()').replace(' else if(i===0||i===3)frame(0)',' else if(i===0||i===3)frame(0)\n else if(i===4){frame(3);syncMotion()}')
u=u.replace('function open(i,fromBook){','function open(i,fromBook){\n if(tab===4)stopAction()').replace('function home(){','function home(){\n if(tab===4)stopAction()')
u=u.replace(' commit();stop();render()\n const output',' commit();stop();pauseAction();render()\n const output')
u=u.replace("if(!editor.hidden&&e.key.toLowerCase()==='f')", "if(!editor.hidden&&e.code==='Space'&&!e.target.closest('button,input')){e.preventDefault();$('#perform').click()}\n if(!editor.hidden&&e.key.toLowerCase()==='f')")
u=u.replace('if(editor.hidden||ticket!==loadId)return','if(editor.hidden||ticket!==loadId)return')
w("shop.js",u)
u=s('dermis.js').replace('legMask*.93','legMask*.79').replace('vec3(.09))*1.62','vec3(.09))*2.2').replace('legMask*.66','legMask*.52')
w('dermis.js',u)
u=s('softstudio.js').replace('outgoingLight*=shade*mix', '''// Blend out high, distant casters, retaining the contact with the ground.
 float under=mix(.0,.28,smoothstep(130.,450.,length(q)));
 outgoingLight=mix(outgoingLight,diffuseColor.rgb*.93,under);
 outgoingLight*=shade*mix''')
w('softstudio.js',u)
