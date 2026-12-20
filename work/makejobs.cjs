const fs=require('fs')
const [,,name,scale='1']=process.argv
const a=JSON.parse(fs.readFileSync(name+'.json','utf8').replace(/^\uFEFF/,''))
const b=Object.fromEntries(a.map(o=>[name+o.i,{...o,k:+scale,study:false}]))
fs.writeFileSync('alignment.json',JSON.stringify(b))
