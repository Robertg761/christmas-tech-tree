import {
  ink,
  rubber,
  inset,
  trim,
  chrome,
  white,
  lightBlue,
  gold,
  rose,
  blue,
  mint,
  lavender,
  type Painter,
} from './paint'

export function mobile(p: Painter, kind: 'phone' | 'tablet' | 'ereader') {
  const { box, panel, pixel, disc, screen, base, hi, low, accent } = p
  const reader = kind === 'ereader',
    phone = kind === 'phone'
  const w = phone ? 25 : 36,
    h = phone ? 48 : 46
  panel(0, 0, 0, w, h, 4, 4, low)
  panel(0, 0, 1, w, h, 3, 4, base)
  panel(1, 1, 0, w - 2, h - 2, 1, 4, base)
  panel(1, 1, 4, w - 2, h - 2, 1, 3, ink)
  box(w, 10, 1, 1, 6, 2, hi)
  box(-1, 8, 1, 1, 4, 2, hi)
  box(-1, 14, 1, 1, 4, 2, hi)
  box(Math.floor(w / 2) - 2, h - 1, 1, 5, 1, 2, rubber)
  for (let i = 4; i < w - 4; i += 2) if (Math.abs(i - w / 2) > 3) pixel(i, h - 1, 2, inset)
  for (let i = 3; i < h - 3; i++) if (i % 13 < 9) pixel(0, i, 3, hi)
  if (reader) {
    box(3, 3, 5, w - 6, h - 11, 1, 0xede9da)
    box(7, 7, 5, 20, 2, 1, ink)
    for (let j = 12; j < 35; j += 3) box(7, j, 5, j === 21 ? 15 : j === 33 ? 8 : 22, 1, 1, trim)
    disc(18, h - 4, 5, 1, 1, chrome)
  } else {
    const pad = phone ? 2 : 3
    screen(pad, pad, 5, w - pad * 2, h - pad * 2, phone ? 'night' : 'ice')
    panel(Math.floor(w / 2) - 4, 3, 6, 9, 2, 1, 1, ink)
    pixel(Math.floor(w / 2) + 2, 3, 6, trim)
    box(Math.floor(w / 2) - 5, h - 4, 6, 11, 1, 1, white)
    // Camera island and a set of glass lenses on the rear.
    panel(w - 14, 2, -2, 12, 13, 2, 3, low)
    panel(w - 14, 2, -2, 12, 12, 1, 3, hi)
    for (const [x, y] of [
      [w - 6, 5],
      [w - 6, 11],
      [w - 11, 8],
    ]) {
      disc(x, y, -3, 2, 2, ink)
      pixel(x, y, -3, 0x243473)
      pixel(x + 1, y - 1, -3, chrome)
    }
    pixel(w - 11, 4, -3, white)
    panel(Math.floor(w / 2) - 3, h / 2, -1, 6, 6, 1, 2, low)
    pixel(Math.floor(w / 2), h / 2 + 1, -1, accent)
  }
}

export function laptop(p: Painter) {
  const { box, panel, pixel, base, hi, low, screen, accent } = p
  const w = 52
  panel(0, 0, 0, w, 34, 3, 2, low)
  panel(0, 0, 0, w, 33, 2, 2, base)
  panel(1, 1, 3, w - 2, 31, 1, 2, ink)
  screen(3, 3, 4, 46, 26)
  box(23, 2, 5, 6, 2, 1, ink)
  pixel(25, 2, 5, trim)
  box(3, 33, 3, 46, 1, 2, rubber)
  box(0, 34, 1, w, 3, 32, low)
  box(0, 34, 1, w, 2, 32, base)
  box(1, 34, 33, 50, 2, 1, hi)
  box(3, 34, 5, 46, 1, 16, rubber)
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 15; i++) {
      const key = j === 4 && i > 3 && i < 11
      box(4 + i * 3, 33, 6 + j * 3, key ? 3 : 2, 1, 2, i === 0 && j === 0 ? accent : inset)
    }
  box(17, 34, 22, 18, 1, 10, low)
  box(18, 34, 23, 16, 1, 8, base)
  box(23, 0, 0, 6, 1, 1, hi)
  for (const i of [6, 12, 22]) box(0, 35, i, 1, 1, 4, ink)
  panel(22, 12, -1, 8, 8, 1, 3, hi)
  box(24, 14, -1, 4, 4, 1, low)
}

export function display({ box, panel, screen, base, low, indicator }: Painter) {
  box(26, 8, 0, 7, 37, 5, low)
  box(15, 43, -3, 29, 3, 13, base)
  box(18, 44, -4, 23, 2, 15, low)
  panel(0, 0, 3, 60, 36, 4, 2, base)
  panel(6, 3, 1, 48, 30, 2, 4, low)
  panel(1, 1, 7, 58, 34, 1, 1, ink)
  screen(2, 2, 8, 56, 31, 'ice')
  indicator(54, 34, 7)
}

export function desktop(p: Painter) {
  const { box, disc, pixel, panel, base, low, hi, accent } = p
  box(0, 0, 0, 29, 48, 39, base)
  box(1, 1, 39, 27, 46, 1, low)
  panel(2, 2, 40, 25, 44, 1, 2, ink)
  // The fans are slightly recessed into a glass front panel.
  for (const [i, y] of [10, 24, 38].entries()) {
    disc(14, y, 41, 6, 1, [blue, lavender, rose][i])
    disc(14, y, 42, 5, 1, rubber)
    for (let k = 0; k < 6; k++) {
      const t = (k / 3) * Math.PI
      box(13 + Math.cos(t) * 3, y - 1 + Math.sin(t) * 3, 43, 2, 3, 1, trim)
    }
    disc(14, y, 44, 2, 1, [lightBlue, 0xe6b1ff, 0xff8fbb][i])
  }
  box(2, 2, 4, 1, 42, 31, low)
  box(0, 3, 3, 1, 42, 33, ink)
  box(0, 6, 6, 1, 25, 24, inset)
  for (let i = 0; i < 3; i++) box(-1, 9, 23 + i * 3, 1, 14, 1, [mint, blue, lavender][i])
  box(-1, 26, 6, 1, 6, 25, rubber)
  box(-1, 29, 9, 1, 1, 21, accent)
  for (let i = 0; i < 20; i++) {
    const x = Math.cos(i * Math.PI * 0.1),
      y = Math.sin(i * Math.PI * 0.1)
    pixel(-1, 15 + 6 * y, 14 + 6 * x, i % 2 ? lightBlue : blue)
    pixel(-1, 15 + 5 * y, 14 + 5 * x, blue)
  }
  box(0, 36, 6, 1, 8, 20, low)
  box(2, 0, 2, 25, 1, 27, low)
  for (let i = 4; i < 28; i += 2) box(i, 0, 3, 1, 1, 24, ink)
  box(20, 0, 34, 4, 1, 3, accent)
  box(1, 47, 1, 27, 3, 4, rubber)
  box(1, 47, 33, 27, 3, 4, rubber)
  box(0, 0, 39, 1, 46, 1, hi)
}

export function keyboard(p: Painter) {
  const { box, base, hi, accent, low, finish } = p
  box(0, 2, 0, 61, 5, 23, low)
  box(0, 2, 0, 61, 3, 23, base)
  box(1, 2, 1, 59, 1, 21, rubber)
  const dark = finish === 'graphite' || finish === 'forest'
  for (let j = 0; j < 5; j++) {
    let x = 1
    for (let k = 0; x < 60; k++) {
      const width = Math.min(60 - x, j === 4 && k === 3 ? 22 : k === 0 && j > 0 ? 5 + j : 4)
      const main = k === 0 || x > 53 || j === 4
      const c = j === 0 && k === 0 ? rose : j === 2 && x >= 49 ? accent : main ? base : dark ? inset : hi
      box(x + 1, 0, 2 + j * 4, Math.max(1, width - 1), 3, 3, c)
      if (width >= 3 && j < 4) box(x + 2, 0, 3 + j * 4, 1, 1, 1, dark ? chrome : trim)
      x += width
    }
  }
  box(1, 3, 23, 59, 1, 1, accent)
}

export function mouse({ box, base, low, hi, accent }: Painter) {
  for (let i = 0; i < 37; i++) {
    const w = Math.round(12 * Math.sqrt(1 - ((i - 18) / 19) ** 4))
    const y = 12 - Math.round(Math.sin(((i + 3) / 45) * Math.PI) * 12)
    box(12 - w, y + 2, i, w * 2, 15 - y, 1, low)
    box(12 - w, y, i, w * 2, 14 - y, 1, base)
    box(12 - w + 1, y, i, 2, 1, 1, hi)
    if (i < 19) box(11, y, i, 2, 1, 1, ink)
    if (i === 17) box(12 - w, y, i, w * 2, 1, 1, low)
  }
  box(10, 1, 6, 4, 6, 8, rubber)
  for (let i = 7; i < 14; i += 2) box(10, 1, i, 4, 1, 1, accent)
  box(9, 1, 24, 5, 1, 5, accent)
  box(-1, 9, 11, 2, 3, 5, rubber)
}

export function gpu({ box, disc, pixel, base, low, accent }: Painter) {
  box(0, 0, 0, 61, 26, 9, base)
  box(-1, -1, -1, 2, 30, 12, chrome)
  box(5, 26, 1, 43, 4, 1, gold)
  box(13, 26, 1, 1, 4, 1, 0)
  box(2, 1, 9, 58, 24, 1, low)
  box(3, 0, 2, 55, 1, 5, ink)
  box(7, 0, 4, 46, 1, 1, accent)
  for (let i = 3; i < 55; i += 3) box(i, 2, 0, 1, 23, 1, rubber)
  for (const x of [11, 31, 51]) {
    disc(x, 13, 10, 9, 1, ink)
    for (let i = 0; i < 9; i++) {
      for (let j = 3; j < 9; j++) {
        const a = 0.698 * i + j * 0.08
        box(x - 1 + j * Math.sin(a), 12 + j * Math.cos(a), 11, 2, 2, 1, inset)
      }
    }
    disc(x, 13, 11, 3, 2, trim)
    pixel(x, 13, 13, white)
  }
}
