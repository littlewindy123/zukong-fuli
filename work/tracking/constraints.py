from kinetics import *
def soft_cost(i,row,model,frame,cam):
    zero=np.zeros((1,26))
    at_rest=model.forward(zero,True)
    up=np.linalg.inv(model.view)[1,:3]
    phi=i==0 and row==0
    glass=i==2 and row==0
    grip=i in [1,3,4]
    if phi:
        size=interpolate({0:-310,9:-308,16:-287,24:-270,31:-263,37:-282,49:-307,63:-322,264:-333},frame)
        first=interpolate({0:1,43:1,55:.47,64:.05},frame)
        normalZ=interpolate({0:.37,8:.36,12:.37,16:.32,20:.28,26:.29,31:.3,37:.33,43:.45,49:.39,54:.53,61:.8},frame)
    if glass:
        rm=load('../photos-final')[2]['mirror']
        normal=np.array(rm['normal'])
        initial=model.plate3D@normal-rm['depth']
        # Heights of two reflected nails on the same, unwarped video gate.
        # Anchor the contacted tip/tip-pad at the lower edge of the reflection.
        h=interpolate({0:[56,53],12:[59,54],32:[65,58],75:[68,62],98:[68,63],
          115:[68,65],131:[62,62],137:[35,48],143:[42,55],147:[62,62],151:[73,69],
          155:[72,69],162:[74,68],170:[73,69],174:[65,63],179:[43,53],182:[40,52],187:[54,59],
          193:[61,62],199:[62,61],203:[46,55],211:[43,53],222:[43,54],226:[46,55],
          236:[60,62],241:[64,66]},frame)
    def predict(x):
        body,ankle,rf,rb,ball,root=model.forward(x,True)
        uv=model.image(body)
        tips=body[:,:5]
        extra=[]
        if phi:
            extra.append(((tips[:,0,2]-size)*first/3.8)[:,None])
            extra.append(((tips[:,1:,2].mean(1)-size+14)*first/9.0)[:,None])
            extra.append(((model.normalZ[:,0]-normalZ)*first/.052)[:,None])
        if grip:
            dy=(tips-model.plate3D)@up
            pad=(ball-at_rest[4][0])@up
            heel=(ankle-at_rest[1][0])@up
            extra.append(np.minimum(0,dy+.1)/(.74 if i==3 else .46))
            extra.append((np.minimum(0,pad+.34)/.62)[:,None])
            extra.append((np.minimum(0,heel+6)/3)[:,None])
            extra.append((dy.min(axis=1)/9)[:,None])
        if glass:
            d=tips@normal-rm['depth']
            reflected=model.image(tips-2*d[...,None]*normal)
            yh=np.einsum('nij,nkj->nki',cam,np.concatenate([reflected,np.ones((*reflected.shape[:2],1))],axis=-1))[:,0:2,1]
            extra.append((yh-h)/[1.75,3.2])
            extra.append(np.minimum(0,d-initial+.35)/1.04)
            extra.append((np.minimum(0,((ball-at_rest[4][0])@normal)+1.9)/.95)[:,None])
        if not extra:return uv
        costs=np.column_stack(extra)
        if costs.shape[1]%2:costs=np.pad(costs,((0,0),(0,1)))
        return np.concatenate([uv,costs.reshape(len(x),-1,2)],axis=1)
    return predict
