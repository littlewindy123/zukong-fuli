import {characterPackages} from './upstream/services/character-catalog.mjs'
import {unpackSources,characterSourceUrl} from './upstream/services/character-download.mjs'
import {convertBody} from './upstream/services/character-body/index.mjs'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
const items=characterPackages.body.sources
const item=items[0]
if(!existsSync('body.pack'))throw new Error('Use a licensed local package. See README.md.')
let [dna]=await unpackSources(items,readFileSync('body.pack'))
writeFileSync('body.dna',dna)
if(!existsSync('form.bin'))await convertBody({source:resolve('body.dna'),output:resolve('form.bin'),progress:console.log})
let bin=readFileSync('form.bin')
console.log(bin.length,createHash('sha256').update(bin).digest('hex'),JSON.parse(readFileSync('upstream/services/pack-files.json'))['Runtime/epic/form-v1.bin'])
