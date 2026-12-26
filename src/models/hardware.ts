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

export function minipc({ box, base, low, hi, indicator, pixel }: Painter) {
  box(4, 14, 4, 36, 3, 36, rubber)
  for (let i = 4; i < 40; i += 2) {
    box(i, 14, 4, 1, 2, 36, ink)
    box(4, 14, i, 36, 2, 1, ink)
  }
  for (let z = 0; z < 44; z++) {
    const inset = Math.round(7 - Math.sqrt(49 - Math.max(0, 6.5 - Math.min(z, 43 - z)) ** 2))
    const w = 44 - 2 * inset
    box(inset, 0, z, w, 14, 1, base)
    box(inset, 13, z, w, 1, 1, low)
    box(inset, 0, z, w, 1, 1, z === 43 ? hi : base)
    pixel(inset, 0, z, hi)
  }
  // Three diamonds stamped into the top cover.
  for (const [x, z] of [
    [17, 20],
    [24, 20],
    [21, 24],
  ]) {
    for (let i = -3; i <= 3; i++) box(x - 3 + Math.abs(i), 0, z + i, 7 - Math.abs(i) * 2, 1, 1, low)
  }
  for (const x of [8, 16]) {
    box(x, 6, 43, 5, 2, 1, ink)
    box(x + 1, 7, 43, 3, 1, 1, trim)
  }
  box(27, 6, 43, 3, 3, 1, rubber)
  pixel(28, 7, 43, ink)
  indicator(34, 6, 43)
  // Rear I/O including the power connector.
  box(6, 4, 0, 32, 6, 1, low)
  for (const x of [7, 14, 22, 27, 32]) box(x, 5, 0, x < 20 ? 6 : 4, x === 7 ? 4 : 3, 1, ink)
  for (const x of [23, 28, 33]) box(x, 7, 0, 2, 1, 1, chrome)
}

const pcb = 0x15675e
const trace = 0x31ac83
export function cpu({ box, panel, base, low, hi, accent, pixel }: Painter) {
  panel(0, 0, 0, 40, 40, 3, 2, pcb)
  for (let i = 3; i < 38; i += 2) {
    box(i, 1, 3, 1, 38, 1, trace)
    box(1, i, 3, 38, 1, 1, trace)
  }
  for (const y of [2, 36]) for (const x of [6, 12, 26, 32]) box(x, y, 3, 3, 2, 2, gold)
  // Notched heat spreader and an inset die with four quadrants.
  panel(5, 5, 4, 30, 30, 4, 2, low)
  for (const x of [3, 31]) for (const y of [7, 17, 27]) box(x, y, 4, 6, 6, 5, base)
  panel(6, 6, 7, 28, 28, 2, 2, base)
  box(7, 6, 8, 26, 1, 1, hi)
  box(6, 7, 8, 1, 26, 1, hi)
  box(12, 11, 9, 16, 15, 1, low)
  for (const x of [13, 20])
    for (const y of [12, 19]) {
      box(x, y, 9, 6, 6, 1, inset)
      box(x, y, 9, 5, 5, 1, accent)
      box(x + 1, y + 1, 9, 3, 1, 1, lightBlue)
    }
  for (const [x, w] of [
    [12, 4],
    [17, 2],
    [20, 6],
    [27, 1],
  ])
    box(x, 28, 9, w, 1, 1, low)
  for (let x = 0; x < 4; x++) box(1 + x, 35 + x, 4, 1, 4 - x, 1, gold)
  box(2, 2, 0, 36, 36, 1, rubber)
  for (let y = 3; y < 38; y += 2)
    for (let x = 3; x < 38; x += 2) {
      if (Math.abs(x - 20) > 6 || Math.abs(y - 20) > 6) pixel(x, y, -1, gold)
      else box(x, y, -1, 1, 2, 1, trim)
    }
}

export function ram({ box, panel, base, low, hi }: Painter) {
  for (const [x, y, z] of [
    [4, 0, 0],
    [0, 9, 10],
  ]) {
    panel(x, y + 1, z, 56, 17, 3, 1, ink)
    for (let i = 2; i < 54; i += 2) if (i !== 24) box(x + i, y + 15, z, 1, 4, 3, gold)
    box(x + 24, y + 15, z, 2, 4, 3, 0)
    for (const dz of [-1, 3]) {
      panel(x + 1, y, z + dz, 54, 14, 1, 2, base)
      for (let i = 0; i < 4; i++) {
        box(x + 4 + i * 4, y + 5, z + dz, 2, 8 - i, 1, low)
        box(x + 50 - i * 4, y + 5, z + dz, 2, 8 - i, 1, low)
        box(x + 21 + i * 3, y + 6, z + dz, 2, 4, 1, i === 0 ? hi : low)
      }
      box(x + 2, y + 1, z + dz, 52, 2, 1, rubber)
    }
    for (let i = 0; i < 8; i++)
      box(
        x + 4 + i * 6,
        y - 1,
        z,
        6,
        3,
        3,
        [rose, 0xff7c46, gold, mint, lightBlue, blue, lavender, 0xff79d1][i],
      )
    for (let i = 0; i < 2; i++) box(x + 1 + 51 * i, y - 1, z - 1, 3, 5, 5, hi)
  }
}

export function ssd({ box, panel, disc, pixel, base, low, hi, accent }: Painter) {
  panel(4, 0, 0, 56, 19, 2, 2, pcb)
  for (let i = 2; i < 18; i += 2) if (i !== 14) box(0, i, 0, 5, 1, 2, gold)
  for (let i = 2; i < 18; i += 2) box(5, i, 2, 50, 1, 1, trace)
  for (const x of [8, 21, 34, 47]) {
    box(x, 4, -2, 9, 11, 2, ink)
    box(x + 2, 6, -2, 5, 1, 1, trim)
    for (const y of [3, 15]) box(x + 1, y, -1, 8, 1, 1, chrome)
  }
  disc(59, 9, 0, 3, 3, gold)
  disc(59, 9, 0, 2, 3, 0)
  for (const x of [9, 22, 35]) {
    box(x, 3, 3, 12, 13, 2, ink)
    box(x + 1, 3, 5, 11, 12, 1, base)
    box(x + 1, 3, 5, 11, 1, 1, hi)
    box(x + 2, 12, 5, 7, 1, 1, low)
  }
  for (let j = 0; j < 4; j++)
    for (const x of [6, 50, 53]) {
      box(x, 3 + j * 4, 2, 2, 2, 2, inset)
      pixel(x, 3 + j * 4, 3, j === 1 ? gold : chrome)
    }
  box(23, 4, 6, 23, 10, 1, rubber)
  for (const [x, w] of [
    [25, 3],
    [30, 5],
    [37, 2],
    [40, 4],
  ])
    box(x, 6, 6, w, 2, 1, white)
  box(25, 10, 6, 19, 2, 1, accent)
}

export function printer({ box, panel, pixel, disc, base, hi, low, indicator }: Painter) {
  // Open gantry with two vertical lead screws and a top-mounted spool.
  box(1, 43, 0, 44, 7, 38, inset)
  box(0, 43, 0, 46, 2, 38, base)
  for (const x of [1, 40]) {
    box(x, 4, 12, 5, 40, 6, ink)
    box(x, 3, 14, 5, 40, 4, rubber)
    box(x + 1, 5, 18, 2, 38, 1, chrome)
    for (let y = 7; y < 42; y += 3) pixel(x + 1, y, 18, trim)
    box(x, 50, 2, 5, 2, 5, rubber)
    box(x, 50, 31, 5, 2, 5, rubber)
    box(x, 1, 11, 5, 5, 8, low)
  }
  box(0, 0, 11, 46, 4, 8, base)
  box(2, 0, 11, 42, 1, 8, hi)
  box(33, -8, 11, 3, 8, 4, inset)
  disc(34, -8, 14, 8, 2, ink)
  disc(34, -8, 16, 7, 4, base)
  disc(34, -8, 20, 8, 1, rubber)
  disc(34, -8, 21, 6, 1, base)
  disc(34, -8, 22, 3, 1, inset)
  disc(34, -8, 23, 1, 1, trim)
  for (let i = 0; i < 17; i++) pixel(23 + i, Math.round(-9 - 5 * Math.sin(i / 9)), 19, base)
  box(23, -9, 19, 1, 22, 1, base)
  box(1, 13, 17, 44, 5, 4, rubber)
  box(3, 14, 21, 40, 2, 1, chrome)
  panel(17, 9, 19, 13, 12, 7, 2, base)
  disc(23, 15, 26, 4, 1, ink)
  disc(23, 15, 27, 2, 1, trim)
  box(21, 21, 21, 5, 2, 4, chrome)
  box(22, 23, 22, 3, 2, 2, gold)
  for (const x of [10, 33]) box(x, 40, 1, 3, 3, 36, ink)
  box(5, 38, 3, 36, 2, 33, trim)
  box(6, 37, 4, 34, 1, 31, rubber)
  for (let i = 9; i < 40; i += 6) box(i, 37, 6, 1, 1, 27, inset)
  // The tiny tree taking shape on the print bed.
  box(22, 34, 22, 3, 3, 3, 0xa66640)
  for (let j = 0; j < 10; j++) {
    const r = Math.floor(j * 0.48) + (j === 5 || j === 9 ? 1 : 0)
    box(23 - r, j + 25, 23 - r, 2 * r + 1, 1, 2 * r + 1, j % 4 === 1 ? mint : 0x17ba83)
  }
  panel(28, 41, 37, 15, 9, 4, 2, low)
  box(30, 42, 41, 8, 6, 1, ink)
  box(31, 43, 41, 6, 1, 1, lightBlue)
  box(31, 46, 41, 4, 1, 1, mint)
  disc(40, 45, 41, 1, 2, chrome)
  indicator(5, 46, 38)
}
