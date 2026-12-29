import * as T from './three/build/three.module.js'
import {smooth} from './upstream/src/math/mesh.js'

export const duration = 6

// Joint positions are measured on the resized mesh, not in the original 245 mm space.
// Each chain has two hinges on the hallux, three elsewhere, plus a tip for drawing.
function jointGuide(foot, count, links) {
  const group = new T.Group()
  group.visible = false
  foot.add(group)
  const ball = new T.SphereGeometry(1, 12, 8)
  const rod = new T.CylinderGeometry(1, 1, 1, 10)
  function batch(geometry, size, color, order) {
    const mesh = new T.InstancedMesh(geometry, new T.MeshBasicMaterial({
      color, transparent: true, depthTest: false, depthWrite: false
    }), size)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.renderOrder = order
    group.add(mesh)
    return mesh
  }
  const beams = batch(rod, links, 0x094846, 2)
  const centers = batch(rod, links, 0x9ce7cd, 3)
  const rings = batch(ball, count, 0x073f40, 4)
  const dots = batch(ball, count, 0xf7ffed, 5)
  const unit = new T.Vector3(0, 1, 0), axis = new T.Vector3(), obj = new T.Object3D()
  function place(mesh, i, r, h = r) {
    obj.scale.set(r, h, r)
    obj.updateMatrix()
    mesh.setMatrixAt(i, obj.matrix)
  }
  let scale = 1
  // Keep guides legible on a phone and let fine detail show through at close range.
  function setScale(chains, mmPerPixel) {
    const next = Math.min(1.5, Math.max(.22, mmPerPixel * 2.35))
    if (next !== scale) {
      scale = next
      update(chains)
    }
  }
  function update(chains) {
    if (!group.visible) return
    let node = 0, edge = 0
    for (const {points} of chains) {
      let prev
      for (const point of points) {
        if (prev) {
          axis.subVectors(point, prev)
          const length = axis.length()
          obj.position.lerpVectors(prev, point, .5)
          obj.quaternion.setFromUnitVectors(unit, axis.normalize())
          place(beams, edge, .99 * scale, length)
          place(centers, edge++, .49 * scale, length)
        }
        const r = (point === points.at(-1) ? 1.4 : 2.08) * scale
        obj.position.copy(point)
        place(rings, node, r)
        place(dots, node++, r * .59)
        prev = point
      }
    }
    for (const mesh of group.children) mesh.instanceMatrix.needsUpdate = true
  }
  return {group, update, setScale}
}

// Affine rotation in the sagittal plane. Compose in parent space so bending a
// proximal joint carries both distal joints without changing segment lengths.
function rotate(m, parent, pivot, angle) {
  const c = Math.cos(angle), s = Math.sin(angle)
  m.c = parent.c * c - parent.s * s
  m.s = parent.c * s + parent.s * c
  m.y = parent.y + (parent.c - m.c) * pivot.y - (parent.s - m.s) * pivot.z
  m.z = parent.z + (parent.s - m.s) * pivot.y + (parent.c - m.c) * pivot.z
}

const identity = {c: 1, s: 0, y: 0, z: 0}
const pulse = (t, start, peak, end) => smooth(start, peak, t) * (1 - smooth(peak, end, t))

export function makeToeRig(foot, toes, rest, meta, skinN, pos) {
  const base = new Float32Array(pos.length)
  const halluxRoot = []
  const chains = toes.map((toe, i) => {
    const stops = i ? [.02, .39, .65, .91] : [.02, .46, .91]
    return {
      stops, vertices: [], sections: stops.map(() => []),
      anchors: stops.map(() => new T.Vector3()), points: stops.map(() => new T.Vector3()),
      transforms: stops.slice(1).map(() => ({}))
    }
  })
  const count = chains.reduce((n, c) => n + c.stops.length, 0)
  const guide = jointGuide(foot, count, count - chains.length)
  // Only the mobile region needs skinning. Nail and skin vertices use the same field.
  for (let k = 0; k < meta.length / 2; k++) {
    const i = meta[2 * k]
    if (i < 0) continue
    const {vertices, stops, sections} = chains[i]
    const j = 3 * k, toe = toes[i]
    const q = (rest[j + 2] / 100 - toe[5]) / (toe[2] - toe[5])
    if (q < -.06) continue
    // Ease in later along the flanks, where adjacent toes share the web.
    const flank = smooth(.60, .92, Math.abs(rest[j] / 100 - toe[0]) / toe[3])
    const start = .035 + .10 * flank, end = .31 + .055 * flank
    const a = smooth(start, end, q)
    // End the dorsal blend just before the cuticle. The plate and its bed
    // then ride the last bone together, leaving the plantar pad flexible.
    const height = rest[j + 1] / (100 * toe[4])
    const bed = smooth(1.10, 1.56, height)
    // Spread the fifth toe's bend over a wider band on the plantar side.
    const padSpread = i === 4 ? .06 * smooth(1.10, .55, height) : 0
    const b = smooth(stops[1] - .19 - padSpread, stops[1] + .18 + padSpread - (i ? 0 : .065 * bed), q)
    const c = i ? smooth(.54 - .24 * bed, .75 - .16 * bed, q) : 0
    const v = {j, w0: 1 - a, w1: a - b, w2: b - c, w3: c}
    vertices.push(v)
    const wide = i ? a : smooth(start, end + .14 * bed, q)
    if (wide !== a) halluxRoot.push({v, a, b, wide})
    if (k < skinN) stops.forEach((v, h) => {
      if (Math.abs(q - v) < .052) sections[h].push(j)
    })
  }

  let heel
  function bind(length) {
    heel = length / 2
    base.set(pos)
    // Use the rear edge of the heel's contact patch as the pivot.
    let rear = 0
    for (let j = 0; j < 3 * skinN; j += 3) {
      if (base[j + 1] <= .10) rear = Math.max(rear, -base[j + 2])
    }
    if (rear > heel * .55) heel = rear
    for (const {sections, anchors} of chains) {
      sections.forEach((slice, k) => {
        // The midpoint of the bounds is independent of local triangle density.
        const bounds = new T.Box3(), point = new T.Vector3()
        for (const j of slice) bounds.expandByPoint(point.fromArray(base, j))
        bounds.getCenter(anchors[k])
      })
    }
    // A short hallux can fold its dorsal skin on lift. Spread the root
    // blend as the hinge spacing shrinks relative to the joint height.
    const [root, hinge] = chains[0].anchors
    const compact = smooth(.86, 1.07, root.y / (hinge.z - root.z))
    for (const {v, a, b, wide} of halluxRoot) {
      const weight = a + (wide - a) * compact
      v.w0 = 1 - weight
      v.w1 = weight - b
    }
  }

  function pose(seconds) {
    let pitch = 0
    chains.forEach(({vertices, anchors, points, transforms}, i) => {
      const t = seconds - .065 * i
      const lift = pulse(t, 0, 1.04, 2.21)
      const flex = pulse(t, 1.70, 2.96, 4.31)
      const release = pulse(t, 3.88, 4.72, 5.72)
      const root = -(.42 - i * .024) * lift - .06 * flex - .21 * release
      const middle = (i ? .51 : .39) * flex + .09 * lift + .12 * release
      const angles = [root, middle, .28 * flex + .055 * lift]
      let parent = identity
      for (let h = 0; h < anchors.length; h++) {
        const p = anchors[h]
        points[h].set(p.x, parent.c * p.y - parent.s * p.z + parent.y,
          parent.s * p.y + parent.c * p.z + parent.z)
        if (h < transforms.length) {
          rotate(transforms[h], parent, p, angles[h])
          parent = transforms[h]
        }
      }
      const [a, b, c = b] = transforms
      for (const {j, w0, w1, w2, w3} of vertices) {
        const cos = w0 + w1 * a.c + w2 * b.c + w3 * c.c
        const sin = w1 * a.s + w2 * b.s + w3 * c.s
        const y = base[j + 1], z = base[j + 2]
        pos[j + 1] = cos * y - sin * z + w1 * a.y + w2 * b.y + w3 * c.y
        pos[j + 2] = sin * y + cos * z + w1 * a.z + w2 * b.z + w3 * c.z
        // Rock about the heel only as far as necessary to clear the ground.
        if (pos[j + 1] < 0) pitch = Math.max(pitch, -pos[j + 1] / (pos[j + 2] + heel))
      }
    })
    const angle = Math.atan(pitch)
    foot.rotation.x = -angle
    foot.position.set(0, heel * Math.sin(angle), heel * (Math.cos(angle) - 1))
    guide.update(chains)
  }

  return {
    bind,
    pose,
    setScale(mmPerPixel) { guide.setScale(chains, mmPerPixel) },
    show(on) { guide.group.visible = on; guide.update(chains) }
  }
}
