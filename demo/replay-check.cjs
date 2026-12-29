// Node 20+, playwright-core and Chrome. Run with the demo and promo folders adjacent.
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright-core')

// Check the controller exactly. Allow the two H.264 decoders to settle independently.
async function paused(page, expected) {
  await page.waitForFunction(() => ['surface', 'rig'].every(id => {
    const v = document.getElementById(id)
    return v.paused && !v.seeking && v.readyState >= 2 && v.videoWidth > 0
  }))
  const tick = Number(await page.locator('#seek').inputValue())
  if (expected !== undefined) assert.equal(tick, expected)
  const label = (tick / 60).toFixed(2)
  assert.equal(await page.locator('#time strong').textContent(), label)
  assert.equal(await page.locator('#seek').getAttribute('aria-valuetext'), label + ' s')
  assert.equal(await page.locator('#play').getAttribute('aria-pressed'), 'false')
  const [a, b] = await page.locator('video').evaluateAll(vs => vs.map(v => v.currentTime))
  assert.equal(Math.floor(a * 60), tick, 'Surface clock at wrong frame')
  assert.equal(Math.floor(b * 60), tick + 456, 'Rig clock at wrong frame')
  return tick
}

async function drag(page, selector, fraction) {
  const range = page.locator(selector)
  await range.scrollIntoViewIfNeeded()
  const { x, y, width, height } = await range.boundingBox()
  await page.mouse.move(x + width / 2, y + height / 2)
  await page.mouse.down()
  // The centre of a range thumb moves inside the track, not edge to edge.
  const thumb = selector === '#seek' ? 14 : 0
  await page.mouse.move(x + thumb / 2 + (width - thumb) * fraction, y + height / 2, { steps: 5 })
  await page.mouse.up()
  const result = await range.evaluate(el => el.valueAsNumber / el.max)
  assert.ok(Math.abs(result - fraction) < .04, selector + ' at ' + page.viewportSize().width +
    'px: expected ' + fraction + ', got ' + result + ' on ' + width + 'px track')
}

async function checkLayout(page, overlay) {
  const blocked = await page.evaluate(() => {
    const failures = []
    if (document.documentElement.scrollWidth > innerWidth + 1) failures.push('horizontal scroll')
    window.scrollTo(0, 0)
    const box = document.querySelector('#player').getBoundingClientRect()
    if (box.top < -1 || box.bottom > innerHeight + 1)
      failures.push('player outside initial viewport: ' + Math.round(box.top) + '..' + Math.round(box.bottom))
    const seek = document.querySelector('#seek')
    const track = seek.getBoundingClientRect()
    if (track.width < 48 || track.top < 0 || track.bottom > innerHeight) failures.push('seek bounds')
    for (const x of [track.left + 3, track.left + track.width / 2, track.right - 3])
      if (document.elementFromPoint(x, track.top + track.height / 2) !== seek) failures.push('seek at ' + x)
    for (const el of document.querySelectorAll('button, input, nav a, .tools a')) {
      if (!el.offsetWidth && el.id === 'cut') continue
      el.scrollIntoView({ block: 'center' })
      const r = el.getBoundingClientRect()
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      if (!r.width || !r.height || !el.contains(hit) || r.left < -1 || r.right > innerWidth + 1)
        failures.push(el.id || el.href)
    }
    return failures
  })
  assert.deepEqual(blocked, [], 'Clipped controls at ' + JSON.stringify(page.viewportSize()))
  const [a, b] = await page.locator('figure').evaluateAll(els => els.map(el => el.getBoundingClientRect().x))
  assert.ok(overlay ? Math.abs(a - b) < 1 : b > a + 100)
  if (!overlay) {
    const delta = await page.locator('#divider').evaluate(el => el.offsetLeft - el.parentElement.clientWidth / 2)
    assert.ok(Math.abs(delta) <= 1, 'Divider did not return to the centre')
  }
  assert.equal(await page.locator('#cut').isVisible(), overlay)
  assert.equal(await page.locator('#pair').getAttribute('aria-pressed'), String(!overlay))
  assert.equal(await page.locator('#compare').getAttribute('aria-pressed'), String(overlay))
}

// Check the timestamp of the frame that actually reached the compositor.
// A currentTime assertion alone misses decoder rounding at the frame boundary.
async function checkPresentedFrames(page) {
  const rows = await page.evaluate(async () => {
    const seek = document.querySelector('#seek'), videos = [...document.querySelectorAll('video')]
    const output = []
    for (const frame of [1, 3, 7, 100, 319, 390, 54]) {
      const shown = Promise.all(videos.map(video => new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error('No frame presented at ' + frame)), 5000)
        video.requestVideoFrameCallback((_, info) => {
          clearTimeout(timer)
          resolve(Math.round(info.mediaTime * 60))
        })
      })))
      seek.value = frame
      seek.dispatchEvent(new Event('input'))
      output.push([frame, ...await shown])
    }
    return output
  })
  for (const [frame, surface, rig] of rows) {
    assert.equal(surface, frame, 'Unexpected displayed surface frame')
    assert.equal(rig, frame + 456, 'Unexpected displayed rig frame')
  }
}

async function exercise(page, mobile) {
  const press = id => mobile ? page.locator(id).tap() : page.locator(id).click()
  const seek = page.locator('#seek')
  await page.locator('#notice').waitFor({ state: 'hidden' })
  assert.equal(await seek.getAttribute('max'), '390')
  await paused(page, 54)
  await checkLayout(page, false)
  if (!mobile && page.viewportSize().width > 1000) {
    await checkPresentedFrames(page)
    // A burst of inputs must not leave an old pending seek after release.
    await seek.evaluate(slider => {
      for (const tick of [372, 14, 295, 49, 361, 12, 261]) {
        slider.value = tick
        slider.dispatchEvent(new Event('input'))
      }
      slider.dispatchEvent(new Event('change'))
    })
    await paused(page, 261)
    await press('#prev')
    await paused(page, 260)
    await seek.fill('54')
    await paused(page, 54)
  }
  await press('#compare')
  await checkLayout(page, true)
  await drag(page, '#cut', .62)
  const split = await page.locator('#cut').inputValue()
  const divider = await page.locator('#divider').evaluate(el => el.offsetLeft / el.parentElement.clientWidth)
  assert.ok(Math.abs(divider - split / 100) < .01)
  const clip = await page.locator('figure + figure').evaluate(el => getComputedStyle(el).clipPath)
  assert.ok(clip.includes(split + '%'), 'Divider and rig mask disagree')
  const studio = () => page.locator('nav a').evaluate(a => new URL(a.href).searchParams.get('lang'))
  assert.equal(await page.locator('html').getAttribute('lang'), mobile ? 'en' : 'zh-CN')
  assert.equal(await studio(), mobile ? 'en' : 'zh')
  assert.equal(await page.locator('#studio').evaluate(a => new URL(a.href).searchParams.get('study')), 'curl')
  await press('#lang')
  assert.equal(await page.locator('html').getAttribute('lang'), mobile ? 'zh-CN' : 'en')
  assert.equal(await studio(), mobile ? 'zh' : 'en')
  assert.equal(await page.locator('#play').getAttribute('aria-label'), mobile ? '\u64ad\u653e' : 'Play')
  assert.match(await page.locator('#hint').textContent(), mobile ? /\p{Script=Han}/u : /[a-z]/i)
  await press('#pair')
  await checkLayout(page, false)
  await paused(page, 54)

  for (const rate of [.5, .25, 1]) {
    await press('#rate')
    assert.equal(await page.locator('#rate').textContent(), rate + '\u00d7')
    assert.deepEqual(await page.locator('video').evaluateAll(vs => vs.map(v => v.playbackRate)), [rate, rate])
  }
  await press('#play')
  await page.waitForFunction(() => document.querySelector('#seek').valueAsNumber > 75)
  await press('#play')
  assert.ok(await paused(page) > 75)
  await drag(page, '#seek', .69)
  const tick = await paused(page)
  await press('#next')
  await paused(page, tick + 1)
  await page.locator('#next').press('ArrowRight')
  await paused(page, tick + 2)
  await page.keyboard.press('ArrowLeft')
  await paused(page, tick + 1)
  await press('#prev')
  await paused(page, tick)
  await seek.press('End')
  await paused(page, 390)
  await seek.press('PageDown')
  const nearEnd = await paused(page)
  assert.ok(nearEnd > 320 && nearEnd < 390)
  await press('#play')
  await page.waitForFunction(() => {
    const a = document.querySelector('#surface'), b = document.querySelector('#rig')
    const tick = document.querySelector('#seek').valueAsNumber
    return tick > 10 && tick < 180 && !a.paused && !b.paused && !a.seeking && !b.seeking &&
      Math.abs(a.currentTime - tick / 60) < .15 && Math.abs(b.currentTime - a.currentTime - 7.6) < .15
  })
  assert.equal(await page.locator('#play').getAttribute('aria-pressed'), 'true')
  await press('#play')
  await paused(page)
}

async function main() {
  const file = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, 'index.html'))).href
  const film = new URL('../promo/bailu-v6.mp4', file).href
  const browser = await chromium.launch({
    ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
    args: ['--disable-background-networking']
  })
  try {
    for (const [width, height] of [[1200, 800], [375, 812], [412, 590], [432, 320], [640, 280], [568, 320], [844, 390]]) {
      const mobile = width < 1000
      const url = file + (mobile ? '?lang=en' : '?lang=zh')
      const page = await browser.newPage({ offline: true, viewport: { width, height },
        isMobile: mobile, hasTouch: mobile, locale: mobile ? 'zh-CN' : 'en-US' })
      page.setDefaultTimeout(15000)
      const errors = []
      page.on('pageerror', e => errors.push(e.message))
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)) })
      page.on('request', r => {
        if (![url, film].includes(r.url()) && !/^(data|blob):/.test(r.url())) errors.push(r.url())
      })
      await page.goto(url)
      await exercise(page, mobile)
      assert.deepEqual(errors, [])
      await page.close()
    }
    console.log('Offline replay passed: paired clocks, loop, playback, stepping, overlays, locales and touch layouts')
  } finally {
    await browser.close()
  }
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
