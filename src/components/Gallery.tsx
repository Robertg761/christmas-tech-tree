import { useState } from 'react'
import { Search } from 'lucide-react'
import { deviceTypes, kinds, type Device } from '../lib/devices'
import { examples } from '../lib/examples'
import { AddButton, CopyLink, Panel } from './Panel'
import { Sprite } from './DeviceArt'
import { Icon } from './Icon'

type Props = {
  devices: Device[]
  mine: boolean
  owner?: string
  loading: boolean
  error: string
  refresh: () => void
  close: () => void
  back?: () => void
  select: (d: Device) => void
  add: () => void
}
export function Gallery({ devices, mine, owner, loading, error, refresh, close, back, select, add }: Props) {
  const [q, setQ] = useState('')
  const [kind, setKind] = useState('all')
  const [limit, setLimit] = useState(24)
  const collection = owner ? devices.filter((d) => d.owner === owner) : mine ? [] : devices
  const label = mine
    ? 'My tech'
    : !owner
      ? 'All tech'
      : collection[0]?.author && collection[0].author !== 'Anonymous'
        ? collection[0].author + '’s tech'
        : 'Shared tech'
  const list = owner || mine || collection.length ? collection : examples
  const needle = q.trim().toLowerCase()
  const filtered = list.filter(
    (d) =>
      (kind === 'all' || d.kind === kind) &&
      (!needle ||
        [d.name, d.author, deviceTypes[d.kind], ...d.specs.flatMap((s) => [s.label, s.value])]
          .join(' ')
          .toLowerCase()
          .includes(needle)),
  )
  const categories = kinds.filter((k) => list.some((d) => d.kind === k))
  return (
    <Panel label={label} variant="gallery" onClose={close} onBack={back}>
      {list.length > 0 && (
        <div className="filters">
          <label className="search">
            <Search size={18} />
            <input
              aria-label="Search tech"
              type="search"
              placeholder="Search devices, names or specs"
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setLimit(24)
              }}
            />
          </label>
          <div className="select-wrap">
            <select
              aria-label="Device type"
              value={kind}
              onChange={(e) => {
                setKind(e.target.value)
                setLimit(24)
              }}
            >
              <option value="all">All types</option>
              {categories.map((k) => (
                <option key={k} value={k}>
                  {deviceTypes[k]}
                </option>
              ))}
            </select>
            <Icon name="down" size={15} />
          </div>
        </div>
      )}
      <div className="panel-body gallery-body" key={kind + q}>
        {error ? (
          <div className="empty-state">
            <p>{error}</p>
            <button type="button" className="secondary" onClick={refresh}>
              Retry
            </button>
          </div>
        ) : loading ? (
          <p className="empty-state" role="status">
            Loading the tree…
          </p>
        ) : !list.length ? (
          <div className="empty-state">
            <img src="/gift.png" width="76" alt="" />
            <h3>{mine ? 'Your first gift goes here' : 'No devices here'}</h3>
            <p>
              {mine
                ? 'Add your Christmas tech to the tree. Your gifts will show up here in this browser.'
                : 'This collection is empty.'}
            </p>
            {mine && <AddButton onClick={add} />}
          </div>
        ) : (
          <>
            {list === examples && (
              <p className="example-note">These are example gifts. Be the first to add your tech!</p>
            )}
            {filtered.length ? (
              <div className="gallery-grid">
                {filtered.slice(0, limit).map((d) => (
                  <button type="button" key={d.id} className="gallery-item" onClick={() => select(d)}>
                    <span className="miniature">
                      <Sprite device={d} interactive />
                    </span>
                    <strong>{d.name}</strong>
                    <span>{d.example ? 'Example' : mine ? deviceTypes[d.kind] : d.author}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <h3>No matching tech</h3>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setQ('')
                    setKind('all')
                  }}
                >
                  Clear filters
                </button>
              </div>
            )}
            {limit < filtered.length && (
              <button type="button" className="secondary more" onClick={() => setLimit((n) => n + 24)}>
                Show more
              </button>
            )}
          </>
        )}
      </div>
      {(list.length > 0 || !mine) && (
        <div className="panel-foot">
          {owner && collection.length ? (
            <CopyLink to={`person/${owner}`} label="Share collection" />
          ) : (
            <span className="dim">
              {collection.length === 0
                ? ''
                : collection.length + (collection.length === 1 ? ' device' : ' devices')}
            </span>
          )}
          <AddButton onClick={add} />
        </div>
      )}
    </Panel>
  )
}
