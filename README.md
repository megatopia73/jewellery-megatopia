# MEGATOPIA® — Held by nothing

Next.js storefront with one persistent Three.js renderer, custom WebGL 2 shaders and eight procedural jewellery designs. The gallery, material lab, atelier and final constellation share geometry. Images in the catalogue are renders of those designs. The campaign, vaulted chamber and silk texture use original generated imagery.

## Running locally

Use Node 22 or 24 and npm. Run `npm ci`, then `npm run dev`. For production, run `npm run build` followed by `npm start`. The default port is 3000.

With the server running, use `npm test` for the Chromium commerce tests. Set `LIVE=1` for WebGL, `MOBILE=1` for the phone layout and `BASE_URL` for another server origin. Set `CHROMIUM_PATH` to a Chromium executable if it isn't at /usr/bin/chromium.

Run `npm run test:experience` for the WebGL interaction checks in Chromium.

## Explore

- Scroll, select a chapter using the 01 / 06 control, or open Collections to go directly to the shop.
- Drag the ring, pluck the thread, or hold for an eclipse. Swipe sideways in the gallery. Hover over a catalogue image with a mouse to turn it in 3D.
- Choose a gemstone in the light chapter and hold to draw its facets together. Enter the material lab to try the selected stone on the ring.
- Hold to reassemble the exploded ring in the atelier. On the campaign photograph drag the + to lift a piece from the image and release to inspect it. Drag the final constellation to spin the pieces and select one to shop.
- Hold controls also respond to Space and Enter. The campaign hotspot can be activated directly from the keyboard.
- Select a piece to enter its studio. Drag, zoom, change lighting and materials, preview an engraving or save a configuration. Switch on the 2.6× loupe to examine the setting. The Fracture Ring and Crimson Paradox also show the inscription on the inner band. Other pieces show a text preview. Product links use the URL fragment, e.g. `/#piece/the-fracture-ring`.
- Sound is opt-in. Synthesized sound effects use the browser's AudioContext.
- Browsers without WebGL 2 use still renders and retain the shopping controls. Software WebGL uses a lighter internal facet model.

## Source

- `app/catalog.ts` defines products, configurable finishes, illustrative USD prices, sizes and component descriptions.
- `app/page.tsx` handles the chapters, catalogue, material lab, panels and browser persistence.
- `app/world/scene.ts` controls camera-relative choreography, interactions, adaptive resolution and resource lifetime.
- `app/world/orbits.ts` instances airborne stones, droplets and connecting chains. `gestures.ts` manages hold and release states.
- `app/world/catalogue.ts` renders one hovered model at a time. `loupe.ts` uses an off-axis camera and a small render target to resolve details under the lens.
- `app/world/jewels.ts`, `materials.ts` and `effects.ts` contain the swept geometry, diamond ray traversal, studio shading and atmospheric passes.

## Before a commercial launch

This is a front-end demonstration. Product claims, prices, sizing, shipping policies and contact details are fictional. Replace them with verified information. Cart, wishlist and newsletter interest use local storage. The newsletter does not transmit or retain the email address. The checkout does not save or submit customer details or process payments. Connect a commerce backend with inventory and server-side price verification, a payment provider, a mailing list and real contact channels before accepting orders.
