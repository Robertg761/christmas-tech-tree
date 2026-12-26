# Unboxed · Christmas Tech Tree

A shared pixel-art Christmas tree for the tech people unwrapped. Pick a device on the tree to turn it around in 3D, read its specs, and explore its owner's other gifts.

[Open the live tree](https://christmas-tech-tree.vercel.app)

[![A snowy village and a Christmas tree decorated with voxel tech gifts](public/postcard.png)](https://christmas-tech-tree.vercel.app)

## Using the tree

- **Add my tech** takes an exact device name. Try “iPhone Duo” or “MacBook Air M5”. Browse the model library to make a manual choice, then give the gift any nickname. Choose from 12 colors and optionally add your display name, a note, and up to 32 specs.
- **Profile tags** lets you attach X and GitHub usernames or profile links to just that gift. They're public and self-reported. The site saves handles and builds links to the two profile sites. Tags have no effect on who can manage a post.
- **Hover, focus, or press and hold** a device for the owner, model, finish, and up to five key specs. RAM and differences between similar devices take priority. Open the gift to see every spec and follow its profile links.
- **Explore tree** opens one continuous map of the community's gifts. Drag or use the arrow keys to move, use the wheel, pinch or +/− to zoom, and press Home to fit the whole tree. Select a light to zoom to that branch. The small tree in the corner shows your position and takes you to any part of the canopy. Escape returns to the village.
- **All tech** searches by name, contributor, handle, device type and spec. Try “MacBook Air 32GB”. Open a result and choose **Show on tree** to jump to that gift.
- **Live** shows how many gifts are on the tree. A new post takes you back to your highlighted device. Other visitors can choose **New gift** or **Latest** without losing their place when someone shares.
- **My tech** collects gifts posted from this browser. Share a device link or the collection link to give others viewing access.
- **3D controls** include drag, pinch, wheel, arrow keys, plus and minus, Home to reset, and automatic rotation. Try folding the [iPhone Duo](https://christmas-tech-tree.vercel.app/#tech/example-phone) or inspecting the [MacBook Air](https://christmas-tech-tree.vercel.app/#tech/example-laptop). Decorative animation respects reduced motion.

[Compare example gifts](https://christmas-tech-tree.vercel.app/#examples) to see the same MacBook Air with 16 GB and 32 GB of RAM, the MacBook Pro, the folding iPhone Duo, and three Switch models. This gallery is always available under **How it works**. It is separate from community posts.

## Model library

The catalog includes 109 named product designs and 31 generic shapes. It covers a selection of popular gift categories. Related generations can share a body. Each original voxel model is a stylized interpretation. Some physical options, including laptop sizes, keyboard layouts, and console disc drives, change the artwork. Internal configuration comes from what the contributor types. The app never fills in guessed RAM or storage.

To add a product, register a stable ID in `src/lib/products.ts`, add a drawing in `src/models/`, and wire it into `src/models/index.ts`. The tests check matching, rendering, folding, profile links, and the public editing boundary. Automatic matches also apply to previous submissions. A manual choice stays pinned across renames.

The examples use reference details from Apple’s [iPhone Duo](https://www.apple.com/iphone-duo/specs/), [MacBook Air](https://www.apple.com/macbook-air/specs/), [MacBook Pro](https://www.apple.com/macbook-pro/specs/), [Apple Watch Ultra 3](https://support.apple.com/en-us/125095), and [AirPods Max](https://www.apple.com/airpods-max/specs/) pages, along with [Nintendo Switch](https://www.nintendo.com/us/gaming-systems/switch/tech-specs/), [Switch 2](https://www.nintendo.com/us/gaming-systems/switch-2/tech-specs/), [PlayStation](https://www.playstation.com/en-us/accessories/dualsense-wireless-controller/), [Fujifilm](https://www.fujifilm-x.com/en-us/products/cameras/x100vi/specifications/), and [Keychron](https://www.keychron.com/products/keychron-k2-wireless-mechanical-keyboard). The site renders the artwork locally and never contacts those sites to identify a gift.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

The Vite development and preview servers install the same API handler as production with a separate file store in `.local-data/`. Local development needs no cloud credentials.

```sh
npm run check
npm test
npm run build
npx playwright install chromium webkit
npm run test:e2e
```

The browser tests launch a local preview on port 4188 with an isolated data file. To regenerate the valley, decorations, close-up branches, and device sprite sheet, run `npm run art`.

For Postgres development, use a disposable local server. Point `DATABASE_URL` at it for `npm run db:init`, then supply the same loopback URL as `TREE_TEST_DB` to `npm run dev`. The optional `npm run test:postgres` suite uses `TEST_DATABASE_URL` and creates and drops its own uniquely named database with a local role that can create databases. `TREE_TEST_VISITORS` sets the simulated visitor count for that suite. Keep credentials out of version control.

## Deploy on Vercel

1. Import the repository as a Vite project and select Node.js 24.
2. Add Neon Postgres through the Vercel Marketplace. The live site uses the free plan in the same region as its functions, `iad1`. Production needs a pooled `DATABASE_URL` for reads and writes and a direct `DATABASE_URL_UNPOOLED` for the PostgreSQL session that listens for updates. Keep both server-side and scoped to production.
3. Initialize the tables once using `vercel env run --environment production -- npm run db:init` from a linked checkout. It is safe to run again. The SQL lives in `scripts/schema.sql`.
4. For isolated Vercel preview deployments, connect a private Vercel Blob store to the preview environment. Previews use a separate snapshot. Production requires Postgres.
5. Deploy. Check that the status reads **Live**. Open a second browser, share a gift, edit it, and remove it. Both windows should update without reloading. Track database compute, storage and transfer along with function and bandwidth usage in the provider dashboards.

## How it works

- React renders the scene. A small orthographic voxel renderer projects visible faces into a depth buffer, so dragging the same model reveals the sides and back without a WebGL dependency.
- An HTTP-only cookie is the editing credential. It lasts one year. Only a derived public identifier appears in the collection. Clearing the cookie or changing browsers loses access to edit those posts. Display names are public nicknames and are not verified identities.
- The API validates and limits writes. A short-lived rate-limit bucket stores a keyed digest of the request address. The raw address and editing credential are never part of an entry. Posts, display names, profile tags, notes, and specs are public.
- Postgres stores one row per gift. Writes lock a single counter for commit ordering. Each successful change notifies the live service in the same transaction. Removal erases the public details and keeps the ID and revision so returning visitors can drop stale copies.
- `/api/live` streams server-sent events. Each running function instance shares a Postgres listener and an in-memory snapshot among active viewers. The first connection receives the current tree in batches. Reconnecting tabs request only changed IDs. The browser closes the stream while hidden and uses the paginated `/api/tree?after=…` endpoint if streaming is unavailable.
- The overview displays recent ornaments and a light for each distant device. Close-ups draw only the visible branches and use a compact sprite sheet or individual interactive models depending on the scale. A spatial grid assigns positions without rearranging the tree on every new post. The browser retains the public records for local search, so initial transfer and memory grow with the collection.

Fonts are locally bundled through Fontsource (Jersey 10 and Space Grotesk). Interface icons use custom pixel paths and Lucide.
