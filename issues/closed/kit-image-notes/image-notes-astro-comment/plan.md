# Plan: image-notes-astro-comment

Slot A, phase plan.synthesis. Leaf: `.claude/skills/dev-build-astro/` (worktree
`/home/ivan/.akrogon/worktrees/framework/image-notes-astro-comment`).

## Decisions

- **D1** (design pick 5, lead decision 1): in `kit/pattern-optimized-image-template.astro`,
  the trailing usage-notes block opens `{/*` (was `<!--`) and closes `*/}` (was `-->`),
  lines 232 and 295. Text inside unchanged; frontmatter JSDoc `<!-- -->` lines stay.
- **D2** (design pick 5 + "Fact for the plan"): the remote-image fixture site config
  `test/remote-image/site/astro.config.mjs` imports `../../../kit/pattern-build-origin.cjs`
  through `createRequire(import.meta.url)` and lists it in `integrations`, so the build
  writes `dist/.build-origin.json` and `.build-published.json` and `assertDistRoot` accepts
  the dist. This file is test input, part of the test commit, not product code.
- **D3** (design pick 5): `run.js` resolves the leak CLI from the checkout, not the fixture
  copy — `path.resolve(sourceDir, '..', '..', 'scripts', 'verify-markdown-leak.js')` — because
  `createFixtureRoot` copies only `dev-build-astro`, so a fixture-copy CLI cannot resolve
  `../../_shared/libraries/markdown-leak-walker`. Spawn `node` with arguments
  `<script> <siteDir> --dist-root <distDir>`; same `scriptsDir` form as `test/mpa-navigation/run.js`.
- **D4**: the new assertions sit after the existing build and dist assertions, before the
  `failures.length` gate, so `proxy-control.js`'s exit-1 expectation and the
  "no skip after a failed earlier check" contract (D L4) are unchanged: the build-status
  early exit still precedes them and an earlier `[FAIL]` never stops them.
- **D5**: the notes-absence check reads the same `html` constant the existing assertions
  use (raw `dist/index.html` with `&amp;` decoded). The literal `USAGE NOTES` contains no
  decodable entity, so checking decoded text is the same string; simpler than a second read.
- **D6**: criterion 3 gets a source-file guard inside `run.js` (the notes block's delimiters
  are exactly `{/*`/`*/}`), proving the block was re-delimited rather than deleted, plus the
  recorded `git diff` observation below.

## Read-first paths

- `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro` — owned, two lines.
- `.claude/skills/dev-build-astro/test/remote-image/run.js` — owned, assertions after the build.
- `.claude/skills/dev-build-astro/test/remote-image/site/astro.config.mjs` — owned, test input.
- `.claude/skills/dev-build-astro/test/remote-image/proxy-control.js` — contract: build failure
  must still exit 1; do not weaken.
- `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs` — integration object; writes
  `.build-origin.json` into dist and `.build-published.json` into `state.root`.
- `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js` — CLI: `node <script>
  <project> --dist-root <abs>`; exits 1 on `assertDistRoot` error, findings, `MISSING_DIST`,
  or resolution failure.
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` — `assertDistRoot` requires
  `.build-origin.json` in dist and matching `.build-published.json` in the site.
- `.claude/skills/_shared/libraries/fixture-install/index.mjs` — `createFixtureRoot` copies
  the whole `dev-build-astro` folder, skipping `dist` and `.astro`, installs `site/` only.
- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` — `html-comment-leak`
  pattern `/<!-{2,}|-{2,}>|<![—–]/g`; raw comments are not skipped on this base (the
  skip is the sibling leaf `leak-raw-comment-skip`).
- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` lines 24, 281 — the
  `scriptsDir` + checkout-CLI invocation pattern D3 copies.

## Needed interfaces

- `pattern-build-origin.cjs` → `module.exports = integration` (CommonJS Astro integration).
  Loaded via `createRequire` because `astro.config.mjs` is ESM.
- `verify-markdown-leak.js` → `spawnSync('node', [script, siteDir, '--dist-root', distDir])`;
  asserts on `{status, stdout, stderr}`.
- `createFixtureRoot(sourceDir, { installs })` already used; unchanged.
- No env names (`env_names: []`, `akrogon status` shows no `Missing:` lines), no grants,
  no paid or live operations (`REMOTE_IMAGE_LIVE` stays off; loopback only).

## Count lines

None. `grants: []` in `readiness.yaml`; no paid launch exists in this leaf and no earlier
artifact of this leaf records prior use.

## Waves

Serial-solo: one unit in one wave — implement-issue's rule has A implement it directly,
no workers.

- **U1** (the only unit): apply D1's two delimiter lines, then run the committed
  `run.js` green. Owns `kit/pattern-optimized-image-template.astro` (product). Depends on
  the test commit (D2 + `run.js` assertions below), which lands first on this branch.

Test commit (lands before U1, on this branch): `run.js` new assertions + D2's
`astro.config.mjs` wiring. Both files are test surface; no product code.

## Criterion map

### Criterion 1 — built HTML holds no `USAGE NOTES` (red on main: nine occurrences)

- Behavior: the kit template's notes block must not appear in emitted HTML.
- Observation: `dist/index.html` in the temp fixture (built by the same run) contains no
  `USAGE NOTES`. Real boundary: Astro's template compiler deciding what ships.
- Command: `bun run test:remote-image` (package script at AKROGON_BASE; runs proxy-control,
  probe-ignore, then `node run.js`). Size: minutes. Rerun trigger: kit template or
  fixture page changes.
- New test: `check('dist: no USAGE NOTES', !html.includes('USAGE NOTES'))`.
- Conditions and cases:
  - Notes could ship through raw HTML: caught by the same check.
  - Notes could ship entity-encoded (`&lt;!--`): decoded `html` still contains the literal
    `USAGE NOTES`, so the same check catches it — traced, no extra case.
  - A deleted or renamed notes block would satisfy the string check silently: covered by
    the criterion-3 delimiter guard (below), which fails if `{/* USAGE NOTES ... */}`
    is not present in source.
  - Delimiters malformed (`*/` inside, unterminated `{/*`): the build-status early exit at
    `run.js` catches it — existing case, traced.
- Red-first: on this base the page emits nine `USAGE NOTES` copies (seven template
  instances + fixture comment text) → `[FAIL] dist: no USAGE NOTES`, run exits 1. Recorded
  below.

### Criterion 2 — `verify-markdown-leak.js` on the fixture exits 0 with no `html-comment-leak`

- Behavior: the real CLI accepts the build (`assertDistRoot` requires the two build records)
  and reports no comment-marker leak.
- Observation: `spawnSync` status + captured stdout/stderr. Real boundary: the same CLI
  invocation the Done when names, on the checkout's script (D3).
- Command: `bun run test:remote-image`. Size: minutes. Rerun trigger: template, fixture
  config, walker, or `dist-dir.js` changes.
- New test:
  - `check('markdown-leak-dist: exit 0', leak.status === 0, ...)`
  - `check('markdown-leak-dist: no html-comment-leak', !/html-comment-leak/.test(stdout + stderr))`
- Conditions and cases:
  - CLI run against a fixture copy would exit `MODULE_NOT_FOUND` (walker path out of the
    copied folder) — D3's traced reason for the checkout resolution; a wrong-path spawn
    also fails exit 0, caught by the same check.
  - Without `--dist-root` the CLI exits `DIST_ROOT_MISSING` — caught by exit 0.
  - Without D2's integration the CLI exits `DIST_ROOT_FOREIGN_BUILD` (no `.build-origin.json`) —
    caught by exit 0; red run demonstrates this end-to-end.
  - Skip-leaf interaction: after `leak-raw-comment-skip` lands, a raw `USAGE NOTES`
    comment stops leaking — criterion 1 stays the red-first guard (design interpretation);
    exit-0 still requires every other leak reason absent.
- Deliberate break shown at planning: temporary `<!--` inside the `{/* }` block content
  (see criterion 3) reproduces a shipped `<!--` → `html-comment-leak` findings, exit 1.
  Recorded below, edit discarded.
- Red-first: on this base, exit 1 with nine `html-comment-leak` findings. Recorded below.

### Criterion 3 — only the notes' opening and closing delimiters changed

- Observable result: in the leaf diff of the template, exactly line 232 `<!--` → `{/*` and
  line 295 `-->` → `*/}`; every other byte unchanged.
- New test: source guard in `run.js` —
  `check('template: notes are an Astro comment', /\/\*[\s\S]*USAGE[\s\S]*?\*\//.test(template)
  && !template.match(/USAGE[\s\S]*?NOTES[\s\S]*?-->[\s\S]*?$/))` where `template` is the
  source file read from `fx.fixtureDir/kit/pattern-optimized-image-template.astro`. Proves
  the block was re-delimited, not deleted (deletion also passes criterion 1's string check).
  Red on main: the `<!-- ... -->` form matches the negative pattern. Recorded below.
- Recorded observation (diff shape, reviewed by seat B):
  `git diff <AKROGON_BASE>...HEAD -- .claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro`
  must show exactly one `-<!--`/`+{/*` and one `-->`/`+*/}` hunk pair and no other changes.
- Deliberate break shown at planning: temporary insertion of `<!--` inside the block
  content flips the guard red and reproduces the shipped comment — recorded below, discarded.

### Criterion 4 — local, remote and media images keep their emitted attributes

- Proof: existing `run.js` assertions, unchanged — `checkShopify` for Shopify (src width
  param, one width param per candidate, sizes, width, height, loading, fetchpriority),
  `ShopifyWithParams`/`ShopifyPreWidth` param retention, `Unsplash` bare-src checks,
  `Local`/`CoverLocal` srcset + dist-file existence + attrs, `Media`/`MediaPhone`
  srcset/sizes/attrs and the `<picture>` source. One run of `bun run test:remote-image`
  proves all of them; no new case needed (B F6).
- Command: `bun run test:remote-image`. Rerun trigger: template logic changes.

## Doc checklist

- `component-build.md`, `libraries/prohibitions.md`, `kit/README.md`, other kit templates:
  no line affected (design exclusions; none quotes the comment delimiters).
- No agent or human doc is affected by this leaf.

## Limitations

- Once `leak-raw-comment-skip` lands, raw HTML comments no longer produce
  `html-comment-leak`; criterion 1 remains the red-first guard for the notes themselves
  (design interpretation, kept).

## Observed red record

- `akrogon run-check --name remote-image-red -- bun run test:remote-image` → exit 1
  (`check remote-image-red: 1 .../check-remote-image-red-1795264138837-4013486.log`).
  In both `run.js` invocations: `[FAIL] dist: no USAGE NOTES: 9 occurrence(s)`,
  `[FAIL] template: notes are an Astro comment`, `[FAIL] markdown-leak-dist: exit 0`
  (exit 1, `html-comment-leak` findings in `dist/index.html`), `[FAIL] markdown-leak-dist:
  no html-comment-leak`. Proxy-control's injected fetch still produced `[FAIL] no network
  attempts during build: CONNECT cdn.shopify.com:443` (expected) and probe-ignore passed.
- Deliberate break for criterion 3: temporary `stray line with closer marker -->` inside
  the `{/* ... */}` block → `akrogon run-check --name remote-image-break -- node .../run.js`
  exit 1, exactly `[FAIL] template: notes are an Astro comment` while all four other new
  checks passed (`check remote-image-break: 1 .../check-remote-image-break-1795264172481-4029480.log`).
  Discarded before the test commit.
- Intended-fix reproduction (edit kept uncommitted, then reverted): `akrogon run-check
  --name remote-image-fix -- bun run test:remote-image` → exit 0, all assertions passed
  including the four new ones (`check remote-image-fix: 0
  .../check-remote-image-fix-1795264182628-4032040.log`).
- Test commit `f59ef2ebf` on `image-notes-astro-comment`: `run.js` + `astro.config.mjs`
  (Test-Change trailers); the kit template stays untouched until U1.
