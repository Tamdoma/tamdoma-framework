# Targeted rerun evidence

Scratch copy of committed static fixture, excluding environment files and generated dependency/runtime directories.

Executed write-profile, build-seed and fill-local in order twice against the same project. All six commands returned 0. Between the runs, changed `src/data/pages/home.json` sections.hero.heading from `Home hero heading` to `Pre-import edited hero heading`.

First write-profile recorded `src/pages/about.astro` and 16 dist paths as removed. Second write-profile overwrote `.emdash/removed-paths.json` with `[]`.

After the second fill, started the same local database with localId `emdash-src` and fetched `/`. HTTP 200. The page contained `Home hero heading`, did not contain `Pre-import edited hero heading`, and the source JSON contained the edited heading. See live-page.log.

Only the first three conversion steps are needed to expose these defects. Gates/export cannot replace the stale database content or restore the overwritten removal record.
