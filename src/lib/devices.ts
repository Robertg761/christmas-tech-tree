import { matchProduct, products, peripheralOnly, type Shape, type ProductId } from './products.js'
import type { Tags } from './tags.js'

export const deviceTypes = {
  phone: 'Phone',
  laptop: 'Laptop',
  headphones: 'Headphones',
  earbuds: 'Earbuds',
  handheld: 'Handheld console',
  console: 'Game console',
  controller: 'Controller',
  desktop: 'Desktop PC',
  minipc: 'Mini PC',
  keyboard: 'Keyboard',
  mouse: 'Mouse',
  display: 'Monitor or TV',
  tablet: 'Tablet',
  watch: 'Smartwatch',
  camera: 'Camera',
  speaker: 'Speaker',
  vr: 'VR headset',
  gpu: 'Graphics card',
  cpu: 'Processor',
  ram: 'RAM',
  ssd: 'SSD',
  printer: '3D printer',
  microphone: 'Microphone',
  drone: 'Drone',
  ereader: 'E-reader',
  glasses: 'Smart glasses',
  ring: 'Smart ring',
  tracker: 'Item tracker',
  keypad: 'Macro pad',
  powerbank: 'Power bank',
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
  /** Present only when a contributor explicitly picks a model. */
  model?: Shape
  tags?: Tags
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

// Check for specific peripherals and whole devices before brands and internal
// components. A PS5 headset and a laptop with an RTX card have their own shapes.
const aliases: Array<[Kind, RegExp]> = [
  ['powerbank', /power[ -]?bank|portable charger|battery pack/i],
  ['glasses', /smart ?glasses|smart ?shades/i],
  ['tracker', /tile (mate|pro|slim)|smart ?tag|item tracker/i],
  ['ring', /smart ?ring|galaxy ring|ringconn/i],
  ['keypad', /macro ?pad|keypad/i],
  ['controller', /controller|gamepad|dualsense|dualshock|joy[ -]?con|\b8bitdo\b/i],
  [
    'earbuds',
    /airpods(?![ -]?max)|galaxy buds|ear[ -]?buds|pixel buds|studio buds|buds pro|in[ -]?ear|wf-?1000/i,
  ],
  ['vr', /quest|\bvr\b|vision pro|vive|virtual reality|psvr/i],
  [
    'headphones',
    /head ?phones|headset|airpods[ -]?max|beats|wh-?1000|bose qc|quietcomfort|sennheiser|beyerdynamic|sony xm|arctis/i,
  ],
  ['printer', /3[ -]?d printer|bambu lab|prusa|creality|ender[- ]?\d|anycubic/i],
  ['watch', /watch|garmin|fitbit|whoop/i],
  ['speaker', /speaker|echo dot|homepod|jbl|sonos|soundbar/i],
  ['ereader', /kindle|kobo|e[ -]?reader|paperwhite|boox/i],
  ['mouse', /mouse|mx master|superlight|g502|deathadder|trackball/i],
  ['keyboard', /keyboard|mx keys|keychron|wooting|\bducky\b|gmmk|huntsman/i],
  ['drone', /drone|mavic|dji mini|quadcopter/i],
  ['microphone', /\bmic\b|microphone|blue yeti|shure sm|quadcast/i],
  ['camera', /camera|fuji|gopro|canon|nikon|instax|polaroid|lumix|sony [aα]\d|webcam/i],
  [
    'handheld',
    /steam deck|rog ally|\bswitch\b|legion go|handheld|game ?boy|retroid|psp|playstation portal|3ds/i,
  ],
  ['console', /xbox|\bps[3456]|play ?station|nintendo|console|\bwii\b/i],
  ['tablet', /ipad|tablet|\btab\b|surface pro|remarkable/i],
  [
    'laptop',
    /macbook|galaxy book|laptop|chromebook|thinkpad|zenbook|notebook|ideapad|dell xps|\bblade 1\d|legion [57]|zephyrus/i,
  ],
  ['display', /display|monitor|\btv\b|television|ultra ?wide|odyssey (?:oled )?g|oled tv|imac/i],
  ['minipc', /mini[ -]?pc|mac (mini|studio)|\bnuc\b|beelink/i],
  ['desktop', /\bpc\b|desktop|tower|mac pro|computer/i],
  ['phone', /iphone|smart ?phone|z ?(flip|fold)\d?|pixel \d|galaxy (s|a)\d+/i],
  ['gpu', /rtx|gtx|geforce|radeon|\bgpu\b|graphics card|arc [ab]\d/i],
  ['cpu', /\bcpu\b|processor|ryzen|intel (core|i[3579])|[0-9]x3d/i],
  ['ram', /\bram\b|ddr[3456]|memory kit|dimm/i],
  ['ssd', /ssd|nvme|solid[ -]?state|samsung 9\d0 pro|\bm\.2\b/i],
  ['phone', /phone|galaxy|pixel|oneplus|android|xiaomi|redmi/i],
]
export function detectKind(name: string): Kind | undefined {
  const product = matchProduct(name)
  if (product) return products[product].kind
  if (peripheralOnly(name)) return 'other'
  return aliases.find(([, match]) => match.test(name))?.[0]
}

const colors: Array<[Finish, RegExp]> = [
  ['pink', /\b(rose( gold)?|pink|blush|coral)\b/i],
  ['graphite', /\b(night sky|space black)\b/i],
  ['ice', /\b(sky( blue)?|ice( blue)?|cyan|aqua|teal|light blue)\b/i],
  ['pearl', /\b(pearl|white|snow|starlight)\b/i],
  ['graphite', /\b(graphite|black|midnight|space gr[ae]y|obsidian|charcoal)\b/i],
  ['silver', /\b(silver|gr[ae]y|titanium)\b/i],
  ['orange', /\b(tangerine|orange|peach)\b/i],
  ['gold', /\b(honey|gold|yellow)\b/i],
  ['violet', /\b(violet|purple|lilac|lavender)\b/i],
  ['green', /\b(mint|sage|lime)\b/i],
  ['forest', /\b(pine|forest|green)\b/i],
  ['red', /\b(red|cherry|crimson)\b/i],
  ['blue', /\b(blue|cobalt|navy)\b/i],
]
const defaults: Record<Kind, Finish> = {
  phone: 'blue',
  laptop: 'silver',
  desktop: 'graphite',
  minipc: 'silver',
  display: 'graphite',
  headphones: 'graphite',
  earbuds: 'pearl',
  handheld: 'graphite',
  console: 'pearl',
  controller: 'pearl',
  keyboard: 'violet',
  mouse: 'pearl',
  tablet: 'silver',
  watch: 'orange',
  camera: 'silver',
  speaker: 'blue',
  vr: 'pearl',
  gpu: 'graphite',
  cpu: 'silver',
  ram: 'graphite',
  ssd: 'graphite',
  printer: 'orange',
  microphone: 'graphite',
  drone: 'silver',
  ereader: 'forest',
  ring: 'gold',
  tracker: 'pearl',
  glasses: 'graphite',
  keypad: 'graphite',
  powerbank: 'silver',
  other: 'red',
}
export function suggestFinish(
  name: string,
  kind: Kind,
  product: ProductId | null | undefined = matchProduct(name),
): Finish {
  const explicit = colors.find(([, match]) => match.test(name))
  if (explicit) return explicit[0]
  if (product && products[product].kind === kind) {
    if (product === 'ally' && /\bally x\b/i.test(name)) return 'graphite'
    return products[product].finish
  }
  if (kind === 'handheld' && /\bswitch\b/i.test(name)) return 'ice'
  if (kind === 'handheld' && /rog ally/i.test(name)) return 'pearl'
  if (kind === 'console' && /xbox series x/i.test(name)) return 'graphite'
  return defaults[kind]
}

const computer = ['RAM', 'Processor', 'Storage', 'Graphics']
const audio = ['Connectivity', 'Battery life', 'Drivers', 'Noise cancellation']
const portable = ['Storage', 'RAM', 'Display', 'Processor', 'Battery']
export const suggestedSpecs: Record<Kind, string[]> = {
  phone: [...portable, 'Cameras'],
  tablet: portable,
  laptop: [...computer, 'Display', 'Battery life'],
  desktop: [...computer, 'Motherboard', 'Power supply', 'Case', 'Cooling'],
  minipc: [...computer, 'Ports', 'Connectivity'],
  cpu: ['Cores', 'Threads', 'Boost clock', 'Socket', 'Cache', 'Power'],
  ram: ['Capacity', 'Type', 'Speed', 'Latency', 'Modules'],
  ssd: ['Capacity', 'Interface', 'Form factor', 'Read speed', 'Write speed'],
  printer: ['Print volume', 'Nozzle', 'Layer height', 'Material', 'Print speed'],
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
  glasses: ['Frame', 'Lenses', 'Camera', 'Storage', 'Battery life'],
  ring: ['Size', 'Material', 'Sensors', 'Battery life'],
  tracker: ['Connectivity', 'Compatibility', 'Battery life'],
  keypad: ['Keys', 'Layout', 'Switches', 'Connectivity'],
  powerbank: ['Capacity', 'Power', 'Ports', 'Weight'],
  other: ['Brand', 'Model', 'Features'],
}

export const limits = { name: 64, author: 24, note: 240, label: 40, value: 120, specs: 32 }
