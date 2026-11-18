# Plan: bfcache-window-events

Slot A synthesis from `brief.md` + `design.md` (F5 picks, standing design). No
grants, no env vars (`env_names: []`), no paid or live operations. Repo checks:
`cheap` only; no `merge_checks`, no whole-suite requirement in the brief.

## Root cause (from seed #657)

Browsers fire `pageshow`/`pagehide` at `window` only. The kit binds them on
`document`, so motion teardown and re-init never run after Back. Check 23
currently *requires* the dead `document.` form.

## Decisions

- **D1** Kit templates: `pageshow`/`pagehide` move to `window.addEventListener`;
  `DOMContentLoaded` stays on `document`. `typed-header-template.astro` moves
  only its `pageshow`; it gains no `pagehide` and no other listener.
- **D2** Check 23 (`motion-check.js`): drop all three positive listener regexes
  (the DCL/init, pageshow-persisted and pagehide-teardown requirements) per the
  locked design. Add one ban: `document.addEventListener(` with first arg
  `'pageshow'` or `'pagehide'` (either quote style) inside `BaseLayout.astro` →
  violation whose detail says the listeners must bind on `window` and names
  `migrate-to-baseline.js` as the rewrite for the kit's old lines. All other
  Check 23 rules (import, initMotion call, CSS, variant, component
  IntersectionObserver) unchanged. `classifyLayoutShape` in
  `migrate-to-baseline.js` is the only other `pageshow` regex site; see D3.
- **D3** Migration rewrite lives in `transformLayout` (design: "rewrites only
  the kit's own lines"). Rule 5 appended:
  `document.addEventListener(\s*(['"])(pageshow|pagehide)\1` →
  `window.addEventListener($1$2$1`, global, args untouched. Other
  `document.addEventListener` calls are not matched. Selection (open design
  question, resolved): `classifyLayoutShape` gains a `documentEvents` marker on
  the same pattern; a `.astro` file with the marker is `legacy` even with no
  router markers — `findAstroFiles` already supplies every `.astro` file, no new
  glob. The existing clean check gains the document-listener marker: marker
  present after transform → `unrecognized`, so a shape the blind replace cannot
  rewrite (e.g. `document .addEventListener`, computed event name) is refused,
  never corrupted. `transformLayout` is idempotent (window form does not match
  its own pattern). Export `classifyLayoutShape` and `stepRouter` in
  `module.exports` for the direct test.
- **D4** Drift checks stay inside `test/mpa-navigation/run.js` in the
  `KIT_CONFIG_DRIFT` style and move (with the config check) to the top of
  `main()` so drift fails before any build. Two new checks:
  `KIT_OBSERVER_DRIFT` — fixture `src/scripts/motion-observer.js` must be
  byte-equal to `kit/pattern-motion-observer.js`;
  `KIT_LIFECYCLE_DRIFT` — the `<script>` block containing `initMotion` in the
  fixture `BaseLayout.astro` must be byte-equal to the corresponding block in
  `kit/pattern-layout-template.astro` (the design's "cast removal" lands here:
  dropping `as PageTransitionEvent` makes the fixture block identical). Both
  guarded by `existsSync` on the kit side, exactly like the config check, so
  `run-meta`'s scratch copy is unaffected. Problems accumulate into `failed`
  like existing drift, then `process.exit(1)` before the red phase.
- **D5** Browser observation (criterion 5): `mpa.spec.ts` gains an
  `addInitScript` that monkey-patches `Element.prototype.setAttribute`,
  `removeAttribute` and `CSSStyleDeclaration.prototype.setProperty`/
  `removeProperty` to append `{t, op, name}` to `window.__motion_trace` for
  `data-motion-armed` and `--motion-delay`, plus `window` listeners recording
  `{t:'ph'}` on `pagehide` and `{t:'ps', persisted}` on `pageshow`. Assertions
  on the `/` restore: a `rm` burst after the `ph` marker (teardown ran —
  `teardownMotion` removes both attributes unconditionally on every
  `[data-animate]`), and `rm`+`set` after the `ps` marker (initMotion ran —
  its inner teardown plus arming). To guarantee an armed element the spec
  scrolls `/` to the bottom before leaving it; on restore the hero is out of
  viewport so `initMotion` arms it → `set` is deterministic. `persisted:true`
  asserts the restore event. On a `document`-bound fixture the `rm`/`set`
  entries after both markers are absent → the assertions fail (the design's
  red proof).
- **D6** Standalone e2e runner: `test/mpa-navigation/run-e2e.mjs` = fixture
  install + `bunx astro build` + the same dist server + the same playwright
  spawn as `run.js`, without the gate suite. `run`/`createServer` move to
  `e2e-shared.mjs` imported by both (no duplication). This is criterion 5's
  proof command and the design's "bfcache e2e alone" red-run command.
- **D7** Docs (criterion 6): every `document.addEventListener(` for
  `pageshow`/`pagehide` in `libraries/{motion-mount-guide,astro-syntax-quickref,
  view-transitions-guide,prohibitions}.md` (18 sites) becomes
  `window.addEventListener`; each guide gets one line that browsers fire these
  at `window` only and `DOMContentLoaded` stays on `document`.
  `verify-mockup-prefix.js` `layout-template-contract` asserts switch to the
  `window` form, and a new `kit-lifecycle-window` record asserts the
  `window`/`document` binding split for all three kit templates plus the
  absence of the `document` form in the four libraries.
  Open design question resolved: `subroutines/phases/layouts.md` and
  `libraries/typed-nav-rendering.md` name the events with no binding target —
  they teach nothing wrong today, so they get no edit (diff minimal;
  `motion-mount-guide.md`, which layouts.md links, carries the `window` rule).
- **D8** Fixture updates forced by the new ban/drift checks:
  `test/mpa-navigation/` observer becomes a byte copy of the kit observer;
  `BaseLayout.astro`, `NavMenu.astro`, `ContactForm.astro` switch
  `pageshow`/`pagehide` to `window`;
  `test/emdash-kit/site/src/layouts/BaseLayout.astro`,
  `scripts/fixtures/raster-gate/{project,offer-bound}/src/layouts/BaseLayout.astro`,
  `.claude/hooks/tests/fixtures/deferred-gates-enable/project/src/layouts/BaseLayout.astro`
  all switch to `window` (they carry the kit's old lines and would fail the new
  Check 23). `test/version-migration/**` needs no fixture edit: no origin
  holds `document`-bound `pageshow`/`pagehide`, and nothing pins the transform
  output string.
- **D9** `verify-astro-architecture.js` self-test: `mpaScript` rewrites to the
  `window` form (canonical good shape — still passes import/init/CSS/variant
  cases). New cases: `document-pageshow-inline-fail`,
  `document-pageshow-named-fail`, `document-pagehide-fail`,
  `window-inline-pass`, `window-named-pass`; the runner gains optional
  `detailPatterns` per case asserted against `result.files[].detail`
  (`/window/` and `/migrate-to-baseline\.js/` on the fail cases).
- **D10** `verify-mockup-prefix.js` teaches and checks the `window` form via
  the updated asserts in D7 — no other change there.

## Read-first paths

- `.claude/skills/dev-build-astro/kit/{pattern-layout-template.astro,
  typed-header-template.astro,emdash/pattern-emdash-layout.astro,
  pattern-motion-observer.js}`
- `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js`
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`
  (`runMotionMountSelfTest`, lines ~398-515)
- `.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js`
  (`classifyLayoutShape` ~319, `transformLayout` ~655, `stepRouter` ~711,
  exports ~1258)
- `.claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js` (self-test
  ~216-232)
- `.claude/skills/dev-build-astro/test/mpa-navigation/{run.js,run-meta.test.mjs,
  e2e/mpa.spec.ts,playwright.config.ts,src/layouts/BaseLayout.astro,
  src/scripts/motion-observer.js,src/components/{NavMenu,ContactForm,Analytics}.astro}`
- `.claude/skills/dev-build-astro/test/version-migration/run.js`
  (`probeBunLockResolution` pattern for direct engine probes)
- `.claude/skills/dev-build-astro/libraries/{motion-mount-guide,
  astro-syntax-quickref,view-transitions-guide,prohibitions}.md`
- Relevant lesson: `learnings/history/2026-10-29-event-target-proof-scope.md`
  (listener-target proofs must observe the real event delivery).

## Waves (file/criterion checklist)

### Wave 1 (parallel, disjoint paths)

- **U1 kit templates** — owns `kit/pattern-layout-template.astro`,
  `kit/emdash/pattern-emdash-layout.astro`, `kit/typed-header-template.astro`.
  Criteria: 1, 6.
- **U2 Check 23** — owns `scripts/lib/architecture/motion-check.js`,
  `scripts/verify-astro-architecture.js`. Criterion: 2.
- **U3 migration + docs + mockup-prefix** — owns `scripts/migrate-to-baseline.js`,
  `scripts/verify-mockup-prefix.js`, `test/version-migration/lifecycle-events.test.mjs`
  (new), `libraries/{motion-mount-guide,astro-syntax-quickref,view-transitions-guide,
  prohibitions}.md`. Criteria: 3, 6 (doc asserts), 1 (kit asserts).

### Wave 2 (after U1, U3 — needs the landed kit lifecycle text)

- **U4 mpa-navigation fixture** — owns `test/mpa-navigation/**`
  (`run.js`, `e2e-shared.mjs`, `run-e2e.mjs`, `drift-meta.test.mjs` new,
  `e2e/mpa.spec.ts`, `src/scripts/motion-observer.js`,
  `src/layouts/BaseLayout.astro`, `src/components/{NavMenu,ContactForm}.astro`).
  Shared test resource: the fixture install + chromium. Criteria: 4, 5.
- **U5 remaining fixtures** — owns `test/emdash-kit/site/src/layouts/BaseLayout.astro`,
  `scripts/fixtures/raster-gate/{project,offer-bound}/src/layouts/BaseLayout.astro`,
  `.claude/hooks/tests/fixtures/deferred-gates-enable/project/src/layouts/BaseLayout.astro`.
  Criterion: 2 (keeps existing self-tests green under the new ban).

No doc checklist additions beyond the four libraries in D7 and the mockup
asserts; `subroutines/phases/{layouts,version-migration}.md` and
`libraries/typed-nav-rendering.md` are unaffected (D7). `version-migration.md:86`
describes the `astro:page-load` rewrite result at contract level only; its
wording stays accurate.

## Criterion proofs

Each proof command runs a runner that exists at `AKROGON_BASE` or is a direct
product invocation; new test files land in the test commit.

| # | Test / file | Proof command | Boundary, state, failure caught | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | `verify-mockup-prefix.js` self-test (`layout-template-contract` + new `kit-lifecycle-window`) | `node .claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js --self-test` | Kit template files on disk vs required binding split; catches a template reverting to `document.` or gaining an extra listener | seconds | any kit template edit |
| 2 | `runMotionMountSelfTest` cases in `verify-astro-architecture.js` | `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-motion-mount` | `checkMotionMount` on temp-project layouts; catches a document-bound listener passing or the message losing `window`/`migrate-to-baseline.js` | seconds | `motion-check.js` or self-test edit |
| 3 | `test/version-migration/lifecycle-events.test.mjs` (new) — `classifyLayoutShape` + `stepRouter` on a temp project dir | `node .claude/skills/dev-build-astro/test/version-migration/lifecycle-events.test.mjs` | Engine transform on a real written file; catches the rewrite missing, touching other `document` listeners, or breaking idempotency | seconds | `migrate-to-baseline.js` transform/classifier edit |
| 4 | `test/mpa-navigation/drift-meta.test.mjs` (new) — copies fixture to scratch, corrupts observer + lifecycle script, spawns `run.js` | `node .claude/skills/dev-build-astro/test/mpa-navigation/drift-meta.test.mjs` | Suite boundary: run.js child exit code + `KIT_OBSERVER_DRIFT`/`KIT_LIFECYCLE_DRIFT` in output; catches drift checks removed or comparing the wrong pair | seconds after landing (early exit); ~minutes for the plan-red run | fixture observer/lifecycle script or kit counterparts, `run.js` |
| 5 | `e2e/mpa.spec.ts` motion-trace assertions (D5) via `run-e2e.mjs` | `node .claude/skills/dev-build-astro/test/mpa-navigation/run-e2e.mjs` | Real Chromium + real fixture build: browser trace proves teardown on leave and init on persisted restore; a `document`-bound fixture fails the same observations | minutes (astro build + one spec) | fixture lifecycle script or observer, spec, playwright config |
| 6 | Same self-test as criterion 1 (doc asserts in `kit-lifecycle-window`) | `node .claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js --self-test` | Library `.md` files on disk; catches a guide reverting to the `document` form | seconds | any of the four libraries |

Criterion 5's deliberate-break rerun (required by design): flip the fixture
layout's `pageshow`/`pagehide` back to `document`, run the same
`run-e2e.mjs` — assertions must fail — then revert and rerun green. Both runs
recorded in `implementation/report.md`.

### Condition checks (decisions vs criterion conditions)

- C1 "typed-header gains no other listener": the `kit-lifecycle-window` asserts
  count `addEventListener` occurrences per event per file (pageshow=1 on
  window, pagehide=0, DOMContentLoaded=1 on document). Discriminative attempt:
  temp-adding `window.addEventListener('pagehide',…)` to the typed header was
  masked — `assert` throws on the first failing file (pattern-layout, still
  `document.`), so the typed-header count assert is unreachable until U1 lands.
  Traced: the `pagehide: null` expectation asserts both counts are 0 for that
  file; it cannot be weakened by the extra-listener violation once reachable.
  Log: check-c1-discriminative-…-1207880.log.
- C2 "inline or a named handler": both shapes are separate pass cases; the
  named `document` fail case prevents a regex that only matches inline
  handlers. Discriminative red cannot be shown pre-landing — the ban does not
  exist to violate — so the negative cases themselves are the deliberate
  break; `MOTION_MOUNT_SEED_BREAK` remains the post-landing discrimination
  knob.
- C3 "other document listeners untouched": discriminative red shown —
  temporary exports plus an unconditional `document.`→`window.` swap in
  `transformLayout` made the `click` and DOMContentLoaded preservation asserts
  fail (check-c3-lifecycle-events-discriminative-…-1174032.log); edit
  discarded before the test commit. Plain red: `classifyLayoutShape is not a
  function` (check-c3-lifecycle-events-…-1166589.log).
- C4 "differs from" both surfaces: one scratch run corrupts both files;
  absence of either marker fails the meta test (a check that only compares
  one file cannot pass).
- C5 "persisted pageshow": trace asserts `persisted===true`; a non-persisted
  pageshow (full reload) would not produce the post-`ps` `rm`/`set` burst on
  the same document — `__doc_id` equality in the spec also pins the same
  document.
- C6 "teach and check": self-test asserts read the real files; a doc that
  only drops the `document` lines without teaching `window` fails the
  `window`-form presence assert.

## Plan-time red runs (observed)

- `c1-c6-mockup-prefix` exit 1 — `[FAIL] layout-template-contract: assert(
  layoutTemplate.includes("window.addEventListener('pageshow'"))` and
  `[FAIL] kit-lifecycle-window: pattern-layout-template.astro must bind
  pageshow exactly once on window`. Log: implementation/
  check-c1-c6-mockup-prefix-…-1165227.log.
- `c2-motion-mount` exit 1 — `pass`/`helper-pass`/`no-variant-code`/
  `window-named-pass`/`both-mounts`/`scripts-only` fail the old positive
  regexes on the window form; `document-*-fail` cases correctly fail but
  without `window`/`migrate-to-baseline.js` in detail. Log:
  check-c2-motion-mount-…-1165981.log.
- `c3-lifecycle-events` exit 1 — `classifyLayoutShape exported` and
  `stepRouter exported` fail (not exported). Log: check-c3-lifecycle-events-
  …-1166589.log. Discriminative run: check-c3-lifecycle-events-discriminative-
  …-1174032.log.
- `c4-drift-meta` exit 1 — the corrupted-copy suite ran end to end with no
  `KIT_OBSERVER_DRIFT`/`KIT_LIFECYCLE_DRIFT` markers; all gates passed and the
  new e2e trace assertions failed on the still-`document` fixture (same red
  as c5). Log: check-c4-drift-meta-…-1192203.log.
- `c5-mpa-e2e` exit 1 — playwright: `expect(
  trace.slice(phIdx+1, psIdx).some(rm)).toBe(true)` fails on the
  `document`-bound fixture — no teardown mutations between the `ph` and `ps`
  marks; the other 9 spec assertions pass. Log:
  check-c5-mpa-e2e-…-1201382.log.
- `c1-discriminative` exit 1 — masked by the first failing file's assert
  (see C1 note above). Log: check-c1-discriminative-…-1207880.log.
- `setup-install` exit 0 — `bun install --frozen-lockfile --backend=copyfile`
  (needed once for the mockup-prefix run). Log: check-setup-install-
  …-1164363.log.

## Test commit (landed before product code)

`3172e712f` — 8 files, all test-side, each self-test/literal change carrying
`Test-Change` trailers (self-tests live inside product files). Content:

- `verify-astro-architecture.js` motion-mount self-test: `mpaScript` in window
  form, three `document-*-fail` cases with `/window/` +
  `/migrate-to-baseline\.js/` detail assertions, `window-named-pass`.
- `verify-mockup-prefix.js`: `layout-template-contract` window asserts and the
  `kit-lifecycle-window` record (per-file listener counts on the three kit
  templates, library doc teaching).
- `test/version-migration/lifecycle-events.test.mjs` (new).
- `test/mpa-navigation/`: `e2e-shared.mjs` + `run-e2e.mjs` (new),
  `drift-meta.test.mjs` (new), `run.js` reduced to a `run`/`createServer`
  import (no new checks — the drift checks are U4 product code),
  `mpa.spec.ts` trace + assertions.


Test-side changes: `verify-astro-architecture.js` self-test block,
`verify-mockup-prefix.js` self-test block (both carry the `Test-Change`
trailer — test literals inside product files), `lifecycle-events.test.mjs`,
`drift-meta.test.mjs`, `run-e2e.mjs`, `e2e-shared.mjs`, `mpa.spec.ts`
trace/assertion additions, and `run.js` limited to the mechanical
`run`/`createServer` import (no new checks — the drift checks are product
code for criterion 4 and land with U4).

## Pre-existing red (named, outside the leaf)

- `test:mpa-navigation` exits 1 at head on Check 26 `SITEMAP_FINALIZER_STALE`
  (recorded in readiness proofs). At implement end the suite is compared
  against that baseline, not required green — `run-e2e.mjs` is the leaf's own
  criterion-5 proof and must be green alone.
- `test:version-migration` exits 1 at head on three stale-finalizer cases
  (`origin-half-upgraded`, `origin-unrecognized-config`, `origin-bare-require`).
- `bun test ./.claude/hooks/tests/deferred-gates-enable.test.ts` has 6
  pre-existing failures, all `SITEMAP_FINALIZER_STALE`.

## Notes for review

- Design dissent (B) on migration rewrite scope is recorded; F5 is locked.
- D2 removes Check 23's positive listener regexes exactly as the locked design
  states; a listener-free layout then passes Check 23 — the mount contract
  that remains is import + `initMotion()` call + CSS + variant + component
  ban. Flagging because criterion 2 only locks the ban behavior.
