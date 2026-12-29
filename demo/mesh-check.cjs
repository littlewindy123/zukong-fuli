// Optional offline WebGL check. Requires Chrome, playwright-core, three and three-mesh-bvh.
// Usage: node demo/mesh-check.cjs demo/forma.html [--stress] [--mixed] [--corners]
const { chromium } = require('playwright-core')
const { BufferGeometry, BufferAttribute, Line3, Matrix4 } = require('three')
const { MeshBVH } = require('three-mesh-bvh')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')
const assert = require('node:assert/strict')

function readSkin() {
  // Capture the indexed skin draw itself. The separate nail draw intentionally
  // intersects the nail bed, so it must not count as a skin self-intersection.
  const proto = WebGL2RenderingContext.prototype
  const draw = proto.drawElements
  const skin = window.demoSkinProbe = {}
  proto.drawElements = function(mode, count, type, offset) {
    draw.apply(this, arguments)
    if (!skin.request || mode !== this.TRIANGLES || count < 100000 || type !== this.UNSIGNED_SHORT) return
    const gl = this
    const attr = gl.getAttribLocation(gl.getParameter(gl.CURRENT_PROGRAM), 'position')
    const buffer = gl.getVertexAttrib(attr, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING)
    const previous = gl.getParameter(gl.ARRAY_BUFFER_BINDING)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    try {
      const size = gl.getBufferParameter(gl.ARRAY_BUFFER, gl.BUFFER_SIZE)
      skin.positions ??= new Float32Array(size / 4)
      gl.getBufferSubData(gl.ARRAY_BUFFER, 0, skin.positions)
      if (!skin.indices) {
        skin.indices = new Uint16Array(count)
        gl.getBufferSubData(gl.ELEMENT_ARRAY_BUFFER, offset, skin.indices)
      }
    } finally {
      gl.bindBuffer(gl.ARRAY_BUFFER, previous)
    }
    skin.request = false
  }
}

function capture({ tick, controls, first }) {
  const skin = window.demoSkinProbe
  const input = (id, value) => {
    const el = document.getElementById(id)
    el.value = value
    el.dispatchEvent(new Event('input', { bubbles: true }))
    if (Number(el.value) !== value) throw new Error('Unexpected range for ' + id)
  }
  for (const [id, value] of Object.entries(controls)) {
    const tab = ['preset', 'length', 'width'].includes(id) ? 0 :
      ['footFat', 'ballPadding'].includes(id) ? 2 : 1
    const button = document.querySelectorAll('.tabs button')[tab]
    if (!button.classList.contains('active')) button.click()
    if (id === 'preset') document.querySelectorAll('.preset')[value].click()
    else input(id, value)
  }
  skin.request = true
  input('timeline', tick)
  if (skin.request) throw new Error('No WebGL skin draw during seek')
  const encode = array => {
    const bytes = new Uint8Array(array.buffer)
    let text = ''
    for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192))
    return btoa(text)
  }
  return { position: encode(skin.positions), index: first && encode(skin.indices) }
}

function buildProbe(p, index) {
  const g = new BufferGeometry()
  const faces = []
  // Include the full forefoot. The default 245 mm mesh is centred on local Z.
  for (let j = 0; j < index.length; j += 3) {
    const a = index[j], b = index[j + 1], c = index[j + 2]
    if (Math.max(p[3*a+2], p[3*b+2], p[3*c+2]) > 40) faces.push(a, b, c)
  }
  assert.ok(faces.length > 3000, 'Incomplete forefoot')
  g.setIndex(faces)
  g.setAttribute('position', new BufferAttribute(p, 3))
  const tree = new MeshBVH(g, { maxLeafTris: 4, setBoundingBox: false })
  const ids = g.index.array, line = new Line3(), identity = new Matrix4()
  return next => {
    p.set(next)
    assert.ok(p.every(Number.isFinite), 'Non-finite vertex')
    tree.refit()
    let hits = 0, maxCut = 0
    tree.bvhcast(tree, identity, { intersectsTriangles(a, b, i, j) {
      if (i >= j) return false
      for (let k = 3*i; k < 3*i + 3; k++) {
        for (let m = 3*j; m < 3*j + 3; m++) if (ids[k] === ids[m]) return false
      }
      if (a.intersectsTriangle(b, line, true) && line.distance() > .0001) {
        hits++
        maxCut = Math.max(maxCut, line.distance())
      }
      return false
    } })
    return { hits, maxCut }
  }
}

// The five nail plates share the skin's position buffer, but each has a
// separate square UV grid. Compare edge lengths with the same shape at rest.
// A local bend in the nail can be hidden by a stable overall bounding box.
function nailEdges(pos, first) {
  const perNail = (pos.length / 3 - first) / 5
  const edge = Math.sqrt(perNail)
  assert.ok(Number.isInteger(edge) && edge > 1, 'Unexpected nail topology')
  const result = new Float64Array(10 * edge * (edge - 1))
  let n = 0
  function measure(i, j) {
    result[n++] = Math.hypot(pos[i] - pos[j], pos[i + 1] - pos[j + 1], pos[i + 2] - pos[j + 2])
  }
  for (let k = 0; k < 5 * perNail; k++) {
    const i = (first + k) * 3
    if (k % edge) measure(i, i - 3)
    if (k % perNail >= edge) measure(i, i - 3 * edge)
  }
  assert.equal(n, result.length)
  return result
}

// All 32 ways to combine the five individual toe-length limits. The Gray
// code changes one slider at a time so a run also checks incremental edits.
function cornerCases() {
  const cases = []
  const keys = ['bigtoeLength', 'indextoeLength', 'middletoeLength', 'ringtoeLength', 'littletoeLength']
  for (const [name, length, width, fullness, gap, padding] of [
    ['short', 210, 96, 0, 0, 0],
    ['tight', 210, 78, 15, -75, 100],
    ['narrow', 210, 78, -15, -75, -100],
    ['standard', 245, 96, 0, 0, 0]
  ]) {
    let previous = 0
    for (let i = 0; i < 32; i++) {
      const bits = i ^ (i >> 1)
      const controls = i ? {} : {
        length, width, toesLength: 0, toesFullness: fullness, toeGapScale: gap,
        footFat: padding, ballPadding: padding
      }
      keys.forEach((key, k) => {
        const bit = 1 << k
        if (!i || ((bits ^ previous) & bit)) controls[key] = bits & bit ? -22 : 24
      })
      previous = bits
      cases.push([name + '/' + bits.toString(2).padStart(5, '0'), controls, [0, 104, 115, 302, 322]])
    }
  }
  return cases
}

async function main() {
  const file = resolve(process.argv.slice(2).find(arg => !arg.startsWith('--')) || 'demo/forma.html')
  const browser = await chromium.launch({
    ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-networking']
  })
  try {
    const page = await browser.newPage({ offline: true, viewport: { width: 568, height: 320 } })
    await page.addInitScript(readSkin)
    await page.goto(pathToFileURL(file).href)
    const cases = [
      ['default', {}], ['long', { length: 285 }], ['short', { length: 210 }],
      ['greek', { length: 245, preset: 1 }], ['roman', { preset: 2 }],
      ['slim', { preset: 0, toesFullness: -15 }], ['full', { toesFullness: 15 }]
    ]
    if (process.argv.includes('--stress')) cases.push(
      ['full/closed', { toeGapScale: -75 }], ['slim/closed', { toesFullness: -15 }],
      ['short/closed', { length: 210, toesFullness: 0 }],
      ['short/full', { toesFullness: 15, toeGapScale: 0 }],
      ['long/full', { length: 285 }], ['long/slim', { toesFullness: -15 }],
      ['long/open', { toeGapScale: 100, toesFullness: 0 }],
      ['shortest', { length: 210, toeGapScale: 0, toesLength: -15, littletoeLength: -22 }]
    )
    const ticks = process.argv.includes('--stress') ? [0, 76, 104, 115, 130, 259, 296, 320, 350, 475, 600] : [0, 115, 320]
    // Edits persist between cases, exactly as when dragging the UI in sequence.
    if (process.argv.includes('--mixed')) {
      const alternating = { indextoeLength: 24, middletoeLength: -22, ringtoeLength: 24, littletoeLength: -22 }
      const opposite = { bigtoeLength: 24, indextoeLength: -22, middletoeLength: 24, ringtoeLength: -22, littletoeLength: 24 }
      const mixed = [0, 100, 115, 300, 320]
      const extremes = [0, 65, 100, 115, 170, 300, 320]
      cases.push(
        ['short/tight', { length: 210, toesLength: -15, toesFullness: 15, littletoeLength: -22 }, [0, 100, 115, 300, 310, 320, 335]],
        ['short/wide', { toesLength: 15, littletoeLength: 24 }, mixed],
        ['short/alternating', { ...alternating, toesLength: -15, toeGapScale: -75 }, extremes],
        ['long/alternating', { length: 285 }, extremes],
        ['slim/alternating', { toesFullness: -15 }, mixed],
        ['open/alternating', { toeGapScale: 100 }, mixed],
        ['long/opposite', { ...opposite, toesFullness: 0, toeGapScale: 0 }, mixed],
        ['short/opposite', { length: 210 }, mixed],
        ['full/opposite', { toesFullness: 15 }, mixed],
        ['closed/opposite', { toeGapScale: -75 }, mixed],
        // One control at a time can hit a fold missed by all-limit combinations.
        ['short/hallux', {
          preset: 0, length: 210, toesLength: 0, toesFullness: 0, toeGapScale: 0, bigtoeLength: -22
        }, [0, 104, 115, 124]],
        ['slim/outer-web', {
          preset: 0, length: 245, toesFullness: -15, toeGapScale: -75, ringtoeLength: 24, littletoeLength: -9
        }, [0, 104, 115, 304]],
        ['slim/uneven', {
          length: 210, width: 78, ballPadding: 3, toesLength: 15, toesFullness: -11,
          bigtoeLength: 24, indextoeLength: -22, middletoeLength: -22, ringtoeLength: 11, littletoeLength: -22
        }, [0, 104, 115, 304]],
        ['full/uneven', {
          length: 285, width: 89, footFat: 100, ballPadding: -100, toesLength: 14, toesFullness: 15,
          bigtoeLength: -22, indextoeLength: 24, middletoeLength: -22, ringtoeLength: 0, littletoeLength: 0
        }, [0, 104, 115, 304]],
        ['tight/outer-pad', {
          length: 210, width: 78, ballPadding: 100, toesLength: 0,
          bigtoeLength: 24, middletoeLength: 24, ringtoeLength: 24, littletoeLength: -22
        }, [0, 302, 322]]
      )
    }
    if (process.argv.includes('--corners')) cases.push(...cornerCases())
    function decode(data, Type) {
      const bytes = Buffer.from(data, 'base64')
      return new Type(bytes.buffer, bytes.byteOffset, bytes.byteLength / Type.BYTES_PER_ELEMENT)
    }
    let probe, firstNail, rest, failures = 0, count = 0, strain = 0
    for (const [name, controls, samples = ticks] of cases) for (const tick of samples) {
      count++
      const data = await page.evaluate(capture, { tick, controls: tick ? {} : controls, first: !probe })
      const pos = decode(data.position, Float32Array)
      if (!probe) {
        const skin = decode(data.index, Uint16Array)
        firstNail = skin.reduce((max, x) => Math.max(max, x), 0) + 1
        probe = buildProbe(pos, skin)
      }
      const lengths = nailEdges(pos, firstNail)
      if (!tick) rest = lengths
      for (let k = 0; k < lengths.length; k++) {
        strain = Math.max(strain, Math.abs(lengths[k] / rest[k] - 1))
      }
      const { hits, maxCut } = probe(pos)
      if (hits) {
        failures++
        console.log(name, tick, hits, 'intersecting face pairs, longest segment (mm)', maxCut.toFixed(4))
      }
    }
    console.log(count, 'poses checked,', failures, 'with self-intersections')
    console.log('Largest change in nail edge length:', (strain * 100).toFixed(5) + '%')
    assert.ok(strain < .001, 'Nail edge changed by at least 0.1% during flexion')
    if (failures) process.exitCode = 1
  } finally {
    await browser.close()
  }
}
main().catch(e => { console.error(e); process.exitCode = 1 })
