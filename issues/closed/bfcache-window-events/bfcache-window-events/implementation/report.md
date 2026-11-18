# Implementation report: bfcache-window-events

Base `def6a2465a` (`origin/main` at both refreshes; `git fetch` clean,
`AKROGON_BASE` unchanged — no rebase moved the branch). Committed head
`85bd1b106b`. Mode: delegated (`implement: subagents`), 5 units in 2 waves,
all worktrees removed.

## Commits (chronological)

| Commit | Origin | Content |
|---|---|---|
| `3172e712f` | A (plan pass) | Criterion tests, shown red first; `Test-Change` trailers on all five |
| `c9d4d4b42e` | U1 pick of `511ed7c063` | 3 kit templates bind `pageshow`/`pagehide` on `window` |
| `b0218cbae4` | U2 pick of `6037079169` | Check 23: positive listener regexes removed, `document`-bound `pageshow`/`pagehide` ban naming `window` + `migrate-to-baseline.js` |
| `60faef6376` | U3 pick of `79cee2c33c` | `documentEvents` classifier + `transformLayout` rewrite + exports + bridge emits `window.`; four libraries teach `window` form |
| `4364f49921` | U4 pick of `ef967ae8ab` | Fixture observer byte-copied, layout NavMenu/ContactForm bound on `window`, `KIT_OBSERVER_DRIFT`/`KIT_LIFECYCLE_DRIFT` hoisted atop `run.js`, `index.astro`/`index.json` made tall for the trace |
| `85bd1b106b` | U5 pick of `295a3aa1c8` | raster-gate ×2, deferred-gates-enable, emdash-kit fixture layouts rebound on `window` |

## Worker returns

- **U1** clean: 5-line diff; kit asserts of `kit-lifecycle-window` pass.
- **U2** clean: `documentBoundEvents` collected per file, one violation
  naming matched events. Motion-mount self-test green; raster-gate red on the
  still-old fixture lines, resolved by U5.
- **U3** clean: `classifyLayoutShape`/`stepRouter` exported; `lifecycle-events`
  green; library asserts verified by grep while kit asserts were still red
  (U1 landed after; combined proof below is green).
- **U4** clean, one deviation: kit resolution anchors on
  `path.join(scriptsDir, '..', 'kit')` instead of the plan's `skillDir` — a
  better choice: `MPA_SCRIPTS_DIR` already points at the real scripts dir in
  scratch copies, so the drift checks fire inside `drift-meta`'s corrupted
  copy (plan's `skillDir` would silently skip). Also added
  `src/pages/index.astro` + `src/data/pages/index.json` beyond the listed
  five: `/` was 721px (1px scroll) so the armed `set` assertion could never
  observe a `set`; the page now renders six `ContentBlock`s (~1131px) and the
  assertion runs deterministically. Both files carry `Test-Change` trailers.
- **U5** clean: 8-line diff; raster-gate self-test 14/14, emdash-kit 141/141,
  deferred-gates 16/16 (see anomaly below).

## Criterion proofs on committed head `85bd1b106b`

| # | Command | Exit | Log (implementation/) |
|---|---|---|---|
| 1+6 | `node scripts/verify-mockup-prefix.js --self-test` | 0 | `check-proof-c1-c6-mockup-prefix-…-1640821.log` |
| 2 | `node scripts/verify-astro-architecture.js --self-test-motion-mount` | 0 | `check-proof-c2-motion-mount-…-1640903.log` |
| 3 | `node test/version-migration/lifecycle-events.test.mjs` | 0 | `check-proof-c3-lifecycle-…-1640973.log` |
| 4 | `node test/mpa-navigation/drift-meta.test.mjs` | 0 | `check-proof-c4-drift-meta-…-1641100.log` (both markers, early exit) |
| 5 | `node test/mpa-navigation/run-e2e.mjs` | 0 | `check-proof-c5-mpa-e2e-…-1641350.log` (10/10 specs) |
| 5-break | same command on a fixture flipped to `document` (uncommitted, reverted) | 1 | `check-proof-c5-mpa-e2e-break-…-1642473.log` — trace assertions fail: no `rm` mutations between `ph`/`ps` marks, exactly the designed red |

Deliberate-break detail: temporary `window.`→`document.` flip in the fixture
`BaseLayout.astro`, e2e rerun red on the motion-trace assertions (9 other
assertions pass), reverted with `git checkout` — the reverted bytes equal the
green run's, so criterion 5's green stands.

## checks

- `akrogon verify` on `85bd1b106b`: **green** (`verify leaf …: green`), all
  `cheap` commands.

## Wall time (minutes/hours commands)

- `run-e2e.mjs` (proof + break): ~2.5 min each (astro build ~75s + specs ~7s).
- `drift-meta`: ~40 s (corrupted run.js exits at the drift checks).
- `run-meta.test.mjs` (U4): ~6 min, green — whole suite incl. playwright.
- `akrogon verify`: ~2 min.
- `test:version-migration` whole suite: not run at implement end; the leaf's
  criterion-3 proof is `lifecycle-events.test.mjs` (seconds). Suite remains
  red at head on the three stale `sitemap-finalizer.cjs` origins — outside
  the leaf (design: excluded).

## Anomalies / notes for review

- U5 measured `deferred-gates-enable.test.ts` at 16 pass / 0 fail, not the
  baseline's 10/6 `SITEMAP_FINALIZER_STALE`. The U5 diff touches only the
  fixture's BaseLayout — the sitemap helpers are kit copies in the fixture.
  Recorded, not investigated further: no new failure, and the leaf's own
  proofs are independent of it.
- Criterion 2 note (from plan.md): removing the positive listener regexes
  means a listener-free `BaseLayout.astro` passes Check 23 — remaining
  contract is import + `initMotion()` + CSS + variant + component ban. This
  is the locked design text, flagged for B's attention.
- Criterion 4's meta run also proves `run-meta` semantics: scratch copies
  resolve the kit through `MPA_SCRIPTS_DIR` (U4 deviation above).

## Known limitations

- `astro check` is not exercised by any mandated command (U4 note);
  `data.blocks` typed-union inference is unexercised.
- No unverified criteria.
