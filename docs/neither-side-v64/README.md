# Neither Side v64: artist portrait

This supplements the [complete v63 source snapshot](../neither-side-v63/). It records the only code changes in release 64 of the public Neither Side exhibition. Sites source commit: `8825138a4aeac74982162adb6a7028d9ac556b5c`.

The wall placard now includes a small photograph of TK Ashwood beside their name, and opening the artist statement also shows a larger photograph. No gallery geometry, artwork positions, room navigation, or exhibition footage changed.

From a **copy** of the v63 archive, run `patch -p1 -d source < ../neither-side-v64/artist-portrait.patch` to apply the HTML, CSS, and JavaScript changes. The v63 asset inventory still applies. The new public portrait asset is recorded separately in `asset.json`; it isn't duplicated into GitHub. Place it at the indicated original path under `source/` after checking its SHA-256.
