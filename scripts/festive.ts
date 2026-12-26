import { brushes, cos, floor, PI, round, sin, type Brushes } from './pixels.ts'

const presents = {
  red: ['#691638', '#b91e39', '#ef3441', '#ff6460', '#ffdf5e', '#fff1a5', '#e69928'],
  blue: ['#232169', '#3d4eae', '#4986ff', '#78bcff', '#bbf8ff', '#ffffff', '#59bee7'],
  lavender: ['#342067', '#6938bb', '#9864ff', '#bb8fff', '#ffafca', '#ffe5f1', '#dd4a90'],
  gold: ['#83332a', '#d26b1f', '#ffae27', '#fff077', '#ef3451', '#ff8593', '#ae214a'],
  green: ['#123354', '#117371', '#11b294', '#5ae3b3', '#e53b4c', '#ff887d', '#b61f49'],
}
type GiftColor = keyof typeof presents
export function present(b: Brushes, x: number, base: number, w: number, h: number, key: GiftColor, flip = 1) {
  const [outline, side, front, light, ribbon, shine, dark] = presents[key]
  const y = base - h,
    d = round(w * 0.27),
    band = Math.max(2, round(w / 6))
  const rect = (u: number, v: number, l: number, t: number, color: string) => {
    b.rect(x + (flip > 0 ? u : w - u - l), y + v, l, t, color)
  }
  const c = round((w - d) / 2) - floor(band / 2)
  rect(-1, -1, w + 2, h + 2, outline)
  rect(0, 2, w, h - 2, side)
  rect(0, 3, w - d, h - 3, front)
  rect(0, h - 1, w - d, 1, side)
  rect(0, 0, 1, h - 1, light)
  rect(c, 2, band, h - 2, ribbon)
  rect(c, 3, 1, h - 3, shine)
  rect(w - d + (d > 5 ? 2 : 1), 3, band - 1, h - 3, dark)
  const lid = round(h * 0.25)
  rect(-2, -1, w + 4, lid + 3, outline)
  rect(-1, 0, w + 2, lid, side)
  rect(-1, 0, w - d + 1, lid, front)
  rect(-1, 0, w - d + 1, 1, light)
  rect(c, 0, band + 1, lid, ribbon)
  rect(c, 0, 1, lid, shine)
  rect(w - d + (d > 5 ? 2 : 1), 0, band - 1, lid, dark)
  // The loops are two tiny staircase ribbons with empty centers.
  const k = round(w / 2)
  for (const s of [-1, 1]) {
    const n = Math.max(4, round(w * 0.31))
    for (let i = 0; i < n; i++) {
      rect(k + s * i, -1 - round(i * 0.66), 2, 2, i < 2 ? dark : ribbon)
      rect(k + s * i, -2, 1, 1, dark)
    }
    rect(k + s * n, -round(n * 0.66), 2, round(n * 0.66) - 1, ribbon)
    rect(k + s * (n - 1), -1 - round(n * 0.66), 2, 1, shine)
    rect(k + s * (n - 1), -2, 1, 1, shine)
  }
  rect(k - 1, -3, band, 3, ribbon)
  rect(k - 1, -3, band - 1, 1, shine)
}

export function sparkle(b: Brushes, x: number, y: number, r: number, color: string) {
  const { rect, dot } = b
  rect(x, y - r, 1, 2 * r + 1, color)
  rect(x - r + 1, y, r * 2 - 1, 1, color)
  if (r >= 3) rect(x - 1, y - 1, 3, 3, color)
  dot(x, y, '#fffde5')
}

export function topper() {
  const b = brushes(72, 72, 7365)
  const { glow, save, poly, rect } = b
  const star = (r: number, y: number, color: string) => {
    poly(
      Array.from({ length: 10 }, (_, i) => {
        const d = i % 2 === 0 ? r : r * 0.53,
          t = PI * i * 0.2
        return [round(36 + d * sin(t)), round(y - d * cos(t))]
      }),
      color,
    )
  }
  glow(36, 36, 36, '#ff931b', 0.37)
  glow(36, 36, 24, '#ffd432', 0.65)
  star(16, 37, '#e07917')
  star(16, 35, '#fff5b0')
  star(15, 36, '#ffbc22')
  star(13, 34, '#ffdd31')
  star(10, 34, '#fff15e')
  rect(34, 28, 2, 4, '#ffffd5')
  rect(32, 32, 2, 2, '#ffffd5')
  rect(28, 33, 4, 2, '#ffffd5')
  sparkle(b, 56, 29, 2, '#ffe599')
  sparkle(b, 12, 41, 3, '#ffdf67')
  sparkle(b, 25, 19, 2, '#fff7b3')
  sparkle(b, 50, 14, 1, '#fff7b3')
  save('star')
}

export function littleGifts() {
  const b = brushes(32, 32, 3245)
  present(b, 5, 28, 22, 18, 'red')
  b.save('gift')
}

export function underTree(b: Brushes) {
  const { oval, rect, rand, glow } = b
  const colors = ['#1f317494', '#324e91c4', '#2f5596b0', '#405a9d75']
  for (let i = 0; i < 20; i++) {
    oval(116 + rand(-50, 50), 260 + rand(-2, 11), rand(24, 55), rand(3, 7), b.pick(colors))
  }
  oval(116, 262, 58, 8, '#122752cf')
  rect(107, 224, 20, 39, '#1f1831')
  rect(109, 229, 12, 33, '#5e2931')
  rect(111, 231, 3, 31, '#833637')
  rect(118, 230, 2, 31, '#391e2a')
  glow(109, 261, 83, '#ff862c', 0.4, 0.27)
  glow(43, 261, 39, '#ff9e31', 0.23, 0.21)
  glow(176, 262, 55, '#ff9e31', 0.22, 0.21)
  present(b, 46, 265, 20, 26, 'blue')
  present(b, 65, 269, 32, 25, 'red', -1)
  present(b, 139, 263, 21, 24, 'gold')
  present(b, 165, 264, 27, 25, 'green')
  present(b, 31, 269, 18, 15, 'gold')
  present(b, 51, 274, 21, 16, 'lavender')
  present(b, 95, 273, 18, 17, 'green')
  present(b, 123, 271, 25, 17, 'blue', -1)
  present(b, 156, 273, 23, 19, 'red')
  present(b, 190, 267, 14, 12, 'lavender')
  for (let i = 0; i < 21; i++)
    rect(rand(26, 211), rand(274, 282), rand(1, 5), 1, b.pick(['#677bd6', '#acc8ff', '#4762a7']))
}
