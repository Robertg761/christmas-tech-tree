import { type Kind, type Finish, type Device } from './devices'

function example(
  kind: Kind,
  name: string,
  finish: Finish,
  specs: Record<string, string>,
  key: string = kind,
): Device {
  return {
    id: 'example-' + key,
    kind,
    name,
    finish,
    example: true,
    owner: 'example-' + key,
    createdAt: 0,
    updatedAt: 0,
    author: '',
    note: '',
    specs: Object.entries(specs).map(([label, value]) => ({ label, value })),
  }
}

const headphones = example('headphones', 'AirPods Max', 'pink', {
  Design: 'Over-ear',
  Connectivity: 'Bluetooth',
  'Noise cancellation': 'Active',
})
const handheld = example('handheld', 'Nintendo Switch', 'ice', {
  Display: '6.2-inch LCD',
  Storage: '32 GB',
  Resolution: '1280 × 720',
  Controllers: 'Detachable Joy-Con',
})
const phone = example('phone', 'iPhone Duo', 'graphite', {
  Storage: '512 GB',
  Chip: 'A20 Pro',
  Display: '7.6-inch folding OLED',
  'Cover screen': '5.4-inch OLED',
})
const controller = example('controller', 'DualSense', 'pearl', {
  Platform: 'PlayStation 5',
  Features: 'Haptic feedback',
  Triggers: 'Adaptive',
})
const camera = example('camera', 'Fujifilm X100VI', 'silver', {
  Sensor: '40.2 MP APS-C',
  Lens: '23mm ƒ/2',
})
function macBookAir(ram: '16 GB' | '32 GB') {
  return example(
    'laptop',
    'MacBook Air',
    'silver',
    {
      Chip: 'Apple M5',
      RAM: ram,
      Storage: '512 GB SSD',
      Display: '13.6-inch',
    },
    ram === '32 GB' ? 'laptop' : 'air-16',
  )
}
const laptop = macBookAir('32 GB')
const watch = example('watch', 'Apple Watch Ultra 3', 'orange', {
  'Case size': '49 mm',
  Material: 'Titanium',
  Band: 'Orange',
})
const keyboard = example('keyboard', 'Keychron K2', 'violet', {
  Layout: '75%',
  Switches: 'Linear',
  Keycaps: 'Custom lilac',
})

// These eight samples fill unoccupied branches. They never enter the community
// store or count as visitors. Extra configurations stay in the example gallery.
export const examples = [headphones, handheld, phone, controller, camera, laptop, watch, keyboard]

export const exampleGallery = [
  macBookAir('16 GB'),
  laptop,
  example(
    'laptop',
    'MacBook Pro',
    'silver',
    {
      Chip: 'Apple M6',
      RAM: '32 GB',
      Storage: '1 TB SSD',
      Display: '14.2-inch',
    },
    'macbook-pro',
  ),
  phone,
  handheld,
  example(
    'handheld',
    'Nintendo Switch OLED',
    'pearl',
    {
      Display: '7-inch OLED',
      Storage: '64 GB',
      Resolution: '1280 × 720',
    },
    'switch-oled',
  ),
  example(
    'handheld',
    'Nintendo Switch 2',
    'graphite',
    {
      Display: '7.9-inch LCD',
      Storage: '256 GB',
      Resolution: '1920 × 1080',
    },
    'switch-2',
  ),
  controller,
  headphones,
  camera,
  watch,
  keyboard,
]
