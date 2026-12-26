import { AddButton, Panel } from './Panel'
import { Icon } from './Icon'
import { Sprite } from './DeviceArt'

export function Help({ close, add }: { close: () => void; add: () => void }) {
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
              Enter a device name, choose a 3D model and pick a color. Add a nickname, specs or a note if you
              like.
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
              Select a device to spin it, zoom in or see its specs. Open a name to see that person’s
              collection. Example gifts fill unused spots.
            </p>
          </div>
        </section>
        <section>
          <div>
            <Icon name="user" size={30} />
          </div>
          <div>
            <h3>Find your tech</h3>
            <p>
              Everything you share is public. A cookie keeps your edit and remove controls in this browser.
              Clearing it means losing that access.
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
