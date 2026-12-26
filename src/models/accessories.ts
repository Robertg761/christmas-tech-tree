import {
  ink,
  rubber,
  inset,
  trim,
  chrome,
  white,
  lightBlue,
  rose,
  mint,
  lavender,
  type Painter,
} from './paint'

export function headphones({ box, base, low, hi, accent, finish }: Painter) {
  // Padded headband with a metal rail underneath. The ear cups are hollow
  // rounded rectangles, with a second set of cushions on the inside.
  for (let a = 0; a <= Math.PI; a += 0.033) {
    const x = 20 + 19 * Math.cos(a),
      y = 21 - 20 * Math.sin(a)
    box(x - 2, y - 1, 1, 5, 4, 10, low)
    box(x - 2, y - 2, 1, 5, 4, 11, base)
    box(x - 2, y - 2, 10, 5, 2, 1, hi)
    if (a > 0.5 && a < 2.64) box(19 + 16 * Math.cos(a), 23 - 18 * Math.sin(a), 1, 3, 3, 10, inset)
  }
  for (const side of [-1, 1]) {
    const x = 20 + side * 19
    box(x - 1, 17, 3, 3, 12, 6, chrome)
    box(x - 2, 14, 2, 5, 6, 9, base)
    box(x - 2, 18, 2, 5, 1, 9, low)
    for (let i = -10; i <= 10; i++) {
      const d = Math.round(9 * Math.sqrt(1 - (i / 10.7) ** 2))
      const v = 32 + i
      const cushion = finish === 'pearl' || finish === 'pink' ? chrome : rubber
      box(x - 4 * side - 3, v, 6 - d, 7, 1, 2 * d + 1, cushion)
      box(x - 3, v, 6 - d, 7, 1, 2 * d + 1, low)
      box(x + side * 2 - 2, v, 6 - d, 5, 1, 2 * d + 1, base)
      if (d > 5) box(x + 5 * side, v, 8 - d, 1, 1, 2 * d - 3, hi)
      if (d > 4) box(x - 7 * side, v, 10 - d, 1, 1, 2 * d - 7, ink)
    }
    box(x + side * 6, 27, 5, 1, 10, 3, accent)
    box(x + side * 6, 34, 6, 1, 3, 5, accent)
    box(x - 1, 21, 4, 4, 12, 5, hi)
  }
}

export function earbuds({ box, panel, base, hi, low, indicator }: Painter) {
  panel(0, 17, 0, 39, 21, 18, 6, low)
  panel(0, 16, 2, 39, 21, 17, 6, base)
  panel(0, 0, -2, 39, 16, 5, 5, base)
  panel(2, 2, 3, 35, 13, 2, 5, hi)
  for (const x of [10, 28]) {
    panel(x - 7, 3, 5, 14, 12, 3, 5, low)
    panel(x - 3, 11, 10, 6, 13, 4, 2, hi)
    panel(x - 6, 4, 7, 12, 12, 8, 5, base)
    panel(x - 4, 5, 15, 9, 9, 1, 4, hi)
    panel(x - 2, 6, 16, 5, 2, 1, 1, ink)
    box(x + 2, 12, 16, 2, 2, 1, trim)
  }
  indicator(18, 24, 19)
  box(16, 37, 6, 6, 1, 3, ink)
}

export function camera({ box, panel, disc, pixel, base, hi, low, accent, screen }: Painter) {
  panel(0, 4, 0, 47, 30, 13, 3, rubber)
  panel(0, 3, 0, 47, 9, 14, 2, base)
  panel(0, 31, 0, 47, 4, 14, 2, base)
  panel(0, 11, 12, 10, 20, 5, 3, inset)
  for (let i = 13; i < 32; i += 2) box(1, i, 17, 8, 1, 1, rubber)
  box(2, 1, 4, 9, 2, 6, low)
  box(3, 0, 5, 7, 1, 4, rose)
  box(34, 1, 3, 9, 2, 8, trim)
  box(35, 0, 4, 7, 1, 6, inset)
  panel(18, -1, 0, 15, 8, 13, 2, hi)
  box(21, 0, 13, 9, 5, 1, ink)
  box(22, 1, 14, 7, 3, 1, 0x92beff)
  box(35, 6, 14, 7, 3, 1, white)
  disc(12, 7, 14, 1, 1, rose)
  for (const [z, r, d, c] of [
    [13, 13, 3, ink],
    [16, 12, 3, chrome],
    [19, 12, 4, rubber],
    [23, 11, 2, trim],
    [25, 10, 2, ink],
    [27, 8, 1, inset],
    [28, 7, 1, 0x273f86],
    [29, 5, 1, 0x182344],
    [30, 3, 1, ink],
  ]) {
    disc(25, 21, z, r, d, c)
  }
  box(21, 16, 30, 4, 2, 1, lightBlue)
  box(20, 18, 30, 2, 2, 1, white)
  box(28, 23, 30, 2, 3, 1, lavender)
  pixel(29, 23, 31, accent)
  panel(3, 8, -1, 34, 22, 1, 2, ink)
  screen(5, 10, -2, 30, 18, 'ice')
  disc(41, 17, -2, 3, 2, trim)
  disc(41, 17, -3, 2, 1, rubber)
  box(39, 8, -2, 4, 3, 2, rose)
}

export function watch({ box, panel, pixel, base, low, hi, accent, finish }: Painter) {
  for (let k = 0; k < 100; k++) {
    const theta = k * 0.02 * Math.PI
    const y = 24 + 22 * Math.cos(theta),
      z = 5 + 16 * Math.sin(theta)
    box(6, y, z, 17, 3, 3, base)
    box(7, y, z, 1, 3, 3, hi)
    box(21, y, z, 1, 3, 3, low)
    if (k % 5 === 0) box(13, y, z, 3, 3, 3, low)
  }
  panel(0, 10, 17, 29, 31, 6, 6, low)
  panel(0, 10, 18, 29, 31, 6, 6, finish === 'graphite' ? trim : chrome)
  panel(1, 11, 24, 27, 29, 1, 6, rubber)
  panel(2, 12, 25, 25, 27, 1, 6, ink)
  box(29, 17, 19, 3, 6, 4, accent)
  box(29, 27, 19, 1, 7, 3, low)
  for (let i = 0; i < 100; i++) {
    const theta = i * 0.06283
    const x = 14 + 10 * Math.sin(theta),
      y = 25 - 10 * Math.cos(theta)
    pixel(x, y, 26, i < 74 ? accent : inset)
    pixel(14 + 9 * Math.sin(theta), 25 - 9 * Math.cos(theta), 26, i < 74 ? accent : inset)
    if (i % 8 === 0) pixel(x, y, 26, white)
    if (i < 67) pixel(14 + 7 * Math.sin(theta), 25 - 7 * Math.cos(theta), 26, mint)
  }
  for (let i = 0; i < 6; i++) {
    box(13 + i, 24 - i * 0.7, 27, 2, 2, 1, white)
    if (i < 5) box(13 - i, 24 - i * 0.72, 27, 2, 2, 1, white)
  }
  box(13, 24, 28, 2, 2, 1, rose)
}

export function speaker({ box, disc, panel, base, hi, low, accent }: Painter) {
  panel(0, 0, 0, 31, 46, 26, 3, low)
  panel(0, 0, 2, 31, 46, 26, 3, base)
  panel(2, 2, 28, 27, 42, 1, 1, ink)
  for (const [y, r] of [
    [12, 8],
    [32, 10],
  ]) {
    disc(15, y, 29, r, 1, trim)
    disc(15, y, 30, r - 1, 1, inset)
    disc(15, y, 31, r - 2, 1, rubber)
    disc(15, y, 32, r - 4, 1, ink)
    disc(15, y, 33, r - 5, 1, accent)
  }
  for (let i = 0; i < 3; i++) box(6 + i * 6, -1, 12, 4, 1, 4, hi)
}

export function microphone({ box, panel, base, low, hi, indicator, disc }: Painter) {
  panel(5, 0, 1, 21, 34, 15, 7, base)
  panel(5, 0, 0, 21, 20, 17, 6, inset)
  for (let i = 2; i < 18; i += 3) box(7, i, 0, 17, 1, 18, trim)
  for (let i = 4; i < 17; i += 3) box(5, i, 3, 21, 1, 11, trim)
  box(14, 0, 0, 3, 20, 18, low)
  box(6, 18, 0, 19, 3, 18, low)
  disc(15, 27, 16, 3, 2, rubber)
  indicator(14, 26, 18)
  for (const x of [1, 27]) {
    box(x, 18, 6, 3, 21, 5, low)
    box(x - 1, 22, 5, 5, 4, 7, hi)
  }
  box(1, 37, 6, 29, 3, 5, low)
  box(13, 40, 5, 5, 8, 7, trim)
  box(4, 47, -1, 23, 3, 20, base)
  box(6, 49, 0, 19, 2, 18, ink)
}
