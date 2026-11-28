# Implementation report: satellite-pages-derive-currency

Serial-solo run (plan wave rule: every wave holds one unit), no workers, no delegation.

## Base and head

- Base: `32ce6d03d3e19726e3c4ad1733a4389f4db22cb8` (origin/main after the opening refresh; rebase moved the leaf from `6f9bc0712d` cleanly, no conflicts)
- Committed head: `2b6d9ba729211bf70df7ef449e59b9a1c4984c1d` over test commit `d0b2a22d32` (the rebase of planning's `9499cf68cc`)
- Refresh: one, at pass start, prior head `9499cf68cc` → new head `d0b2a22d32`; a second fetch before verify confirmed no movement

## Changed files and reasons

- `.claude/skills/_shared/libraries/satellite-page-unit.ts` (new): the zero-import field predicate `hasPageUnitFields` plus `NON_PAGE_UNIT_TYPES`, per D1/D2 — committed from `implementation/prototype/satellite-page-unit.ts` verbatim.
- `.claude/skills/_shared/libraries/page-evidence.ts`: `isSatellitePageUnit` keeps its skill guard and calls the predicate (K2); private `NON_PAGE_UNIT_TYPES` removed.
- `.claude/skills/_shared/scripts/unit-outcomes.ts`: `revisionsMatch` gains `(manifest, manifestDir)` and the derived branch — complete ordinary records whose manifest unit matches the predicate drop byte equality and stay current while `domainCheck` passes on live bytes; `readOutcomes`/`transferInventory` pass the request manifest and dir (K3/K4). One refinement beyond the prototype diff: a null `unitSlug` flows into `checkPageEvidence` (failing `slug_mismatch`) instead of dropping `pageEvidence` to undefined — same inputs `evaluateUnits` pins at recording, so the re-check never skips a leg the original check ran (implementation note, no locked decision affected).
- Test file `.claude/hooks/tests/satellite-page-currency.test.ts` was already committed red-first at planning (`9499cf68cc`, rebased to `d0b2a22d32`); no test edit during implement.

## Docs

Plan's doc line confirmed: grep over `.claude/docs/`, `write-satellite-batch/`, `write-satellite-content/`, `write-review-copy/`, `test-rendered-satellite-batch/`, `log-facts-contract.md` for byte-equality/pending-after-rewrite claims finds nothing; no doc edited.

## Proofs

- Criterion 1 + 2 (one test file proves both): `akrogon run-check --name implement-criterion-proof-final -- bun test ./.claude/hooks/tests/satellite-page-currency.test.ts` → `check implement-criterion-proof-final: 0 implementation/check-implement-criterion-proof-final-1795565376301-2128761.log`, 3 pass 0 fail, on head `2b6d9ba729` — red-first evidence at planning (`check-plan-red-on-main`, fails exactly on the two rewritten rows reading pending) plus violation demos V1/V2/V3 in the same folder.
- `akrogon verify` on the committed head: `verify leaf 2b6d9ba729211bf70df7ef449e59b9a1c4984c1d: green`, cheap receipt `implementation/check-cheap-1795565400997-2129570.log`.
- Neighbor suites were green at planning on the identical diff (`check-plan-neighbor-suites: 0`, 437 pass 0 fail); the only post-planning code change is the null-slug refinement, exercised by nothing new — the criterion proof reran green after it on the final head.
- Typecheck: `bun run hooks:typecheck` green. All commands seconds; no minutes-plus command ran, no paid or live stage exists in this leaf.

## Criteria

1. Rewritten satellite pages stay current; exactly the brief-changed and hand-edited units pending — proven by `satellite page currency (K7) > rewritten pages stay current...` (five units recorded complete through real `evaluateAttempt` with body/evidence/page writer logs; r1 review-style rewrite, r2 repair-style rewrite exercising `disclaimer_body_sha256`; sync + `unfinishedUnits` exact).
2. Not-current cases and byte-equality preservation, each a deliberate break — proven by the two `satellite page currency deliberate breaks` suites (unreadable page/evidence/body, slug/generation/hash corruption invisible to byte equality, input drift; non-page, non-satellite, ordinary-lane and no-manifest-unit records keep byte equality).

No known limitations beyond plan.md's preserved one (`disclaimer_body_sha256` pins the session body by design). No operator blockers, no missing credentials, no `merge_checks` run.

## check.fix repair (2026-11-25)

Handed to A in `review-B.md`: F1 (same defect as review-A Fix 1), F2, F3. All three repaired in one product commit; the added cases committed first.

- Test commit `0666a82c4b` (before product, with `Test-Change` trailer): adds the `review_only` rewrite row to the K7 currency test, the title-only non-satellite corruption, and the EISDIR rows; red on the unfixed head: `check checkfix-cases-red-before-repair: 1 implementation/check-checkfix-cases-red-before-repair-1795565780332-2262362.log` — all three suites fail exactly on the new coverage.
- Fix commit `35c7dffc45` (before head `2b6d9ba729`): `revisionsMatch` derives for `kind ordinary | satellite-update` (artifactPath mirroring `evaluateUnits`), only when the record's `artifact_revision` pins the evidence key (the granting check actually ran), with soft artifact reads.
- Deliberate-break validation per fix: reverting each of the three repair elements singly fails exactly its own suite (F1-violation → K7 currency red; F2-violation → byte-equality regression suite red; F3-violation → not-current suite red), the other two green.
- Proofs on head `35c7dffc45`: `check checkfix-criterion-proof-final: 0 implementation/check-checkfix-criterion-proof-final-1795565848875-2281842.log` (3 pass); `check checkfix-neighbor-suites: 0 implementation/check-checkfix-neighbor-suites-1795565846296-2280296.log` (451 pass 0 fail over the outcome/body-binding/assembly/finalize/verify/update suites); `akrogon verify` → `verify leaf 35c7dffc45b1f5146ad2ef79aa9a2b9df8f285f3: green`, cheap receipt `implementation/check-cheap-1795565872227-2282084.log`. All commands seconds.
- Base unchanged `32ce6d03d3` (main did not move during the repair). Committed head `35c7dffc45b1f5146ad2ef79aa9a2b9df8f285f3`.
