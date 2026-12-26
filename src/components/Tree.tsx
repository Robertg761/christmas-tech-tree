import type { CSSProperties } from 'react'
import { hooks, pageSize, branches } from '../lib/branches'
import type { Device } from '../lib/devices'
import { useGiftPreview } from './GiftPreview'
import { Sprite } from './DeviceArt'
import { Icon } from './Icon'

type Props = {
  devices: Device[]
  highlight: string
  page: number
  onPage: (p: number) => void
  onSelect: (item: Device) => void
}
export function Tree({ devices, page, onPage, onSelect, highlight }: Props) {
  const pages = Math.max(1, Math.ceil(devices.length / pageSize))
  const gifts = branches(devices, page)
  const { preview, events } = useGiftPreview(gifts)
  return (
    <section className="tree-scene" aria-label="Christmas tech tree">
      <div className="fir">
        <img className="tree" src="/tree.png" alt="" draggable="false" />
        <img className="star" src="/star.png" alt="" draggable="false" />
        {[
          [104, 56],
          [86, 90],
          [145, 116],
          [57, 158],
          [124, 156],
          [191, 186],
          [108, 219],
          [39, 225],
          [160, 227],
        ].map(([x, y], index) => (
          <i
            key={index}
            className="twinkle"
            style={{ left: x / 2.32 + '%', top: y / 2.88 + '%', animationDelay: -index * 1.7 + 's' }}
          />
        ))}
        {gifts.map((item, i) => {
          const [x, y, w] = hooks[i]
          return (
            <button
              className={item.id === highlight ? 'ornament highlighted' : 'ornament'}
              key={item.id}
              style={
                {
                  left: x / 2.32 + '%',
                  top: y / 2.88 + '%',
                  width: w / 2.32 + '%',
                  '--offset': -i * 2.22 + 's',
                } as CSSProperties
              }
              {...events(item)}
              onClick={() => onSelect(item)}
              aria-label={'Inspect ' + item.name}
            >
              <span className="bauble">
                <Sprite device={item} interactive />
              </span>
              {item.id === highlight && !preview && (
                <span className="ornament-tip" aria-hidden="true">
                  {item.name}
                </span>
              )}
            </button>
          )
        })}
      </div>
      {preview}
      {pages === 1 ? (
        <div className="hint">
          <Icon name="mouse" size={17} />
          <span className="mouse-tip">Hover for specs · Click to inspect</span>
          <span className="touch-tip">Hold for specs · Tap to inspect</span>
        </div>
      ) : (
        <div className="pages">
          <button
            aria-label="Previous branches"
            className="tool"
            onClick={() => onPage((page + pages - 1) % pages)}
          >
            <Icon name="next" className="flip" size={16} />
          </button>
          <span>
            Branch {page + 1} of {pages}
          </span>
          <button aria-label="Next branches" className="tool" onClick={() => onPage((page + 1) % pages)}>
            <Icon name="next" size={16} />
          </button>
        </div>
      )}
    </section>
  )
}
