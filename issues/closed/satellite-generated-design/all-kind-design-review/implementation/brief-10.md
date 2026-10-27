# U10 — test asserts updated to the landed contract (plan D10/U10)

## 1. Goal

Make the pre-existing test files that still carry P2/profile/module assertions green against the landed contract. Plan's U10 owned paths: `verify-rendered-review.test.ts`, `run-fixtures.ts`, `check-satellite-live-replay.test.ts`, `homepage-chain-spine.test.ts`, `phases-run-fixture-network.test.ts`, `run-fixture-network.test.ts`. The last three are already green — verify, don't touch.

## 2. Numbered acceptance criteria

1. `.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` (533 lines): currently dies on `measuredProfileFailures` import. Rewrite the file against the landed exports (`mergeReviewFindings` without `pinned`, `mergeVarietyFindings`, `verifyRenderedReview`, `requireMenuOpenEvidence`, `measuredStateFailures` — grep the script's exports first). Keep the asserts that still apply verbatim (photo halt names site+photos_path+entry, page_content halt, chrome blocked rows); delete `pinned`-map/module/profile cases; adapt `mergeReviewFindings` call sites to the 3-arg signature; where the file tested P2 merge behavior, replace with the landed merge semantics (design findings route into request merge, acceptance withheld). The committed `all-kind-review.test.ts` already covers merge/routing — do not duplicate it; keep this file about `mergeReviewFindings`/halt shapes.
2. `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (6340 lines): remove `applyReviewRepair` import and every case/assert that references it or the deleted `rendered-satellite-repair` subroutine/`profile-repair`/`design-review-profile` machinery (grep `applyReviewRepair\|apply-review-repair\|rendered-satellite-repair\|profile-repair\|design-review-profile\|measuredProfileFailures\|pinned_modules\|\.p2\b\|compared_with\|homepage-variety`); adapt surviving cases to landed shapes (P1-only reviews, `network-variety` naming, kind/state pairs). Delete cases whose entire assertion is deleted machinery; keep cases that still name real behavior, updating expectations.
3. `.claude/hooks/tests/check-satellite-live-replay.test.ts`: drop `p2`/`p2_coverage` fixture keys/asserts to match the new record shape (grep first; may already be clean).
4. Green commands: `bun test ./.claude/skills/test-audit-satellite-network/test/`, `bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts`, `bun test ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.test.ts`.
5. Every change is to a test file — commit needs `Test-Change:` trailers, one per changed test file, citing the landed contract commit range (fa2fcb8b0..1a005272f) as the source and naming what was removed/adapted.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (landed exports: `grep -n '^export' ...`)
- `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` (committed contract coverage — don't duplicate)
- The three files listed above
- `.claude/skills/_shared/libraries/satellite-review-records.ts`
- `ponytail.md`

## 4. Change list and needed interfaces

- Owns: `verify-rendered-review.test.ts`, `run-fixtures.ts`, `check-satellite-live-replay.test.ts`. Already-green files verified only.
- Lands first: W1–W3 committed (HEAD 1a005272f).

## 5. Do-not, reasons and exceptions

- Do not touch product code — if a landed export is wrong or missing, return a mismatch, do not patch the script.
- Do not delete assertions that still name real behavior — adapt them to the landed signatures.
- Do not duplicate `all-kind-review.test.ts` coverage.
- Restated: a mismatch returns to A with evidence; the exception is a revised brief.

## 6. Ordered steps

1. `grep -n '^export' verify-rendered-review.ts` and `grep` the three test files for stale names.
2. Rewrite `verify-rendered-review.test.ts` cases.
3. Clean `run-fixtures.ts` cases.
4. Clean `check-satellite-live-replay.test.ts` if needed.
5. Run the green commands; commit with `Test-Change:` trailers.

Advisory size: 3 files, under 45 turns (`run-fixtures.ts` is 6340 lines — expect most turns there).

## 7. Commands

- `bun test ./.claude/skills/test-audit-satellite-network/test/`
- `bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts`
- `bun test ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.test.ts`

## 8. Done-when, evidence and report

All commands green; only test files changed; commit with `Test-Change:` trailers.

Changed files and reasons: .claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts (rewritten to landed exports mergeReviewFindings/measuredStateFailures/requireMenuOpenEvidence and the network-variety findings shape), .claude/skills/test-audit-satellite-network/test/run-fixtures.ts (dropped repair-envelope/applyReviewRepair/profile-teeth/pinned-module cases; assignment findings became chrome; network-variety unit is unconditional at >=2 sites; staleness keyed to capture-manifest + site_package_hash; staged reviews write via writeSiteReview with a raw-JSON escape for the bogus-kind negative), .claude/hooks/tests/check-satellite-live-replay.test.ts (removed dead p2 fixture field)
Tests run: bun test ./.claude/skills/test-audit-satellite-network/test/ -> 75 pass 0 fail; bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts -> 25 pass 0 fail; bun test ./.claude/workspaces/seo/satellite-network/test/{homepage-chain-spine,phases-run-fixture-network,run-fixture-network}.test.ts -> 12 pass 0 fail; bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts with --only filters -> every verify-halt and prep case passes; the remaining failures are landed-contract bugs, not test debt (see M1/M2)
Known limitations: M1 cast-satellite-status-report/scripts/gather-network-state.ts:195 reads review.p2.filter on a P1-only parsed SiteReview -> TypeError inside verifyRenderedReview's runPerNetwork(status) call; every verify-pass fixture path crashes on it (gate accepts, envelope merge, variety acceptance, open-cycle, design repair request writes). M2 _shared/scripts/unit-outcomes.ts:339 kindFor keys on unit_type === 'homepage-variety' but landed prep emits 'network-variety' -> the variety unit is judged as rendered-review and can never reach 'complete', so evaluateAttempt/resume/drained-outcome fixture paths stay non-empty.
Unverified criteria: run-fixtures.ts verify-pass and drained-resume cases cannot go green until M1/M2 are fixed by the owning units; all assertions written against the landed contract are in place and blocked only on those product bugs.
