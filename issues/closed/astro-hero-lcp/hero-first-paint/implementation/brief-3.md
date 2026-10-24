# Brief U3: kit initMotion reveals in-viewport elements at init

Worktree: /home/ivan/.akrogon/worktrees/framework/hero-first-paint-u3
Leaf: hero-first-paint (framework repo)

## 1. Goal

Plan decision D1: `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js`
`initMotion()` never arms a `[data-animate]` element that intersects the
viewport when it runs; it reveals that element at once. Elements outside the
viewport keep today's armed reveal.

## 2. Acceptance criteria

1. In `initMotion()`, before arming, each element is classified by a new
   helper `intersectsViewport(element)`: `getBoundingClientRect()` compared
   against `window.innerWidth`/`innerHeight` with strict positive overlap on
   both axes (top < innerHeight, bottom > 0, left < innerWidth, right > 0).
2. An intersecting element gets `revealElement(element)` only: no
   `data-motion-armed`, no `--motion-delay`, no `observe`.
3. Non-intersecting elements arm exactly as today; the stagger index stays the
   element's index in the full `elements` array (document order), so
   below-fold delays keep their step.
4. The AST shapes `extractObserverContract()` reads are preserved verbatim:
   `document.querySelectorAll(motionSelector)`, `classList.add(visibleClass)`
   inside `revealElement`, `window.matchMedia(reducedMotionQuery)`, and the
   `style.setProperty('--motion-delay', ...)` call.
5. The planned runtime fixtures pass:
   `node .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js
   --self-test` exits 0 (`[PASS] motion-runtime/first-paint`,
   `stagger`, `init-failure`, `js-disabled`, `reduced-motion`, and the static
   fixture lanes).

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js` (whole file,
  ~90 lines)
- `.claude/skills/dev-build-astro/scripts/motion-runtime-fixtures.js` (the
  committed `first-paint` check — read it, it is your contract)
- `.claude/skills/dev-build-astro/kit/fixtures/motion-runtime/first-paint.html`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

- `pattern-motion-observer.js` only: add the `intersectsViewport` helper and
  branch in `initMotion()`'s per-element loop (keep the reduced-motion early
  return unchanged).
- Owned path: that one file. Do NOT touch the dev-create-pitch copy —
  `.claude/skills/dev-create-pitch/kit/pattern-motion-observer.js` stays
  byte-unchanged and the two copies diverge here by design.

## 5. Do-not, reasons and exceptions

- Do not touch the pitch kit copy or any test file — locked exclusions; the
  test fixtures are committed and owned by A.
- Do not change `revealElement`, the observer options, `teardownMotion`, or
  the armed-attribute name — `extractObserverContract()` and consumers depend
  on these shapes.
- Do not arm an element with `display:none` or zero size — the helper's
  positive-overlap check already excludes them; add no extra guards.
- Return a mismatch with evidence instead of changing scope; the exception is
  a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read the observer and the `first-paint` check in `motion-runtime-fixtures.js`.
2. Implement `intersectsViewport` and the branch.
3. `bun install --frozen-lockfile --backend=copyfile` in the worktree, then
   run the section 7 command until green.
4. Commit on the detached worktree HEAD.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Targeted test (run with akrogon run-check, cite the `check <label>: <exit>
<path>` line it prints to stderr):

    akrogon run-check --name sb-motion-astro -- node .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js --self-test

## 8. Done-when, evidence and report

Test passes; commit exists on the worktree's detached HEAD; return the commit
ID with this report filled in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
