// Proportions are design choices made from visible silhouettes. A single cover cannot
// provide absolute body dimensions. Rebuild the whole shape, including hidden surfaces.
const profiles=[
 {title:'花影',en:'PETAL',author:'',id:'',likes:'46.9',note:'斜垂的双足，深色法式甲尖和花朵。',nail:'#a2626d',skin:'#ffdbcf',tone:'#a8cbe7',length:239,width:86,toes:[3,6,6,4,7],arch:30,rise:2,footFat:-10,waist:-8,ankleSize:-8,anklePadding:-15,hind:-5,calf:-8,ballPadding:8,heelPadding:-4,toesLength:3,toesFullness:4,toesPulp:5,toeGapScale:-38,baseVolume:48,pinky:58,relief:52,rounding:21,nailWidth:10,edge:6,flush:50},
 {title:'桃露',en:'BLUSH',author:'',id:'',likes:'24.5',note:'圆润的趾尖，粉色渐变甲面，细金链。',nail:'#de6994',skin:'#e5c0bc',tone:'#f3c5c0',length:226,width:91,toes:[4,6,5,4,7],arch:12,rise:24,footFat:19,waist:4,ankleSize:-1,anklePadding:6,hind:6,calf:-2,ballPadding:17,heelPadding:12,toesLength:-4,toesFullness:9,toesPulp:13,toeGapScale:-17,baseVolume:64,pinky:43,relief:32,rounding:36,nailWidth:8,edge:3,flush:54},
 {title:'银雾',en:'SILVER',author:'',id:'',likes:'8.4',note:'修长的趾列，银灰猫眼甲面和细链。',nail:'#a898a6',skin:'#f3d8e3',tone:'#cdc2da',length:244,width:87,toes:[-3,11,11,6,6],arch:40,rise:18,footFat:-16,waist:-9,ankleSize:-7,anklePadding:-17,hind:-7,calf:-10,ballPadding:3,heelPadding:-6,toesLength:5,toesFullness:4,toesPulp:4,toeGapScale:-45,baseVolume:50,pinky:48,relief:52,rounding:14,nailWidth:10,edge:4,flush:43},
 {title:'贝光',en:'NACRE',author:'',id:'',likes:'13.1',note:'脚踝与足跟的侧面弧线，浅粉珍珠光。',nail:'#e7b6b2',skin:'#ffe7db',tone:'#ead9bc',length:232,width:89,toes:[8,1,-3,-5,-8],arch:7,rise:-26,footFat:1,waist:4,ankleSize:-5,anklePadding:-11,hind:-2,calf:-4,ballPadding:16,heelPadding:6,toesLength:-4,toesFullness:5,toesPulp:6,toeGapScale:-48,baseVolume:51,pinky:68,relief:45,rounding:29,nailWidth:9,edge:2,flush:56},
 {title:'海蓝',en:'LAGOON',author:'',id:'',likes:'5.2',note:'舒展的前掌，蓝色亮片甲面和金色圆牌。',nail:'#2189b8',skin:'#ead2d7',tone:'#9ed2d1',length:237,width:93,toes:[2,5,10,13,10],arch:24,rise:14,footFat:3,waist:-5,ankleSize:-6,anklePadding:-8,hind:0,calf:-6,ballPadding:12,heelPadding:1,toesLength:1,toesFullness:6,toesPulp:7,toeGapScale:-18,baseVolume:52,pinky:47,relief:54,rounding:15,nailWidth:9,edge:5,flush:49}
]
const defaults=profiles.map((v,i)=>{
 const {nail,skin,toes,...prop}=v
 colors[i]=skin;nails[i+1]=nail
 return {...initial,...prop,...Object.fromEntries(names.map((n,j)=>[n+'Length',toes[j]])),seed:i+1,angle:0,stance:0,pose:0,style:i,legLength:0,texture:91,finish:47,skin:i,nail:i+1,shoe:0,skirt:0,sock:0,anklet:0,ornament:0,hem:637}
})
nails[0]='#d98982'
