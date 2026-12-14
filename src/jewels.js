import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Parts of the same finish share a draw call. Only the gift lid has a separate pivot.
const finishes = {
  gold: { color: 0xffce75, metalness: .86, roughness: .225, envMapIntensity: 1.36, emissive: 0x311804 },
  glass: { metalness: .52, roughness: .155, clearcoat: .68, clearcoatRoughness: .095, envMapIntensity: 1.18 },
  crystal: { metalness: .57, roughness: .09, clearcoat: .7, clearcoatRoughness: .065, ior: 1.82, envMapIntensity: 1.64 },
  metal: { metalness: .78, roughness: .215, envMapIntensity: 1.3 },
  luminous: { metalness: .64, roughness: .15, envMapIntensity: 1.55, emissive: 0xffb034, emissiveIntensity: .42 },
  velvet: { metalness: .08, roughness: .66, sheen: .88, sheenColor: 0xffc2ac, sheenRoughness: .59, side: THREE.DoubleSide },
  paper: { metalness: .22, roughness: .42 },
  ribbon: { color: 0xffd584, metalness: .7, roughness: .285, side: THREE.DoubleSide, envMapIntensity: 1.2 },
}

function materialFor(key, color) {
  const options = finishes[key]
  const Type = options.clearcoat || options.sheen ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial
  const material = new Type({ ...options, vertexColors: true })
  material.name = key
  material.userData.tint = options.color === undefined
  if (material.userData.tint) material.color.set(color)
  return material
}

const { PI, sin, cos, pow } = Math
const sphere = (x, y, z, segments = 12, rows = 8) =>
  new THREE.SphereGeometry(.5, segments, rows).scale(x, y, z)
const hoop = (r, wire, y, horizontal = false, sides = 16) =>
  new THREE.TorusGeometry(r, wire, 5, sides).rotateX(horizontal ? PI / 2 : 0).translate(0, y, 0)
const lathe = (profile, n) =>
  new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), n)

function shade(geometry, amount = 1) {
  const p = geometry.attributes.position
  const colors = new Float32Array(3 * p.count)
  if (typeof amount === 'function') {
    for (let i = 0; i < p.count; i++) colors.fill(amount(p.getX(i), p.getY(i), p.getZ(i)), i * 3, i * 3 + 3)
  } else colors.fill(amount)
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return geometry
}

function batch() {
  const bins = new Map()
  function add(key, geometry, amount) {
    if (!bins.has(key)) bins.set(key, [])
    if (!geometry.hasAttribute('color')) shade(geometry, amount)
    geometry.deleteAttribute('uv')
    bins.get(key).push(geometry)
  }
  function bake() {
    return Array.from(bins, ([key, list]) => {
      const geos = list.some(g => !g.index) ? list.map(g => g.index ? g.toNonIndexed() : g) : list
      const geometry = geos.length === 1 ? geos[0] : mergeGeometries(geos)
      geometry.computeBoundingSphere()
      return { key, geometry }
    })
  }
  return { add, bake }
}

// Individual, flat-cut faces catch the environment at different angles.
function facets() {
  const xyz = [], colors = []
  return {
    tri(a, b, c, gain = 1) {
      xyz.push(...a, ...b, ...c)
      for (let i = 0; i < 9; i++) colors.push(gain)
    },
    build() {
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3))
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
      geometry.computeVertexNormals()
      return geometry
    }
  }
}

function ball(add) {
  add('glass', sphere(1, 1, 1, 24, 16), (_, y) => 1 - .26 * Math.exp(-90 * (y + .1) ** 2))
  add('gold', lathe([[.158, .464], [.158, .483], [.113, .503], [.109, .564], [.075, .579], [0, .579]], 16))
  add('gold', hoop(.114, .012, .547, true))
  add('gold', hoop(.064, .014, .63, false, 12))
}

function bell(add) {
  add('metal', lathe([
    [0, .317], [.16, .25], [.225, .12], [.27, -.12], [.38, -.32], [.454, -.36],
    [.458, -.306], [.363, -.196], [.314, -.07], [.284, .146], [.244, .246],
    [.158, .319], [.068, .357], [0, .36],
  ], 24), (_, y) => y < -.34 ? .53 : 1)
  add('gold', hoop(.45, .021, -.329, true, 24))
  add('gold', hoop(.37, .013, -.204, true, 24))
  add('gold', hoop(.082, .021, .409))
  add('gold', sphere(.236, .236, .236).translate(0, -.36, 0))
  add('gold', new THREE.CylinderGeometry(.02, .02, .6, 6))
}

function gem(add) {
  const cut = facets(), n = 10
  function point(i, r, h) {
    const angle = 2 * PI * i / n
    return [r * sin(angle), h, r * cos(angle)]
  }
  for (let i = 0; i < n; i++) {
    const a = point(i, .5, .095), b = point(i + 1, .5, .095)
    const c = point(i + .5, .281, .337), d = point(i - .5, .281, .337)
    const e = point(i + .5, .332, -.125), f = point(i - .5, .332, -.125)
    cut.tri(a, b, c, i % 2 ? 1.72 : .81)
    cut.tri(a, c, d, 1.2)
    cut.tri(d, c, [0, .385, 0])
    cut.tri(b, a, e, 1.35)
    cut.tri(e, a, f, i % 2 ? .62 : 1.52)
    cut.tri(e, f, [0, -.517, 0], i % 2 ? 1.51 : .89)
  }
  add('crystal', cut.build())
  add('gold', hoop(.191, .019, .355, true, 10).rotateY(PI / 10))
  add('gold', hoop(.062, .015, .437, false, 12))
}

// Two mirrored crowns form a closed jewel, including when seen edge-on.
function crown(add, type) {
  const heart = type === 'heart', top = type === 'top'
  const n = heart ? 32 : 10
  const body = facets(), border = facets()
  const levels = heart ? [[.42, .187], [.76, .135], [.965, .047], [1, .013]]
    : top ? [[.27, .157], [.895, .046], [.957, .056], [1, .015]]
      : [[.905, .041], [1, .011]]
  function node(i, scale, z) {
    const a = i * 2 * PI / n
    if (heart) return [-.5 * scale * sin(a) ** 3,
      scale * (13 * cos(a) - 5 * cos(2*a) - 2 * cos(3*a) - cos(4*a) + 2.5) / 32, z]
    const r = scale * (i % 2 ? .219 : .5)
    return [-r * sin(a), r * cos(a), z * (i % 2 ? .67 : 1)]
  }
  for (let i = 0; i < n; i++) {
    for (const sign of [1, -1]) {
      const u = sign === 1 ? i : i + 1, v = sign === 1 ? i + 1 : i
      let a = [0, 0, sign * (top ? .214 : .201)], b = a
      for (let j = 0; j < levels.length; j++) {
        const [s, h] = levels[j]
        const c = node(u, s, sign * h), d = node(v, s, sign * h)
        const surface = j === levels.length - 1 || (top && j === 2) ? border : body
        const gain = heart ? 1 : ((i + j) % 2 ? 1.67 : .63)
        surface.tri(a, c, d, gain)
        if (j) surface.tri(a, d, b, heart ? 1 : 2.18 - gain)
        a = c
        b = d
      }
    }
    const h = levels.at(-1)[1]
    const a = node(i, 1, h), b = node(i + 1, 1, h)
    const c = node(i, 1, -h), d = node(i + 1, 1, -h)
    border.tri(a, c, d)
    border.tri(a, d, b)
  }
  add(top ? 'luminous' : heart ? 'glass' : 'metal', body.build())
  add('gold', border.build())
}

function snowflake(add) {
  const ice = facets()
  // Each prong has a diamond section and tapered, pointed end.
  for (let i = 0; i < 6; i++) {
    const a = i * PI / 3
    function point(x, y, z) {
      return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z]
    }
    function prong(y, dx, dy, width) {
      const l = Math.hypot(dx, dy)
      const u = point(0, y, 0), v = point(dx, y + dy, 0)
      const ring = Array.from({ length: 4 }, (_, k) => {
        const t = k * PI / 2, w = width * cos(t) / l
        return point(dx * .42 - dy * w, y + dy * .42 + dx * w, width * sin(t))
      })
      for (let k = 0; k < 4; k++) {
        const p = ring[k], q = ring[(k + 1) % 4]
        ice.tri(u, q, p)
        ice.tri(v, p, q, k % 2 ? 1.45 : .93)
      }
    }
    prong(-.02, 0, .52, .056)
    for (const side of [-1, 1]) {
      prong(.115, side * .147, .137, .032)
      prong(.241, side * .116, .135, .029)
    }
  }
  add('crystal', ice.build())
  add('crystal', new THREE.IcosahedronGeometry(.131))
}

// Ribbons are curved, double-sided strips. The gold hem follows the same surface.
function strip(rows, cols, surface, start = -1, end = 1) {
  const geometry = new THREE.PlaneGeometry(1, 1, cols, rows)
  const p = geometry.attributes.position
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= cols; j++) {
      p.setXYZ(i * (cols + 1) + j, ...surface(i / rows, start + (end - start) * j / cols))
    }
  }
  geometry.computeVertexNormals()
  return geometry
}

function bow(add) {
  function velvet(rows, surface) {
    add('velvet', strip(rows, 6, surface, -.924, .924))
    add('ribbon', strip(rows, 1, surface, -1, -.924))
    add('ribbon', strip(rows, 1, surface, .924, 1))
  }
  for (const side of [-1, 1]) {
    velvet(14, (t, v) => {
      const p = sin(PI * t), arc = sin(2 * PI * t)
      return [
        side * (.022 + p * (.455 - .033 * v * v)),
        .052 + .096 * p + .045 * arc + (.053 + .135 * p) * v,
        .139 * arc + .045 * cos(1.26 * PI * v) * (1 - p) + .08 * p * (1 - v * v)
      ]
    })
    velvet(8, (t, v) => [
      side * (.02 + .257 * t + .033 * sin(PI * t) + (.052 + .071 * t) * v),
      .069 - .487 * t + .097 * (1 - Math.abs(v)) * t ** 5 + v * .017,
      -.041 + .067 * sin(2 * PI * t) + .044 * v * v + side * t * v * .055,
    ])
  }
  add('velvet', sphere(.205, .214, .258).translate(0, .046, .041))
  add('gold', hoop(.082, .011, .046).translate(0, 0, .13))
}

function gift(add, lid) {
  const block = (w, h, d, x, y, z, r) =>
    (r ? new RoundedBoxGeometry(w, h, d, 1, r) : new THREE.BoxGeometry(w, h, d)).translate(x, y, z)
  // Real side walls leave an open box beneath the movable lid.
  add('paper', block(1, .062, 1, 0, -.394, 0, .01), .41)
  for (const side of [-1, 1]) {
    add('paper', block(1, .645, .04, 0, -.0555, side * .48, .009))
    add('paper', block(.04, .645, .921, side * .48, -.0555, 0, .009))
    for (const offset of [0, -.101, .101]) {
      const w = offset ? .009 : .158
      add('ribbon', block(w, .69, .013, offset, -.08, side * .501))
      add('ribbon', block(.013, .69, w, side * .501, -.08, offset))
    }
  }
  lid('paper', block(1.05, .166, 1.05, 0, 0, 0, .017))
  lid('ribbon', block(.166, .174, 1.058, 0, 0, 0, .008))
  lid('ribbon', block(1.058, .178, .166, 0, 0, 0, .008))
  lid('ribbon', block(1.053, .012, 1.053, 0, -.051, 0))
  for (let i = 0; i < 4; i++) {
    const a = PI * i / 2 + .3
    const length = i % 2 ? .306 : .422
    lid('ribbon', strip(15, 4, (t, v) => {
      const p = sin(PI * t), r = length * p + .025, z = (.052 + .037 * p) * v
      return [
        r * cos(a) - z * sin(a),
        .124 + .134 * p + .105 * sin(2 * PI * t) + .024 * v * v,
        r * sin(a) + z * cos(a),
      ]
    }))
  }
  lid('ribbon', sphere(.231, .193, .193).translate(0, .176, 0))
}

const makers = { ball, gem, bell, bow, gift, snowflake, star: crown, top: crown, heart: crown }
const cache = new Map()

/** Geometry is shared by type. Materials can be tinted independently per ornament. */
export function createJewel(type, color = 0xffcc6a) {
  if (!cache.has(type)) {
    const body = batch(), lid = batch()
    makers[type](body.add, type === 'gift' ? lid.add : type)
    cache.set(type, { body: body.bake(), lid: lid.bake() })
  }
  const parts = cache.get(type)
  const group = new THREE.Group()
  group.name = type
  const materials = new Map()
  function attach(parent, list) {
    for (const { key, geometry } of list) {
      if (!materials.has(key)) materials.set(key, materialFor(key, color))
      const mesh = new THREE.Mesh(geometry, materials.get(key))
      mesh.name = key
      parent.add(mesh)
    }
  }
  attach(group, parts.body)
  if (parts.lid.length) {
    const lid = new THREE.Group()
    lid.name = 'lid'
    lid.position.y = .342
    attach(lid, parts.lid)
    group.add(lid)
  }
  return group
}
