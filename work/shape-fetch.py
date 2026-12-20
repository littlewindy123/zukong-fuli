from pathlib import Path
import urllib.request as r, concurrent.futures
import sys
urls=sys.argv[1:]
def get(i):
 try:
  with r.urlopen(urls[i],timeout=12) as q:
   if 'image' in q.info()['Content-Type']: 
    data=q.read();Path('shaperef%d.jpg'%i).write_bytes(data);print(i,len(data),q.info()['Content-Type'])
 except Exception as e:print(i,str(e)[:70])
with concurrent.futures.ThreadPoolExecutor(5) as pool:list(pool.map(get,range(len(urls))))
