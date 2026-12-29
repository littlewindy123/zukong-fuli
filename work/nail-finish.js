import * as T from './three/build/three.module.js'

// model.py appends a square parameter grid for every nail. Use those original
// rows and columns as UVs so a finish moves with the plate through every bend.
export function makeNailFinish(geometry, material, skinCount, toeCount) {
  const count = geometry.attributes.position.count
  const edge = Math.sqrt((count - skinCount) / toeCount)
  if (!Number.isInteger(edge) || edge < 2) throw Error('Unexpected nail grid')
  const tile = 256, gutter = 2
  const surface = document.createElement('canvas')
  surface.width = toeCount * tile
  surface.height = tile
  const ctx = surface.getContext('2d')
  const map = new T.CanvasTexture(surface)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const uv = new Float32Array(2 * count)
  for (let k = skinCount; k < count; k++) {
    const j = k - skinCount
    const digit = Math.floor(j / (edge * edge))
    const col = j % edge
    const row = Math.floor(j / edge) % edge
    uv[k * 2] = (digit * tile + gutter + (tile - 2 * gutter) * col / (edge - 1)) / surface.width
    uv[k * 2 + 1] = (gutter + (tile - 2 * gutter) * row / (edge - 1)) / tile
  }
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
  let last = ''
  return (kind, color) => {
    const key = kind + color
    if (key === last) return
    last = key
    if (Boolean(material.map) !== Boolean(kind)) material.needsUpdate = true
    material.map = kind ? map : null
    material.color.set(kind ? 0xffffff : color)
    if (!kind) return
    for (let digit = 0; digit < toeCount; digit++) {
      ctx.save()
      ctx.translate(tile * digit, 0)
      ctx.beginPath()
      ctx.rect(0, 0, tile, tile)
      ctx.clip()
      ctx.fillStyle = color
      ctx.fillRect(0, 0, tile, tile)
      if (kind === 1) frenchTip(ctx)
      else moonlight(ctx, digit)
      ctx.restore()
    }
    map.needsUpdate = true
  }
}

function frenchTip(c) {
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(256, 0)
  c.lineTo(256, 69)
  c.bezierCurveTo(204, 25, 52, 25, 0, 69)
  c.closePath()
  c.fillStyle = '#fff7e7'
  c.fill()
  c.strokeStyle = '#d6b49a'
  c.lineWidth = 3
  c.stroke()
}

function moonlight(c, digit) {
  const silver = c.createLinearGradient(64, 0, 165, 230)
  silver.addColorStop(0, '#9bc3d2')
  silver.addColorStop(.5, '#fffbed')
  silver.addColorStop(1, '#9bb4ce')
  c.strokeStyle = silver
  c.fillStyle = silver
  c.lineWidth = 5
  c.beginPath()
  c.moveTo(-5, 176)
  c.bezierCurveTo(35, 248, 221, 248, 261, 176)
  c.stroke()
  if (digit === 0) {
    c.beginPath()
    c.arc(135, 123, 51, -.37 * Math.PI, 1.15 * Math.PI)
    c.bezierCurveTo(96, 139, 173, 135, 155, 76)
    c.fill()
  }
  const x = digit === 0 ? 103 : 128
  const y = digit === 0 ? 85 : 164
  const r = digit === 0 ? 29 : 23
  c.beginPath()
  c.moveTo(x, y - r)
  for (const [dx, dy] of [[1,0],[0,1],[-1,0],[0,-1]]) {
    c.quadraticCurveTo(x, y, x + dx * r, y + dy * r)
  }
  c.fill()
}
