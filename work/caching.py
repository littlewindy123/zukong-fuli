from pathlib import Path
p=Path('five.py')
s=p.read_text(encoding='utf-8-sig')
patch="""c=c.replace('const bank=new Map()', '''const baked='''+(read('pre5.json') if Path('pre5.json').exists() else '{}')+''' 
const bank=new Map()
for(let i=0;i<5;i++)for(let j=0;j<8;j++){
 const data=baked[j]?.[i]
 if(data)bank.set(JSON.stringify([j%4,{...defaults[i],side:1,...(j>=4?{skin:1,nail:0,finish:46,texture:78}:{})}]),data)
}''')
a=a.replace('function thumbnails(){','function thumbnails(){if(baked.p){previews.push(...baked.p);return}')
"""
s=s.replace("a=a.replace('let state=",patch+"a=a.replace('let state=")
p.write_text(s,encoding='utf8')
p=Path('five-test.cjs')
s=p.read_text(encoding='utf-8-sig')
s=s[:s.index("for(let [i,name]")]+"""
const fs=require('fs'), cache={p:await page.locator('.preset img').evaluateAll(els=>els.map(el=>el.src))}
for(let i of [0,3,1,2,6,5,7,4]){
 if(i===6)await click('#uniform')
 else if(i)await click('#boardAngles button',i%4)
 await ready()
 cache[i]=await page.locator('#grid5 img').evaluateAll(els=>els.map(el=>el.src))
 fs.writeFileSync('pre5.json',JSON.stringify(cache))
 console.log(i,cache[i].map(s=>s.length))
 if(i===3||i===5)await snap(i===3?'toes5':'uni5')
}
}finally{await browser.close()}
})()"""
Path('bake.cjs').write_text(s.replace('timeout:20000','timeout:90000'),encoding='utf8')
