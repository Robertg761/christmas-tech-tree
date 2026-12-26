import {
  ink,
  rubber,
  inset,
  trim,
  white,
  lightBlue,
  gold,
  rose,
  blue,
  mint,
  lavender,
  type Painter,
} from './paint'

export function handheld(p: Painter) {
  const { box, pixel, panel, disc, base, low, hi, finish, screen, plus } = p
  panel(0, 0, 0, 61, 28, 5, 5, rubber)
  box(10, 0, 1, 41, 28, 5, ink)
  screen(12, 2, 6, 37, 24, 'ice')
  for (const right of [false, true]) {
    const x = right ? 51 : 0,
      k = right ? 56 : 4
    const shell = finish === 'ice' && right ? rose : base
    panel(x, 0, 0, 10, 28, 7, 4, shell)
    box(x + (right ? 0 : 6), 0, 0, 4, 28, 7, shell)
    box(x + 2, -1, -1, 7, 2, 3, rubber)
    box(x + 3, 5, -2, 5, 20, 2, finish === 'ice' && right ? 0xc53050 : low)
    const y = right ? 19 : 8
    disc(k, y, 7, 3, 2, ink)
    disc(k, y, 9, 2, 1, inset)
    pixel(k - 1, y - 1, 9, trim)
    pixel(k, 24, 7, hi)
  }
  plus(4, 18, 7, rubber, 1)
  for (const [dx, dy] of [
    [0, -3],
    [3, 0],
    [0, 3],
    [-3, 0],
  ])
    disc(56 + dx, 8 + dy, 7, 1, 1, rubber)
  box(21, 4, 0, 19, 23, 1, inset)
  box(28, 4, 0, 5, 1, 1, ink)
}

export function consoleModel({ box, panel, base, hi, low, accent }: Painter) {
  box(3, 1, 0, 12, 49, 30, ink)
  box(0, 47, -2, 20, 4, 34, rubber)
  for (let i = 0; i < 30; i++) {
    const y = Math.round(Math.sin(i * 0.1) * 3)
    box(0, y - 1, i, 4, 49 - y, 1, base)
    box(14, y - 1, i, 4, 49 - y, 1, base)
    box(4, y, i, 1, 47 - y, 1, blue)
    box(13, y, i, 1, 47 - y, 1, lightBlue)
    box(0, y - 1, i, 3, 1, 1, hi)
    box(16, 16, i, 2, 1, 1, low)
  }
  panel(16, 25, 4, 5, 23, 26, 2, base)
  box(19, 28, 30, 1, 17, 1, ink)
  box(9, 31, 30, 1, 4, 1, trim)
  box(8, 40, 30, 2, 2, 1, accent)
  for (let i = 4; i < 25; i += 2) box(5, 1, i, 8, 1, 1, inset)
}

export function controller(p: Painter) {
  const { box, disc, panel, hi, base, low, plus, pixel, accent } = p
  panel(2, 2, 0, 46, 19, 11, 7, low)
  panel(2, 2, 2, 46, 18, 10, 7, base)
  for (const right of [false, true]) {
    const offset = right ? 34 : 2
    box(offset + 3, 0, 0, 10, 5, 5, rubber)
    for (let i = 0; i < 25; i++) {
      const w = i < 10 ? 14 : Math.round(14 - Math.pow((i - 10) / 14, 2) * 6)
      const x = Math.round(offset + (right ? 1 : -1) * i * 0.21 + (14 - w) * 0.5)
      const d = i < 14 ? 0 : Math.round((i - 14) * 0.37)
      box(x, 7 + i, d, w, 1, 9, low)
      box(x, 7 + i, d + 4, w, 1, 8, base)
      if (i < 18) box(x + 1, 7 + i, d + 11, 2, 1, 1, hi)
    }
    const k = right ? 33 : 16
    disc(k, 19, 9, 5, 4, rubber)
    disc(k, 19, 13, 3, 3, ink)
    disc(k, 19, 16, 3, 1, inset)
    pixel(k - 1, 18, 16, trim)
  }
  panel(16, 4, 12, 18, 9, 1, 2, accent)
  panel(17, 4, 13, 16, 8, 1, 2, inset)
  plus(9, 10, 12)
  for (const [dx, dy, c] of [
    [0, -4, mint],
    [4, 0, rose],
    [0, 4, blue],
    [-4, 0, lavender],
  ]) {
    disc(40 + dx, 10 + dy, 12, 2, 1, rubber)
    disc(40 + dx, 10 + dy, 13, 1, 1, c)
  }
  disc(25, 16, 12, 1, 1, ink)
}

export function vr({ box, panel, base, low, hi, accent, disc }: Painter) {
  panel(0, 0, 13, 44, 24, 15, 7, low)
  panel(0, 0, 16, 44, 24, 14, 7, base)
  panel(2, 2, 30, 40, 20, 2, 6, ink)
  panel(4, 3, 32, 36, 17, 1, 4, 0x26345e)
  panel(11, 6, 33, 26, 11, 1, 4, 0x42428b)
  box(26, 5, 34, 9, 1, 2, accent)
  disc(8, 10, 33, 2, 1, ink)
  disc(35, 10, 33, 2, 1, ink)
  for (const x of [1, 40]) {
    box(x, 7, -14, 3, 10, 32, rubber)
    box(x - 1, 8, 4, 5, 8, 15, hi)
  }
  box(3, 6, -15, 39, 12, 3, inset)
  box(17, -2, -9, 10, 4, 25, rubber)
  box(17, -1, -14, 10, 10, 5, trim)
  for (const x of [12, 31]) {
    disc(x, 13, 10, 8, 3, ink)
    disc(x, 13, 9, 6, 1, trim)
    disc(x, 13, 8, 5, 1, 0x254f77)
  }
}

export function drone({ box, panel, base, hi, low, disc, indicator }: Painter) {
  panel(18, 5, 5, 19, 10, 29, 4, low)
  panel(18, 4, 6, 19, 9, 28, 4, base)
  box(22, 3, 10, 11, 1, 13, hi)
  for (const x of [4, 50])
    for (const z of [2, 37]) {
      for (let i = 0; i < 17; i++) {
        box(x + (x < 10 ? i : -i) - 1, 7, z + (z < 10 ? i : -i), 5, 4, 4, low)
      }
      box(x - 2, 2, z - 2, 7, 9, 7, rubber)
      box(x, 0, z, 3, 2, 3, ink)
      const dir = z < 10 ? 1 : -1
      for (let i = -12; i <= 12; i++) box(x + i, 0, z + Math.round(dir * i * 0.37), 2, 1, 3, inset)
      box(x - 1, 11, z - 1, 4, 6, 4, low)
      indicator(x, 8, z + 5)
    }
  box(22, 12, 30, 11, 9, 8, rubber)
  disc(27, 16, 38, 4, 2, ink)
  disc(27, 16, 40, 2, 1, blue)
}

export function other({ box, panel, base, low, hi, accent }: Painter) {
  panel(0, 3, 0, 32, 29, 28, 2, base)
  box(-1, 1, -1, 34, 7, 30, low)
  box(-1, 0, -1, 34, 6, 30, hi)
  const bow = accent === blue ? rose : gold
  box(13, 0, -2, 6, 32, 32, bow)
  box(-2, 0, 11, 36, 32, 6, bow)
  for (const side of [-1, 1])
    for (let i = 0; i < 11; i++) {
      box(15 + i * side, -Math.round(i * 0.7), 10, 3, 3, 8, bow)
      box(15 + i * side, -2, 10, 3, 2, 8, bow)
      if (i === 10) box(15 + i * side, -7, 10, 2, 7, 8, bow)
    }
  panel(12, -5, 9, 8, 6, 10, 2, white)
}
