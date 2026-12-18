# Neither Side migration

The exhibit is served from `/neither-side/`, with its viewing room, machine inquiry page and digital exhibition design page under the same directory. `/neither-side` redirects to the directory URL so relative assets resolve correctly.

Source: public Sites project `appgprj_6b14618f5bf08191b15a2aa153471f5f`, version 83, commit `832714be23ecdfe0b58317cd5efdeb24d2b9566d`, retrieved 2026-12-18. ASHWOOD base: `252214927482c006fd61830e67d37aa73d2aaf99`.

All 114 original public files were copied. Artwork, films, styles and interaction code are preserved; only root-relative navigation and the tap-counter endpoint were adapted. No framework build is needed for the exhibit. Vercel serves static media, including video range requests.

The existing SoundCloud soundtrack and Instagram inquiry links retain their external dependencies. Tap counts continue in the original Sites D1 database through `/api/neither-side-interaction`. The relay accepts only three allowlisted counter fields and forwards no browser identity, cookies, authorization, referrer or message content. GPC/DNT opt-outs remain supported. The original Sites endpoint must remain available for counting; gallery interactions do not depend on it. Database records were not migrated.

The owner reviewed the migration preview and authorized production publication on 2026-12-18. The Work page's existing Physical Works card and Digital Exhibition Design link point to the migrated exhibit. The normal here.now sandbox topology is unchanged.

The tap relay is dispatched through the existing public submission function using a dedicated rewrite, preserving ASHWOOD's 12-function Vercel allowance. Ordinary Dispatch subscriptions continue through their existing handler.

Run the migration checks with `node --test tests/neither-side.test.mjs`. Validate gallery entry, guided/free movement, close-ups, inquiries, In Progress, viewing-room return, soundtrack and video playback at desktop and mobile widths before release.
