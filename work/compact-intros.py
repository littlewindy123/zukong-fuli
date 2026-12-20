import subprocess,os,imageio_ffmpeg
from pathlib import Path
exe=imageio_ffmpeg.get_ffmpeg_exe()
for i in range(5):
 p=Path(f'intro{i}.mp4')
 subprocess.check_call([exe,'-loglevel','error','-y','-i',f'drape{i}.mp4','-an','-vf','scale=1296:900:flags=lanczos','-movflags','+faststart','-c:v','libx264','-threads','4','-preset','slow','-crf','22','-g','200','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',str(p)])
 print(i,p.stat().st_size,flush=True)
