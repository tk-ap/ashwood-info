# Neither Side · public gallery v83

Source and restore handoff for TK Ashwood’s [Neither Side](https://ashwood-neither-side.hire-tkashwood.chatgpt.site/), published December 13, 2026, Pacific time. Original Sites source commit: `832714be23ecdfe0b58317cd5efdeb24d2b9566d`. This is a standalone snapshot, not a patch against v82. It was archived on a separate branch without changing the live gallery or ASHWOOD Info’s main branch.

## What runs it

- `source/public/index.html` and its CSS and JS run the gallery, camera, free roam, artwork zoom, doors, sketchbook tables, and listening nook. `viewing-room.html` runs the silent process loop; `digital-exhibition-design.html` is the offer page.
- `source/worker/` routes pages and artwork media and receives aggregate interaction counts. `source/drizzle/` defines the table, not its data. The original Sites project ID was removed from the local hosting config. For a new host, create a new D1 database with the `GALLERY_METRICS` binding and apply the SQL there; do not reuse production credentials or counters.
- The build uses Vinext/Vite and a Cloudflare Worker. The listening nook uses SoundCloud on demand. The browser-only files can be served for a quick visual preview, but plain static hosting won’t reproduce the Worker’s range handling or metrics.

## Restore locally

From this folder, with Python 3 and Node 24:

```sh
python3 restore-media.py
cd source
npm ci
npm run build
node --test tests/*.test.mjs
```

The restore script reads only the public gallery and checks each asset against the v83 SHA-256 manifest. The v82 baseline was verified against the live site; the eight approved v83 assets were also verified live at release. This manifest records all 87 media files in v83. If the public URL or files change, recover the exact version through the owner’s original Sites project rather than accepting a newer file. Artwork, portrait, footage, raw uploads, private studies, credentials, and production data are not checked into this public repository. Archiving the code does not grant rights to reuse the artwork or media.

The v83 source built successfully. Its 28 automated checks cover routing and gallery interactions, including the two-way thresholds, free roam, zoom, the 25-excerpt silent viewing loop, the portrait credit, media range handling, and aggregate-only counters. They are not a substitute for a real iPhone or headset test.
