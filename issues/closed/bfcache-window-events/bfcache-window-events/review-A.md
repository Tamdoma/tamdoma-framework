# Review A: bfcache-window-events

Base `def6a2465a`, reviewed head `85bd1b106b` (6 commits incl. test-first
`3172e712f`). Reviewed the whole diff against plan.md, brief done-criteria
1-6, design exclusions and report.md.

## Verification evidence

- Diff audit: every changed file maps to a plan-owned path. `git diff
  def6a2465a..HEAD` — 27 files.
- Criterion proofs re-run/confirmed in `implementation/`: mockup-prefix
  self-test 0 (C1+C6), motion-mount self-test 0 (C2), lifecycle-events 0 (C3),
  drift-meta 0 (C4, both markers, early exit), run-e2e 0 (C5, 10/10) and the
  designed break 1 (C5 negative arm). `akrogon verify` green on the head.
- Live-surface checks I ran: repo-wide grep for
  `document.addEventListener(` + `pageshow|pagehide` — only intentional
  remainders (self-test literals, test fixtures that plant the old form,
  and the N2 sites below).
- Check 23's ban regex covers `'`/`"` quotes, inline and named handlers;
  self-test has fail cases for all three shapes plus detail assertions for
  `window` and `migrate-to-baseline.js`.
- `transformLayout` rule 5 preserves whitespace/quote and only touches
  `pageshow`/`pagehide`; the page-load bridge emits `window.` directly;
  classifier's `documentEvents` marker makes old-form router-free layouts
  `legacy`, and `unrecognized` on shapes it can't rewrite.
- `KIT_LIFECYCLE_DRIFT` byte-compares the `<script>` block containing
  `initMotion`; fixture block verified byte-equal after the cast removal.
- U4's `scriptsDir`-anchored kit resolution checked against `run-meta`/
  `drift-meta` scratch semantics — correct and stronger than the plan's
  `skillDir`.
- Doc checklist: `subroutines/phases/layouts.md`,
  `libraries/typed-nav-rendering.md`, `subroutines/phases/version-migration.md`
  unchanged — verified none claim a `document` binding target, so no stale
  doc. Analytics docs (`ga4-direct.md`, `gtm.md`) already taught `window.`.
- No `AREA.md` in the diff.

## Findings

### Nits

- **N1** `deferred-gates-enable.test.ts` measured 16/16 at the leaf head vs
  the 10/6 `SITEMAP_FINALIZER_STALE` baseline recorded in readiness. The U5
  diff touches only the fixture BaseLayout, which cannot fix the sitemap
  finalizer — the improvement is unexplained, not a defect. Deferred: no
  consequence today. Promote if a later run shows the 6 failures return
  (flaky suite) or if the disappearance correlates with another leaf.
- **N2** Two inert sites still carry the dead `document.` form:
  `.claude/hooks/tests/fixtures/internal-gate-function/recordings/pre-page/
  project/src/layouts/BaseLayout.astro` (a recording fixture nothing
  type-checks) and `.claude/skills/dev-build-emdash/test/fixture*/src/pages/
  404.astro` (+ `dist/404.html` copies; no emdash checker reads listeners).
  Deferred: no consumer exists; the leaf's owned-path list excluded them.
  Promote if a checker ever scans them or if their text is being copied into
  generated sites.
- **N3** The Check 23 ban and the migration marker match only the literal
  `document.addEventListener(` call form; `document['addEventListener']`,
  destructuring, or `document.defaultView` evade both. Deferred: uncommon
  hand-written shape, no current emitter produces it. Promote if a kit or
  consumer generator emits a non-literal form.
- **N4** `kit-lifecycle-window` lives in `verify-mockup-prefix.js`'s
  self-test — a mockup-prefix verifier now also guards kit lifecycle
  bindings and library docs. Deferred: it works and is cheap; promote if its
  failures start being mis-attributed to mockup-prefix work.
- **N5** Per plan note: removing the positive listener regexes means a
  listener-free `BaseLayout.astro` passes Check 23. This is the locked
  design text, recorded here so the scope is explicit, not as a defect.

No Fixes. Report matches the plan's commands; proof commands unchanged
(the `scriptsDir` anchor is a mechanism choice, not a proof-command
correction — the proof ran as planned). Test-Change trailers present and
correct on every changed test/fixture path.

## Verdict

`nits`
