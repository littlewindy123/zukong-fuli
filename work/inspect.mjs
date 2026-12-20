import fs from 'node:fs'
let src=fs.readFileSync("trim.mjs","utf8")
fs.writeFileSync("bounds.mjs",src.split("const data=")[0]+`
console.log(Object.keys(m),m.arrays.base)
for(let h=0;h<=90;h+=5){
let p=[]
for(let j=0;j<base.length;j+=3)if(base[j]<0&&base[j+1]>=h&&base[j+1]<h+5)p.push([base[j],base[j+2]])
console.log(h,p.length,[0,1].map(i=>[Math.min(...p.map(a=>a[i])),Math.max(...p.map(a=>a[i]))].map(x=>x.toFixed(1))))
}
for(let name of ['thigh_r','calf_r','foot_r','ball_r','bigtoe_02_r']){let i=jointNames.indexOf(name)*3;console.log(name,jointBase.slice(i,i+3))}
`)
await import('./bounds.mjs')
