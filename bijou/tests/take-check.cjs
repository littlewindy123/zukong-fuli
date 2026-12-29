// Exercise the real local recorder, including an in-progress transition.
const assert = require('node:assert/strict')

module.exports = async ({page, fs, path, dir, test}) => {
  const result = await page.evaluate(async () => {
    const c = window.captureTest
    const {ctrl, tape, ui, feet, pose, env, catalog} = c
    c.freeze()
    ui.bare(0); ui.jewel(0); ui.wear(0, false)
    ui.sculpt.pick(13, [0, 1])
    await new Promise(done => requestAnimationFrame(done))
    function sample() {
      feet.forEach((f, side) => f.update(pose[side], ctrl.time, 1/60, false, true))
      env.resolveLegs(pose)
      return feet.flatMap(f => f.pickPos.map(p => p.clone()))
    }
    ctrl.setMode('fold', 1.89, true)
    ctrl.playing = false
    ctrl.update(0)
    const source = [sample()]
    tape.begin()
    ctrl.setMode('still', 0, false)
    for (const dt of [.4, 1]) {
      ctrl.update(dt)
      source.push(sample())
      tape.frame(dt)
    }
    tape.stop()
    const frames = JSON.parse(JSON.stringify(ctrl.clip.data))
    const clip = tape.decode(frames)
    tape.use(clip)
    const errors = frames.map(([time], i) => {
      ctrl.setMode('custom', time, true)
      ctrl.playing = false
      ctrl.update(0)
      return sample().map((p, j) => p.distanceTo(source[i][j]))
    })
    const legacy = [16, 19, 27].map(n => {
      const values = frames[0][2].slice(0, n)
      const old = tape.decode([[0, values, values], [1, values, values]])
      return !!old && !old.read(1, .5).foldRetake
    })
    const scene = structuredClone(catalog.snapshot())
    const valid = catalog.valid(scene)
    scene.motion[0][2][27] = 1.5
    const rejected = !catalog.valid(scene)
    ctrl.setMode('fold', 1.89, true)
    ctrl.playing = false
    ctrl.update(0)
    ctrl.latch()
    const held = catalog.snapshot()
    const validHold = catalog.valid(held)
    held.scene.hold.sample[1].foldRetake = -.25
    const rejectedHold = !catalog.valid(held)
    return {errors, legacy, valid, rejected, validHold, rejectedHold,
      weights: frames.map(([t]) => clip.read(1, t).foldRetake || 0)}
  })
  fs.writeFileSync(path.join(dir, test + '.json'), JSON.stringify(result, null, 2))
  const peak = Math.max(...result.errors.flat())
  console.log('Maximum nail-centre replay error (mm)', peak)
  assert.ok(peak < .08, 'Recorded toe motion changed during playback')
  assert.equal(result.weights[0], 1)
  assert.ok(result.weights[1] > 0 && result.weights[1] < 1)
  assert.equal(result.weights[2], 0)
  assert.ok(result.legacy.every(Boolean), 'Earlier take no longer decodes')
  assert.ok(result.valid && result.rejected, 'Saved tape weight validation failed')
  assert.ok(result.validHold && result.rejectedHold, 'Held pose weight validation failed')
}
