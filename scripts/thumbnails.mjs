// Optional build tool for the seven bundled theme illustrations. Run with
// node scripts/thumbnails.mjs on a machine with Chrome and Playwright.
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { themes } from '../src/config.js'

const out = new URL('../public/themes/', import.meta.url)
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage()
  for (const theme of themes) {
    const uri = await page.evaluate(illustrate, theme)
    await writeFile(new URL(theme.id + '.webp', out), Buffer.from(uri.split(',')[1], 'base64'))
  }
} finally {
  await browser.close()
}

function illustrate(theme) {
  const { id, particle, gold, ruby, silver, light, sky, aurora, ice } = theme
  const winter = id === 1, rose = id === 2, neon = id === 3
  const gilt = id === 4, classic = id === 5, galaxy = id === 6
  const solid = !(neon || gilt || galaxy)
  const [zenith, horizon, deep, green, edge] = [
    ['#00191b', '#278471', '#001f1b', '#076045', '#56ce88'],
    ['#071c54', '#8ecbff', '#06204e', '#4f9be7', '#f6ffff'],
    ['#381247', '#ff8cae', '#471442', '#c53575', '#ffb4ca'],
    ['#070521', '#2c28b9', '#10155a', '#1c3fcd', '#0ffcff'],
    ['#060506', '#241207', '#1a0e03', '#9d6019', '#ffdf79'],
    ['#280408', '#d44419', '#071813', '#135033', '#56a953'],
    ['#05062c', '#251272', '#211054', '#7139c9', '#89bbff']
  ][id]
  let seed = 1439 + id * 31
  const rand = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296)
  const between = (a, b) => a + rand() * (b - a)
  const pick = a => a[Math.floor(rand() * a.length)]
  const { sin, cos, PI } = Math
  const tau = PI * 2, X = 93, Y = 22
  function surface(scale) {
    const cv = document.createElement('canvas')
    cv.width = 360 * scale
    cv.height = 180 * scale
    const ctx = cv.getContext('2d')
    ctx.scale(scale, scale)
    return ctx
  }
  const c = surface(4)
  c.lineCap = 'round'
  function path(points, color, width, alpha = 1) {
    c.globalAlpha = alpha
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    if (width) {
      c.strokeStyle = color
      c.lineWidth = width
      c.stroke()
    } else {
      c.fillStyle = color
      c.fill()
    }
  }
  function dot(x, y, r, color, alpha = 1) {
    c.globalAlpha = alpha
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fillStyle = color
    c.fill()
  }
  function glow(x, y, r, color, opacity = 1) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(.22, color + '86')
    g.addColorStop(.65, color + '1c')
    g.addColorStop(1, color + '00')
    c.globalAlpha = opacity
    c.fillStyle = g
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }
  function twinkle(x, y, size, tint, rays = false) {
    glow(x, y, 5.5 * size, tint, .45)
    glow(x, y, 2.3 * size, tint, .83)
    dot(x, y, size * .64, '#fffef4')
    if (rays) {
      const len = size * 4.3, w = size * .41
      path([[x - len, y], [x - w, y - w], [x, y - len], [x + w, y - w],
        [x + len, y], [x + w, y + w], [x, y + len], [x - w, y + w]], '#ffffff', 0, .9)
    }
  }
  function heart(x, y, r, color) {
    const pts = []
    for (let i = 0; i < 48; i++) {
      const t = i / 48 * tau
      pts.push([x + r * sin(t) ** 3, y - r * (.8125 * cos(t) - .3125 * cos(2*t) - .125 * cos(3*t) - .0625 * cos(4*t))])
    }
    path(pts, color)
  }
  function snowstar(x, y, r) {
    c.save()
    c.translate(x, y)
    for (let j = 0; j < 6; j++) {
      c.rotate(PI / 3)
      path([[0, 0], [0, r]], '#ffffff', r * .138)
      path([[-r * .27, r * .72], [0, r * .48], [r * .27, r * .72]], '#ffffff', r * .113)
    }
    c.restore()
  }

  // Multilayer sky, interstellar dust and luminous curtains.
  const backdrop = c.createLinearGradient(0, 0, 18, 180)
  backdrop.addColorStop(0, zenith)
  backdrop.addColorStop(.76, horizon)
  backdrop.addColorStop(1, sky)
  c.fillStyle = backdrop
  c.fillRect(0, 0, 360, 180)
  c.globalCompositeOperation = 'lighter'
  glow(X, 77, 116, gilt ? '#7c470f' : aurora, winter || rose ? .52 : .74)
  for (let i = 0; i < 350; i++) {
    const x = rand() * 360
    const y = (galaxy ? 104 : 70) - .26 * x + 24 * sin(x * .044) + 41 * (rand() - rand())
    const tint = pick([aurora, aurora, galaxy ? ruby : ice])
    glow(x, y, between(5, 42), tint, between(.02, galaxy ? .13 : gilt ? .03 : .052))
  }
  if (id < 3) {
    for (let x = -2; x < 360; x += .45) {
      const y = 44 + 25 * sin(x * .041) + 13 * cos(x * .059)
      const g = c.createLinearGradient(0, y - 57, 0, y + 8)
      g.addColorStop(0, ice + '00')
      g.addColorStop(.82, ice)
      g.addColorStop(1, ice + '00')
      path([[x + 14, y - 57], [x, y + 8]], g, .54, between(.04, .22))
    }
  }
  for (let j = 0; j < 610; j++) {
    const x = 360 * rand(), y = 156 * rand()
    if (j % 32) dot(x, y, .15 + rand() ** 4 * .75, pick([particle, silver]), rand())
    else twinkle(x, y, between(.46, 1.5), particle, true)
  }
  c.globalCompositeOperation = 'source-over'
  if (galaxy || neon) {
    const x = galaxy ? 174 : 30, y = galaxy ? 46 : 59
    glow(x, y, 57, ruby, .74)
    const planet = c.createLinearGradient(x + 4, y - 16, x - 6, y + 11)
    planet.addColorStop(0, silver)
    planet.addColorStop(.11, galaxy ? '#5f7bef' : ruby)
    planet.addColorStop(1, sky)
    dot(x, y, 16, planet)
    if (galaxy) {
      c.beginPath()
      c.ellipse(x, y, 27, 4, -.42, 0, PI)
      c.lineWidth = 2
      c.strokeStyle = '#ccdeff'
      c.stroke()
    } else {
      for (let y = 55; y <= 74; y += 3) path([[14, y], [46, y]], '#401d8a', 1.6)
    }
  }
  if (neon) {
    for (let i = 0; i < 77; i++) {
      const x = rand() * 360, h = between(9, 57)
      c.fillStyle = pick([deep, sky, zenith])
      c.fillRect(x, 136 - h, between(5, 15), h)
      path([[x, 136], [x, 136 - h], [x + 3, 136 - h]], pick([ruby, gold]), rand())
    }
    for (let x = -400; x <= 750; x += 55) path([[X, 127], [x, 180]], ruby, .58)
    for (let i = 0; i < 8; i++) path([[0, 136 + i * i], [360, 136 + i * i]], gold, .53)
  }
  if (solid) {
    for (let n = 0; n < 3; n++) {
      const ridge = x => 91 + 32 * n + 19 * sin(.024 * x + n) + 9 * cos(x * .08 + n)
      const points = Array.from({length: 181}, (_, i) => [2*i, ridge(2*i) - rand() * 4])
      path([[0, 180], ...points, [360, 180]], deep, 0, .33 + n * .2)
      for (let j = 0; j < 145; j++) {
        const x = rand() * 360, foot = ridge(x) + 4
        const h = between(.12, 1) ** 2 * (28 + 18 * n)
        for (let k = 0; k < 10; k++) {
          const w = (k + 3) * h * .014, y = foot - h + k * h * .091
          path([[x, y], [x + w, y + .28*h], [x, y + .2*h], [x - w, y + .29*h]], deep, 0, .19 + .21 * n)
        }
      }
      c.globalCompositeOperation = 'lighter'
      for (let i = 0; i < 21; i++) glow(rand() * 360, 111 + 24*n, 42, ice, .05)
      c.globalCompositeOperation = 'source-over'
    }
  }
  if (classic) {
    for (const x of [16, 177, 215, 266]) {
      const h = between(108, 136)
      path([[x - 15, h], [x, h - 17], [x + 15, h], [x + 15, h + 18], [x - 15, h + 18]], '#381715')
      path([[x - 19, h], [x, h - 20], [x + 19, h]], '#ffcaa9', 3)
      for (const dx of [-8, 7]) {
        path([[x + dx, h], [x + dx, h + 6]], '#fff8bc', 4)
        glow(x + dx, h + 2, 17, light)
      }
    }
  }

  // The tree is drawn back-to-front in tiers with individually lit needle clusters.
  if (solid) {
    path([[X, Y], [X + 61, 181], [X - 64, 181]], deep)
    for (let layer = 14; layer > 0; layer--) {
      const y = Y - 1 + layer * 10.8, scale = layer / 14
      const radius = 6 + scale * 71
      for (let j = 0; j < 14; j++) {
        const a = (j + rand() * .88) * PI / 14
        const span = radius * cos(a) * between(.81, 1.04)
        const rise = (7 + scale * 12 * sin(a)) * between(.58, 1.17)
        const pos = t => [X + span * t, y + rise * t + (3 + 6 * scale) * sin(t * PI)]
        path([pos(0), pos(.46), pos(1)], deep, 3 + scale * 5)
        for (let k = 0; k < 38; k++) {
          const t = k / 38, [x, y] = pos(t)
          const vx = (5 + 9 * scale) * (.9 - .51*t) * between(.45, 1.4) * Math.sign(span)
          const vy = (rand() - .63) * (10 + 15 * scale) + (1 - 2*t) * 3
          const tint = pick([green, green, green, deep, edge])
          path([[x, y], [x + vx, y + vy]], tint, between(.6, 2.7), between(.36, .94))
          for (let n = 0; n < 3; n++) {
            const rx = x + vx + between(-2, 3), ry = y + vy + between(-2, 3)
            path([[x + vx*.55, y + vy*.55], [rx, ry]], n ? tint : edge, rand() + .28, between(.22, .83))
          }
          if (winter || (classic && rand() < .12)) dot(x + vx, y + vy, between(.27, 1.24), '#ffffff', winter ? .45 : .78)
        }
      }
    }
  } else {
    c.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 4000; i++) {
      const t = Math.sqrt(rand()), a = tau * rand()
      const x = X + t * sin(a) * between(3, 74), y = Y + t * 179 + cos(a) * t * 11
      const tint = pick([green, edge, neon ? ruby : gold])
      if (i < 285) glow(x, y, between(3, 22), tint, .117)
      else dot(x, y, between(.22, 1.16), tint, between(.18, 1))
    }
  }

  // Elliptical strands, gold dust, glass baubles and a luminous topper.
  c.globalCompositeOperation = 'lighter'
  const turns = neon ? 7 : solid ? 3.62 : 4.35
  for (let i = 0; i < 920; i++) {
    const t = i / 920, a = tau * t * turns + .4
    if (solid && cos(a) < 0) continue
    const x = X + (4 + t * 83) * sin(a), y = Y + 9 + t * 173 + cos(a) * t * 13
    const tint = neon && sin(a*.5) > 0 ? ruby : galaxy ? pick(['#871fff', '#2834ff', '#5268ff']) : gold
    if (i % 2 === 0) glow(x, y, neon ? 5 : 7, tint, solid ? .135 : .19)
    dot(x, y, solid ? .66 : .84, tint, .62)
    if (i % 7 === 0) twinkle(x, y, between(.61, 1.32), tint)
    for (let n = 0; n < (solid ? 1 : 4); n++) {
      dot(x + between(-6, 6), y + between(-6, 6), between(.14, .96), tint, rand())
    }
  }
  c.globalCompositeOperation = 'source-over'
  if (solid) {
    const places = []
    for (let i = 0; i < 62; i++) {
      const t = between(.17, 1), x = X + t * between(-68, 68), y = Y + t * 157
      const r = between(2.7, 5.78) * (.55 + t * .61)
      if (places.some(p => Math.hypot(x - p[0], y - p[1]) < 2.64*r)) continue
      places.push([x, y])
      const color = pick([ruby, ruby, classic ? ruby : gold, gold])
      const coat = c.createRadialGradient(x - .35*r, y - .42*r, 0, x, y, r)
      coat.addColorStop(0, '#ffffff')
      coat.addColorStop(.25, color)
      coat.addColorStop(.8, color)
      coat.addColorStop(1, deep)
      dot(x, y + r*.4, r*1.2, deep, .49)
      dot(x, y, r, coat)
      dot(x - .33*r, y - .4*r, r*.19, '#ffffff')
      dot(x + .47*r, y + .39*r, r*.16, gold, .75)
    }
  }
  for (let i = 0; i < 193; i++) {
    const t = Math.sqrt(rand())
    const x = X + t * between(-81, 81), y = Y + 7 + t * 161
    twinkle(x, y, between(.42, 1.97), pick([light, gold, particle]), rand() < .14)
  }
  for (let i = 0; i < 120; i++) {
    const x = rand() * 360, y = rand() * 180, r = rand() ** 4
    if (i % 12 === 0 && rose) heart(x, y, 2 + r * 4, '#ffc7cf')
    else if (i % 17 === 0 && winter) snowstar(x, y, 3 + r * 5)
    else {
      const tint = classic ? '#ffede7' : particle
      dot(x, y, .37 + r * 2, tint, rand() * .75)
      if (r > .6) glow(x, y, 8 + 9*r, tint, .54)
    }
  }
  c.globalCompositeOperation = 'lighter'
  glow(X, Y, 45, light, .39)
  for (let j = 0; j < 24; j++) {
    const a = tau * j / 24, r = j % 6 === 0 ? 40 : between(8, 23)
    path([[X - sin(a)*1.9, Y + cos(a)*1.9], [X + cos(a)*r, Y + sin(a)*r],
      [X + sin(a)*1.9, Y - cos(a)*1.9]], particle, 0, j % 6 === 0 ? .74 : .28)
  }
  c.globalCompositeOperation = 'source-over'
  if (rose) {
    heart(X, Y, 12, ruby)
    heart(X, Y, 9, '#ffe5d9')
  } else if (winter) snowstar(X, Y, 14)
  else {
    const star = r => Array.from({length: 10}, (_, i) => {
      const k = i % 2 ? r * .42 : r
      return [X + k * sin(i * PI / 5), Y - k * cos(i * PI / 5)]
    })
    path(star(14), gold)
    path(star(11), '#ffffeb')
  }
  const result = surface(1)
  result.imageSmoothingQuality = 'high'
  result.drawImage(c.canvas, 0, 0, 360, 180)
  result.globalCompositeOperation = 'lighter'
  result.globalAlpha = .095
  result.filter = 'blur(2px)'
  result.drawImage(c.canvas, 0, 0, 360, 180)
  return result.canvas.toDataURL('image/webp', .94)
}
