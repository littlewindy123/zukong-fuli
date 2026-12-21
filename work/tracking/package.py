from padlift import *
names=['翻转舒展','轻压回落','镜前屈伸','提跟抬掌','大趾回勾']
notes=['开头翻转较快，遮挡的四趾按相邻帧推算。','按 M 切换毛绒凉鞋和素足。足背遮挡处为推算。','用实体和倒影一起估算趾尖抬起的幅度。','按 M 切换凉鞋和素足。鞋带遮挡处为推算。','后脚大趾上抬，前脚基本静止。按 M 切换人字拖和素足。']
summary=[];poses=[];evidence=[]
for i in range(5):
    data=[np.load(f'solve{i}-{row}.npz') for row in range(2)]
    if len(sys.argv)>1:
        data=[padlift(CameraRig(i,row),q,sys.argv[1]) for row,q in enumerate(data)]
    fps=load(f'd{i}-times')['fps']
    frames=data[0]['frames']
    orig=load(f'd{i}-times')['frameTimes']
    fst=int(frames[0]);last=int(frames[-1]);n=len(frames)
    recorded=[np.array(q['values']).round(4).tolist() for q in data]
    cam=data[0]['cam'][:,:2,:].reshape(n,-1).round(6).tolist()
    spins=[q['spin'].round(8).tolist() for q in data]
    info=dict(i=i,name=names[i],note=notes[i],fps=fps,start=fst,end=last,n=n,seconds=round(n/fps,6),size=list(bounds(i)))
    poses.append(dict(**info,tracks=recorded,camera=cam,axes=spins))
    err=[];details=[]
    for q in data:
        vis=q['confidence'][:,:5]>.5
        if i==0 and q is data[0]:
            vis[12:42,1:]=False
        if i==4 and q is data[1]:vis[:,2:]=False
        if i==3 and q is data[1]:vis[:,1:]=False
        detail=np.concatenate([q['ref'][:,:5,:],q['pred'][:,:5,:],vis[...,None]],axis=-1)
        details.append(detail.round(3).tolist())
        err.extend(np.linalg.norm(q['ref'][:,:5,:]-q['pred'][:,:5,:],axis=2)[vis].tolist())
    summary.append(dict(**info,errors=np.round(np.percentile(err,[50,90,99,100]),3).tolist(),points=len(err)))
    evidence.append(details)
save('takes',poses)
save('matched',summary)
save('tracked-points',evidence)
print('times',[(r['start'],r['end'],r['seconds'],r['errors']) for r in summary])
