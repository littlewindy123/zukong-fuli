import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
const raw=gunzipSync(readFileSync('form.bin'))
const len=raw.readUInt32LE(4),begin=8+((len+3)&~3)
const m=JSON.parse(raw.subarray(8,8+len).toString())
const types={f4:Float32Array,u4:Uint32Array,i2:Int16Array,u2:Uint16Array,u1:Uint8Array}
for(const [k,[type,o,n]] of Object.entries(m.arrays))m[k]=new types[type](raw.buffer,raw.byteOffset+begin+o,n)
let {jointRotation,jointBase,jointNames,quads,baseIndex,base,offsets,jointIds,weights}=m
const data={jointRotation:[...jointRotation],jointBase:[...jointBase],jointNames,anchor:[],triangles:[],offsets:[0],jointIds:[],weights:[]}
const map=new Map()
for(let i=0;i<base.length/3;i++){
 if(base[3*i+1]>19)continue
 map.set(i,data.anchor.length/3)
 data.anchor.push(...base.slice(i*3,i*3+3).map(v=>v*.01))
 data.jointIds.push(...jointIds.slice(offsets[i],offsets[i+1]))
 data.weights.push(...weights.slice(offsets[i],offsets[i+1]))
 data.offsets.push(data.jointIds.length)
}
for(let i=0;i<quads.length;i+=4){
 const q=[0,1,2,3].map(j=>map.get(baseIndex[quads[i+j]])),f=m.diagonal?.[i>>2]||0
 for(let t of [[q[0],q[1],q[2+f]],[q[f],q[2],q[3]]])if(!t.includes(undefined))data.triangles.push(...t)
}
console.log('foot totals',data.anchor.length/3,data.triangles.length/3)
for(const key of ['foot_r','ball_r','bigtoe_02_r','littletoe_02_r']){
 const k=jointNames.indexOf(key)*3;console.log(key,jointBase.slice(k,k+3))
}
for(let i=0;i<3;i++){const a=data.anchor.filter((v,j)=>j%3===i&&data.anchor[j-i]<0);console.log(i,Math.min(...a),Math.max(...a))}
writeFileSync('feet.gz',gzipSync(JSON.stringify(data)))
