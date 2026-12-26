# Unboxed · Christmas Tech Tree

A shared pixel-art Christmas tree for the tech people unwrapped. Pick a device on the tree to turn it around in 3D, read its specs, and explore its owner's other gifts.

[Open the live tree](https://christmas-tech-tree.vercel.app)

[![A snowy village and a Christmas tree decorated with voxel tech gifts](public/postcard.png)](https://christmas-tech-tree.vercel.app)

## Using the tree

- **Add my tech** takes a device name. The name suggests a model and color. You can choose any of 26 shapes and 12 colors. A display name, a note, and up to 32 specifications are optional.
- **All tech** searches by name, contributor, device type, and spec. The tree displays eight gifts per branch. Example gifts fill unoccupied spots on the first branch.
- **My tech** collects the gifts posted from this browser. Use a device's link or the collection link to share it. Public links only give visitors viewing access.
- **3D controls** include drag, pinch, wheel, arrow keys, plus and minus, Home to reset, and automatic rotation. Snow can be switched off. Decorative animation respects reduced motion.

The models are original voxel interpretations. Each represents the selected type and color. Individual product details come from the specs you enter. Unrecognized devices can use the wrapped gift model.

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
- The API validates and limits writes. A short-lived rate-limit bucket stores a keyed digest of the request address. The raw address and editing credential are never part of an entry. Posts, display names, notes, and specs are public.
- Each change uses an ETag precondition and retries concurrent changes. The UI checks for newer gifts while open and when returning to the tab. This small-project design reads one JSON snapshot and caps its public device list at 3.5 MB. A larger community would benefit from paged database reads and a moderation queue.

Fonts are locally bundled through Fontsource (Jersey 10 and Space Grotesk). Interface icons use custom pixel paths and Lucide.
