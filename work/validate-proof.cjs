const fs=require('fs'),assert=require('node:assert/strict')
const src=JSON.parse(fs.readFileSync('pair-cards.json','utf8').replace(/^\uFEFF/,''))
const read=name=>JSON.parse(fs.readFileSync(name,'utf8').replace(/^\uFEFF/,''))
const prior=read('footprint-v1/pair-cards.json'),placed=read('matched-marks.json'),old=read('footprint-v1/alignment-marks.json')
const page=fs.readFileSync(process.argv.includes('dev')?'test-feet.html':'../outputs/forma-feet.html','utf8')
const decode=s=>Buffer.from(s.split(',')[1],'base64')
let n=0,totals=[0,0],worst=[0,0],summary=[]
for(let [i,c] of src.entries()){
 assert.equal(c.id,prior[i].id)
 assert.equal(c.left,prior[i].left)
 assert.equal(c.before,prior[i].right)
 assert.ok(decode(c.left).equals(fs.readFileSync('dy-study/ref'+c.src+'.jpeg')))
 assert.ok(decode(c.right).equals(fs.readFileSync('matched'+i+'.webp')))
 assert.ok([c.left,c.before,c.right].every(s=>page.includes(s)))
 let errors=[0,0]
 for(let v of c.points){
  const [x,y,a,b,m,d]=v
  n++
  assert(old['finalpair'+i].some(s=>s.nails.some(([u,w])=>u===a&&w===b)))
  assert(placed['matched'+i].some(s=>s.nails.some(([u,w])=>u===m&&w===d)))
  for(let [k,e]of [Math.hypot(x-a,y-b),Math.hypot(x-m,y-d)].entries()){totals[k]+=e;errors[k]+=e;worst[k]=Math.max(worst[k],e)}
 }
 summary.push([c.title,c.points.length,...errors.map(v=>+(v/c.points.length).toFixed(2))])
}
assert.equal(n,33)
let audit={summary,markers:n,means:totals.map(v=>+(v/n).toFixed(2)),worst:worst.map(v=>+v.toFixed(2))}
console.log(audit)
fs.writeFileSync('pose-audit.json',JSON.stringify(audit,null,2))
