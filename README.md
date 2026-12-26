# Unboxed · Christmas Tech Tree

A shared pixel-art Christmas tree for the tech people unwrapped. Pick a device on the tree to turn it around in 3D, read its specs, and explore its owner's other gifts.

[Open the live tree](https://christmas-tech-tree.vercel.app)

[![A snowy village and a Christmas tree decorated with voxel tech gifts](public/postcard.png)](https://christmas-tech-tree.vercel.app)

## Using the tree

- **Add my tech** takes an exact device name. Try “iPhone Duo” or “MacBook Air M5”. Browse the model library to make a manual choice, then give the gift any nickname. Choose from 12 colors and optionally add your display name, a note, and up to 32 specs.
- **Profile tags** lets you attach X and GitHub usernames or profile links to just that gift. They're public and self-reported. The site saves handles and builds links to the two profile sites. Tags have no effect on who can manage a post.
- **Hover, focus, or press and hold** a device for the owner, model, finish, and up to five key specs. RAM and differences between similar devices take priority. Open the gift to see every spec and follow its profile links.
- **All tech** searches by name, contributor, handle, device type, and spec. Try “MacBook Air 32GB”. The tree displays eight gifts per branch. Example gifts fill unoccupied spots on the first branch.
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

The browser tests launch their own local preview on port 4188 with an isolated data file. To redraw the valley, decorations, and tree from the pixel brushes in `scripts/`, run `npm run art`.

## Deploy on Vercel

1. Import the repository as a Vite project and select Node.js 24.
2. Connect a **private** Vercel Blob store in `iad1` to the project. The Blob SDK uses the connected store ID and the Vercel runtime's OIDC identity. No storage credentials belong in the client bundle.
3. Deploy the project. The Vercel Function in `api/tree.ts` keeps preview and production trees separate. Verify that `GET /api/tree` returns JSON before posting.

## How it works

- React renders the scene. A small orthographic voxel renderer projects visible faces into a depth buffer, so dragging the same model reveals the sides and back without a WebGL dependency.
- An HTTP-only cookie is the editing credential. It lasts one year. Only a derived public identifier appears in the collection. Clearing the cookie or changing browsers loses access to edit those posts. Display names are public nicknames and are not verified identities.
- The API validates and limits writes. A short-lived rate-limit bucket stores a keyed digest of the request address. The raw address and editing credential are never part of an entry. Posts, display names, profile tags, notes, and specs are public.
- Each change uses an ETag precondition and retries concurrent changes. The UI checks for newer gifts while open and when returning to the tab. This small-project design reads one JSON snapshot and caps its public device list at 3.5 MB. A larger community would benefit from paged database reads and a moderation queue.

Fonts are locally bundled through Fontsource (Jersey 10 and Space Grotesk). Interface icons use custom pixel paths and Lucide.
