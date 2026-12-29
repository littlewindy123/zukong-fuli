// Run only the local checks shipped beside this runner.
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const output = path.resolve(__dirname, '../../outputs/bijou')
const dir = path.join(output, 'checks')
const test = process.argv[2] || 'unwind-check'
const tests = ['unwind-check', 'continuity', 'window-check', 'silk-check', 'bailu-check', 'wardrobe-check', 'take-check']
if (!tests.includes(test)) throw new Error('Choose one of ' + tests.join(', '))
const tmp = path.join(dir, 'temp')
fs.mkdirSync(tmp, { recursive: true })
for (const key of ['TEMP','TMP','TMPDIR']) process.env[key] = tmp
const { chromium } = require('playwright')

async function main() {
  const url = pathToFileURL(path.join(output, 'index.html'))
  url.search = '?qa=1'
  url.hash = '#window-unwind'
  const browser = await chromium.launch({
    headless: true, executablePath: process.env.CHROME || undefined,
    downloadsPath: tmp,
    args: ['--enable-gpu', '--mute-audio', '--disable-background-networking',
           '--disable-gpu-shader-disk-cache', '--disk-cache-dir=' + path.join(tmp, 'web-cache')]
  })
  const errors = []
  try {
    const page = await browser.newPage({viewport:{width:1440, height:1080}})
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', e => {if (e.type() === 'error') errors.push(e.text())})
    await page.goto(url.href)
    await page.waitForFunction(() => !!window.captureTest, null, {timeout:45000})
    const check = require('./' + test + '.cjs')
    await check({page, fs, path, dir, test})
    if (errors.length) throw new Error(errors.join('\n'))
    console.log('Saved to', dir)
  } finally {
    await browser.close()
  }
}
main().catch(e => {console.error(e); process.exitCode = 1})
