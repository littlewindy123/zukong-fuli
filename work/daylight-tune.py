from pathlib import Path
def r(n):return Path(n).read_text('utf-8-sig')
def w(n,txt):Path(n).write_text(txt,encoding='utf8')
w('runway.js',r('runway.js').replace('-285,1976,514,1.54,0xfff9f4,.61,1.17,.46,.85,.24','-392,1976,493,1.55,0xfff9f4,.69,1.08,.51,.67,.26'))
s=r('softstudio.js')
s=s.replace('const textile=new T.ShaderMaterial',"""const previewBuffer=new T.WebGLRenderTarget(4,4,{type:capture.texture.type,samples:0})
const textile=new T.ShaderMaterial""").replace("uniforms:{uBase:", "uniforms:{quick:{value:false},uBase:").replace("uniform sampler2D uBase;","uniform bool quick;uniform sampler2D uBase;")
s=s.replace(" float Z=z(st);"," if(!quick){\n float Z=z(st);").replace("vec3(.90,1.,1.)*occ;","vec3(.90,1.,1.)*occ;\n }")
s=s.replace('c-.69','c-.64').replace('vec3(.69))+shoulder/(1.+shoulder*2.77)','vec3(.64))+shoulder/(1.+shoulder*2.53)')
s=s.replace('function studioFrame(){','function studioFrame(quick=false){').replace(' capture.setSize(w,h);',''' const target=quick?previewBuffer:capture
 textile.uniforms.quick.value=quick
 textile.uniforms.uBase.value=target.texture
 target.setSize(w,h);''').replace('renderer.setRenderTarget(capture);','renderer.setRenderTarget(target);')
w('softstudio.js',s)
s=r('shop.js').replace("if(low||!highQuality){renderer.render(scene, cam)}else{studioFrame()}","if(!highQuality){renderer.render(scene, cam)}else{studioFrame(low)}")
w('shop.js',s)
