import * as THREE from 'three'

const TAU = Math.PI * 2
const V = THREE.Vector3

function seeded(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
}

// One small spray. All needles have a root, a free tip and their own orientation.
// The shorter side shoots fork off the central stem to give each spray a broad fan.
function makeSpray(low) {
  const rand = seeded(23341)
  const pos = [], tone = []
  function vertex(v, value, frost = 0) {
    pos.push(v.x, v.y, v.z)
    tone.push(value, frost)
  }
  function shoot(start, end, count, spread) {
    const axis = end.clone().sub(start).normalize()
    const across = new V(axis.z, 0, -axis.x).normalize()
    const up = new V().crossVectors(axis, across)
    const base = start.clone().addScaledVector(across, -.023)
    const edge = start.clone().addScaledVector(across, .023)
    vertex(base, .15)
    vertex(edge, .17)
    vertex(end.clone().lerp(start, -.1), .50)
    for (let i = 0; i < count; ++i) {
      const s = (i + rand()) / count
      const root = start.clone().lerp(end, s)
      const a = i * 2.39996 + .6 * rand()
      const lateral = Math.cos(a)
      const lift = Math.sin(a)
      const reach = spread * (.72 + .48 * rand()) * (1 - .42 * s ** 3)
      const tip = root.clone().addScaledVector(axis, reach * (.48 + .5 * s + .24 * rand()))
        .addScaledVector(across, reach * lateral * (1 - .3 * s))
        .addScaledVector(up, reach * (.6 * lift + .23))
      // Broader recessed needles shade the interior without an opaque cone.
      const width = (low ? .052 : .033) * (.7 + rand()) * (1 - .42 * s) * (spread / .25)
      const edgeDir = axis.clone().multiplyScalar(width)
        .addScaledVector(across, -.47 * lateral * width).addScaledVector(up, -lift * width * .8)
      const shine = (.5 + .56 * rand() + .17 * lift) * (.74 + .26 * s)
      const ice = Math.pow(rand(), 7) * Math.max(0, lift + .15)
      vertex(root.clone().sub(edgeDir), shine * .19)
      vertex(root.clone().add(edgeDir), shine * .45)
      vertex(tip, shine * 1.68, ice)
    }
  }
  shoot(new V(), new V(0, .07, .86), low ? 17 : 46, .265)
  for (const sign of [-1, 1]) {
    shoot(new V(0, .015, .23 + .07 * rand()), new V(sign * .36, -.02, .64 + .08 * rand()), low ? 9 : 23, .215)
    shoot(new V(0, .01, .05), new V(sign * .31, .10, .36), low ? 5 : 14, .19)
  }
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('tone', new THREE.Float32BufferAttribute(tone, 2))
  return geometry
}

// Grow radial boughs in staggered whorls. Each follows its own bent centreline.
// Instances are sorted so the density slider can trim the secondary shoots in one draw.
function grow(low) {
  const rand = seeded(98526), sprays = [], wood = []
  function spray(start, end, roll, priority) {
    const axis = end.clone().sub(start)
    const size = axis.length()
    const side = new V(axis.z, 0, -axis.x).normalize().applyAxisAngle(axis.clone().normalize(), roll)
    const up = new V().crossVectors(axis, side).normalize().multiplyScalar(size * (.82 + .48 * rand()))
    side.multiplyScalar(size * (.8 + .4 * rand()))
    sprays.push({ start, axis, side, up, priority, variation: rand() })
  }
  function stem(start, end, r1, r2, n) {
    const axis = end.clone().sub(start).normalize()
    const tangent = new V().crossVectors(axis, Math.abs(axis.y) < .9 ? new V(0,1,0) : new V(1,0,0)).normalize()
    const ring = i => tangent.clone().applyAxisAngle(axis, TAU * i / n)
    for (let i = 0; i < n; ++i) {
      const a = ring(i), b = ring(i + 1)
      const p = start.clone().addScaledVector(a, r1), q = start.clone().addScaledVector(b, r1)
      const u = end.clone().addScaledVector(a, r2), v = end.clone().addScaledVector(b, r2)
      for (const pt of [p,q,u,u,q,v]) wood.push(pt.x, pt.y, pt.z)
    }
  }
  stem(new V(0, 0, 0), new V(0, 7.94, 0), .175, .012, 13)
  for (let y = .82; y < 7.925; y += .17 + .032 * (8 - y)) {
    const r = 2.96 * ((8 - y) / 7.28) ** .88
    const count = Math.round(4 + r * 5.8)
    const phase = rand() * TAU
    for (let j = 0; j < count; ++j) {
      const a = phase + TAU * (j + .5 * rand()) / count
      const outward = new V(Math.cos(a), 0, Math.sin(a))
      const sideways = new V(-outward.z, 0, outward.x)
      const height = y + (rand() - .5) * (.12 + .094 * r)
      const radius = r * (.856 + rand() * .165)
      const rise = radius * (.25 + .14 * rand())
      const sag = radius * (.015 + .054 * rand())
      const bend = (rand() - .5) * radius * .13
      const size = Math.min(.82, .24 + radius * .32, radius * .98)
      const along = (s, side = 0, lift = 0) => {
        const v = outward.clone().multiplyScalar(s * radius).addScaledVector(sideways, side + bend * s * s)
        v.y = height + rise * (1 - s) ** 2 - sag * Math.sin(Math.PI * s) + lift
        return v
      }
      stem(along(0), along(.48), .012 * r, .007 * r, 3)
      stem(along(.48), along(.93), .008 * r, .004 * r, 3)
      const length = size / radius
      const roll = (rand() - .5) * 1.1
      spray(along(1 - length), along(1), roll, .1)
      // Lateral forks along the branch, with the outermost pair always retained.
      const pairs = Math.max(1, Math.round(radius * 1.5))
      for (let k = 0; k < pairs; ++k) {
        for (const sign of [-1, 1]) {
          const s = .89 - .65 * k / pairs + (rand() - .5) * .125
          const reach = (.64 + .27 * rand()) * size
          const lateral = sign * reach * (.42 + .26 * rand())
          const lift = (rand() - .42) * .5 * reach + roll * lateral
          const base = Math.max(0, s - reach * .85 / radius)
          spray(along(base), along(s, lateral, lift), roll + (rand() - .5) * 1.25, k ? rand() * .78 : .25)
        }
      }
      // Upright new growth breaks up the regular spacing of the lower tiers.
      for (let k = 0; k < pairs; ++k) {
        const s = .90 - .57 * k / pairs
        const lift = size * (.22 + .29 * rand())
        const lateral = (rand() - .5) * .65 * size
        spray(along(Math.max(0, s - .63 * length)), along(s, lateral, lift), rand() * 3, .48 + rand() * 1.02)
      }
    }
  }
  spray(new V(0,7.48,0), new V(.012,8,0), 0, .1)
  for (let h = 5.5; h < 7.95; h += .045) {
    const a = h * 34.289, r = Math.min(.19, .28 * (8 - h))
    spray(new V(0,h - .25,0), new V(r * Math.cos(a), h, r * Math.sin(a)), a, .2)
  }
  sprays.sort((a,b) => a.priority - b.priority)
  const needles = makeSpray(low)
  for (const name of ['start', 'axis', 'side', 'up']) {
    const data = new Float32Array(sprays.length * 4)
    sprays.forEach((sprig, i) => {
      sprig[name].toArray(data, i * 4)
      data[i * 4 + 3] = name === 'start' ? sprig.priority : sprig.variation
    })
    needles.setAttribute('i' + name, new THREE.InstancedBufferAttribute(data, 4))
  }
  const bark = new THREE.BufferGeometry()
  bark.setAttribute('position', new THREE.Float32BufferAttribute(wood, 3))
  return { bark, needles, priorities: sprays.map(s => s.priority) }
}

const vertexShader = `
  uniform float clockTime, formed, lit, density, cosmic;
  uniform vec3 tint;
  varying vec3 vColor;
  #ifdef NEEDLES
    attribute vec2 tone;
    attribute vec4 istart, iaxis, iside, iup;
  #endif
  void main() {
    vec3 p = position;
    float level = clamp(p.y / 8., 0., 1.);
    #ifdef NEEDLES
      float seed = iaxis.w;
      float growth = smoothstep(.02, .74, formed - .25 * seed);
      float activeDensity = density * (1. - .87 * cosmic);
      float unfold = growth * growth * smoothstep(-.15, .025, activeDensity - istart.w);
      float spread = (.91 + .14 * density) * unfold;
      p = istart.xyz + (iside.xyz * position.x + iup.xyz * position.y) * spread
        + iaxis.xyz * position.z * unfold;
      p += (1. - growth) * ((seed - .5) * 7. * iup.xyz + 4. * iside.xyz);
      level = clamp(p.y / 8., 0., 1.);
      float r = length(p.xz);
      vec3 radial = vec3(p.x, .01, p.z) / max(.01, r);
      vec3 windward = normalize(mat3(modelMatrix) * radial);
      // Soft occlusion towards the trunk and in the valleys between boughs.
      float depth = (8. - p.y) * .403 - r;
      float ao = mix(.083, 1., 1. - smoothstep(-.04, .81, depth));
      float key = .61 + .41 * max(0., dot(windward, vec3(-.75, .0, .66)));
      float blue = pow(max(0., dot(windward, vec3(.96, .0, -.28))), 2.);
      float wave = sin(11.5 * p.x + 4.4 * p.z) * sin(10. * p.y - 2. * p.x + .42 * sin(clockTime));
      float warm = smoothstep(.53, 1., wave) * .46;
      float shine = (.57 + .55 * seed) * tone.x;
      vec3 needles = tint * key * shine * 1.41;
      needles += (vec3(.035, .073, .149) * blue + vec3(.23, .106, .022) * warm) * shine;
      needles += vec3(.28, .37, .42) * tone.y;
      vec3 glint = vec3(.69, .39, .103) * (tint + vec3(.6)) * shine;
      vColor = mix(glint, needles * ao, smoothstep(.34,.95,growth)) * (1. - .72 * cosmic);
    #else
      float ridge = .76 + .17 * sin(141. * p.x + 2. * p.y);
      vColor = vec3(.043, .018, .009) * ridge * (1. - cosmic) * formed;
    #endif
    vColor *= .092 + .908 * smoothstep(-.09, .09, lit - level);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }`

const fragmentShader = `
  varying vec3 vColor;
  uniform float formed, cosmic;
  void main(){
    float coverage = smoothstep(.07, .65, formed) * (1. - smoothstep(.18, .99, cosmic));
    #ifndef NEEDLES
      coverage *= smoothstep(.61, .86, formed);
    #endif
    float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .005837))));
    if(grain >= coverage) discard;
    gl_FragColor = vec4(vColor, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export function makePine(parent, low) {
  const { bark, needles, priorities } = grow(low)
  const uniforms = {
    formed: {value: 1}, clockTime: {value: 0}, lit: {value: 1.2},
    density: {value: 1}, cosmic: {value: 0}, tint: {value: new THREE.Color('#126650')}
  }
  const meshes = [bark, needles].map(geometry => {
    const material = new THREE.ShaderMaterial({
      uniforms, vertexShader, fragmentShader, side: THREE.DoubleSide,
      defines: geometry === needles ? { NEEDLES: 1 } : {}
    })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.name = geometry === needles ? 'Fir sprays' : 'Fir bark'
    mesh.frustumCulled = false
    mesh.raycast = () => {}
    parent.add(mesh)
    return mesh
  })
  function update(time, color, density, formed, lit, cosmic) {
    uniforms.clockTime.value = time
    uniforms.tint.value.copy(color)
    uniforms.density.value = density
    uniforms.formed.value = formed
    uniforms.lit.value = lit
    uniforms.cosmic.value = cosmic
    let lo = 0, hi = priorities.length
    const cutoff = density * (1 - .87 * cosmic) + .15
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (priorities[mid] <= cutoff) lo = mid + 1
      else hi = mid
    }
    needles.instanceCount = lo
    for (const mesh of meshes) mesh.visible = formed > .07 && cosmic < .99
  }
  update(0, uniforms.tint.value, 1, 1, 1.2, 0)
  return { update }
}
