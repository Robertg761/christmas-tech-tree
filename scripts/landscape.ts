import {
  abs,
  brushes,
  clamp,
  cos,
  floor,
  max,
  min,
  mix,
  PI,
  random,
  round,
  sin,
  sqrt,
  type Brushes,
} from './pixels.ts'

/** Each bough is split into a shadow, a moonlit face and the snow resting on it. */
function pine(b: Brushes, x: number, ground: number, h: number, colors: string[], spread = 0.25) {
  const { rect, line, dot, rand } = b
  const y = ground - h
  const [shade, mid, light, snow, rim] = colors
  rect(x, y, max(1, h * 0.052), h, shade)
  const tiers = round(5 + h * 0.064)
  for (let i = tiers; i >= 0; --i) {
    const k = i / tiers
    const root = y + k * h * 0.75
    const width = max(1, spread * h * (0.19 + k * 0.81))
    const height = h * (0.1 + (1 - k) * 0.02)
    for (const side of [-1, 1]) {
      const extent = round(width * rand(0.8, 1.1))
      const dy = height * rand(0.7, 1.05)
      const snowCap = rand(0.34, 0.85)
      for (let step = 0; step <= extent; step++) {
        const t = step / extent
        const u = x + step * side
        const v = root + dy * (1 - (1 - t) ** 1.55) + rand(-1, 1)
        const tip = (1 - t) * h * 0.14
        const needles = max(1, tip + rand(0.005 * h, 0.052 * h))
        rect(u, v, 1, needles, shade)
        if (step < extent && rand() > 0.14) rect(u, v, 1, needles * rand(0.32, 0.81), side > 0 ? mid : light)
        if (snow && t > 0.1 && (side === -1 || rand() < 0.76)) {
          const d = max(1, h * 0.032 * (1 - t * 0.65))
          rect(u, v - d, 1, d + rand(0, 1 + h * 0.02), snow)
          if (rim && rand() < snowCap) dot(u, v - d, rim)
        }
        if (h >= 40 && rand() > 0.7) line(u, v + 1, u + side * 2, v + needles * 0.6, side < 0 ? light : mid)
      }
    }
  }
  line(x, y + 2, x, y - 1, light)
}

function cabin(b: Brushes, x: number, y: number) {
  const { rect, line, dot, poly, oval, rand, pick, glow } = b
  const ink = '#101737',
    deep = '#26204a',
    snow = '#ccdfff',
    shadow = '#728eca'
  const wood = '#5a3047',
    warm = '#a1513c'
  // Chimney smoke follows the air toward the valley.
  for (let i = 0; i < 26; i++) {
    const a = x + 19 + i * 0.42 + sin(i * 0.37) * 2
    oval(a, y - 42 - i, 1 + i * 0.21, 1.3, '#abcaf925')
  }
  // A-pitch roof, gabled end, log siding and chimney.
  rect(x - 35, y - 21, 72, 21, ink)
  rect(x - 34, y - 21, 35, 20, wood)
  rect(x + 2, y - 21, 33, 21, '#372039')
  for (let i = -20; i < 0; i += 3) {
    rect(x - 34, y + i, 34, 1, '#8e453b')
    rect(x + 2, y + i + 1, 33, 1, '#592a3b')
    rect(x + (i % 2 ? -36 : -35), y + i, 3, 2, i % 2 ? warm : wood)
    rect(x + 35, y + i, 2, 2, wood)
  }
  poly(
    [
      [x - 36, y - 19],
      [x - 16, y - 42],
      [x + 2, y - 19],
    ],
    wood,
  )
  for (let i = 1; i <= 7; i++) rect(x - 16 - i * 2, y - 39 + i * 2.6, i * 4, 1, warm)
  const window = (a: number, c: number, w: number, h: number) => {
    rect(a - 2, c - 2, w + 4, h + 4, ink)
    rect(a - 1, c - 1, w + 2, h + 2, '#e76b2e')
    rect(a, c, w, h, '#ffb734')
    rect(a, c + 2, w, h - 3, '#ffe667')
    rect(a, c + h - 4, w, 3, '#fff7ac')
    rect(a + floor(w / 2), c - 1, 1, h + 1, '#6e272b')
    rect(a, c + 3, w, 1, '#a84429')
    rect(a - 2, c + h + 1, w + 4, 1, '#eacbc9')
    glow(a + w * 0.5, c + h * 0.5, w * 1.85, '#ff6112', 0.52)
  }
  window(x - 30, y - 15, 7, 9)
  window(x - 11, y - 15, 7, 9)
  window(x + 8, y - 15, 9, 9)
  window(x + 22, y - 15, 9, 9)
  window(x - 20, y - 29, 7, 6)
  rect(x - 21, y - 15, 9, 15, ink)
  rect(x - 20, y - 14, 7, 14, '#823d37')
  rect(x - 19, y - 13, 5, 5, '#ffb032')
  dot(x - 15, y - 5, '#ffe884')
  rect(x - 23, y - 1, 13, 1, shadow)
  poly(
    [
      [x - 17, y - 45],
      [x + 24, y - 45],
      [x + 43, y - 19],
      [x + 3, y - 19],
    ],
    ink,
  )
  poly(
    [
      [x - 17, y - 46],
      [x + 24, y - 46],
      [x + 43, y - 22],
      [x + 3, y - 22],
    ],
    shadow,
  )
  poly(
    [
      [x - 17, y - 46],
      [x + 24, y - 46],
      [x + 40, y - 25],
      [x + 2, y - 25],
    ],
    '#95afeb',
  )
  rect(x - 16, y - 47, 41, 2, snow)
  for (let i = 0; i < 26; i++) {
    const dy = rand(1, 20)
    rect(x - 13 + dy * 0.8 + rand(1, 30), y - 45 + dy, rand(1, 5), 1, pick(['#859cdb', '#afc8fe']))
  }
  for (let i = 4; i < 43; i++) {
    const l = rand(0, 2)
    rect(x + i, y - 25, 1, l + 1, '#afc8fe')
    if (rand() < 0.1) rect(x + i, y - 23, 1, rand(2, 6), shadow)
    if (i % 4 === 0) {
      const color = pick(['#ff7056', '#ffce53', '#ffdd73', '#72ffdb'])
      rect(x + i, y - 20, 2, 1, color)
      glow(x + i, y - 20, 4, color, 0.48)
    }
  }
  for (const sign of [-1, 1]) {
    line(x - 17, y - 44, x - 17 + 21 * sign, y - 20, ink, 5)
    line(x - 17, y - 44, x - 17 + 21 * sign, y - 20, warm, 3)
    line(x - 17, y - 46, x - 17 + 21 * sign, y - 22, shadow, 4)
    line(x - 17, y - 47, x - 17 + 21 * sign, y - 23, snow, 3)
  }
  rect(x + 14, y - 49, 8, 12, deep)
  rect(x + 15, y - 48, 5, 10, wood)
  rect(x + 13, y - 50, 10, 3, ink)
  rect(x + 13, y - 51, 10, 2, snow)
  rect(x + 14, y - 49, 3, 2, shadow)
  for (const sign of [-1, 1]) {
    oval(x + 33 * sign, y - 1, 9, 3, shadow)
    oval(x + 33 * sign, y - 2, 8, 2, snow)
  }
  glow(x - 17, y + 1, 31, '#ff671e', 0.35, 0.24)
  for (let i = 0; i < 35; i++) rect(x + rand(-30, 23), y + rand(0.5, 5), rand(1, 4), 1, '#ffce8540')
}

function peaks(b: Brushes, horizon: number, offset: number, colors: string[]) {
  const { w, rand, rect, dot } = b
  const [rock, face, snow, shade] = colors
  let x = -28
  while (x < w + 50) {
    const y = round(horizon - rand(23, 65)) + offset
    const width = round(rand(48, 104))
    const lean = rand(-0.22, 0.34)
    const h = horizon - y + 13
    let left = 0,
      right = 0,
      ridge = 0
    for (let i = 0; i < h; i++) {
      const t = i / h
      const s = x + lean * i
      left = clamp(left + rand(-2, 2), -5, 5)
      right = clamp(right + rand(-2, 2), -5, 5)
      ridge = clamp(ridge + rand(-1.5, 1.5), -4, 4)
      const a = s - (width * t + left),
        z = s + (width * t + right)
      const sp = s + i * 0.22 + ridge
      rect(a, y + i, z - a + 1, 1, rock)
      rect(a, y + i, sp - a + 1, 1, face)
      if (t < 0.45) {
        const edge = i * (t < 0.18 ? 1 : 1 - (t - 0.18) / 0.27) ** 2
        rect(a, y + i, min(sp - a, edge * 1.36 + rand(1, 3)), 1, snow)
        rect(sp - edge * 0.62, y + i, edge * 0.56 + 1, 1, snow)
        rect(sp, y + i, max(1, min(z - sp, edge + 1)), 1, shade)
        if (i % 2 === 0) dot(sp + 2, y + i, snow)
      }
    }
    x += rand(39, 91)
  }
}

export function landscape(mobile = false) {
  const b = brushes(mobile ? 255 : 640, mobile ? 490 : 384, mobile ? 24672 : 56781)
  const { w, h, rand, pick, rect, dot, glow, save } = b
  const ground = round(h * (mobile ? 0.904 : 0.83))
  const horizon = ground - (mobile ? 13 : 27)
  const colors: [number, string][] = [
    [0, '#070e29'],
    [0.24, '#101f4d'],
    [0.46, '#142c64'],
    [0.68, '#214a8b'],
    [0.85, '#4678c9'],
    [0.955, '#9a91da'],
    [1.1, '#fbaac6'],
  ]
  for (let y = 0; y <= horizon; y++) {
    const t = y / horizon
    const k = colors.findIndex(([p]) => p > t)
    const [s, a] = colors[k - 1],
      [e, z] = colors[k]
    rect(0, y, w, 1, mix(a, z, (t - s) / (e - s)))
  }
  // Discrete bands of cirrus, brightest at the horizon.
  const start = mobile ? 0.65 : 0.55
  for (let n = 0; n < (mobile ? 25 : 47); n++) {
    const x = rand(-50, w + 24),
      y = rand(horizon * start, horizon * 0.99)
    if (x > w * 0.08 && x < w * 0.41 && y < horizon * 0.87) continue
    const rx = rand(22, 105)
    const t = (y / horizon - start) / (1 - start)
    const color = mix('#3062ae', '#d6ace9', t * t)
    let ht = 1
    for (let j = -rx; j < rx; j += 3) {
      ht = clamp(ht + rand(-1.45, 1.4), 0.1, 9)
      const height = round(ht * (1 - (j / rx) ** 2))
      if (height > 0) rect(x + j, y - height, 3, height, color + (y > horizon * 0.84 ? '49' : '30'))
    }
    rect(x - rx * 0.6, y + 2, rx * 1.2, 1, color + '28')
  }
  // Sharp pinpoints and a few four-point stars, spaced clear of the title.
  const skip = random(764)
  for (let i = 0; i < w * 0.83; i++) {
    const x = round(rand(1, w - 1)),
      y = round(rand(1, horizon * 0.86))
    if (x > w * 0.09 && x < w * 0.43 && y > h * 0.235 && y < h * 0.68 && rand() < 0.77) continue
    const inTitle = mobile
      ? x > w * 0.09 && x < w * 0.91 && y < h * 0.38
      : x > w * 0.06 && x < w * 0.43 && y > h * 0.21 && y < h * 0.66
    const dim = (y < h * 0.107 && (x < w * 0.24 || x > w * 0.56)) || inTitle
    b.ctx.globalAlpha = dim ? skip(0.09, 0.28) : 1
    dot(x, y, pick(['#8fb8ff50', '#94ceffbe', '#bfdeff9e', '#94caff74', '#96e1ff59', '#c3e2ff']))
    if (rand() < 0.061) {
      const c = pick(['#c3e7ff', '#ffebba', '#fff7f2'])
      rect(x - 1, y, 3, 1, c)
      rect(x, y - 1, 1, 3, c)
      if (rand() < 0.45) rect(x, y - 2, 1, 5, c + '98')
      glow(x, y, 5, '#97dfff', 0.28)
    }
  }
  b.ctx.globalAlpha = 1
  peaks(b, horizon, 12, ['#3a56a4', '#465eaa', '#9399df', '#788bd6'])
  peaks(b, horizon + 6, 12, ['#233f82', '#2b4a96', '#688bd7', '#4366b4'])
  // Layered firs fading into the atmospheric perspective.
  const forests = [
    ['#344f92', '#3d61a6', '#486db1'],
    ['#233e7c', '#2d4e8b', '#345aa1'],
    ['#172e62', '#234677', '#2e5892'],
    ['#0d224b', '#102e5b', '#244979', '#4268a2'],
  ]
  forests.forEach((c, i) => {
    for (let x = -20; x < w + 20;) {
      const y = horizon - 5 + 10 * i + sin(x * 0.019 + i * 2) * 5 + cos(x * 0.043 - i) * 3
      const height = rand(7 + i * 3, 17 + i * 12) * (mobile ? 0.74 : 1)
      const d = round(rand(1 + i, 3 + i * 2))
      rect(x, y - 5, d + 1, h - y + 10, c[0])
      pine(b, x, y, height, c, rand(0.14, 0.25))
      x += d
    }
  })
  // A handful of cottages in the distance.
  for (let i = 0; i < (mobile ? 7 : 17); i++) {
    const x = rand(15, w - 12),
      y = ground - rand(2, 18)
    const r = round(rand(4, 9))
    rect(x - r, y - 6, r * 2, 7, '#132042')
    for (let j = 0; j < r; j++) {
      rect(x + j - r, y - 7 - j, 2 * (r - j), 1, '#18234b')
      rect(x + j - r, y - 8 - j, r * 1.1, 1, '#4c6fa8')
    }
    for (let j = -r + 1; j < r - 1; j += 4) {
      rect(x + j, y - 4, 2, 2, '#ffc46b')
      glow(x + j + 1, y - 3, 5, '#fc8943', 0.6)
    }
  }
  for (let x = 0; x < w; x++) {
    const y = ground - 2 + sin(x / 32) * 4 + cos(x / 43) * 4 - 3 * (x / w)
    rect(x, y, 1, h - y + 1, '#7599dc')
    rect(x, y, 1, 2, '#92baff')
    rect(x, y + sin(x * 0.051) * 2 + 8, 1, h - y, '#6186ca')
    rect(x, ground + 20 + 6 * sin(x * 0.031), 1, h - y, '#4c6ab3')
    rect(x, ground + 30 + 8 * sin(x * 0.02 + PI / 2), 1, h - y, '#364f93')
  }
  const pines = ['#0a1938', '#122956', '#1b4170', '#4670b3', '#7ea5e8']
  const dark = ['#071534', '#0d2147', '#0f345c', '#295794', '#5183ca']
  if (!mobile) {
    for (const [x, height] of [
      [-4, 120],
      [11, 89],
      [28, 66],
      [52, 56],
      [65, 44],
      [160, 49],
      [175, 74],
      [179, 50],
      [578, 56],
      [605, 95],
      [624, 66],
      [644, 137],
    ]) {
      pine(b, x, ground + 2, height, pines)
    }
    cabin(b, 98, ground + 3)
    pine(b, 146, ground + 9, 62, dark, 0.28)
    pine(b, 54, ground + 6, 42, pines, 0.26)
    pine(b, 32, ground + 12, 82, dark, 0.24)
    // A partly buried fence sloping down the hill.
    for (let j = 0; j < 4; j++) {
      const x = 134 + j * 16,
        y = ground + 10 + j * 2
      rect(x - 1, y - 9, 4, 11, '#1a2549')
      rect(x - 1, y - 9, 1, 11, '#4a4470')
      rect(x - 2, y - 10, 6, 2, '#9abcff')
      if (j < 3) {
        b.line(x + 2, y - 7, x + 14, y - 5, '#152443', 2)
        b.line(x + 2, y - 8, x + 14, y - 6, '#799adc')
      }
    }
  } else {
    pine(b, 241, ground + 5, 96, pines)
    pine(b, 2, ground - 5, 83, dark)
    cabin(b, -11, ground + 4)
    pine(b, 32, ground + 8, 40, pines)
  }
  for (let i = 0; i < w * 0.72; i++) {
    const x = rand(0, w),
      y = rand(ground + 10, h)
    rect(x, y, rand(1, 7), 1, pick(['#aad7ff60', '#487bcd9c', '#2747919c']))
  }
  // Darker banks at the edges frame the lit patch beneath the tree.
  for (let x = 0; x < w; x++) {
    const f = abs(x / w - 0.5) * 2
    const edge = (mobile ? 8 : 16) * f
    const y = h - 18 + 4 * cos(x * 0.038) + sin(x * 0.014) * 5 - edge
    rect(x, y, 1, h - y, '#253d7c')
    rect(x, y, 1, 2, '#4b68ae')
    rect(x, y + 6 + sin(x * 0.041) * 4, 1, h - y, '#162c65')
  }
  for (const side of [0, 1]) {
    const k = side ? -1 : 1
    for (let j = 0; j < (mobile ? 2 : 6); j++) {
      const x = side * w + k * rand(-10, mobile ? 18 : 48)
      pine(b, x, h + rand(-9, 24), rand(40, mobile ? 90 : 108), dark, 0.29)
    }
    if (!mobile)
      pine(
        b,
        w * side - k * 7,
        h + 25,
        side ? 212 : 185,
        ['#07132d', '#0a1d3b', '#11305d', '#284880', '#476aa2'],
        0.21,
      )
  }
  save(mobile ? 'valley-portrait' : 'valley')
}

export function moon() {
  const { rand, dot, glow, ctx, save } = brushes(80, 80, 254)
  glow(40, 40, 37, '#8aaeff', 0.28)
  glow(40, 40, 21, '#fff6b5', 0.3)
  for (let x = -13; x <= 13; x++)
    for (let y = -13; y <= 13; y++) {
      const len = sqrt(x * x + y * y)
      if (len < 12.6 && (x - 6) ** 2 + (y + 4) ** 2 > 11.3 ** 2) {
        dot(40 + x, 40 + y, len > 11.65 ? '#ffe796' : rand() < 0.09 ? '#ffefad' : '#fffcda')
      }
    }
  ctx.globalAlpha = 0.9
  for (const [x, y] of [
    [50, 31],
    [57, 21],
    [60, 38],
  ]) {
    dot(x, y, '#ffe19e')
    if (x === 50) {
      dot(x - 1, y, '#ffedb2')
      dot(x + 1, y, '#ffedb2')
      dot(x, y - 1, '#ffedb2')
      dot(x, y + 1, '#ffedb2')
    }
  }
  save('moon')
}
