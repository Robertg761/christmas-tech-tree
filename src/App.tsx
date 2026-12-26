import { useEffect, useState } from 'react'
import { Icon } from './components/Icon'
import { Tree } from './components/Tree'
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
import './tree.css'

function loadSnow() {
  try {
    return localStorage.getItem('unboxed-snow') !== 'off'
  } catch {
    return true
  }
}
export function App() {
  const [snow, setSnow] = useState(loadSnow)
  const [added, setAdded] = useState('')
  const [highlight, setHighlight] = useState('')
  const [notice, setNotice] = useState('')
  const { route, back, navigate, close, gallery, filters } = useNavigation()
  const { me, devices, loading, error, connection, save, refresh, remove } = useCommunity()
  const [view, id] = route.split('/')
  const selected = devices.find((d) => d.id === id) || exampleGallery.find((d) => d.id === id)
  const examplesOnly = view === 'examples'
  const mine = view === 'mine' || (view === 'person' && id === me)
  const owner = mine ? me || undefined : view === 'person' ? id : undefined
  const goBack = back ? () => history.back() : undefined
  const open = (next: Route, replace = false) => {
    setNotice('')
    navigate(next, replace)
  }
  const locate = (d: Device) => {
    if (!d.example) setHighlight(d.id)
    close()
  }
  const add = () => open('new')
  const inspect = (item: Device) => open(`tech/${item.id}`)
  const own = selected?.owner === me

  useEffect(() => {
    if (route) {
      setHighlight('')
      setAdded('')
      return
    }
    if (!highlight) return
    const timer = setTimeout(
      () => {
        setHighlight('')
        setAdded('')
      },
      added ? 10000 : 5300,
    )
    return () => clearTimeout(timer)
  }, [route, highlight, added])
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
          if (!previous) {
            setAdded(item.id)
            locate(item)
            return
          }
          setNotice('Changes saved!')
          if (back === `tech/${item.id}`) history.back()
          else navigate(`tech/${item.id}`, true)
        }}
      />
    )
  } else if (view === 'tech' && selected) {
    const collection = back === 'mine' ? me : back?.startsWith('person/') ? back.split('/')[1] : null
    const list = selected.example
      ? exampleGallery
      : collection
        ? devices.filter((d) => d.owner === collection)
        : devices
    const devicesToShow = matches(list, filters)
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
        compare={() => open('examples')}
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
      <Tree
        highlight={highlight}
        devices={devices}
        onSelect={inspect}
        added={added}
        connection={connection}
        loading={loading}
        blocked={!!route}
        add={add}
        compare={() => open('examples')}
      />
      {error && !route && (
        <div className="offline" role="alert">
          Can’t load shared tech. <button onClick={refresh}>Retry</button>
        </div>
      )}
      {modal}
    </main>
  )
}
