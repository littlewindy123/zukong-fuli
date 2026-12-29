// Node 20+, playwright-core and Chrome. Pass a rebuilt HTML path to test it instead.
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright-core')

// Sample the model itself. The stage background and controls are outside the canvas.
async function frame(page) {
  return page.locator('#viewport').evaluate(canvas => {
    const gl = canvas.getContext('webgl2')
    if (!gl || gl.isContextLost()) throw new Error('WebGL 2 context unavailable')
    const sample = document.createElement('canvas')
    sample.width = sample.height = 128
    const ctx = sample.getContext('2d')
    ctx.drawImage(canvas, 0, 0, 128, 128)
    const { data } = ctx.getImageData(0, 0, 128, 128)
    let solid = 0
    for (let i = 3; i < data.length; i += 4) if (data[i] > 245) solid++
    if (solid < 128) throw new Error('No opaque model in the viewport')
    return { solid, image: sample.toDataURL(), width: canvas.width, height: canvas.height }
  })
}

async function seek(slider, tick) {
  await slider.evaluate((el, value) => {
    el.value = value
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, tick)
  assert.equal(await slider.inputValue(), String(tick))
}

async function toggle(button, pressed) {
  await button.click()
  assert.equal(await button.getAttribute('aria-pressed'), String(pressed))
}

async function exerciseMotion(page, left, right) {
  const slider = page.locator('#timeline')
  const rig = page.locator('#rig')
  const play = page.locator('#play')
  assert.deepEqual(await slider.evaluate(el => [el.type, el.min, el.max, el.value]),
    ['range', '0', '600', '0'])
  assert.equal(await rig.getAttribute('aria-pressed'), 'false')
  assert.equal(await play.getAttribute('aria-pressed'), 'false')
  await page.locator('#wire').click()
  assert.ok((await frame(page)).image === left.image, 'Wireframe did not clear')

  for (const tick of [115, 320]) {
    await seek(slider, tick)
    assert.ok((await frame(page)).image !== left.image, 'No visible toe motion at ' + tick)
    await slider.dispatchEvent('change')
  }
  // Changing the UI language must preserve the pose and the undo stack.
  const flexed = await frame(page)
  const language = page.locator('#lang')
  await language.click()
  assert.equal(await page.locator('html').getAttribute('lang'), 'en')
  assert.equal(await page.locator('label[for="length"]').textContent(), 'Foot length')
  assert.equal(await slider.inputValue(), '320')
  assert.ok((await frame(page)).image === flexed.image, 'Language switch moved the model')
  await seek(slider, 0)
  await slider.dispatchEvent('change')
  assert.ok((await frame(page)).image === left.image, 'Scrubbing back did not restore the pose')

  // The last undoable edit should still be the switch from right to left.
  await page.locator('#undo').click()
  assert.ok((await frame(page)).image === right.image, 'Scrubbing polluted edit history')
  await page.locator('#redo').click()
  assert.ok((await frame(page)).image === left.image, 'Redo did not restore the left foot')

  await seek(slider, 115)
  const bent = await frame(page)
  await toggle(rig, true)
  assert.ok((await frame(page)).image !== bent.image, 'Joint overlay did not render')
  await toggle(rig, false)
  assert.ok((await frame(page)).image === bent.image, 'Joint overlay did not clear')

  await toggle(play, true)
  await page.waitForFunction(() => document.querySelector('#timeline').value !== '115')
  await language.click()
  assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN')
  assert.equal(await play.getAttribute('aria-pressed'), 'true', 'Switching language stopped playback')
  await toggle(play, false)
  const paused = await slider.inputValue()
  const still = await frame(page)
  await page.evaluate(async () => {
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
  })
  assert.equal(await slider.inputValue(), paused, 'Timeline advanced while paused')
  assert.ok((await frame(page)).image === still.image, 'Mesh moved while paused')

  await seek(slider, 320)
  await toggle(rig, true)
  await page.locator('#reset').click()
  assert.equal(await slider.inputValue(), '0')
  assert.equal(await rig.getAttribute('aria-pressed'), 'false')
}

async function checkSideHistory(page) {
  // Reduced motion completes each camera change on the next rendered frame.
  async function snapshot() {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    return (await frame(page)).image
  }
  const sides = page.locator('#sides button')
  for (const index of [2, 3]) {
    await page.locator('#views button').nth(index).click()
    const right = await snapshot()
    await sides.first().click()
    const left = await snapshot()
    assert.ok(right !== left, 'Switching sides did not update the camera')
    await page.keyboard.press('Control+z')
    assert.equal(await sides.last().getAttribute('aria-pressed'), 'true')
    assert.ok(await snapshot() === right, 'Undo lost the anatomical view')
    await page.keyboard.press('Control+Shift+z')
    assert.equal(await sides.first().getAttribute('aria-pressed'), 'true')
    assert.ok(await snapshot() === left, 'Redo lost the anatomical view')
    await sides.last().click()
  }
}

async function checkCompact(page, width, height, soleLabel = '\u8db3\u5e95') {
  await page.setViewportSize({ width, height })
  const blocked = await page.evaluate(() => {
    const failures = []
    if (document.documentElement.scrollWidth > innerWidth + 1) failures.push('horizontal scroll')
    for (const el of document.querySelectorAll('header button, #stage button, #play, #rig, #timeline')) {
      const box = el.getBoundingClientRect()
      if (!box.width || !box.height) continue
      const clip = el.closest('header, #stage')?.getBoundingClientRect()
      const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
      if (!el.contains(hit) || box.left < -1 || box.right > innerWidth + 1 ||
          box.top < -1 || box.bottom > innerHeight + 1 ||
          (clip && (box.top < clip.top - 1 || box.bottom > clip.bottom + 1))) {
        failures.push(el.id || el.textContent.trim())
      }
    }
    return failures
  })
  assert.deepEqual(blocked, [], 'Clipped or covered at ' + width + 'x' + height + ': ' + blocked.join(', '))
  const sole = page.locator('#views button').last()
  assert.equal((await sole.textContent()).trim(), soleLabel)
  await sole.click()
  assert.ok(await sole.evaluate(el => el.classList.contains('active')), 'Sole view not selected')
  await toggle(page.locator('#rig'), true)
  await toggle(page.locator('#rig'), false)
  await toggle(page.locator('#play'), true)
  await toggle(page.locator('#play'), false)
  const slider = page.locator('#timeline')
  await slider.press('Home')
  await slider.press('ArrowRight')
  assert.ok(Number(await slider.inputValue()) > 0, 'Timeline not keyboard accessible')
  await slider.press('Home')
  assert.equal(await slider.inputValue(), '0')
  await frame(page)
}

async function main() {
  const file = path.resolve(process.argv[2] || path.join(__dirname, 'forma.html'))
  let url = pathToFileURL(file).href
  const browser = await chromium.launch({
    ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-networking']
  })
  try {
    const page = await browser.newPage({ offline: true, hasTouch: true, viewport: { width: 1200, height: 800 } })
    page.setDefaultTimeout(15000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)) })
    page.on('request', r => {
      if (r.url() !== url && !/^(data|blob):/.test(r.url())) {
        errors.push('Unexpected dependency: ' + r.resourceType())
      }
    })
    await page.goto(url)
    assert.deepEqual(errors, [])
    assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN')
    assert.equal(await page.locator('#lang').textContent(), 'EN')
    assert.equal(await page.locator('.preset').count(), 3, 'Expected three procedural presets')
    const initial = await frame(page)
    const length = page.locator('#length')
    const original = await length.inputValue()
    await length.press('End')
    const longer = await frame(page)
    assert.ok(longer.solid > initial.solid * 1.02, 'Length control did not stretch the mesh')
    await page.locator('#undo').click()
    assert.equal(await length.inputValue(), original)
    assert.equal((await frame(page)).solid, initial.solid, 'Undo did not restore the mesh')
    await page.locator('#redo').click()
    assert.equal((await frame(page)).solid, longer.solid, 'Redo did not restore the stretch')

    await page.locator('#sides button').first().click()
    const left = await frame(page)
    assert.ok(left.image !== longer.image, 'Switching feet did not change the rendering')
    await page.locator('#wire').click()
    const wire = await frame(page)
    assert.ok(wire.image !== left.image, 'Wireframe overlay did not render')

    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#save').click()])
    const png = await fs.readFile(await download.path())
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'Expected PNG export')
    assert.equal(png.readUInt32BE(16), wire.width)
    assert.equal(png.readUInt32BE(20), wire.height)
    await exerciseMotion(page, left, longer)
    await checkCompact(page, 375, 812)
    await checkCompact(page, 568, 320)

    url = pathToFileURL(file).href + '?lang=en'
    await page.goto(url)
    assert.equal(await page.locator('html').getAttribute('lang'), 'en')
    assert.equal(await page.locator('#lang').textContent(), '\u7b80\u4e2d')
    assert.equal(await page.locator('#wire').getAttribute('aria-label'), 'Wireframe')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const fullView = await frame(page)
    await toggle(page.locator('#detail'), true)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    assert.ok((await frame(page)).solid > fullView.solid, 'Frame toes did not bring the forefoot closer')
    await toggle(page.locator('#detail'), false)
    await checkSideHistory(page)
    await checkCompact(page, 320, 568, 'Sole')
    await checkCompact(page, 460, 320, 'Sole')
    await page.locator('.tabs button').nth(1).click()
    assert.equal(await page.locator('label[for="toeGapScale"]').textContent(), 'Toe spacing')
    await page.locator('.tabs button').nth(2).click()
    assert.equal(await page.locator('[data-prop="nail"]').first().getAttribute('aria-label'), 'Nail color 1')
    const mode = page.locator('#lighting button')
    const nail = page.locator('[data-prop="nail"]').first()
    await page.setViewportSize({ width: 1100, height: 780 })
    await page.locator('#views button').nth(1).click()
    await toggle(page.locator('#detail'), true)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const design = page.locator('#pattern button')
    assert.deepEqual(await design.allTextContents(), ['Solid', 'French', 'Lunar'])
    const solid = await frame(page)
    await toggle(design.nth(1), true)
    const french = await frame(page)
    await toggle(design.nth(2), true)
    const daylight = await frame(page)
    assert.equal(new Set([solid.image, french.image, daylight.image]).size, 3, 'Nail finishes did not render')
    await page.locator('#undo').click()
    assert.ok((await frame(page)).image === french.image, 'Undo did not restore French tips')
    await page.locator('#redo').click()
    assert.ok((await frame(page)).image === daylight.image, 'Redo did not restore Lunar nails')
    await mode.nth(1).click()
    const dusk = await frame(page)
    assert.ok(dusk.image !== daylight.image, 'Dusk did not change the lighting')
    await mode.nth(2).click()
    assert.ok(await nail.isDisabled() && await page.locator('#finish').isDisabled())
    assert.ok(await design.nth(1).isDisabled(), 'Clay mode still allows nail edits')
    assert.ok((await frame(page)).image !== dusk.image, 'Clay surface did not render')
    const hint = page.locator('#clayHint')
    const english = await hint.textContent()
    await page.locator('#lang').click()
    assert.notEqual(await hint.textContent(), english)
    assert.deepEqual(await design.allTextContents(), ['纯色', '法式', '星月'])
    assert.equal(await design.last().getAttribute('title'), await hint.textContent())
    assert.equal(await nail.getAttribute('title'), await hint.textContent())
    assert.equal(await page.locator('#finish').getAttribute('title'), await hint.textContent())
    await page.locator('#lang').click()
    await page.locator('#undo').click()
    assert.ok(await nail.isEnabled() && await design.last().isEnabled())
    assert.equal(await design.last().getAttribute('aria-pressed'), 'true')
    assert.equal(await mode.nth(1).getAttribute('aria-pressed'), 'true')
    await page.locator('#redo').click()
    await page.locator('.tabs button').first().tap()
    const skin = page.locator('[data-prop="skin"]').first()
    assert.ok(await skin.isDisabled() && await hint.isVisible())
    await page.locator('#restoreDaylight').tap()
    assert.ok(await skin.isEnabled() && await hint.isHidden())
    assert.ok((await frame(page)).image === daylight.image, 'Daylight did not restore the materials')
    await page.locator('#reset').click()
    await page.locator('.tabs button').first().click()
    const presets = page.locator('.preset')
    await presets.nth(1).click()
    await page.locator('#study').click()
    assert.equal(await page.locator('#timeline').inputValue(), '320')
    assert.equal(await page.locator('#play').getAttribute('aria-pressed'), 'false')
    assert.equal(await page.locator('#rig').getAttribute('aria-pressed'), 'true')
    assert.equal(await page.locator('#detail').getAttribute('aria-pressed'), 'true')
    assert.equal(await design.last().getAttribute('aria-pressed'), 'true')
    assert.equal(await mode.nth(1).getAttribute('aria-pressed'), 'true')
    await page.locator('.tabs button').first().click()
    assert.equal(await presets.nth(1).getAttribute('aria-pressed'), 'true', 'Study replaced the shape')
    await page.locator('#reset').click()
    await page.locator('#study').click()
    const example = await frame(page)
    url += '&study=curl'
    await page.goto(url)
    assert.equal(await page.locator('#timeline').inputValue(), '320')
    assert.ok((await frame(page)).image === example.image, 'Direct study does not match the button')
    assert.ok(await page.locator('#undo').isDisabled(), 'Loading the study added an edit')
    assert.deepEqual(errors, [])
    console.log('Offline demo passed: WebGL 2, length, undo/redo, sides, wireframe, PNG, toe focus, playback, material previews, nail designs, curl study, languages and compact layouts')
  } finally {
    await browser.close()
  }
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
