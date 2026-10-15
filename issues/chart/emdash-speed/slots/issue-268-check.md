# #268 leftover check

Operator answer 2a, 2026-10-15: run the tests once, measure leftovers, close as delivered if clean.

Run 2026-10-15T15:21:42Z to 15:23:03Z on main 28d1f011c:
- `bun run hooks:selftest`: 3644 tests across 263 files ran (3627 pass, 17 fail, 3 errors). The failures are unrelated to scratch: `ffmpeg-static` is declared in package.json:220 but missing from root node_modules, and the mpa fixture fails `SITEMAP_FINALIZER_STALE`.
- `node .claude/skills/dev-build-astro/test/mpa-navigation/run.js`: every gate ran in an OS temp root, and astro-architecture failed on `SITEMAP_FINALIZER_STALE`.
- `bun run test:e2e:emdash-kit`: 15 passed.

Checkout before and after: `git status --ignored` showed no new and no removed entries, `.temp` stayed at 0 bytes, no fixture node_modules appeared, and size excluding root node_modules, .git and issues went from 172,067,623 to 171,833,698 bytes. OS temp kept two empty evidence folders (8 KB total) from the e2e scripts.

Limit: the record-mockup-video scratch-cleanup test did not reach its cleanup assertion because `ffmpeg-static` is missing.

Closed Tamdoma/tamdoma-framework#268 as delivered by worktree-isolation check-scratch (7100f918c) and copyfile-install (2ac1af1cb).
