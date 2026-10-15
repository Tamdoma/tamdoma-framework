# Review A — coverage-page-inventory (fix-round review)

- Date: 2026-10-15
- Base: 5d171dbde47cc43fa182912b6259cc2fbe6054cf
- Reviewed head: 21d20f44a (fix commits f528a2dd1, re-captures ccfafc924,
  000355555, d736347ab, citation commit 21d20f44a)
- Reviewed: repair diff against round-1 findings; fix-round artifacts
  (report.md fix-round section, plan.md corrections dated 2026-10-15).

## Round-1 findings disposition

| Finding | Disposition |
|---|---|
| A F1 (driver line) | Repaired: `test:audit-design-impeccable` restored to `run-fixtures.ts && bun test ./.claude/skills/test-audit-design-impeccable/test/`; `capture.ts` added to `skills:typecheck` (plan D10's home). Verified in package.json lines 28 and the typecheck list tail. |
| B F1 (cross-segment match) | Repaired: `phraseMatchesPath` accepts only same-segment consecutive words; `segStart`/`segEnd` removed with the dead branch. `service-page-coverage.md:93` already specified the stricter rule, so code now matches its contract. |
| B F2 (missing facts → unresolved) | Repaired with a narrowed guard: eligibility facts (`status_code`, `content_type`, `indexability`) missing route to `unresolved` before `!live`; other `incomplete` facts still fall through — see N1. |
| B F3 (replay restored pack) | Repaired: `seedTechPack` derives the pack — real `build-slice-technical-pack.ts` then real `select-technical-pack.ts select` + `verify`, manifest rewritten with derived root/sha. Recorded `tech-pack/` files remain as provenance only. |
| B F4 (docs truthiness) | Repaired: both render docs now gate on `coverage_baseline` field presence. |
| B F5 (seed gate untested) | Repaired: spine test `analyst taxonomy seeds the zero cluster; a non-analyst flag never does` loads the recorded target-resolution manifest, runs real rebuild + mapper + coverage; `default` arm emits no seed, `analyst` arm does — flag is the only difference, JSON asserted not prose. |

## Re-capture sanity

`ac repair` in both analyses now records `unavailable` with reason
`unclear-mark:/air-conditioning/repair/` — the corrected matcher drops that
page from the count, so the live session's unclear mark lands "on other"
and vetoes. `heating repair` in analysis-second records `zero` with no seed
(not-live matches present). Both are the true live outcomes under the fixed
machinery, not stale expectation drift.

## Verification evidence

- `bun run test:backlink-coverage` — 27/0
- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — 41/0
- `akrogon run-check --name cheap` — pass (log
  `implementation/check-cheap-1792036300660-3974325.log`)
- `akrogon run-check --name rest-b` — 44/44 scripts, zero `(fail)`
- `akrogon verify` — leaf receipt green on `d736347ab`; citation commit
  `21d20f44a` carries an identical tree
- Red-before-green: F1/F2 reproduction tests were shown red on `61a1ee424`
  (`one`/`zero` received) and pass on the repair head; the F5 test's
  `default` arm is the deliberate break inside the committed test.

## Nits

- **N1 — `missingEligibility` omits `canonical` on the `!live` arm.** A
  matched dead/redirected page with a *conflicting* canonical lands in
  `not_live_pages`, while review-B F2's row class ("missing eligibility or
  conflicting canonical → `unresolved_pages`") reads the same row as
  unresolved. Deferred because: the narrow guard is the more defensible read
  of criterion 2's "could move the count" — a page already known not-live
  can never lift a count, so routing its cosmetic `incomplete` facts to
  `unresolved` would veto `zero` clusters that could not have moved (the
  recorded `/air-conditioners/` 301s would have vetoed `ac repair` before
  any mark). Promotion evidence: a brief or B-spec reading that dead rows
  with conflicting canonicals must be listed `unresolved` rather than
  `not_live` (add `|| fact === "canonical"` and re-capture).
- **N2 — `service-page-coverage.md` line 101 still reads unconditionally**
  ("non-empty `incomplete` → `unresolved_pages`") though line 100's
  not-live carve-out already had the same ambiguity before this round. The
  code's precedence has always carried the interpretation; a one-line
  precedence note would end the drift, but doc wording is not blocking
  evidence.
- Round-1 nits (marks pathname case-sensitivity, marks-file whitespace)
  unchanged by this round; still deferred for the reasons recorded in round
  1.

## Verdict

`nits` — all six round-1 findings repaired with green proof; remaining
items are interpretation/deferred edges, no blocking defect found.
