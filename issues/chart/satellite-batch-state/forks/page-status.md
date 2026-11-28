# Page status across lawful rewrites (#872)

## Question

Q1. When a passing satellite copy review or a passing repair round rewrites a page through `assemble-page.ts`, how does that page unit keep reading `complete` in the content lane, so a later targeted rewrite re-dispatches only the chosen pages?

- (a) Derive: for a satellite page unit, a stored `complete` record is current while the page passes `checkPageEvidence` and its `input_revision` still matches; byte equality with the writer-time `artifact_revision` is dropped for this unit kind only. Review, repair and operator assembly write nothing to the store.
- (b) Notify: the satellite before record stores page and evidence hashes, `supersedeReviewedPages` handles the satellite lane, repair completions also record into the content store, and the in-review `finalize-network.ts` sync stops writing `pending`.

### Carries

- Signposts (forks/signposts.md): 2a carried (one home per fact, status from the content a unit owns; one executable contract every side imports; hooks keep hard safety and spend guards only; a test exists only as a done-criterion's proof; no limit raise as a fix; new walks only, no migration code), 3a (re-decide earlier rejections on new evidence), 4a (fix at the producer), 7a (the page is the content lane's unit).
- Earlier rejection to re-decide under 3a: `issues/chart/review-copy-cost/forks/writer-outcomes.md` Taken rejected "relaxing revisionsMatch (shared by four batch lanes)" for the website lane.
- Related: forks/review-binding.md, forks/review-loop.md.
- N1 declined: synthetic fixtures only. N2 declined: #872 charted from its report.

## Findings

Map facts M1-M4 and M6 in slots/map-merged.md. Blind notes slots/page-status-B.md, slots/page-status-C.md; merged slots/page-status-merged.md (A,B,C picked (a)); rebuttals slots/page-status-rebuttal-B.md (D1 fail-closed scope, D2 cadence-capture switch, D3 no transferInventory proof), slots/page-status-rebuttal-C.md (1 triage claim wrong, 2 body file in proof, 3 keep skill guard); final shape slots/page-status-final-shape.md; checks slots/page-status-final-check-B.md (P1 predicate module, P2 assembly needs the evidence draft hash), slots/page-status-final-check-C.md (none).

Research: better-than-training · repo code 2026-11-24 (`unit-outcomes.ts` `revisionsMatch`, `readOutcomes`, `domainCheck`, `evaluateUnits`; `page-evidence.ts`; `verification-gates.ts`; `residue-triage.ts`; recorded writer log fixture) · practitioner: Kubernetes design principles and Mokhov, Mitchell, Peyton Jones "Build Systems à la Carte" (B) · status of an output edited by design is read from the output's own check, not a stored hash · made (a) the recommendation.

## Taken

A's pick under full autopilot, 2026-11-24, not operator words: 1a Derive. Signposts 2a (status from the content a unit owns, one contract, hooks keep hard safety only, no migration) and 4a (fix at the producer: `revisionsMatch` is where the false pending is made).

A stored `complete` record of a satellite page unit is current while the check that granted `complete` (`domainCheck`, including `checkPageEvidence`) passes on disk and `input_revision` matches. Byte equality with stored `artifact_revision` is dropped for every key of such a record, the body file included. Body-file consistency with the page stays the build's `assertBodyBindings` check. "Complete" means the writer need not run again for this page; review freshness is forks/review-binding.md's fact.

Binding decisions:

- K1 Only `complete` records of satellite page units take the derived rule; other records and every other lane keep byte equality.
- K2 One exported field predicate over the manifest unit (`evidence_path` under `/04-content/evidence/`, `unit_type` not in `NON_PAGE_UNIT_TYPES`), exported from a module with no load-time work. `page-evidence.ts` imports it; `isSatellitePageUnit` keeps its `skill === 'write-satellite-batch'` guard and calls it; `revisionsMatch` calls it and loads `page-evidence.ts` only after it matched. No new `UnitKind`, so stored records heal.
- K3 `revisionsMatch` calls the same `domainCheck` `evaluateUnits` calls; `readOutcomes` and `transferInventory` pass the request manifest and its dir; paths resolve through `resolveDeclaredPath`.
- K4 A page unit whose page or evidence is unreadable, or whose check fails, reads not current. A record with no manifest unit keeps byte equality, as today (the repair receipt store depends on this).
- K5 `run-satellite-cadence-capture.ts` `dropStaleOutcomeRecords` keeps its raw hash comparison (Off route).
- K6 The repair receipt store stays as it is.
- K7 Proof: one deterministic boundary test, no session or paid run, red first on main. Five page units recorded complete through `evaluateAttempt`, with writer logs listing body, evidence and page in `units[].outputs[]`; two rewritten as the review and the repair (body edited, the evidence draft's `anchor_judgments_body_sha256` (and `disclaimer_body_sha256` when present) set to the new body hash, then real `assemble-page.ts`); one brief changed; one page file edited without assembly; one untouched. `batch-lane.ts sync` and `unfinishedUnits` report exactly the brief-changed and hand-edited units pending. No `transferInventory` assertion.
- Accepted triage dispositions on a rewritten page are voided by `runArtifactsCurrent` under either option; that stays.

Rejected: 1b Notify (misses rewriters without a completion event such as operator assemble commands; a supersede chain that breaks on one missed notify; grows the completion hook against 2a; the in-review sync runs before the hook; repair handoffs would dual-write while `advance-phase.ts` and `gate-repairs-adapter.test.ts` pin the receipt store; walks in flight stay pending).

Earlier rejection re-decided (signpost 3a): review-copy-cost/forks/writer-outcomes.md rejected relaxing `revisionsMatch` for website pages, which own no binding. Here the byte check is replaced by the check that granted `complete`, scoped to satellite page units.

Standing dissent: none.

## Charting proofs

- CP1 (free, local): `bun test ./.claude/hooks/tests/unit-outcomes.test.ts ./.claude/hooks/tests/unit-outcome-spine.test.ts ./.claude/workspaces/seo/satellite-network/test/body-binding.test.ts ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`. framework 5351fc6f3f, bun 1.4.5, 2026-11-24, door seat A t1xr, no credential, temp dirs only, no cleanup needed. Result: 209 pass, 0 fail. Limits: current code only. Byte equality still holds, so a rewritten page reads pending today (the K7 case is red first by design, not run).
