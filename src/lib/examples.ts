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
  example('headphones', 'Rose headphones', 'pink', {
    Design: 'Over-ear',
    Connectivity: 'Bluetooth',
    'Battery life': '30 hours',
    'Noise cancellation': 'Active',
  }),
  example('handheld', 'Pocket arcade', 'ice', {
    Display: '7-inch OLED',
    Storage: '128 GB',
    Controllers: 'Detachable',
  }),
  example('phone', 'Midnight phone', 'orange', {
    Display: '6.3-inch OLED',
    Storage: '256 GB',
    Camera: '48 MP',
  }),
  example('controller', 'Wireless controller', 'pearl', {
    Connectivity: 'Bluetooth & USB-C',
    Features: 'Haptic feedback',
    Layout: 'Dual sticks',
  }),
  example('camera', 'Retro digital camera', 'silver', {
    Sensor: '26 MP APS-C',
    Lens: '35mm ƒ/2',
    Video: '4K',
  }),
  example('laptop', 'Silver laptop', 'silver', {
    Display: '14-inch',
    Processor: '10 cores',
    Memory: '24 GB',
    Storage: '1 TB SSD',
  }),
  example('watch', 'Sport watch', 'orange', {
    Display: 'Always-on OLED',
    'Case size': '46 mm',
    Band: 'Silicone',
  }),
  example('keyboard', 'Lilac keyboard', 'violet', {
    Layout: '65%',
    Switches: 'Linear',
    Keycaps: 'Double-shot PBT',
  }),
]
