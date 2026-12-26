import {
  abs,
  brushes,
  clamp,
  floor,
  max,
  min,
  PI,
  round,
  sin,
  sqrt,
  type Brushes,
  type Point,
} from './pixels.ts'
import { sparkle, underTree } from './festive.ts'

const pine = [
  '#051c29',
  '#032e32',
  '#044437',
  '#07593e',
  '#087649',
  '#159358',
  '#28ad68',
  '#4bc684',
  '#8ce6b4',
]
const frost = ['#38669a', '#6ca6cf', '#b5dffd', '#e2fbff']

function bough(b: Brushes, from: Point, end: Point, breadth: number, light: number, snowy: boolean) {
  const { rand, dot, line, rect, poly } = b
  const [x0, y0] = from,
    [x, y] = end
  const dir = x0 < x ? 1 : -1
  const length = abs(x - x0)
  const rise = y - y0
  const curl = length * 0.14
  const stem = (t: number): Point => [x0 + (x - x0) * t, y0 + rise * t + curl * sin(t * PI)]
  const [mx, my] = stem(0.45)
  poly(
    [
      [x0, y0],
      [mx, my - breadth * 0.58],
      [x, y - 1],
      [x - dir * 3, y + 4],
      [mx - dir * breadth, my + breadth],
      [x0 - dir * 2, y0 + breadth],
    ],
    pine[1],
  )
  const count = round(max(5, length / 3.1))
  // Groups of drooping needles under a curved, upturned branch.
  const tips: Point[][] = []
  for (let i = 0; i <= count; i++) {
    const t = i / count
    const [u, v] = stem(t)
    const s = (1 - t * 0.44) * breadth
    const d = s * rand(0.66, 1.25) - t * t * s * 0.45
    const far = u + dir * s * rand(0.34, 1)
    tips.push([
      [u - dir * 3, v - s * 0.3],
      [far - dir * 1, v + d * 0.82],
      [far, v + d],
      [far - dir * 4, v + d - 1],
      [u - dir * 5, v + d * 0.65],
    ])
  }
  for (const tuft of tips) poly(tuft, pine[0])
  const color = (i: number) => pine[clamp(round(i), 0, 8)]
  for (let i = 0; i <= count; i++) {
    const t = i / count
    const [u, v] = stem(t)
    const [, , [qx, qy]] = tips[i]
    const bright = light + rand(-0.5, 0.55) + t * 1.4
    poly(
      [
        [u - dir * 3, v - 3],
        [qx - dir, qy - 2],
        [u - dir * 4, qy - 4],
      ],
      color(bright - 2.1),
    )
    line(u - dir * 2, v - 2, qx - dir * 2, qy - 4, color(bright - 1.45), 2)
    const m = round(rand(2, 5))
    for (let j = 0; j < m; j++) {
      const l = rand(0.32, 0.92)
      const sx = u + (qx - u) * l
      const sy = v - 3 + (qy - v) * l
      line(sx, sy, sx - dir * rand(0.8, 3), sy - rand(1, 3), color(bright - rand(0.5, 1.7)), rand(1.1, 1.8))
    }
    poly(
      [
        [u - dir * 4, v - 4],
        [u + dir * 4, v - 3],
        [qx, qy - 3],
        [u, v + 1],
      ],
      color(bright - 0.38),
    )
    line(u - dir * 1, v - 4, qx - dir, qy - 5, color(bright + 0.14))
    if (rand() > 0.2) rect(qx - dir, qy - 5, 2, 2, color(bright + 0.5))
  }
  const ridge = max(1, round(length / 3))
  for (let i = 0; i <= ridge; i++) {
    const t = i / ridge,
      [u, v] = stem(t)
    line(u, v - 1, u + dir * rand(1.6, 4.2), v - rand(1.8, 4), color(light + t + rand(-1, 1)), 2)
  }
  if (snowy) {
    const start = rand(0.28, 0.55)
    for (let i = 0; i <= max(1, length) + 1; i++) {
      const t = i / max(1, length)
      if (t < start) continue
      const [u, v] = stem(t)
      const ht = round(sin(((t - start) / (1 - start)) * PI) * 2.5 + rand(0.05, 1.12))
      const y = v - 1 - ht * 0.5
      rect(u, y, 1, rand(2, 3.75), frost[0])
      rect(u, y - ht * 0.6, 1, ht + 1, frost[1])
      rect(u, y - ht * 0.6, 1, max(1, ht - 1), frost[2])
      if (rand() < 0.32 || t > 0.9) dot(u, y - ht * 0.6, frost[3])
    }
  }
}

const bulbColors = [
  ['#ff7335', '#ffcf48', '#fff7b9'],
  ['#ff7211', '#ffbf2e', '#fff7d1'],
  ['#ff1644', '#ff4d64', '#fff4a8'],
  ['#146cff', '#53c9ff', '#dffbff'],
  ['#ffc337', '#ffbc42', '#fff9e2'],
  ['#ff8830', '#ffe877', '#ffffff'],
]
const jewels = [
  ['#720d32', '#c51c37', '#ff4548', '#ffaca1'],
  ['#803319', '#e3721d', '#ffc143', '#ffeb72'],
  ['#26177a', '#5d42ed', '#8a83ff', '#bdedff'],
  ['#5e0a35', '#c80c37', '#ff3354', '#ff9c87'],
  ['#143c7b', '#0868b5', '#1eaaff', '#74e7ff'],
  ['#761032', '#c91832', '#ff4555', '#ff9596'],
]
function ornaments(b: Brushes) {
  const { rect, dot, oval, glow, pick, rand, line } = b
  const balls = [
    [-8, 55, 3],
    [15, 74, 4],
    [-24, 88, 4],
    [0, 94, 3],
    [31, 108, 4],
    [-42, 116, 3],
    [-9, 121, 5],
    [5, 112, 3],
    [43, 132, 4],
    [-32, 140, 5],
    [8, 154, 4],
    [-53, 160, 4],
    [27, 171, 5],
    [-4, 179, 4],
    [64, 181, 4],
    [-70, 188, 4],
    [-31, 195, 3],
    [-48, 207, 5],
    [5, 209, 4],
    [59, 213, 4],
    [86, 225, 4],
    [-80, 231, 5],
    [-19, 226, 4],
    [33, 237, 3],
    [48, 231, 5],
    [4, 242, 3],
    [-50, 234, 4],
  ]
  balls.forEach(([dx, y, r]) => {
    const x = 116 + dx
    const [shadow, low, mid, high] = pick(jewels)
    line(x, y - r - 6, x, y - r, '#997241')
    rect(x - 1, y - r - 1, 3, 2, '#f5b84b')
    oval(x, y + 1, r, r, '#091e32')
    oval(x, y, r, r, shadow)
    oval(x, y - 0.7, r - 0.25, r - 1, low)
    oval(x - 0.4, y - 1, r * 0.75, r * 0.71, mid)
    rect(x - r * 0.6, y - r * 0.6, 2, 2, high)
    dot(x - r * 0.6, y - r * 0.6, '#fff5df')
    dot(x + r * 0.55, y + r * 0.4, mid)
  })
  // Catenaries follow the skirt of each tier, looping over the next bough.
  const strings: [number, number, number, number, number][] = [
    [-17, 57, 17, 64, 5],
    [-29, 79, 3, 88, 6],
    [3, 88, 31, 79, 4],
    [-41, 102, -8, 102, 7],
    [-8, 102, 41, 111, 8],
    [-53, 132, -6, 127, 8],
    [-6, 127, 54, 130, 12],
    [-63, 149, -24, 159, 6],
    [-24, 159, 26, 148, 9],
    [26, 148, 65, 155, 11],
    [-73, 179, -27, 171, 9],
    [-27, 171, 21, 182, 9],
    [21, 182, 76, 173, 8],
    [-88, 201, -42, 194, 12],
    [-42, 194, 1, 201, 7],
    [1, 201, 55, 192, 9],
    [55, 192, 89, 206, 5],
    [-99, 223, -46, 219, 10],
    [-46, 219, 0, 226, 10],
    [0, 226, 41, 219, 9],
    [41, 219, 96, 224, 8],
  ]
  strings.forEach(([x0, y0, x1, y1, sag], k) => {
    const n = x1 - x0
    const path = (t: number): Point => [116 + x0 + t * n, y0 + t * (y1 - y0) + sag * (4 * t * (1 - t))]
    for (let i = 0; i <= n; i++) {
      const [x, y] = path(i / n)
      rect(x, y, 1, 2, '#281f27')
      dot(x, y, i % 4 === 0 ? '#f5b755' : '#ad7033')
    }
    const bulbs = round(n / 11.2)
    for (let i = 0; i < bulbs; i++) {
      const [x, y] = path((i + 0.38) / bulbs)
      const [halo, color, core] = pick(bulbColors)
      rect(x - 1, y, 3, 2, '#6a4422')
      rect(x - 1, y + 1, 3, 3, color)
      rect(x, y + 4, 1, 1, color)
      rect(x, y + 1, 1, 2, core)
      glow(x, y + 2, rand(6.5, 11.5), halo, 0.39)
      glow(x, y + 2, 4, color, 0.25)
      if ((k + i) % 9 === 0) sparkle(b, x, y + 2, 3, '#fff5b1')
    }
  })
  for (let i = 0; i < 75; i++) {
    const y = rand(52, 238),
      r = (y - 28) * 0.44,
      x = 116 + rand(-r, r)
    const [halo, c, core] = pick(bulbColors)
    rect(x, y, 2, 2, c)
    dot(x, y, core)
    glow(x, y, 5, halo, 0.38)
  }
}

export function tree() {
  const b = brushes(232, 288, 766833)
  const { rand, line, poly, dot, rect, glow } = b
  const tiers = [
    [25, 73],
    [35, 92],
    [45, 112],
    [55, 133],
    [64, 153],
    [76, 175],
    [84, 195],
    [93, 217],
    [103, 236],
  ]
  for (let i = tiers.length - 1; i >= 0; --i) {
    const [width, y] = tiers[i]
    const n = max(2, round(width / 13))
    const peak = max(28, y - (40 + width * 0.44))
    poly(
      [
        [116 - width + 6, y - 3],
        [116, peak],
        [116 + width - 6, y - 5],
        [116 + width * 0.71, y + 2],
        [116, y + 9],
        [116 - width * 0.7, y + 4],
      ],
      pine[1],
    )
    for (const side of [-1, 1]) {
      // Twigs on the silhouette rise through the gaps between the tiers.
      for (let j = 3; j >= 0; j--) {
        const z = y - 5 - j * 4.1
        const u = width - j * 5 - 2
        bough(
          b,
          [116 + side * u * 0.59, max(32, z - 19)],
          [116 + side * u, z + rand(-2, 3)],
          6.4,
          3,
          j === 1 && i % 3 !== 1,
        )
      }
    }
    for (let j = n; j >= 0; --j) {
      const t = j / n
      for (const side of j > 0 ? [-1, 1] : [i % 2 ? 1 : -1]) {
        const x = 116 + (j > 0 ? side * (t * width - 2) : rand(-2, 2))
        const v = y + (1 - t * t) * 9 + rand(-3.5, 2)
        const len = min(width - 3, 7 + t * 19)
        const base: Point = [x - len * side, max(32, v - rand(18, 25))]
        bough(
          b,
          base,
          [x + rand(-1, 1), v],
          10 + i * 0.37,
          rand(2.4, 3.65) + (side > 0 ? 0.6 : 0),
          j === n || (j > 0 && rand() < 0.26),
        )
      }
    }
  }
  for (let i = 0; i < 105; i++) {
    const y = rand(42, 242),
      d = sqrt(rand()) * (y - 30) * 0.42
    const x = 116 + d * (i % 2 ? 1 : -1)
    rect(x, y, 1 + floor(rand(0, 2)), 1, pine[5])
    dot(x, y - 1, pine[6])
  }
  for (let j = 0; j < 12; j++) {
    for (const side of [-1, 1])
      line(116, 35 + j, 116 + side * (j + rand(1, 4)), 37 + j * 1.65, pine[floor(rand(3, 7))], 2)
  }
  ornaments(b)
  underTree(b)
  glow(116, 39, 16, '#ffc42b', 0.76)
  b.save('tree')
}

// Repeat the same brushwork at branch scale. Wrap the edges before saving so
// the backdrop stays continuous when visitors pan deep into a large tree.
export function branchDetail() {
  const w = 352,
    h = 256,
    pad = 80
  const b = brushes(w + 2 * pad, h + 2 * pad, 95492)
  const { rand, pick, line, dot, glow, rect } = b
  for (let layer = 0; layer < 3; layer++) {
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 8; col++) {
        const x = pad + ((col + 0.5) * w) / 8 + rand(-16, 16)
        const y = pad + ((row + 0.5) * h) / 7 + rand(-15, 15)
        const dir = col % 2 === 0 ? -1 : 1
        bough(
          b,
          [x, y - 20],
          [x + dir * rand(31, 52), y + rand(5, 16)],
          rand(12, 17),
          1.6 + layer * 0.66 + rand(-0.4, 0.4),
          layer === 2 && rand() < 0.14,
        )
      }
    }
  }
  for (const row of [42, 174]) {
    const path = (x: number) => row + 17 * sin((x * 2 * PI) / w) + 8 * sin((x * 4 * PI) / w + 0.5)
    for (let i = 0; i < w; i++) {
      rect(i + pad, pad + path(i), 1, 2, '#05251e')
      dot(i + pad, pad + path(i), i % 5 === 0 ? '#df9a40' : '#88582a')
    }
    for (let i = 8; i < w; i += 16) {
      const x = i + pad,
        y = pad + path(i)
      const [halo, color, core] = pick(bulbColors)
      line(x, y + 1, x, y + 3, '#3b2b26')
      rect(x - 1, y + 3, 3, 4, color)
      rect(x, y + 3, 1, 3, core)
      glow(x, y + 4, 10, halo, 0.7)
    }
  }
  const tile = brushes(w, h, 17)
  tile.rect(0, 0, w, h, pine[1])
  for (const dx of [-w, w, 0]) for (const dy of [-h, h, 0]) tile.ctx.drawImage(b.canvas, dx - pad, dy - pad)
  tile.save('branches')
}
