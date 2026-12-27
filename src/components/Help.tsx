import { AddButton, Panel } from './Panel'
import { Icon } from './Icon'
import { Sprite } from './DeviceArt'

export function Help({ close, add, compare }: { close: () => void; add: () => void; compare: () => void }) {
  return (
    <Panel label="How it works" onClose={close} variant="help small-panel">
      <div className="panel-body">
        <section>
          <div>
            <img src="/gift.png" alt="" />
          </div>
          <div>
            <h3>Hang your gift</h3>
            <p>
              Type the exact model or browse the 3D collection. Add a color, specs, a note or optional X and
              GitHub tags.
            </p>
          </div>
        </section>
        <section>
          <div>
            <Sprite device={{ kind: 'camera', finish: 'silver' }} />
          </div>
          <div>
            <h3>Explore the tree</h3>
            <p>
              New gifts appear live. Zoom in and drag to explore. Hover or hold for specs, then open a gift to
              rotate it or visit its owner’s collection.
            </p>
            <button type="button" className="compare-link" onClick={compare}>
              Compare example gifts <Icon name="next" size={13} />
            </button>
          </div>
        </section>
        <section>
          <div>
            <Icon name="user" size={30} />
          </div>
          <div>
            <h3>Find your tech</h3>
            <p>
              Details and profile links are public. Tags are self-reported. A cookie keeps your edit and
              remove controls in this browser. Clearing it means losing that access. The site uses the same
              cookie to count visits and contributions privately. Do Not Track and Global Privacy Control turn
              off visit counting.
            </p>
          </div>
        </section>
      </div>
      <div className="panel-foot">
        <a
          className="source-link"
          href="https://github.com/Robertg761/christmas-tech-tree"
          target="_blank"
          rel="noreferrer"
        >
          View on GitHub ↗
        </a>
        <AddButton onClick={add} />
      </div>
    </Panel>
  )
}
