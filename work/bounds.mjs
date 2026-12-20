import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
const raw=gunzipSync(readFileSync('form.bin'))
const len=raw.readUInt32LE(4),begin=8+((len+3)&~3)
const m=JSON.parse(raw.subarray(8,8+len).toString())
const types={f4:Float32Array,u4:Uint32Array,i2:Int16Array,u2:Uint16Array,u1:Uint8Array}
for(const [k,[type,o,n]] of Object.entries(m.arrays))m[k]=new types[type](raw.buffer,raw.byteOffset+begin+o,n)
let {jointRotation,jointBase,jointNames,quads,baseIndex,base,offsets,jointIds,weights}=m

console.log(Object.keys(m),m.arrays.base)
for(let h=0;h<=90;h+=5){
let p=[]
for(let j=0;j<base.length;j+=3)if(base[j]<0&&base[j+1]>=h&&base[j+1]<h+5)p.push([base[j],base[j+2]])
console.log(h,p.length,[0,1].map(i=>[Math.min(...p.map(a=>a[i])),Math.max(...p.map(a=>a[i]))].map(x=>x.toFixed(1))))
}
for(let name of ['thigh_r','calf_r','foot_r','ball_r','bigtoe_02_r']){let i=jointNames.indexOf(name)*3;console.log(name,jointBase.slice(i,i+3))}
