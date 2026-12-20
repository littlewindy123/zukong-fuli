import subprocess,imageio_ffmpeg as ff
args=[ff.get_ffmpeg_exe(),'-v','error','-threads','3','-i','../outputs/forma-film.mp4','-an','-vf','scale=144:180:flags=area,format=gray','-pix_fmt','gray','-f','rawvideo','-']
pixels=subprocess.check_output(args)
size=144*180
assert len(pixels)==1920*size
for i in range(5):
 keys=[];d=[]
 for j in range(384):
  x=(i*384+j)*size
  reg=pixels[x+18*144:x+171*144:3]
  keys.append(sum(reg)/len(reg))
  if j:d.append(sum(abs(a-b) for a,b in zip(reg,last))/len(reg))
  last=reg
 print('Portrait',i+1,'Luminance range',round(min(keys),1),round(max(keys),1),'Largest step',round(max(abs(a-b) for a,b in zip(keys[1:],keys)),3),'mean pixel difference',round(sum(d)/len(d),2),'most changed frame',d.index(max(d)),'empty frames',sum(a<50 for a in keys))
 assert min(keys)>52 and sum(d)/len(d)>.05
