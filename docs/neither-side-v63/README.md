# Neither Side: public exhibition source archive

This is the source snapshot for **release 63** of TK Ashwood's [Neither Side](https://ashwood-neither-side.hire-tkashwood.chatgpt.site/), deployed on December 8, 2026 (Los Angeles time). Upstream release commit: `584b37ca6c141a5acfa87f188fa588bad7c4a666`. This archive is not wired into the ashwood-info build or deployment.

## What's here

- [Gallery](source/public/index.html): the 3D layout, entrance, guided and free-roam navigation, labels, artwork interactions, In Progress room, light boxes, listening nook, and sketchbook screen.
- [Viewing room](source/public/viewing-room.html) and [doorway](source/public/viewing-door.js): the public room, silent installation cut, separated montage excerpts, and same-tab return to the left-wall doorway.
- [Worker](source/worker/index.ts), [metrics](source/worker/metrics.mjs), and [database migration](source/drizzle/0000_gallery_clicks.sql): static delivery, video range handling, and aggregate interaction counts. No analytics records are stored in this archive.
- [Build configuration](source/package.json), dependency lockfile, build scripts, and [tests](source/tests). [Source inventory](source-files.json) lists file sizes and SHA-256 hashes.

## Assets and rebuild

The source is browsable here. Photos, vector artwork, and footage are not duplicated into GitHub. [assets.json](assets.json) lists every separate public asset from this release with its original path, URL, file size, and SHA-256. `python3 restore-assets.py` restores those exact assets from the live host while they remain available. On any hash mismatch or missing file, use an original release backup; do not substitute another file silently. No raw or private footage is included or referenced.

Use Node 22.13 or newer. From `source/`, install dependencies with `npm ci`, build with `npm run build`, then run `node --test tests/*.test.mjs` after the build. For a quick static look, serve `source/public/` after restoring assets. The static view does not include the metrics worker.

The live deployment uses ChatGPT Sites with a Cloudflare Worker and a D1 binding named `GALLERY_METRICS`. The [hosting example](source/.openai/hosting.example.json) deliberately omits the live project selector. For a separate deployment, configure your own project and database, and apply the included migration. No credentials, private previews, or deployment tokens are included. The asset inventory excludes no code: the SVG files it lists embed artwork, not app logic.
