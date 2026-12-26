export const deviceTypes = {
  phone: 'Phone',
  laptop: 'Laptop',
  headphones: 'Headphones',
  earbuds: 'Earbuds',
  handheld: 'Handheld console',
  console: 'Game console',
  controller: 'Controller',
  desktop: 'Desktop PC',
  keyboard: 'Keyboard',
  mouse: 'Mouse',
  display: 'Monitor or TV',
  tablet: 'Tablet',
  watch: 'Smartwatch',
  camera: 'Camera',
  speaker: 'Speaker',
  vr: 'VR headset',
  gpu: 'Graphics card',
  microphone: 'Microphone',
  drone: 'Drone',
  ereader: 'E-reader',
  other: 'Other tech',
} as const
export type Kind = keyof typeof deviceTypes
export const kinds = Object.keys(deviceTypes) as Kind[]

export const finishes = {
  pearl: ['Snow', '#f5f6ff'],
  graphite: ['Graphite', '#454a61'],
  silver: ['Silver', '#adbcd4'],
  ice: ['Sky', '#42cbf4'],
  blue: ['Cobalt', '#446fff'],
  violet: ['Violet', '#ab80fa'],
  pink: ['Rose', '#ff8eb3'],
  red: ['Cherry', '#fc4354'],
  orange: ['Tangerine', '#ff8740'],
  gold: ['Honey', '#ffc648'],
  green: ['Mint', '#4ce0ae'],
  forest: ['Pine', '#21936b'],
} as const
export type Finish = keyof typeof finishes
export const finishKeys = Object.keys(finishes) as Finish[]

export type Specification = { label: string; value: string }
export type GiftInput = {
  name: string
  kind: Kind
  finish: Finish
  author: string
  specs: Specification[]
  note: string
}
export type Device = GiftInput & {
  id: string
  owner: string
  createdAt: number
  updatedAt: number
  example?: boolean
}
export type TreeState = { devices: Device[]; me: string | null }

const aliases: Array<[Kind, RegExp]> = [
  ['gpu', /rtx|gtx|geforce|radeon|gpu|graphics card/i],
  ['controller', /controller|gamepad|dualsense|dualshock|joy[ -]?con/i],
  ['handheld', /steam deck|rog ally|switch|legion go|handheld|game ?boy|retroid|psp|playstation portal|3ds/i],
  ['console', /xbox|\bps[3456]|play ?station|nintendo|console|\bwii\b/i],
  ['earbuds', /airpods(?! max)|earbuds|galaxy buds|ear[ -]?buds|pixel buds|buds pro|in[ -]?ear/i],
  ['vr', /quest|\bvr\b|vision pro|vive|virtual reality/i],
  [
    'headphones',
    /head ?phones|headset|airpods max|beats|wh-?1000|bose qc|quietcomfort|sennheiser|beyerdynamic|sony xm/i,
  ],
  ['watch', /watch|garmin|fitbit|whoop/i],
  ['speaker', /speaker|echo dot|homepod|jbl|sonos|soundbar/i],
  ['ereader', /kindle|kobo|e[ -]?reader|paperwhite|boox/i],
  ['tablet', /ipad|tablet|\btab\b|surface pro|remarkable/i],
  ['mouse', /mouse|mx master|superlight|g502|deathadder|trackball/i],
  ['keyboard', /keyboard|keychron|wooting|\bducky\b|gmmk/i],
  ['drone', /drone|mavic|dji mini|quadcopter/i],
  ['microphone', /\bmic\b|microphone|blue yeti|shure sm/i],
  ['camera', /camera|fuji|gopro|canon|nikon|instax|polaroid|lumix|sony [aα]\d/i],
  ['display', /display|monitor|\btv\b|television|ultra ?wide|oled tv/i],
  ['laptop', /macbook|laptop|chromebook|thinkpad|zenbook|notebook|ideapad|dell xps|\bblade 1\d|legion [57]/i],
  ['desktop', /\bpc\b|desktop|tower|imac|mac (studio|mini|pro)|computer/i],
  ['phone', /phone|galaxy|pixel|oneplus|android|xiaomi|redmi|samsung/i],
]
export function detectKind(name: string): Kind | undefined {
  return aliases.find(([, match]) => match.test(name))?.[0]
}

const computer = ['Processor', 'Graphics', 'Memory', 'Storage']
const audio = ['Connectivity', 'Battery life', 'Drivers', 'Noise cancellation']
const portable = ['Display', 'Processor', 'Memory', 'Storage', 'Battery']
export const suggestedSpecs: Record<Kind, string[]> = {
  phone: [...portable, 'Cameras'],
  tablet: portable,
  laptop: [...computer, 'Display', 'Battery life'],
  desktop: [...computer, 'Motherboard', 'Power supply', 'Case', 'Cooling'],
  handheld: [...portable, 'Graphics'],
  controller: ['Platform', 'Connectivity', 'Battery life'],
  console: ['Edition', 'Storage', 'Resolution', 'Accessories'],
  headphones: audio,
  earbuds: audio,
  speaker: ['Power', 'Connectivity', 'Battery life'],
  keyboard: ['Layout', 'Switches', 'Keycaps', 'Connectivity'],
  mouse: ['Sensor', 'DPI', 'Weight', 'Connectivity'],
  display: ['Size', 'Panel', 'Resolution', 'Refresh rate', 'Response time'],
  watch: ['Case size', 'Display', 'Battery life', 'Band'],
  camera: ['Sensor', 'Resolution', 'Lens', 'Video'],
  vr: ['Resolution', 'Refresh rate', 'Storage', 'Tracking'],
  gpu: ['Chipset', 'VRAM', 'Boost clock', 'Power'],
  microphone: ['Type', 'Polar pattern', 'Connector', 'Sample rate'],
  drone: ['Camera', 'Flight time', 'Range', 'Weight'],
  ereader: ['Screen', 'Storage', 'Battery life'],
  other: ['Brand', 'Model', 'Features'],
}

export const limits = { name: 64, author: 24, note: 240, label: 40, value: 120, specs: 32 }
