import { type Kind, type Finish, type Device } from './devices'

function example(kind: Kind, name: string, finish: Finish, specs: Record<string, string>): Device {
  return {
    id: 'example-' + kind,
    kind,
    name,
    finish,
    example: true,
    owner: 'example-' + kind,
    createdAt: 0,
    updatedAt: 0,
    author: '',
    note: '',
    specs: Object.entries(specs).map(([label, value]) => ({ label, value })),
  }
}

// Illustrative gifts fill unoccupied branches. They are never written to the
// community store or counted as visitors.
export const examples = [
  example('headphones', 'AirPods Max', 'pink', {
    Design: 'Over-ear',
    Connectivity: 'Bluetooth',
    'Noise cancellation': 'Active',
  }),
  example('handheld', 'Nintendo Switch', 'ice', {
    Display: '6.2-inch LCD',
    Resolution: '1280 × 720',
    Controllers: 'Detachable Joy-Con',
  }),
  example('phone', 'iPhone Duo', 'graphite', {
    Storage: '512 GB',
    Chip: 'A20 Pro',
    Display: '7.6-inch folding OLED',
    'Cover screen': '5.4-inch OLED',
  }),
  example('controller', 'DualSense', 'pearl', {
    Platform: 'PlayStation 5',
    Features: 'Haptic feedback',
    Triggers: 'Adaptive',
  }),
  example('camera', 'Fujifilm X100VI', 'silver', {
    Sensor: '40.2 MP APS-C',
    Lens: '23mm ƒ/2',
  }),
  example('laptop', 'MacBook Air', 'silver', {
    Chip: 'Apple M5',
    RAM: '32 GB',
    Storage: '512 GB SSD',
    Display: '13.6-inch',
  }),
  example('watch', 'Apple Watch Ultra 3', 'orange', {
    'Case size': '49 mm',
    Material: 'Titanium',
    Band: 'Orange',
  }),
  example('keyboard', 'Keychron K2', 'violet', {
    Layout: '75%',
    Switches: 'Linear',
    Keycaps: 'Custom lilac',
  }),
]
