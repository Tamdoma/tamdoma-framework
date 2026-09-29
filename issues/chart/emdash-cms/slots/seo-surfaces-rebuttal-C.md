No disagreements with the merge's facts or its reading of my round.

Conceded, 2a: EmDash's redirect middleware skips any path ending in a 1-10 character extension (`ASSET_EXTENSION = /\.\w{1,10}$/`, astro/middleware/redirect.ts:29,50), so `.html` and `.php` sources need the small table in `worker.ts`.

Conceded, 4a: `toolbar: false` exists (reference/configuration.mdx:668). My `"client"` pick was for cache correctness, not for on-page editing, and off covers it with no CSP change.

One addition: the default is `"server"` (configuration.mdx:662), which injects the toolbar into HTML rendered for an editor and then fragments or leaks through the shared cache (configuration.mdx:676). So `toolbar: false` must be set explicitly in the kit's EmDash config, and the first-boot cache check should fetch one page as a logged-in editor and confirm the anonymous cached copy is unchanged.
