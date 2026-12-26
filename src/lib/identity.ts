import { deviceTypes, type GiftInput, type Kind, type Specification } from './devices.js'
import { isProduct, matchProduct, products, words, type Shape } from './products.js'

export type Look = Pick<GiftInput, 'kind' | 'finish'> & Partial<Pick<GiftInput, 'name' | 'model' | 'specs'>>
export function kindOf(shape: Shape) {
  return isProduct(shape) ? products[shape].kind : shape
}
export function modelName(shape: Shape) {
  return isProduct(shape) ? products[shape].name : deviceTypes[shape]
}

export function shapeOf(device: Look): Shape {
  if (device.model) return device.model
  const detected = matchProduct(device.name || '', device.specs)
  return detected && products[detected].kind === device.kind ? detected : device.kind
}

export function fieldKey(label: string) {
  const key = words(label)
  if (
    /^(?:(?:system |unified |installed |total |physical )?(?:memory|ram)|ram memory|memory ram|ram size|memory size|ram gb|mem)$/.test(
      key,
    )
  )
    return 'ram'
  if (/^(?:cpu|processor|soc|chip(?:set)?|apple silicon)$/.test(key)) return 'chip'
  if (/^(?:(?:internal |ssd |device )?storage|ssd|drive|disk|storage capacity|hard drive)$/.test(key))
    return 'storage'
  if (/^(?:screen(?: size)?|display(?: size)?|diagonal)$/.test(key)) return 'display'
  if (/^(?:graphics(?: card)?|gpu)$/.test(key)) return 'graphics'
  return key
}

// Only pick up stated facts. A product match never fills in memory, storage or
// chip options from a retail configuration that might not be the user's.
function namedSpecs(name: string, kind: Kind): Specification[] {
  const details: Specification[] = []
  const ram =
    name.match(/\b(\d{1,4})\s*(?:gb|gib|gigs?)\s*(?:of\s+)?(?:unified\s+)?(?:ram|memory)\b/i) ??
    name.match(/\b(?:ram|memory)\s*[:=-]?\s*(\d{1,4})\s*(?:gb|gib|gigs?)\b/i)
  if (ram) details.push({ label: 'RAM', value: ram[1] + ' GB' })
  const storage = name.match(/\b(\d+(?:\.\d+)?)\s*(gb|tb)\s*(?:ssd|storage)\b/i)
  if (storage) details.push({ label: 'Storage', value: storage[1] + ' ' + storage[2].toUpperCase() })
  if (['laptop', 'tablet', 'minipc', 'desktop', 'display'].includes(kind)) {
    const chip = name.match(/\bM\d{1,2}(?:\s*(?:ultra|max|pro))?\b/i)
    if (chip) details.push({ label: 'Chip', value: chip[0] })
    const size = name.match(/\b(\d{1,2}(?:\.\d+)?)\s*[-‑]?\s*(?:"|″|”|inch(?:es)?\b)/i)
    if (size) details.push({ label: 'Display', value: size[1] + '″' })
  }
  return details
}
export function configuration(device: Pick<GiftInput, 'specs' | 'name' | 'kind'>) {
  const provided = new Set(device.specs.map((s) => fieldKey(s.label)))
  return [
    ...device.specs,
    ...namedSpecs(device.name, device.kind).filter((s) => !provided.has(fieldKey(s.label))),
  ]
}

export function formFactor(device: Look, shape: Shape) {
  // Only a small set of physical differences belongs in the mesh cache key.
  // Thousands of personal gift names or RAM sizes can share the same mesh.
  const spec = (key: string) => device.specs?.find((s) => fieldKey(s.label) === key)?.value || ''
  const name = device.name || ''
  const size =
    spec('display') ||
    spec('size') ||
    name.replace(
      /\b\d+(?:\.\d+)?\s*[-‑]?\s*(?:(?:gb|gib|tb|gigs?|ram|memory|cores?|threads?|gbps|mp|hz|mah)\b|g\b)/gi,
      '',
    )
  switch (shape) {
    case 'mbAir':
      return /\b15(?:\.\d)?\b/.test(size)
        ? 'large'
        : /\bm1\b|\b20(?:1\d|20)\b/i.test(spec('chip') || name)
          ? 'wedge'
          : ''
    case 'mbPro':
      return /\b16(?:\.\d)?\b/.test(size) ? 'large' : /\b13(?:\.\d)?\b/.test(size) ? 'touch' : ''
    case 'ipadPro':
    case 'ipadAir':
    case 'galaxyTab':
      return /\b1[234](?:\.\d)?\b|\bultra\b/i.test(size) ? 'large' : ''
    case 'iPro':
    case 'iMax':
    case 'iBase':
    case 'iPlus':
    case 'iMini': {
      const generation = Number(
        (name + ' ' + spec('model')).match(/\bi ?phone\s*1(\d)(?:\b|pro|mini|plus)/i)?.[1] ?? 7,
      )
      return generation <= 3 && shape !== 'iPlus'
        ? 'notch'
        : generation < 6 || (generation === 6 && (shape === 'iMax' || shape === 'iPro'))
          ? 'classic'
          : ''
    }
    case 'ps5':
    case 'ps5Slim':
    case 'ps5Pro':
      if (/digital|disc[ -]?less/i.test(spec('edition') || name)) return 'digital'
      if (/dis[ck]|blu[ -]?ray/i.test(spec('edition') || name)) return 'disc'
      return shape === 'ps5Pro' ? 'digital' : 'disc'
    case 'switchOne':
      return /oled/i.test(spec('display') + ' ' + spec('edition')) ? 'oled' : ''
    case 'steamDeck':
      return /oled/i.test(spec('display') + ' ' + spec('edition')) ? 'oled' : ''
    case 'keychron':
    case 'magicKeys':
    case 'wooting':
    case 'keyboard': {
      const layout = spec('layout') || name
      if (/\b(?:100%|full[ -]?size|numpad|numeric keypad)/i.test(layout)) return 'full'
      if (/\b(?:60|65)%|\bmini\b/i.test(layout)) return 'mini'
      if (/\b(?:75|80)%|\btkl\b/i.test(layout)) return 'tkl'
      return ''
    }
    case 'display':
      return /ultra ?wide|21:9|32:9/i.test(
        name + ' ' + size + ' ' + spec('resolution') + ' ' + spec('aspect ratio'),
      )
        ? 'wide'
        : ''
    default:
      return ''
  }
}
export type Variant = ReturnType<typeof formFactor>

const rank = [
  'ram',
  'chip',
  'storage',
  'capacity',
  'graphics',
  'display',
  'edition',
  'model',
  'size',
  'layout',
  'resolution',
  'color',
  'case size',
  'vram',
  'refresh rate',
]
export function summarySpecs(device: GiftInput, peers: GiftInput[] = []) {
  const specs = configuration(device)
  if (specs.length <= 1) return specs
  const shape = shapeOf(device)
  const alternatives = peers
    .filter((other) => other !== device && other.kind === device.kind && shapeOf(other) === shape)
    .map((other) => new Map(configuration(other).map((s) => [fieldKey(s.label), words(s.value)])))
  const weight = ({ label, value }: Specification) => {
    const key = fieldKey(label)
    if (key === 'ram') return -100
    const differs = alternatives.some((data) => data.has(key) && data.get(key) !== words(value))
    const order = rank.indexOf(key)
    return (differs ? -40 : 0) + (order === -1 ? rank.length : order)
  }
  return specs.sort((a, b) => weight(a) - weight(b))
}
export function shortSpec({ label, value }: Specification) {
  const key = fieldKey(label)
  if (key === 'ram') return /\bram\b/i.test(value) ? value : value + ' RAM'
  if (key === 'chip') return value.replace(/^Apple (?=M\d)/i, '')
  if (key === 'storage') return /\b(?:ssd|storage|hdd)\b/i.test(value) ? value : value + ' storage'
  return value
}

// A body can span adjacent generations. Avoid labelling someone's XM5 as
// an XM6, for example, when the catalog preview uses a newer representative.
const families: Partial<Record<Shape, string>> = {
  iBase: 'iPhone',
  iE: 'iPhone e series',
  onePlus: 'OnePlus',
  thinkpad: 'ThinkPad',
  legion: 'Lenovo Legion',
  galaxyTab: 'Galaxy Tab',
  gameBoy: 'Game Boy',
  airBuds: 'AirPods',
  pixelBuds: 'Pixel Buds',
  galaxyBuds: 'Galaxy Buds',
  sonyXM: 'Sony WH-1000X',
  boseQC: 'Bose QuietComfort',
  beats: 'Beats',
  arctis: 'SteelSeries Arctis',
  keychron: 'Keychron',
  wooting: 'Wooting',
  rtx: 'GeForce RTX 50 series',
  radeon: 'Radeon RX',
  samsungT: 'Samsung portable SSD',
  insta360: 'Insta360 X series',
  x100: 'Fujifilm X100',
  bambuP: 'Bambu Lab · Enclosed',
  anker: 'Anker power bank',
  fitbit: 'Fitbit',
  libra: 'Kobo Libra',
}
export function matchedLabel(shape: Shape, name: string) {
  const label = modelName(shape)
  return words(name).includes(words(label)) ? label : families[shape] || label
}
