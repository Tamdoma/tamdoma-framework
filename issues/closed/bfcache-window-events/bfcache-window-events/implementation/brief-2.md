# Brief 2: Check 23 drops positive listener regexes, bans document-bound pageshow/pagehide

Worktree: created by A at commit 3172e712f (bfcache-window-events leaf, test
commit). Edit only this worktree.

## 1. Goal

Plan D2 + D9, criterion 2. Browsers fire `pageshow`/`pagehide` at `window`
only; Check 23 currently requires the dead `document.` form. It must instead
fail those bindings and tell authors to bind on `window`.

## 2. Acceptance criteria

1. In `scripts/lib/architecture/motion-check.js` `checkMotionMount`, the three
   positive listener regexes are removed:
   - the `document.addEventListener('DOMContentLoaded'..., init)` requirement
   - the `document.addEventListener('pageshow'...persisted...init()` requirement
   - the `document.addEventListener('pagehide', teardownMotion)` requirement
2. A new violation fires when `BaseLayout.astro` contains
   `document.addEventListener(` with first argument `'pageshow'` or
   `'pagehide'` (either quote style, inline arrow or named handler). Its
   `detail` text must contain `window` (e.g. "bind pageshow/pagehide
   listeners on window") and the literal string `migrate-to-baseline.js`.
   One violation per file is fine; naming the matched event(s) is fine.
3. Everything else in the check is unchanged: BaseLayout missing, router
   ban, motion-observer import, `initMotion()` call, app.css/motion.css,
   variant block, component IntersectionObserver ban.
4. `node scripts/verify-astro-architecture.js --self-test-motion-mount`
   exits 0 in your worktree — including the new cases
   `document-pageshow-inline-fail`, `document-pageshow-named-fail`,
   `document-pagehide-fail` (fails with the window + migrate-to-baseline.js
   detail) and `window-inline`/`window-named` passes via `mpaScript`.
5. `node scripts/verify-astro-architecture.js --self-test-raster-gate` — the
   raster-gate fixture layouts still carry the old `document.` lines (a wave-2
   unit fixes them), so a non-zero exit naming those fixtures' Check 23
   violation is expected and acceptable in your worktree; report it.

## 3. Read-first list

- `scripts/lib/architecture/motion-check.js` — `checkMotionMount`, the
  BaseLayout else-branch (lines ~15-55)
- `scripts/verify-astro-architecture.js` `runMotionMountSelfTest` (~line 398)
  — the self-test you must satisfy; DO NOT edit it (test, committed by A)
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

You own exactly one file:

- `scripts/lib/architecture/motion-check.js`

Suggested ban pattern (match inside the existing BaseLayout else-branch, after
the router ban):
`/document\.addEventListener\(\s*['"](pageshow|pagehide)['"]/`
Collect the matched event names; push one violation
`{ file: 'src/layouts/BaseLayout.astro', line: 1, detail: ... }` whose detail
mentions binding on `window` and names `migrate-to-baseline.js` as the rewrite
for kit-shaped lines. Keep message style consistent with existing details.

Shared test resource: none. Chunks that must land first: none (wave 1).

## 5. Do-not, reasons and exceptions

- Do not edit `verify-astro-architecture.js` — its self-test literal is A's
  committed test; a red or wrong expectation is a mismatch returned to A.
- Do not keep the positive regexes "just in case" — the locked design removes
  them; a listener-free layout legitimately passes Check 23 (the remaining
  contract is import + initMotion call + CSS + variant + component ban).
- Do not flag `document.addEventListener('astro:page-load')`, `'click'`,
  `'DOMContentLoaded'`, or any other event — the ban is `pageshow`/`pagehide`
  bound on `document` only.
- Do not scan files beyond `BaseLayout.astro` — the criterion bans in a
  layout; components are out of Check 23's scope.
- Write and edit no test; never `git stash` (shared stash); set work aside as
  a WIP commit + `git reset --soft <creation commit>` + one returned commit.
- Return a mismatch instead of changing scope or interfaces; the exception is
  a revised brief from A.

## 6. Ordered steps

1. In `checkMotionMount`, delete the three positive listener `if (!/.../)`
   blocks (criteria 1).
2. Add the document-bound `pageshow`/`pagehide` violation (criteria 2).
3. Run the motion-mount self-test; green (criterion 4).
4. Run the raster-gate self-test; record its result (criterion 5).
5. `git diff` review: only the listener blocks changed inside
   `checkMotionMount`.
6. Commit on the detached HEAD, one commit. Message like
   `fix: Check 23 bans document-bound pageshow/pagehide, drops positive listener regexes`.

Advisory size: 1 file, ~40 line changes, under 12 turns.

## 7. Commands

    node scripts/verify-astro-architecture.js --self-test-motion-mount
    node scripts/verify-astro-architecture.js --self-test-raster-gate

Run them from the worktree root (cwd is the detached worktree).

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
