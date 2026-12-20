from anchors import *
def compare(i,tag='r',frame_ids=None):
    summary=load(f'{tag}{i}-eval')
    ids=[int(n) for n in summary['records']]
    ts=takes[i]
    z=summary['size']
    w,h=bounds(i)
    x0,y0,w0,h0=[(0,30,262,342),(0,0,322,403),(200,21,192,215),(0,199,323,231),(0,16,323,347)][i]
    ratio=[.78,.75,1.25,.83,.81][i]
    outW,outH=int(w0*ratio),int(h0*ratio)
    desired=frame_ids or [[0,16,21,30,37,42,60,91,152,239,264,305],[178,196,222,246],[0,32,131,137,162,183,218,241],[105,128,150,164,168,175,201,230],[0,32,53,58]][i]
    data=[np.load(f'solve{i}-{r}.npz') for r in [0,1]]
    err=[];low=[];near=[];spread=[];tiles=[]
    for k,entries in summary['records'].items():
        n=int(k)
        for row,e in enumerate(entries):
            uv=np.array(e['xy'])/z;pred=data[row]['pred'][n-ts['start'],:5]
            err.append(np.max(abs(uv-pred)))
            low.append(e['ground'])
            near.append(e['low'])
            spread.append(min(e['gap']))
    for n,src in frames(i,min(desired),max(desired),size=z):
        if n not in desired:continue
        model=cv.imread(f'{tag}{i}-{n}.jpg')
        def area(a):return cv.resize(a[z*y0:z*(y0+h0),z*x0:z*(x0+w0)],(outW,outH),interpolation=cv.INTER_AREA)
        tile=np.hstack([area(src),area(model)])
        cv.rectangle(tile,(0,0),(38,15),(5,5,8),-1)
        cv.putText(tile,str(n),(3,12),cv.FONT_HERSHEY_SIMPLEX,.42,(255,255,255),1,cv.LINE_AA)
        tile=np.pad(tile,((0,2),(0,4),(0,0)),constant_values=38)
        tiles.append(tile)
    cols=3 if i==0 and len(desired)%3==0 else (2 if len(desired)%2==0 else 1)
    cv.imwrite(f'{tag}{i}-proof.jpg',np.vstack([np.hstack(tiles[j:j+cols]) for j in range(0,len(tiles),cols)]),[cv.IMWRITE_JPEG_QUALITY,95])
    print('compare',i,'world-image agreement',round(float(max(err)),4),'floor',np.round([min(low),max(low)],2),'glass',min(near),'gaps min',min(spread))
if __name__=='__main__':
    for n in sys.argv[1:]:
        compare(int(n[-1]),n[:-1] or 'r')
