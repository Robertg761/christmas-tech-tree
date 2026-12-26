import { useLayoutEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { deviceTypes, kinds, type Device } from '../lib/devices'
import { matches, type GalleryPosition } from '../lib/filters'
import { rememberGallery } from '../lib/navigation'
import { AddButton, CopyLink, Panel } from './Panel'
import { Sprite } from './DeviceArt'
import { useGiftPreview } from './GiftPreview'
import { summarySpecs, shortSpec } from '../lib/identity'
import { Icon } from './Icon'

type Props = {
  initial?: GalleryPosition
  devices: Device[]
  mine: boolean
  examplesOnly: boolean
  owner?: string
  loading: boolean
  error: string
  refresh: () => void
  close: () => void
  back?: () => void
  select: (d: Device) => void
  add: () => void
  compare: () => void
}
export function Gallery({
  initial,
  devices,
  mine,
  examplesOnly,
  owner,
  loading,
  error,
  refresh,
  close,
  back,
  select,
  add,
  compare,
}: Props) {
  const [q, setQ] = useState(initial?.q || '')
  const [kind, setKind] = useState(initial?.kind || 'all')
  const [limit, setLimit] = useState(initial?.limit || 24)
  const body = useRef<HTMLDivElement>(null)
  const focus = useRef<HTMLButtonElement>(null)
  const restored = useRef(false)
  useLayoutEffect(() => {
    if (loading || !initial || restored.current || !body.current) return
    restored.current = true
    focus.current?.focus({ preventScroll: true })
    body.current.scrollTop = initial.top
  }, [loading, initial])
  function remember(focused?: string) {
    rememberGallery({ q, kind, limit, top: body.current?.scrollTop || 0, focused })
  }
  const collection = owner ? devices.filter((d) => d.owner === owner) : mine ? [] : devices
  const label = examplesOnly
    ? 'Example gifts'
    : mine
      ? 'My tech'
      : !owner
        ? 'All tech'
        : collection[0]?.author && collection[0].author !== 'Anonymous'
          ? collection[0].author + '’s tech'
          : 'Shared tech'
  const list = collection
  const filtered = matches(list, { q, kind })
  const { preview, events } = useGiftPreview(filtered.slice(0, limit))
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
              placeholder="Search tech"
              title="Search models, names, handles or specs"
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
      <div className="panel-body gallery-body" key={kind + q} ref={body}>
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
            <h3>
              {mine ? 'Your first gift goes here' : owner ? 'No devices here' : 'The first branch is yours'}
            </h3>
            <p>
              {mine
                ? 'Add your Christmas tech to the tree. Your gifts will show up here in this browser.'
                : owner
                  ? 'This collection is empty.'
                  : 'No gifts yet. Share your Christmas tech to start the tree.'}
            </p>
            {!mine && !owner && (
              <button className="compare-link" onClick={compare}>
                Compare example gifts <Icon name="next" size={13} />
              </button>
            )}
            {mine && (
              <AddButton
                onClick={() => {
                  remember()
                  add()
                }}
              />
            )}
          </div>
        ) : (
          <>
            {examplesOnly && (
              <p className="example-note">
                <span className="mouse-tip">Hover over a gift for specs.</span>
                <span className="touch-tip">Press and hold a gift for specs.</span> Open it to explore in 3D.
              </p>
            )}
            {filtered.length ? (
              <div className="gallery-grid">
                {filtered.slice(0, limit).map((d) => {
                  const summary = summarySpecs(d).slice(0, 2).map(shortSpec).join(' · ')
                  return (
                    <button
                      type="button"
                      key={d.id}
                      className="gallery-item"
                      {...events(d)}
                      ref={initial?.focused === d.id ? focus : undefined}
                      onClick={() => {
                        remember(d.id)
                        select(d)
                      }}
                    >
                      <span className="miniature">
                        <Sprite device={d} interactive />
                      </span>
                      <strong>{d.name}</strong>
                      {summary && <span className="at-glance">{summary}</span>}
                      {!examplesOnly && (
                        <span>{d.example ? 'Example' : mine ? deviceTypes[d.kind] : d.author}</span>
                      )}
                    </button>
                  )
                })}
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
      {preview}
      {(list.length > 0 || !mine) && (
        <div className="panel-foot">
          {examplesOnly ? (
            <CopyLink to="examples" />
          ) : owner && collection.length ? (
            <CopyLink to={`person/${owner}`} />
          ) : (
            <span className="dim">
              {collection.length === 0
                ? ''
                : collection.length + (collection.length === 1 ? ' device' : ' devices')}
            </span>
          )}
          <AddButton
            onClick={() => {
              remember()
              add()
            }}
          />
        </div>
      )}
    </Panel>
  )
}
