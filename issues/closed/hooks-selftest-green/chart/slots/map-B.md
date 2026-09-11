# Territory map — slot B

Intake: fix two failing `test-phase-actor.ts` cases so `hooks:selftest` can move from `advisory` to `checks` in `issues/config.yaml`; import the legacy `issues/open/*.md` reports about hooks.

## Scope read

Two workstreams sharing one surface:

1. **Selftest green + promotion.** `test-phase-actor.ts` fails twice because the real `local-business-website` blueprint declares `info-gathering` as `actor: system` while the test expects `user`. The flip landed in 485c6835e with no explanation in its message or learnings file.
2. **Legacy import.** ~12 candidate reports in `issues/open/`, two of them self-marked Fixed, one of them (`user-phase-agent-transcription`) the probable reason the flip exists.

## Material forks

- **F1 — Source of truth for the `info-gathering` actor.** Three positions exist in the tree right now: the test expects `user`; the blueprint says `system`; the inference rule (`manual` + `checkpoint: true` → `user`, phase-actor.ts:182) would produce `user` if the explicit field were removed. Sibling blueprints split: `national-brand-website` and `ecommerce-website` leave `info-gathering` undeclared (inferred `user`), `advertising-landing-page` declares `actor: user` explicitly. `local-business-website` is the only blueprint pinning `system` on this phase. Whichever side is edited decides whether 485c6835e was policy or workaround.
- **F2 — Reverting the flip reinstates the reported block.** `actor: user` activates two independent gates: `user-phase-write` blocks writes under `/.spec/shared/business/` (validate-orchestrator-work.ts:151) and `user-phase-gate` blocks all Agent/Skill spawns (user-phase-gate.ts:43). The transcription report only complained about writes; a revert also re-blocks spawns during info-gathering, a second effect the report did not ask for. Keeping `system` removes both gates' protection over user-owned business data.
- **F3 — The `&&` chain hides the real failure count.** `hooks:selftest` is one `&&` chain; `test-phase-actor` is 9th of ~50 files. `test-user-phase-gate.ts` (12th) asserts `actor === 'user'` on the real blueprint at line ~97 and has never run since the flip. "Two failing cases" is a lower bound, not the scope.
- **F4 — Where selftest lands in `checks`.** Options: a named check beside `parity`/`contracts`, or folded into the `test`/`test_changed` aggregates. The aggregates are what merge-time gates actually invoke; adding a named check without touching aggregates may leave the promotion cosmetic.
- **F5 — Import boundary and the two Fixed reports.** `async-agent-declared-output-window` and `pending-log-path-mismatch` carry Fixed urgencies — importing them as open work would dispatch already-shipped fixes. `pending-log-path-mismatch` also leaves a residual observation (duplicated path normalizer in validate-orchestrator-work.ts) that is not the fixed bug. Boundary candidates like `self-test-flake-issue-master-watchdog` (selftest-adjacent, not in the intake list) need an in/out call.
- **F6 — Fix and import are coupled through one report.** `user-phase-agent-transcription` is both an import candidate and the likely root cause of F1. If the blueprint reverts, that report stops being backlog and becomes the carrier for the real fix (its recommended direction: a `delegable` flag or operator-instruction allowance). Sequencing — import first, fix first, or decide F1 before importing that one report — changes what the leaf contracts say.
- **F7 — One chart or two.** The selftest fix is leaf-sized with a knowable destination; the import is a ~12-report batch needing grouping, dedup, and possibly several issues. Different speeds and destinations argue for separate charts; F6 argues for deciding the actor question before either handoff.

## Practitioner questions

- **Q1** Was the actor flip in 485c6835e deliberate policy or an undocumented workaround? The commit message covers posttool-agent and batch_id; the blueprint hunk is unexplained.
- **Q2** Should `info-gathering` be user-owned with a delegation mechanism, or system-owned? This is the real decision; the test-vs-blueprint edit is its mechanical consequence.
- **Q3** If `local-business-website` keeps `system`, do `national-brand`, `ecommerce`, and `advertising-landing-page` follow for consistency, or is the divergence intended?
- **Q4** Does "blocking" mean a named `checks` entry, inclusion in `test`/`test_changed`, or both?
- **Q5** Do the two Fixed-marked reports get imported for the record, imported as residual-work-only, or skipped?
- **Q6** Is `self-test-flake-issue-master-watchdog` in scope for "reports about hooks"?
- **Q7** Does the transcription report land as a leaf before the actor decision, or does the actor decision land first and reshape that report's contract?

## Pitfalls

- **P1** Declaring selftest green after fixing two asserts without running the full chain — everything after `test-phase-actor` is currently unexecuted, including `test-user-phase-gate` which asserts the opposite actor on the same blueprint.
- **P2** Editing the test to expect `system` codifies the workaround and leaves `local-business-website` as the sole blueprint where `info-gathering` is not user-acted, with no doc trail.
- **P3** The synthetic fixture (`writeSyntheticWorkspaceBlueprint`) still carries `actor: user` under the same blueprint name — a frozen copy of pre-flip state. If the blueprint stays `system`, the fixture silently diverges from the real file it mimics.
- **P4** Reverting the blueprint hunk wholesale vs. the actor line only: 485c6835e also added the `batch/batch-writer` subroutines declaration in the same hunk region; a blunt revert drops an unrelated correct change.
- **P5** `hooks:verify:core` (package.json:95) already includes `hooks:selftest`, so the repo's own verify chain is red today independent of the akrogon advisory listing — the promotion is not the only consumer of this fix.
- **P6** Importing Fixed reports as open leaves dispatches already-merged work; importing them with only the residual normalizer-duplication note changes their subject.
- **P7** Dedup compares legacy repo-relative paths against chart-intake provenance, not body substrings — no charts exist yet, so all candidates are new, but the verbatim-copy-under-source-heading rule still applies at intake.
- **P8** The inference rule means removing the explicit `actor` field is not neutral: `manual` + `checkpoint: true` infers `user`, so "delete the line" equals "revert to user," not "unset."
