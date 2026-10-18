# Brief: file-url-paths

## What
Every maintained `new URL(..., import.meta.url).pathname` site, 34 on main (11 production, 23 test or helper), becomes `fileURLToPath(new URL(..., import.meta.url))`, replacing the whole `decodeURIComponent(...)` expression where present. One GritQL Biome plugin, registered in `biome.json`, refuses `new URL(import.meta.url).pathname` and `new URL($rel, import.meta.url).pathname` as an error in the existing `lint` entry (A,B).

## Why
`.pathname` keeps `%20`, `%23` and `%25`, so a checkout path with a space, `#` or `%` breaks the factory-update tests, the EmDash gate tests and the production upgrade (`.claude/skills/dev-build-emdash/scripts/run-upgrade.ts:770`, `:843`, `:1092`, `:1123`) (#190). Nothing refuses the pattern, so it keeps coming back.

## Done-criteria
1. From a checkout copy whose path holds a space, `#`, `%` and `+`, the factory-update and EmDash consumers resolve their executable, fixture and repository paths to existing files, and the upgrade's package read, spec copy and helper launches do too (B F1).
2. Reverting one site to raw `.pathname` makes the same run fail on that site.
3. Lint fails on a raw or decoded file-URL pathname construction with the plugin's message, and passes `fileURLToPath(new URL(...))` and an HTTP URL's `.pathname`.
4. No file-URL pathname construction remains in Biome's scope on the leaf's head.
