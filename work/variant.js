const editions=[
 ['窄腰高弓','前掌细长，第二趾领先，足腰内收。','足弓上提，脚背肌腱清晰，小腿修长。',[-9,20,10,2,-3],{length:257,width:86,arch:88,rise:39,waist:-16,hind:-10,anklePadding:-43,toesLength:5,toeGapScale:-10,footFat:-39,ankleSize:-9,calf:-7,thigh:-9,legLength:5,relief:82,flush:55,seed:1}],
 ['圆掌厚垫','拇趾饱满，趾尖逐级收短，足跟较宽。','足背偏厚、脚踝圆润，前掌肉垫较厚。',[15,3,-2,-7,-12],{length:224,width:97,arch:-43,rise:72,waist:11,hind:9,anklePadding:46,toesLength:-10,toesFullness:9,toeGapScale:-30,footFat:43,ankleSize:5,calf:4,thigh:8,legLength:-5,relief:26,flush:75,seed:2}],
 ['宽掌平趾','前掌展开，前三趾较齐，拇趾甲面宽。','足跟收窄，小腿肌腹明显。',[-9,0,23,22,15],{length:248,width:108,arch:30,rise:0,waist:-11,hind:-13,anklePadding:-24,toesLength:1,toesFullness:6,toeGapScale:-4,footFat:0,ankleSize:-6,calf:13,thigh:6,legLength:1,relief:64,flush:39,seed:3}],
 ['斜列长拇趾','拇趾最长，外侧三趾向内收，脚背较薄。','足跟小而偏窄，腿部线条平缓。',[16,-2,-8,-11,-13],{length:251,width:94,arch:36,rise:-48,waist:-4,hind:-7,anklePadding:-29,toesLength:3,toesFullness:1,toeGapScale:3,footFat:-16,ankleSize:-2,calf:-12,thigh:-5,legLength:3,relief:49,flush:70,seed:4}],
 ['短趾低弓','趾尖紧凑，足腰平直，脚背较低。','足跟加宽，踝部轮廓更加平缓。',[-5,5,13,11,10],{length:232,width:89,arch:-73,rise:-57,waist:13,hind:13,anklePadding:15,toesLength:-13,toesFullness:3,toeGapScale:-53,footFat:14,ankleSize:7,calf:0,thigh:2,legLength:-3,relief:32,flush:50,seed:5}]
]
editions.forEach(([name,basis,fit,toe,params],i)=>{
 const d=designs[i];Object.assign(d,{name,basis,fit,toe});Object.assign(d.params,params,{texture:92,finish:45})
})
let extent=0
const levels=[.145,.492,.722]
const edgeLimits=[.171,.525,.762]
const groupD=[['legLength','腿长比例',-10,10],['ankleSize','踝围',-16,16],['calf','小腿围',-20,20],['thigh','大腿围',-20,20]]
