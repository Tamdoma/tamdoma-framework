# Review A: read-pages-from-plan

Base: `bc8ea675504d0919e0cdb637e8ec04a5d767a5f3`. Reviewed head: `490ae4df24877302fcdc44316a52890cf72912a8`. Diff: 3 files, 87 insertions / 10 deletions (one test file, two one-purpose product edits).

## Verification evidence read

- plan.md, design.md, brief.md, implementation/report.md all read in full.
- Criterion proofs on the reviewed head (from report.md, logs spot-checked): `check rpf-c1-final: 0 implementation/check-rpf-c1-final-1795623951567-4048432.log`, `check rpf-c2-final: 0 implementation/check-rpf-c2-final-1795623951883-4050463.log`, `check rpf-replay-final: 0 implementation/check-rpf-replay-final-1795623952324-4052884.log`; whole-file `check rpf-ia-spine-full: 0` (197 tests); `akrogon verify` leaf green (`verify setup: 0`, `verify cheap: 0`). Red-at-planning logs exist for both new cases and the deliberate byte break; the break edit is absent from the diff as required.
- Test-before-code order holds: `63af542467` (tests) precedes both fix commits; the fix commits touch no test file, so no further `Test-Change` trailer is owed; the test commit carries one.
- Report completeness: commits, per-pick lane runs, base/head, refresh record (no-op both times, correct — branch never moved), limitations, worker evidence all present. No paid activity anywhere, matching the leaf's empty grants.

## Judgment against plan, brief, design

- D1: `buildReport` pairs `{read, savedRead}` through the existing `byId` lookup and writes `pages: read.pages` (the plan entry). Counts, `skipped`/`unread` derivations and `file`/`status`/`failure` sourcing are unchanged. Reference reuse instead of a copy is correct: both serialization paths go through `toYaml` of the same values; no mutation is reachable. Minimal diff, matches the plan exactly.
- D2: `readInputs` overrides `pages` at the single load point, so every consumer (`readHolding`→`cityBand`/`unread`/`suggestionsDue`, `entryProblems` `readsOf`, `homeReads`, geo) reads plan pages with zero consumer edits — exactly the design's one-home argument. `homeReads` untouched, honoring the sibling-leaf line.
- D3 verified independently: grep over `.claude/skills/**/*.ts` for `readReport`/`readSavedRead` consumers — `plan-units.ts` reads only `query`/`place`, `wireframe-evidence.ts` reads only `results`/`status`; no other reader of saved-file `pages` exists. The plan's answer to the design's open question is accurate.
- Locked surfaces respected: `savedReads`, `buildRead`, shapes unchanged; no saved-file migration (signpost 8a); no test restating frozen behavior existed or was needed.
- Tests: real CLI boundary for both (`report-reads.ts` via `spawnSync`, `plan-pages.ts` via the same); no mocks of the unit under test; hand-written run folder is an allowed edge input. `[rpf-c1]` pins exact list equality with the added page first (catches sorting/substitution/dropping), `[rpf-c1-bytes]` is whole-Map byte equality (catches adds, deletes, rewrites — the deliberate-break red at planning proves it), `[rpf-c2]` exercises every consumer surface the criterion names (band evidence, suggestions_due both directions, unread both directions). Fixture guards prove the divergence exists, so the tests cannot pass vacuously. New behavior shows red-before/green-after as required; byte-identity shows the deliberate-break red.
- Criterion 3: replay test unchanged and green; the drift-blindness gap is recorded in plan D5 as the brief's own proof assignment — not a defect.
- Docs: opened `write-report.md`, `SKILL.md` (arch-extract-competition-data), `detection/competitors.md`, script headers, `kit/contracts.md`. No documented behavior changed: no document states that report entry pages are frozen at read time, and the pipeline descriptions stay true. No `AREA.md` in the diff. One line: no documented behavior changed.
- Model-choice scan: nothing in the diff decides pass/fail by model-written text or a sourceless count; all assertions are enumerable facts with one right answer. No model-choice criterion exists in this leaf.
- Lessons: no `LESSONS.md` line touched; nothing to judge there.

## Findings

No Fixes. No Nits.

One observation recorded for completeness, not a Nit: the `[rpf-c2]` beta assertion pins `reads: [betaAnts, betaAnts]` (the duplicated id a shared read produces today). This is accurate current behavior, consistent with the suite's exact-pin style, and the duplication is truthful evidence that both service pages resolve to the one read.

## Verdict

ready

## 2026-11-25 — re-check after check.fix (red-merge handoff)

Reviewed head: `519043f1863206b7394cc5b75d605ae209997883` (rebased). The check.fix pass added zero commits: `git range-diff bc8ea67550..490ae4df24 89a142e847..519043f186` equates all three leaf patches one-to-one, and the diff stat is byte-identical (3 files, 87 insertions / 10 deletions). Main's intervening commits — including the operator's `89a142e847` retry fix — are not reviewed as repair. The initial review's findings apply verbatim: no Fixes, no Nits.

The check.fix evidence is complete per the red-merge rule: implementation/report.md carries the recorded command and failing output (`check-verify-1795625261850-498501.log`), the rejected run's base `9fc908d221a431b3377fb78eb37c9abf66d7e5f9` and top `89babd12b212db6d97c673c6a9ab36c93d8aef90`, and the green reproducing rerun `check rpf-checkfix-repro: 0 implementation/check-rpf-checkfix-repro-1795627712762-3831805.log` with rerun base and head. No product repair occurred, so no red-on-rejected-head proof is owed. Done-criterion proofs rerun green on the rebased head (`rpf-c1-checkfix`, `rpf-c2-checkfix`, `rpf-replay-checkfix` all 0) and `akrogon verify` is green on `519043f186`. B's Nit (supplemental url-rule count 20+5 skipped vs the report's "25 tests") is unaffected by the rebase and stays a Nit: it misstates supplemental evidence only, no planned proof or configured check is suppressed by the pre-existing suite skip.

Verdict: ready
