# Review A: image-notes-astro-comment

Phase check.review, initial review. Base `0ad50a0d057b61d2c7ca1663b407873dfd9bf058`,
reviewed head `73e81dfcc9`. Diff: 3 files, +51/−3.

## What I checked

- **Diff vs plan**: matches plan D1–D6 exactly — the two delimiter lines in
  `kit/pattern-optimized-image-template.astro`, the fixture `buildOrigin` wiring in
  `astro.config.mjs`, and four new checks in `run.js` after the build, before the
  `failures` gate (proxy-control contract intact: build failure still exits 1
  before them, a `[FAIL]` never skips them).
- **Criterion 1**: `html.includes('USAGE NOTES')` on the same decoded `html` the
  existing assertions read; `USAGE NOTES` carries no decodable entity so decoded ==
  raw for this string. Red-first recorded (`remote-image-red`: 9 occurrences);
  green on head (`remote-image-green`: `[PASS] dist: no USAGE NOTES`).
- **Criterion 2**: real checkout CLI via `spawnSync('node', [checkoutScript,
  siteDir, '--dist-root', distDir])` — the same invocation the Done when names;
  exit 0 plus no `html-comment-leak` in stdout+stderr. Fixture-copy CLI would
  `MODULE_NOT_FOUND` on `_shared/markdown-leak-walker`, so checkout resolution is
  the correct one and is what `mpa-navigation/run.js` does via `scriptsDir`.
  `buildOrigin` integration supplies both records `assertDistRoot` needs; red run
  exercised the end-to-end path (exit 1, nine findings).
- **Criterion 3**: branch diff on the template is exactly `-<!--`/`+{/*`,
  `-->`/`+*/}`, no other hunks. The in-test source guard fails on `-->` after the
  notes (deliberate-break recorded in `remote-image-break`) and on deletion.
- **Criterion 4**: every pre-existing image-attribute assertion passed unchanged in
  `remote-image-green` (Shopify ×4, Unsplash, Local, CoverLocal, Media, MediaPhone,
  `<picture>` source).
- **Docs**: no `AREA.md` in the diff; `kit/README.md`, `component-build.md`,
  `libraries/prohibitions.md` and other kit templates never quote the comment
  delimiters (grepped `USAGE NOTES` and `comment` — zero hits). No documented
  behavior changed beyond what the criteria name.
- **Tests vs criteria**: new checks sit at the real boundary (built dist + real
  CLI). No existing expectation was changed. The `Test-Change:` trailers on
  `f59ef2ebf` cite the plan decisions and criteria.
- **Checks**: `akrogon verify` green on `73e81dfcc9` (`verify leaf 73e81dfcc9...: green`).
- **Count audit**: `readiness.yaml grants: []`; timings show only `setup` +
  `cheap` check entries for this leaf; `check-remote-image-*.log` files match the
  report's table.
- **Exclusions**: no edit to `component-build.md`, `prohibitions.md`,
  `kit/README.md`, other kit templates, `markdown-leak-walker`, or any consumer.
  No `.env` access, no paid/live launches.

## Findings

None. Cosmetic-only observations, not findings: the `exit 0` check truncates
stderr detail at 300 chars (detail only, status is still asserted), and the leak
spawn uses `node` rather than `process.execPath` (the CLI ran green in proof).

## Verdict

ready
