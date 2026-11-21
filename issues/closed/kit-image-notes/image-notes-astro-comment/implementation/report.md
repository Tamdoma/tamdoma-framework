# Implementation report: image-notes-astro-comment

Slot A, phase implement. Serial-solo (plan `## Waves`: one unit in one wave) — A
implemented the unit itself; no workers, no sub-briefs.

## Base and head

- Base (`AKROGON_BASE`): `0ad50a0d057b61d2c7ca1663b407873dfd9bf058` (`origin/main` at
  refresh; fetch + rebase left the branch already on it, no moves).
- Committed head: `73e81dfcc9` fix(image-notes-astro-comment): kit image template
  notes become an Astro comment.
- Branch diff vs base: 3 files, +51/−3 —
  `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro` (2 lines),
  `test/remote-image/run.js` (+43/−1), `test/remote-image/site/astro.config.mjs` (+7).
- Refresh record: one refresh ran before the unit (fetch `origin`, rebase onto
  `origin/main`); prior base `0ad50a0d05`, new base `0ad50a0d05`, prior head
  `f59ef2ebfb`, new head `f59ef2ebfb` (no movement — base unchanged).

## Changes and reasons

- `kit/pattern-optimized-image-template.astro`: D1 — `<!--` → `{/*` on the notes
  opener and `-->` → `*/}` on the closer; no other byte. Astro drops `{/* */}`
  blocks at build, so copied templates stop shipping the notes (criterion 3's diff
  shape is exactly these two lines, shown below).
- `test/remote-image/run.js`: D3–D6 — four checks after the existing dist
  assertions, before the `failures` gate: no `USAGE NOTES` in `dist/index.html`
  (criterion 1), the source guard that the notes block is re-delimited `{/* */}`
  (criterion 3), and the checkout `verify-markdown-leak.js <siteDir> --dist-root
  <distDir>` exit 0 with no `html-comment-leak` in stdout+stderr (criterion 2).
  The CLI is resolved from the checkout `scripts/` because the fixture copy cannot
  resolve `_shared/markdown-leak-walker` (D3).
- `test/remote-image/site/astro.config.mjs`: D2 — `createRequire` +
  `require('../../../kit/pattern-build-origin.cjs')` in `integrations`, so the
  build writes `dist/.build-origin.json` and `.build-published.json` for
  `assertDistRoot`.

## Commands and results

Kept through `akrogon run-check` (labels cite the `check <label>: <exit> <path>` lines):

| Command | Label / result | Wall time |
|---|---|---|
| `bun run test:remote-image` on base (red-first, planning) | `remote-image-red`: 1, `implementation/check-remote-image-red-1795264138837-4013486.log` — `[FAIL] dist: no USAGE NOTES: 9 occurrence(s)`, `[FAIL] template: notes are an Astro comment`, `[FAIL] markdown-leak-dist: exit 0` (nine `html-comment-leak`), `[FAIL] markdown-leak-dist: no html-comment-leak` | ~2 min |
| `node run.js` with deliberate `-->` inside the block (planning) | `remote-image-break`: 1, `implementation/check-remote-image-break-1795264172481-4029480.log` — only `[FAIL] template: notes are an Astro comment` | ~1 min |
| `bun run test:remote-image` on intended fix (planning, uncommitted) | `remote-image-fix`: 0, `implementation/check-remote-image-fix-1795264182628-4032040.log` — all assertions passed | ~2 min |
| `bun run test:remote-image` on head `73e81dfcc9` | `remote-image-green`: 0, `implementation/check-remote-image-green-1795264242784-4062200.log` — all assertions passed; proxy-control's injected fetch still exits the build 1 with `CONNECT cdn.shopify.com:443` (expected contract) | ~2 min |
| `akrogon verify` on head `73e81dfcc9` | green — `verify leaf 73e81dfcc9e4057ade9b4517d302909f1b80820b: green` (ran `cheap` on a fresh checkout, `check-cheap-1795264273215-4065156.log` + `check-setup-1795264247120-4065156.log`) | ~9 min |

Note on logs: every `run.js` invocation prints `[FAIL] no network attempts during
build: CONNECT cdn.shopify.com:443` inside `proxy-control.js`'s own spawn — that is
the recorder proving the injected fetch was rejected, and the script's final exit
is 0.

## Proof per done-criterion

1. Built fixture HTML holds no `USAGE NOTES` — proven by `remote-image-green`
   `[PASS] dist: no USAGE NOTES` on `73e81dfcc9`; red-first record in
   `remote-image-red` (nine occurrences on base).
2. Checkout `verify-markdown-leak.js` on the fixture exits 0 with no
   `html-comment-leak` — proven by `remote-image-green` `[PASS] markdown-leak-dist:
   exit 0` + `[PASS] markdown-leak-dist: no html-comment-leak`; red-first record in
   `remote-image-red` (exit 1, nine `html-comment-leak` findings).
3. Only the notes' opening and closing delimiters changed — proven by the branch
   diff on the template: exactly `-<!--`/`+{/*` and `-->`/`+*/}` (shown in the
   commit `73e81dfcc9`, 2 insertions/2 deletions, no other hunks), plus the in-test
   source guard `[PASS] template: notes are an Astro comment`; deliberate-break
   record in `remote-image-break`.
4. Local, remote and media images keep emitted attributes — proven by the unchanged
   existing `run.js` assertions all passing in `remote-image-green`
   (Shopify/with-params/pre-width/LCP, Unsplash, Local, CoverLocal, Media, MediaPhone).

## Count lines

None — `readiness.yaml grants: []`, no paid or live launch in this leaf.

## Known limitations

- After sibling leaf `leak-raw-comment-skip` lands, raw comments stop producing
  `html-comment-leak`; criterion 1's string check remains the red-first guard
  (design interpretation). No other unverified criteria; `REMOTE_IMAGE_LIVE` stays
  off per plan.

## Docs

None affected (plan `## Doc checklist`: no doc line changed by this leaf).
