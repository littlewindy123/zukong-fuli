from pathlib import Path
import subprocess as sp,os,cv2 as cv,numpy as np,json
cv.setNumThreads(2)
output=Path(os.environ.get('FORMA_OUTPUT','../outputs'))
output.mkdir(exist_ok=True,parents=True)
silent=output/'forma-night-silent.mp4'
movie=output/'forma-night.mp4'
ff=os.environ.get('FFMPEG','ffmpeg')
opt=[ff,'-nostdin','-hide_banner','-loglevel','error','-y']
meta=['-metadata','title=Forma · 夜色','-metadata','artist=Forma','-movflags','+faststart']
alpha=json.loads(Path('proof/opacity.json').read_text('utf-8'))
assert len(alpha)==1080 and min(alpha)==0 and max(alpha)==1
empty=bytes(1080*320*4)
with sp.Popen(opt+['-i','film/picture.mp4','-f','rawvideo','-pixel_format','bgra','-video_size','1080x320','-framerate','60','-i','pipe:0','-filter_complex','[1:v]scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuva420p[mark];[0:v][mark]overlay=0:1030:format=yuv420:shortest=1[final]','-map','[final]','-an','-threads','5','-c:v','libx264','-profile:v','high','-preset','fast','-crf','16','-pix_fmt','yuv420p','-g','120','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709']+meta+[str(silent)],stdin=sp.PIPE) as proc:
 for i,k in enumerate(alpha):
  if k<.001:proc.stdin.write(empty)
  else:
   layer=cv.imread('proof/titles/'+str(i)+'.png',cv.IMREAD_UNCHANGED)
   assert layer.shape==(320,1080,4),i
   proc.stdin.write(layer.data)
 proc.stdin.close()
 assert proc.wait()==0
sp.run(opt+['-i',str(silent),'-i','film/score.wav','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k','-ar','48000','-t','18']+meta+[str(movie)],check=True)
sp.run(opt+['-i',str(movie),'-ss','0.48','-frames:v','1','-vf','scale=in_color_matrix=bt709:out_color_matrix=bt601:out_range=full','-q:v','2',str(output/'forma-night-cover.jpg')],check=True)
(output/'forma-night-X.txt').write_text('灯光暗下来以后，连脚尖也慢了半拍。🌙\n\n《夜色》｜Forma 三维动画，18 秒循环。\n你在哪一秒停住了？\n\n#3D #WebGL #足控\n',encoding='utf-8',newline='\n')
print(movie.stat().st_size,silent.stat().st_size)
