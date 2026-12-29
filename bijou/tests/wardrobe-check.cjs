const assert = require('node:assert/strict')

module.exports = async ({page, fs, path, dir, test}) => {
  await page.setViewportSize({width:1440, height:900})
  await page.evaluate(async () => {
    const c = window.captureTest
    c.freeze()
    c.ui.windowPortrait()
    c.ui.sculpt.pick(13, [0, 1])
    await new Promise(resolve => requestAnimationFrame(resolve))
    c.ui.setTab('look')
  })
  const select = (key, value) => page.click('#look [data-' + key + '="' + value + '"]')
  await select('sock', 10)
  await select('jewel', 7)
  await page.locator('#density').fill('77')
  await page.evaluate(() => captureTest.draw(0))

  // Save and restore through the actual look book in the isolated browser.
  const slot = page.locator('#slots .slot-image').first()
  await page.click('#book-look')
  await slot.click()
  await page.click('#close-book')
  await select('sock', 0)
  await select('jewel', 0)
  await page.click('#book-look')
  await slot.click()
  const outfit = await page.evaluate(() => {
    const {material, gem, tuning, shapes} = captureTest.ui.capture()
    return [material, gem, tuning.density, ...shapes.map(s => s.cast)]
  })
  assert.deepEqual(outfit, [10, 7, 77, 'bailu', 'bailu'])

  // Derive click coordinates from the drawn instances, independently of
  // the points registered for picking. Check both sides of the mirrored rig.
  const locate = (gem, side, shoe = 0) => page.evaluate(({gem, side, shoe}) => {
    const c = captureTest
    c.ui.jewel(gem)
    c.ui.wear(shoe, false)
    c.ui.go(8)
    c.cam.advance(0, true)
    c.draw(0)
    const {rings} = c.feet[side]
    if (!rings.container.visible) return null
    const world = rings.container.matrixWorld
    const project = p => {
      p.applyMatrix4(world).project(c.env.camera)
      return [(1 + p.x) * innerWidth / 2, (1 - p.y) * innerHeight / 2]
    }
    if (gem === 1) return project(rings.end.clone())
    const batch = rings.container.children.find(b => b.visible && (gem === 7
      ? b.geometry.type === 'ExtrudeGeometry' && b.count === 2
      : b.geometry.type === 'SphereGeometry' && b.count > 24))
    const matrix = world.clone()
    batch.getMatrixAt(batch.count - 1, matrix)
    return project(rings.end.clone().setFromMatrixPosition(matrix))
  }, {gem, side, shoe})
  const hover = async point => {
    await page.mouse.move(1, 1)
    await page.mouse.move(...point)
    return page.locator('#stage').getAttribute('title')
  }
  const tooltip = '拖动脚链吊坠'
  const results = []
  for (const [gem, side] of [[7, 0], [5, 1]]) {
    const point = await locate(gem, side)
    assert.equal(await hover(point), tooltip, 'Missed pendant ' + gem)
    const before = await page.evaluate(i => captureTest.feet[i].rings.end.toArray(), side)
    await page.mouse.click(...point)
    const moved = await page.evaluate(({side, before}) => {
      const c = captureTest
      c.draw(0)
      const end = c.feet[side].rings.end
      return end.distanceTo(end.clone().fromArray(before))
    }, {side, before})
    assert.ok(moved > .1, 'Tap did not move pendant ' + gem)
    const camera = await page.evaluate(() => captureTest.cam.capture())
    await page.mouse.down()
    await page.mouse.move(point[0] + 32, point[1] + 10)
    await page.mouse.up()
    assert.deepEqual(await page.evaluate(() => captureTest.cam.capture()), camera, 'Dragging moved camera')
    results.push({gem, side, moved})
    const pearl = await locate(1, side)
    assert.notEqual(await hover(point), tooltip, 'Stale pendant target')
    assert.equal(await hover(pearl), tooltip, 'Original pearl lost its target')
    assert.equal(await locate(0, side), null)
    assert.notEqual(await hover(pearl), tooltip)
    assert.equal(await locate(gem, side, 3), null)
    assert.notEqual(await hover(point), tooltip)
  }

  await page.setViewportSize({width:568, height:320})
  const clipped = await page.evaluate(() => {
    captureTest.ui.setTab('look')
    return [...document.querySelectorAll('#stockings button')]
      .filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.dataset.sock)
  })
  assert.deepEqual(clipped, [], 'Sock label overflows the landscape tray')
  fs.writeFileSync(path.join(dir, test + '.json'), JSON.stringify({outfit, results, clipped}, null, 2))
}
