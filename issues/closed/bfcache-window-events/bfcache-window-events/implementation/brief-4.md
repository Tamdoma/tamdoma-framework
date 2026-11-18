# Brief 4: mpa-navigation fixture — drift checks, byte-copied observer, window lifecycle

Worktree: created by A at commit 60faef6376 (bfcache-window-events leaf —
wave-1 commits already landed: kit templates now window-bound, Check 23 bans
document-bound listeners, migration rewrites them). Edit only this worktree.

## 1. Goal

Plan D4 + D5 + D8, criteria 4 and 5. The suite must fail with a drift error
when the fixture's motion observer or lifecycle script differs from the kit's,
and the fixture must bind `pageshow`/`pagehide` on `window` so the new e2e
trace assertions observe real teardown/init across bfcache.

## 2. Acceptance criteria

1. `test/mpa-navigation/src/scripts/motion-observer.js` is a byte-equal copy
   of `kit/pattern-motion-observer.js`.
2. `test/mpa-navigation/src/layouts/BaseLayout.astro` binds `pageshow` and
   `pagehide` on `window`, and the `<script>` block containing `initMotion`
   is byte-equal to the corresponding block in
   `kit/pattern-layout-template.astro` — i.e. drop the
   `(event as PageTransitionEvent)` cast (the design's "cast removal"; the
   script is plain JS so the cast is invalid there anyway). Nothing else in
   the file changes.
3. `test/mpa-navigation/src/components/NavMenu.astro` and
   `ContactForm.astro` bind `pageshow` on `window` (keep their TS casts —
   they are typed fixture scripts, not drift-compared).
4. `test/mpa-navigation/run.js`: move the drift comparisons to the TOP of
   `main()` — before the red-build phase — and add two more in the
   `KIT_CONFIG_DRIFT` style (existsSync guard on the kit file, compare bytes,
   `console.error` marker, accumulate into `failed`):
   - `KIT_OBSERVER_DRIFT`: fixture `src/scripts/motion-observer.js` vs
     `kit/pattern-motion-observer.js`
   - `KIT_LIFECYCLE_DRIFT`: the `<script>...</script>` substring containing
     `initMotion` in fixture `src/layouts/BaseLayout.astro` vs the same
     substring in `kit/pattern-layout-template.astro` (extract with a
     `/<script>[\s\S]*?initMotion[\s\S]*?<\/script>/` match; null vs a block
     is drift too)
   Then `if (failed) process.exit(1)` before the red phase starts. The
   existing `KIT_CONFIG_DRIFT` comparison moves with them (the
   `templateConfig` const is read once at top and still written to `redDir`
   inside the red phase). The guards matter: `run-meta.test.mjs` copies this
   file to a scratch root where the kit files do not exist — checks must
   silently skip there.
5. `node test/mpa-navigation/drift-meta.test.mjs` exits 0 (its scratch run
   corrupts both files and must see both markers, exiting early).
6. `node test/mpa-navigation/run-e2e.mjs` exits 0 — build + playwright; the
   new motion-trace assertions pass on the window-bound fixture.
7. `node test/mpa-navigation/run-meta.test.mjs` exits 0 (whole-suite meta on
   a corrupted scratch copy; unaffected by the drift guards). NOTE: this is
   a full suite run (~minutes) — run it last.
8. `node scripts/verify-mockup-prefix.js --self-test` stays green and
   `node scripts/verify-astro-architecture.js --self-test-motion-mount`
   stays green (unchanged products, but confirm no regression).

## 3. Read-first list

- `test/mpa-navigation/run.js` — main(), KIT_CONFIG_DRIFT block (~line 200),
  top imports (e2e-shared import already there)
- `test/mpa-navigation/src/layouts/BaseLayout.astro` ~line 185-200 (lifecycle
  script) vs `kit/pattern-layout-template.astro` ~195-225 — byte-compare them
- `test/mpa-navigation/src/scripts/motion-observer.js` vs
  `kit/pattern-motion-observer.js` — the kit file is the copy source
- `test/mpa-navigation/drift-meta.test.mjs`, `run-e2e.mjs`,
  `e2e-shared.mjs` (committed test infra; read to understand, never edit)
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

You own `test/mpa-navigation/**` only:

- `src/scripts/motion-observer.js` — replace contents with the kit file
  byte-for-byte (cp or read+write; verify `cmp` shows no diff).
- `src/layouts/BaseLayout.astro` — `document.`→`window.` on
  `pageshow`/`pagehide`, remove the `as PageTransitionEvent` cast.
- `src/components/NavMenu.astro`, `src/components/ContactForm.astro` —
  `document.`→`window.` on their `pageshow` bindings.
- `run.js` — hoisted drift block per criterion 4.

Interfaces: none beyond the file contents. Shared test resource: the fixture
install + Chromium browser (`run-e2e.mjs` builds and launches playwright;
`drift-meta`/`run-meta` each spawn a full `run.js` child). Chunks that must
land first: wave 1 (already on your HEAD — kit template is window-bound; the
byte-compare target exists).

## 5. Do-not, reasons and exceptions

- Edit nothing outside `test/mpa-navigation/` — every other path is
  sibling-committed or out of leaf scope; a conflict elsewhere is a mismatch.
- Do not edit `drift-meta.test.mjs`, `run-e2e.mjs`, `e2e-shared.mjs`,
  `e2e/mpa.spec.ts`, `run-meta.test.mjs` — committed test files; a red or
  wrong expectation is a mismatch returned to A.
- Do not add a `pagehide` listener to NavMenu/ContactForm — they only carry
  `pageshow`; keep it that way.
- Do not gate the drift checks behind env flags or make them opt-in — they
  must fail the suite by default, guarded only by kit-file existence.
- `playwright.config.ts`, `Analytics.astro`, `NoBfcache.astro` are already
  correct — Analytics binds `pageshow` on `window` already; do not touch.
- Write and edit no test; never `git stash`; WIP-commit + `git reset --soft`
  for set-aside; mismatch over scope change; revised brief is the exception.
- Your commit changes files under `test/`, so it MUST end with one
  `Test-Change:` trailer line per changed file in the final trailer block
  (all five changed paths: `.../run.js`, `.../BaseLayout.astro`,
  `.../NavMenu.astro`, `.../ContactForm.astro`, `.../motion-observer.js`),
  each citing `brief criteria 4-5` and a one-line reason. Keep the trailer
  lines contiguous — no blank lines between them.

## 6. Ordered steps

1. Copy the kit observer over the fixture observer; `cmp` verify (criterion 1).
2. `BaseLayout.astro`: window bindings + cast removal; byte-compare the
   extracted script block against the kit's (criterion 2).
3. `NavMenu.astro`, `ContactForm.astro`: window binding (criterion 3).
4. `run.js`: hoist drift block + two new checks (criterion 4).
5. `node test/mpa-navigation/drift-meta.test.mjs` → green (criterion 5).
6. `node test/mpa-navigation/run-e2e.mjs` → green (criterion 6).
7. `node test/mpa-navigation/run-meta.test.mjs` → green (criterion 7).
8. `node scripts/verify-mockup-prefix.js --self-test` +
   `node scripts/verify-astro-architecture.js --self-test-motion-mount`
   (criterion 8).
9. `git diff` review; commit on the detached HEAD, one commit with the
   `Test-Change:` trailers. Message like
   `fix: mpa-navigation fixture binds lifecycle on window, drift checks compare observer and lifecycle script`.

Advisory size: 5 files, under 30 turns (two suite runs are most of the wall
time).

## 7. Commands

    node test/mpa-navigation/drift-meta.test.mjs
    node test/mpa-navigation/run-e2e.mjs
    node test/mpa-navigation/run-meta.test.mjs
    node scripts/verify-mockup-prefix.js --self-test
    node scripts/verify-astro-architecture.js --self-test-motion-mount

Run from the worktree root, in that order (drift-meta first — fast fail).

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
