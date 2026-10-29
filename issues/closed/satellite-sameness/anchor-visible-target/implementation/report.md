# Implementation report: anchor-visible-target

Serial-solo run (plan's only wave holds one unit). No workers, no sub-briefs.

## check.fix pass (review-B F1), 2026-10-28

Prior reviewed base `7ed70ac92` / head `b66aaf43f`; handed-off base `40c05265` / head `6625c1765`.

- Refresh: `git fetch origin` + `git rebase origin/main` moved the branch onto `40c05265913148e5ca1def5cd860993eb31f0d47` (AKROGON_BASE updated); prior base `7ed70ac9`, prior head `b66aaf43f`; new head `6625c1765`. Clean rebase, no conflicts; main's commits (binding-checks, architecture-gate) do not touch this leaf's surfaces.
- F1 repair: the all-hidden case now proves the browser navigated to the passed source-first id. Fixture switch `h2[id]{display:none}` → `visibility:hidden` keeps elements in flow so per-id `:target::after { content:url('/hit-<id>.png') }` beacons fire; the assertion reads `serveStatic`'s request log for `/hit-sec-1.png` present and `/hit-sec-2.png` absent. Commit `6625c1765` (test-only, `Test-Change:` trailer cites brief criterion 4 + review F1).
- Deliberate-break proof, run before the test commit on the current product: `?? ''` → red, no beacon (`check-cf1-break-empty-1793226237920-412780.log`); `?? 'sec-2'` → red, `/hit-sec-2.png` only (`check-cf1-break-wrong-1793226243789-413701.log`); correct `?? anchorId` → green, `/hit-sec-1.png` (`check-cf1-all-hidden-current-1793226247708-419195.log`).
- Proof reruns on `6625c1765`, all exit 0: c1 `check-c1-anchor-visible-pick-1793226261834-433199.log`, c2 `check-c2-first-covered-1793226266630-443373.log`, c3 `check-c3-covered-pinned-1793226267457-443376.log`, c4a `check-c4a-all-hidden-1793226261866-433204.log`, c4b `check-c4b-no-h2-gate-1793226265105-443393.log`.
- `akrogon verify` on `6625c1765`: green (`check-cheap-1793226294508-452125.log`).
- `plan.md` C4a proof text updated for the repaired case; no product code changed this pass.

## Refresh (implement pass)

- `git fetch origin` + `git rebase origin/main`: branch already up to date; no move.
- `AKROGON_BASE`: `7ed70ac92334aa2478378b756869d587391290cf` (unchanged).
- Base `7ed70ac92` → committed head `b66aaf43f`.

## Commits

| Commit | Content |
|---|---|
| `d7b4546ba` | tests first (plan.synthesis pass): three anchor cases in `page-measure.test.ts`, gate case in `satellite-site-capture.test.ts`; `Test-Change:` trailers with source and reason |
| `b66aaf43f` | product: `EXPR_FIRST_VISIBLE_H2_ID` + pick inside `captureAnchor` (D1/D2), `.claude/skills/_shared/libraries/page-measure.mjs` (+18/-2) |

## Changed files and reasons

- `.claude/skills/_shared/libraries/page-measure.mjs` — `captureAnchor` now navigates to the bare URL at the final viewport, picks the first `h2[id]` passing `checkVisibility({checkVisibilityCSS:true})`, falls back to the job's `anchorId`, and fragment-navigates. Fixes Tamdoma/tamdoma-framework#463.
- No other product file touched; `satellite-site-capture.ts`, `verify-rendered-review.ts`, `.d.mts` unchanged per D3.

## Proof results (all on head `b66aaf43f` unless noted)

- C1: `bun test --isolate -t "anchor capture targets the first rendered-visible" ./.claude/skills/_shared/libraries/page-measure.test.ts` — PASS. Base red recorded at planning (`{false,true}`). `check-c1-anchor-visible-pick-1793225729549-5817.log`, exit 0.
- C2: `bun test --isolate -t "anchor capture keeps the first visible" ./.claude/skills/_shared/libraries/page-measure.test.ts` — PASS. `check-c2-first-covered-1793225746754-23572.log`, exit 0.
- C3: `bun test --isolate -t "fragment arrival under the pinned header" ./.claude/skills/_shared/libraries/page-measure.test.ts` — PASS. `check-c3-covered-pinned-1793225747193-23574.log`, exit 0.
- C4a: `bun test --isolate -t "anchor capture reports the truth" ./.claude/skills/_shared/libraries/page-measure.test.ts` — PASS. `check-c4a-all-hidden-1793225752043-31593.log`, exit 0.
- C4b: `bun test --isolate -t "no h2 id emits no anchor" ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts` — PASS. `check-c4b-no-h2-gate-1793225732281-11346.log`, exit 0.
- C5: proven by the C1 run (fragment-only target observable; TE3 scrollIntoView and TE4 pre-viewport pick violations recorded red at planning: `check-te3-scrollintoview-1793225570256-4085932.log`, `check-te4-pick-before-viewport-1793225576086-4089325.log`).

## Regression sweeps (head `b66aaf43f`)

- `bun test --isolate ./.claude/skills/_shared/libraries/page-measure.test.ts` — 33 pass / 0 fail, 111.7s wall. `check-page-measure-suite-1793225874080-54715.log`, exit 0.
- `bun test --isolate ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts` — 8 pass / 0 fail, 13.8s wall. `check-site-capture-suite-1793225891062-144197.log`, exit 0.

## Verify

- `akrogon verify` on `b66aaf43f`: green (cheap suite receipt; page-measure/capture tests are not configured checks, covered by the sweeps above).

## Known limitations and unverified criteria

- L1/L2 carried from `plan.md` (content-visibility:auto pick divergence; single-quoted id gate divergence). Both accepted.
- `covered_by_pinned` on a hidden target is incidentally true (zero-rect hit-test); `target_visible` is the truthful field, unchanged behavior.
- No unverified criteria. No credentials required (`akrogon status` has no `Missing:` lines). No slow runs.
