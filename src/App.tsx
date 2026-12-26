import { useEffect, useState } from 'react'
import { Icon } from './components/Icon'
import { Tree } from './components/Tree'
import { pageSize, branches } from './lib/branches'
import { Winter } from './components/Winter'
import { AddButton, Panel } from './components/Panel'
import { Gallery } from './components/Gallery'
import { Help } from './components/Help'
import { ShareForm } from './components/ShareForm'
import { Inspector } from './components/Inspector'
import { useCommunity } from './lib/community'
import { useNavigation, type Route } from './lib/navigation'
import { matches } from './lib/filters'
import { exampleGallery } from './lib/examples'
import type { Device } from './lib/devices'
import './panels.css'

function loadSnow() {
  try {
    return localStorage.getItem('unboxed-snow') !== 'off'
  } catch {
    return true
  }
}
export function App() {
  const [snow, setSnow] = useState(loadSnow)
  const [page, setPage] = useState(0)
  const [highlight, setHighlight] = useState('')
  const [notice, setNotice] = useState('')
  const { route, back, navigate, close, gallery, filters } = useNavigation()
  const { me, devices, loading, error, save, refresh, remove } = useCommunity()
  const [view, id] = route.split('/')
  const selected = devices.find((d) => d.id === id) || exampleGallery.find((d) => d.id === id)
  const examplesOnly = view === 'examples'
  const mine = view === 'mine' || (view === 'person' && id === me)
  const owner = mine ? me || undefined : view === 'person' ? id : undefined
  const safePage = Math.min(page, Math.max(0, Math.ceil(devices.length / pageSize) - 1))
  const goBack = back ? () => history.back() : undefined
  const open = (next: Route, replace = false) => {
    setNotice('')
    navigate(next, replace)
  }
  const locate = (d: Device) => {
    const index = devices.findIndex((item) => item.id === d.id)
    if (index !== -1) {
      setPage(Math.floor(index / pageSize))
      setHighlight(d.id)
    }
    close()
  }
  const add = () => open('new')
  const inspect = (item: Device) => open(`tech/${item.id}`)
  const own = selected?.owner === me

  useEffect(() => {
    if (route) {
      setHighlight('')
      return
    }
    if (!highlight) return
    const timer = setTimeout(() => setHighlight(''), 3900)
    return () => clearTimeout(timer)
  }, [route, highlight])
  useEffect(() => {
    if (!route) setNotice('')
    document.title =
      route.startsWith('tech/') && selected ? selected.name + ' · Unboxed' : 'Unboxed — Christmas Tech Tree'
  }, [route, selected])
  useEffect(() => {
    try {
      localStorage.setItem('unboxed-snow', snow ? 'on' : 'off')
    } catch {
      /* Optional preference. */
    }
  }, [snow])
  let modal
  if (view === 'new' || (view === 'edit' && own)) {
    modal = (
      <ShareForm
        key={route}
        previous={selected}
        defaultName={devices.find((d) => d.owner === me)?.author}
        close={goBack || close}
        ready={!!me}
        retry={refresh}
        loading={loading}
        save={async (details, key, previous) => {
          const item = await save(details, key, previous)
          if (!previous) setPage(0)
          setNotice(previous ? 'Changes saved!' : 'Added to the tree!')
          if (previous && back === `tech/${item.id}`) history.back()
          else navigate(`tech/${item.id}`, true)
        }}
      />
    )
  } else if (view === 'tech' && selected) {
    const collection = back === 'mine' ? me : back?.startsWith('person/') ? back.split('/')[1] : null
    const treeItems = devices.length < pageSize ? branches(devices, 0) : devices
    let devicesToShow = treeItems
    if (collection) devicesToShow = devices.filter((d) => d.owner === collection)
    else if (back === 'all' && devices.length) devicesToShow = devices
    if (
      selected.example &&
      (back === undefined || back === 'examples' || !devicesToShow.some((d) => d.id === selected.id))
    )
      devicesToShow = exampleGallery
    devicesToShow = matches(devicesToShow, filters)
    const i = devicesToShow.findIndex((d) => d.id === selected.id)
    const n = devicesToShow.length
    modal = (
      <Inspector
        key={selected.id}
        device={selected}
        mine={own}
        close={notice ? () => locate(selected) : close}
        back={goBack}
        locate={() => locate(selected)}
        recent={notice}
        author={() => open(own ? 'mine' : `person/${selected.owner}`)}
        next={
          n > 1 && i >= 0 ? (delta) => open(`tech/${devicesToShow[(i + delta + n) % n].id}`, true) : undefined
        }
        edit={() => open(`edit/${selected.id}`)}
        add={add}
        remove={async () => {
          await remove(selected)
          if (back === 'mine') history.back()
          else open('mine', true)
        }}
      />
    )
  } else if (examplesOnly || view === 'all' || view === 'mine' || view === 'person') {
    modal = (
      <Gallery
        key={route}
        mine={mine}
        initial={gallery}
        examplesOnly={examplesOnly}
        devices={examplesOnly ? exampleGallery : devices}
        owner={owner}
        close={close}
        error={examplesOnly ? '' : error}
        refresh={refresh}
        loading={!examplesOnly && loading}
        back={goBack}
        select={inspect}
        add={add}
      />
    )
  } else if (view === 'help') modal = <Help close={close} add={add} compare={() => open('examples')} />
  else if (route)
    modal = (
      <Panel label="On the tree" variant="small-panel" onClose={close}>
        <div className="panel-body empty-state">
          {loading ? (
            'Loading…'
          ) : error ? (
            <>
              <p>{error}</p>
              <button type="button" className="secondary" onClick={refresh}>
                Retry
              </button>
            </>
          ) : (
            <>
              <p>This device is unavailable.</p>
              <button type="button" className="secondary" onClick={close}>
                Back to tree
              </button>
            </>
          )}
        </div>
      </Panel>
    )

  return (
    <main className="scene">
      <Winter snow={snow} />
      <header className="topbar">
        <a className="logo" href="./" aria-label="Unboxed home">
          <img src="/gift.png" alt="" width="48" height="48" />
          Unboxed
        </a>
        <nav aria-label="Tree navigation">
          <button
            className="nav-button"
            onClick={() => {
              open('all')
              void refresh()
            }}
          >
            <Icon name="grid" />
            All tech
          </button>
          <button
            className="nav-button"
            onClick={() => {
              open('mine')
              void refresh()
            }}
          >
            <Icon name="user" />
            My tech
          </button>
          <div className="rule" />
          <button
            className="tool"
            aria-label={snow ? 'Turn off snow' : 'Turn on snow'}
            title={snow ? 'Turn off snow' : 'Turn on snow'}
            aria-pressed={snow}
            onClick={() => setSnow((v) => !v)}
          >
            <Icon name="snow" />
          </button>
          <button
            className="tool"
            aria-label="How it works"
            title="How it works"
            onClick={() => open('help')}
          >
            <Icon name="help" />
          </button>
        </nav>
      </header>
      <div className="intro">
        <h1>
          Christmas
          <br />
          <span>Tech Tree</span>
          <Icon name="sparkle" className="flare big" />
          <Icon name="sparkle" className="flare small" />
          <Icon name="sparkle" className="flare left" />
        </h1>
        <p>Share the tech you got for Christmas and explore what everyone else unwrapped.</p>
        <AddButton onClick={add} />
      </div>
      <Tree highlight={highlight} devices={devices} page={safePage} onPage={setPage} onSelect={inspect} />
      {error && !route && (
        <div className="offline" role="alert">
          Can’t load shared tech. <button onClick={refresh}>Retry</button>
        </div>
      )}
      {modal}
    </main>
  )
}
