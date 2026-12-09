# Neither Side: release 66 changes

Public release source commit `8b1f89773ca53aa9c05f0695f7a6119ab5d5b0fe`. Apply `artwork-captions-and-passage.patch` to the release 64 source (v63 full source plus the v64 portrait patch) from the source directory using `git apply`. This includes the v65 title size change.

The patch reduces artwork caption sizes, removes the separate sketchbook video from the gallery wall, and connects the same-tab viewing room via a curtained walk-through passage. Public media and the six-shot film are unchanged, no media are copied here, and the existing world layout remains pinned by tests.

The patch applies cleanly to v64. All 16 regression tests passed before publication.
