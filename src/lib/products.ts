import type { Finish, Kind, Specification } from './devices.js'

// Keep these identifiers stable. A contributor can pin one of them even when
// they give the device a nickname. Generations with the same body share a
// profile. The contributor's exact wording and configuration stay on the gift.
function product(kind: Kind, name: string, finish: Finish, match: RegExp) {
  return { kind, name, finish, match }
}

export const products = {
  duo: product('phone', 'iPhone Duo', 'graphite', /\bi ?phone ?(?:duo|fold)\b/),
  surfaceDuo: product('phone', 'Surface Duo', 'pearl', /\bsurface ?duo/),
  galaxyFold: product(
    'phone',
    'Galaxy Z Fold',
    'graphite',
    /\b(?:galaxy ?(?:z ?)?fold|z ?fold|samsung ?fold)/,
  ),
  galaxyFlip: product('phone', 'Galaxy Z Flip', 'violet', /\b(?:galaxy ?(?:z ?)?flip|z ?flip|samsung ?flip)/),
  pixelFold: product('phone', 'Pixel Fold', 'silver', /\bpixel ?(?:\d+ ?)?(?:pro ?)?fold/),
  razr: product('phone', 'Motorola Razr', 'pink', /\brazr\b/),
  iAir: product('phone', 'iPhone Air', 'ice', /\bi ?phone ?(?:\d+ ?)?air/),
  iMax: product('phone', 'iPhone Pro Max', 'orange', /\bi ?phone ?(?:\d+ ?)?pro ?max/),
  iPro: product('phone', 'iPhone Pro', 'silver', /\bi ?phone ?(?:\d+ ?)?pro\b/),
  iPlus: product('phone', 'iPhone Plus', 'green', /\bi ?phone ?(?:\d+ ?)?plus\b/),
  iMini: product('phone', 'iPhone mini', 'green', /\bi ?phone ?(?:\d+ ?)?mini\b/),
  iSE: product('phone', 'iPhone SE', 'red', /\bi ?phone ?se\b/),
  iE: product('phone', 'iPhone 17e', 'pearl', /\bi ?phone ?1[678] ?e\b/),
  iBase: product('phone', 'iPhone 17', 'violet', /\bi ?phone ?(?:1[1-8]|x[rs]?)\b/),
  sUltra: product(
    'phone',
    'Galaxy S Ultra',
    'silver',
    /\b(?:galaxy ?)?s ?(?:2\d ?)?ultra\b|\bgalaxy ?ultra\b/,
  ),
  sGalaxy: product('phone', 'Galaxy S', 'ice', /\b(?:galaxy ?s\b|s ?2\d(?:fe)?\b)/),
  aGalaxy: product('phone', 'Galaxy A', 'blue', /\b(?:galaxy|samsung) ?a ?\d{0,3}\b/),
  pixelXL: product('phone', 'Pixel Pro XL', 'forest', /\bpixel ?(?:\d+ ?)?pro ?xl/),
  pixelPro: product('phone', 'Pixel Pro', 'graphite', /\bpixel ?(?:\d+ ?)?pro\b/),
  pixelPhone: product(
    'phone',
    'Google Pixel',
    'pink',
    /\bpixel ?\d+a?\b|\bgoogle pixel\b(?! ?(?:watch|buds|tablet))/,
  ),
  nothing: product('phone', 'Nothing Phone', 'pearl', /\bnothing ?phone/),
  onePlus: product('phone', 'OnePlus 15', 'orange', /\bone ?plus ?1[2-6]\b/),

  mbAir: product(
    'laptop',
    'MacBook Air',
    'silver',
    /\bmac ?book ?(?:(?:m\d|1[35](?: inch)?) ?)?air\b|\bmba\b/,
  ),
  mbPro: product(
    'laptop',
    'MacBook Pro',
    'graphite',
    /\bmac ?book ?(?:(?:m\d|1[346](?: inch)?) ?)?pro\b|\bmbp\b/,
  ),
  mbNeo: product('laptop', 'MacBook Neo', 'pink', /\bmac ?book ?neo/),
  thinkpad: product('laptop', 'ThinkPad X1 Carbon', 'graphite', /\bthink ?pad\b|\bx1 carbon/),
  xps: product('laptop', 'Dell XPS', 'silver', /\b(?:dell )?xps ?(?:1\d)?\b/),
  zephyrus: product('laptop', 'ROG Zephyrus', 'pearl', /\bzephyrus\b|\brog g1[46]/),
  legion: product('laptop', 'Lenovo Legion Pro', 'graphite', /\blegion (?:pro|slim|[579])/),
  surfaceLaptop: product('laptop', 'Surface Laptop', 'ice', /\bsurface ?laptop/),
  macMini: product('minipc', 'Mac mini', 'silver', /\bmac ?mini/),
  macStudio: product('minipc', 'Mac Studio', 'silver', /\bmac ?studio/),
  steamMachine: product('minipc', 'Steam Machine', 'graphite', /\bsteam ?machine/),
  imac: product('display', 'iMac', 'green', /\bi ?mac\b/),

  ipadMini: product('tablet', 'iPad mini', 'violet', /\bi ?pad ?mini/),
  ipadAir: product('tablet', 'iPad Air', 'ice', /\bi ?pad ?air/),
  ipadPro: product('tablet', 'iPad Pro', 'graphite', /\bi ?pad ?pro/),
  ipad: product('tablet', 'iPad', 'gold', /\bi ?pad\b/),
  galaxyTab: product('tablet', 'Galaxy Tab S', 'silver', /\b(?:galaxy ?tab|tab ?s\d)/),
  surfacePro: product('tablet', 'Surface Pro', 'silver', /\bsurface ?pro/),
  colorsoft: product('ereader', 'Kindle Colorsoft', 'graphite', /\bcolou?r ?soft/),
  scribe: product('ereader', 'Kindle Scribe', 'graphite', /\bkindle ?scribe/),
  paperwhite: product('ereader', 'Kindle Paperwhite', 'forest', /\bpaper ?white/),
  libra: product('ereader', 'Kobo Libra Colour', 'pearl', /\b(?:kobo )?libra(?: colou?r)?\b/),

  watchUltra: product(
    'watch',
    'Apple Watch Ultra',
    'orange',
    /\b(?:apple ?|i ?)watch ?ultra\b|^watch ?ultra\b/,
  ),
  watchSE: product('watch', 'Apple Watch SE', 'ice', /\b(?:apple )?watch ?se\b/),
  appleWatch: product('watch', 'Apple Watch', 'graphite', /\b(?:apple ?watch|iwatch|watch ?series)/),
  pixelWatch: product('watch', 'Pixel Watch', 'green', /\bpixel ?watch/),
  galaxyWatch: product('watch', 'Galaxy Watch', 'silver', /\b(?:galaxy|samsung) ?watch/),
  fenix: product('watch', 'Garmin fēnix', 'graphite', /\bfenix\b/),
  fitbit: product('watch', 'Fitbit Charge', 'violet', /\bfitbit ?(?:charge|inspire|luxe)/),
  oura: product('ring', 'Oura Ring', 'gold', /\boura\b/),

  switch2: product('handheld', 'Nintendo Switch 2', 'graphite', /\bswitch ?(?:2|two)\b/),
  switchLite: product('handheld', 'Nintendo Switch Lite', 'ice', /\bswitch ?lite/),
  switchOled: product('handheld', 'Nintendo Switch OLED', 'pearl', /\bswitch ?oled/),
  switchOne: product('handheld', 'Nintendo Switch', 'ice', /\bswitch\b/),
  deckOled: product('handheld', 'Steam Deck OLED', 'graphite', /\bsteam ?deck\b.*\boled\b/),
  steamDeck: product('handheld', 'Steam Deck', 'graphite', /\bsteam ?deck/),
  ally: product('handheld', 'ROG Ally', 'pearl', /\b(?:rog|xbox|asus) (?:xbox )?ally/),
  legionGo: product('handheld', 'Legion Go', 'graphite', /\blegion ?go\b/),
  portal: product('handheld', 'PlayStation Portal', 'pearl', /\b(?:play ?station|ps5?|sony) ?portal/),
  gameBoy: product('handheld', 'Game Boy Color', 'violet', /\bgame ?boy(?: colou?r)?\b|\bgbc\b/),
  n3ds: product('handheld', 'Nintendo 3DS', 'red', /\b(?:3ds|2ds|nintendo ds)\b/),
  ps5Pro: product('console', 'PlayStation 5 Pro', 'pearl', /\b(?:ps|play ?station) ?5 ?pro\b/),
  ps5Slim: product('console', 'PlayStation 5 Slim', 'pearl', /\b(?:ps|play ?station) ?5 ?slim/),
  ps5: product('console', 'PlayStation 5', 'pearl', /\b(?:ps|play ?station) ?5\b/),
  seriesX: product('console', 'Xbox Series X', 'graphite', /\b(?:x ?box )?series ?x\b|\bxbox ?x\b/),
  seriesS: product('console', 'Xbox Series S', 'pearl', /\b(?:x ?box )?series ?s\b|\bxbox ?s\b/),
  dualsense: product(
    'controller',
    'DualSense',
    'pearl',
    /\bdualsense|\b(?:ps ?5|play ?station ?5) .*controller/,
  ),
  xboxPad: product('controller', 'Xbox Wireless Controller', 'graphite', /\bxbox\b.*(?:controller|gamepad)/),
  proPad: product('controller', 'Switch Pro Controller', 'graphite', /\b(?:nintendo|switch)\b.*controller/),
  quest3s: product('vr', 'Meta Quest 3S', 'pearl', /\bquest ?3 ?s\b/),
  quest3: product('vr', 'Meta Quest 3', 'pearl', /\bquest ?3\b/),
  vision: product('vr', 'Apple Vision Pro', 'silver', /\bvision ?pro\b/),
  rayBan: product(
    'glasses',
    'Ray-Ban Meta',
    'graphite',
    /\bray ?ban ?meta|\bmeta ?(?:ray ?ban|wayfarer|glasses)/,
  ),

  airMax: product('headphones', 'AirPods Max', 'ice', /\bair ?pods? ?max/),
  airPro: product('earbuds', 'AirPods Pro', 'pearl', /\bair ?pods? ?(?:\d ?)?pro/),
  airBuds: product('earbuds', 'AirPods 4', 'pearl', /\bair ?pods?\b/),
  galaxyBuds: product('earbuds', 'Galaxy Buds Pro', 'silver', /\bgalaxy ?buds/),
  pixelBuds: product('earbuds', 'Pixel Buds Pro', 'green', /\bpixel ?buds/),
  sonyXM: product(
    'headphones',
    'Sony WH-1000XM6',
    'graphite',
    /\bwh ?1000 ?xm|\bsony (?:wh ?)?(?:1000 ?)?xm/,
  ),
  boseQC: product('headphones', 'Bose QuietComfort Ultra', 'pearl', /\bquiet ?comfort|\bbose ?qc/),
  beats: product('headphones', 'Beats Studio Pro', 'red', /\bbeats ?(?:studio pro|solo|studio3)/),
  arctis: product('headphones', 'SteelSeries Arctis Nova', 'graphite', /\barctis/),
  homeMini: product('speaker', 'HomePod mini', 'blue', /\bhome ?pod ?mini/),
  echoDot: product('speaker', 'Echo Dot', 'graphite', /\becho ?dot/),
  jblFlip: product('speaker', 'JBL Flip', 'red', /\bjbl ?flip/),
  jblCharge: product('speaker', 'JBL Charge', 'blue', /\bjbl ?charge/),

  mxMaster: product('mouse', 'Logitech MX Master', 'graphite', /\bmx ?master/),
  g502: product('mouse', 'Logitech G502', 'graphite', /\bg ?502/),
  superlight: product('mouse', 'Logitech G Pro X Superlight', 'pearl', /\bsuper ?light/),
  keychron: product('keyboard', 'Keychron K2', 'graphite', /\bkeychron/),
  magicKeys: product('keyboard', 'Magic Keyboard', 'pearl', /\bmagic ?keyboard/),
  wooting: product('keyboard', 'Wooting 60HE', 'graphite', /\bwooting/),
  streamDeck: product('keypad', 'Elgato Stream Deck', 'graphite', /\bstream ?deck/),
  rtx: product('gpu', 'GeForce RTX 5090', 'silver', /\b(?:rtx|geforce) ?(?:rtx ?)?50[89]0\b/),
  radeon: product('gpu', 'Radeon RX 9070 XT', 'graphite', /\bradeon|(?:\brx ?[679]\d{3})/),
  samsungT: product(
    'ssd',
    'Samsung T9',
    'graphite',
    /\b(?:samsung )?t[79] (?:ssd|portable)|\bsamsung ?t[79]\b/,
  ),
  hero: product('camera', 'GoPro HERO', 'graphite', /\bgo ?pro|\bhero ?\d+ black/),
  insta360: product('camera', 'Insta360 X5', 'graphite', /\binsta ?360 ?x/),
  instax: product('camera', 'Fujifilm Instax mini', 'pink', /\binstax/),
  x100: product('camera', 'Fujifilm X100VI', 'silver', /\bx ?100(?:vi|v|f|t)?\b/),
  alpha: product('camera', 'Sony Alpha', 'graphite', /\bsony ?(?:alpha|[aα]\d)/),
  osmo: product('camera', 'DJI Osmo Pocket', 'graphite', /\b(?:dji|osmo) ?(?:osmo )?pocket/),
  djiMini: product('drone', 'DJI Mini', 'silver', /\bdji ?mini/),
  bambuA: product('printer', 'Bambu Lab A1', 'pearl', /\bbambu(?: ?lab)? ?a1/),
  bambuP: product('printer', 'Bambu Lab P1S', 'graphite', /\bbambu(?: ?lab)? ?[px][12]/),
  airTag: product('tracker', 'AirTag', 'pearl', /\bair ?tags?\b/),
  anker: product(
    'powerbank',
    'Anker Prime Power Bank',
    'graphite',
    /\banker\b.*\b(?:prime|power ?bank|737)\b/,
  ),
}

export type ProductId = keyof typeof products
export const productIds = Object.keys(products) as ProductId[]
export type Shape = ProductId | Kind
export function isProduct(key: string): key is ProductId {
  return Object.hasOwn(products, key)
}

export function words(text: string) {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\d]+/gu, ' ')
    .trim()
}

// Accessories must win over the names of the devices they go with.
const accessories: [Kind, RegExp][] = [
  ['watch', /\b(?:watch|smartwatch)\b/],
  ['controller', /\b(controller|gamepad|dualsense|joy con)\b/],
  ['keypad', /\bstream ?deck/],
  ['keyboard', /\bkeyboard\b/],
  ['mouse', /\bmouse\b/],
  ['earbuds', /\b(?:ear ?buds|buds)\b/],
  ['headphones', /\b(?:head ?phones|headset)\b/],
  ['tablet', /\b(?:tablet|ipad|galaxy tab)\b/],
  ['laptop', /\b(?:notebook|laptop|mac ?book|razer blade|zenbook|chromebook|alienware m\d+)\b/],
  ['desktop', /\b(?:desktop|gaming pc|pc build|custom pc|pc with)\b/],
]
export function peripheralOnly(name: string) {
  return /\b(?:phone case|case for|charger|screen protector|charging cable|laptop sleeve|watch band|travel case)\b|(?:\biphone|\bgalaxy|\bairpods)\b.*\bcase$/.test(
    words(name),
  )
}
const exact = new Map(productIds.map((id) => [words(products[id].name), id]))
export function matchProduct(name: string, specs: Specification[] = []): ProductId | undefined {
  const descriptor = specs
    .filter(({ label }) =>
      /^(?:brand|make|model|edition|series|version|generation|device|product|model name)$/i.test(
        label.trim(),
      ),
    )
    .map(({ value }) => value)
  const text = words([name, ...descriptor].join(' '))
  if (!text) return
  const direct = exact.get(text)
  if (direct) return direct
  if (peripheralOnly(text)) return
  const restrict = accessories.find(([, re]) => re.test(text))?.[0]
  const compatible = (id: ProductId) => !restrict || products[id].kind === restrict
  return productIds.find((id) => compatible(id) && products[id].match.test(text))
}
