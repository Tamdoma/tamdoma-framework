# Plan: repair-before-halt

Synthesis, slot A. Debate off (`debate: "no"`); planned directly from brief and design. Design decisions Q1-Q6 bind; nothing below reopens scope.

## Decisions

- **D1: Rule placement.** One repair rule in `common-boilerplate.md` HALT Protocol. Acceptance Criteria Template failure line and Dispatch Contract each point to `#halt-protocol`; neither restates it. `halt.md` gets an orchestrator-side producer-defect section that references the same rule. Local text that sends an agent-produced defect to the operator or bars its rerun is removed or rewritten.
- **D2: Repair test (verbatim contract for the rule text).** Repair before HALT when all four hold: (1) the defect is in an artifact produced by an agent of this blueprint, in this or an earlier phase; (2) the inputs that fix its meaning are on disk and authoritative; (3) the repair needs no new fact or decision; (4) the repair is safe: it runs before any outside change or is an established resumable step. HALT naming the producer when the repair would void an accepted, closed phase, or when it is unknown whether the operator edited the artifact.
- **D3: Bound and exhaustion.** At most 2 repair rounds per check per artifact, one budget shared by the skill's own rounds and the orchestrator's re-dispatches. A returning identical finding ends the rounds early. Each round is recorded in the execution log (orchestrator rounds land on the re-dispatch's dispatch record). Exhaustion is `HALT: INCOMPLETE` carrying each round's findings plus the operator-supplied input still missing or "none". Exhaustion never counts as acceptance. `BLOCKING_ERROR` means a cause the agent cannot supply.
- **D4: Recheck.** Rerun the same check on the repaired artifact, plus every freshness or binding check the repair invalidates. A producer's assurance or an old receipt is not a recheck.
- **D5: Orchestrator step order.** The `halt.md` producer-defect step runs before the missing-input steps for every HALT (including a `MISSING_INPUT` naming an agent-produced artifact) and is also entered from `orchestrator.md`'s "Step ends with problems" route when the failed step's artifact is agent-produced. It contains: read the round records already in the failed dispatch's log (an `HALT: INCOMPLETE` from the rule is already exhausted); when rounds remain and the test holds, re-dispatch the producer with the finding on a fresh handoff and fresh `log_path`; re-dispatch the halted skill only when it is a different, unfinished operation; on exhaustion enter missing-input steps only for a named missing input, otherwise report through residue triage with its rounds.
- **D6: Record supersession.** A producer re-dispatch of a different skill needs no superseding record: the supersede rule is same-skill only (`halt.md`: "a later same-skill dispatch supersedes it"). The producer's re-dispatch lands on its own dispatch record; when the producer is the halted skill, that re-dispatch is the superseding dispatch. Open question resolved: no.
- **D7: Cadence retried code-and-detail pairs.** The caller retries only refusals raised before the engine's first write whose remedy is a corrected `drip-proposal.json`: `MISSING_INPUT` only when the detail names `drip-proposal.json`; `NETWORK_ID_MISMATCH` only when the detail starts `proposal network_id`; `PROPOSAL_INVALID`; `PROPOSAL_BINDING_MISMATCH`; `PROPOSAL_SITE_MISMATCH`; `PROPOSAL_PERSONA_MISMATCH`; `PROPOSAL_PAGE_UNKNOWN`; `SELF_TARGET_INTERNAL_LINK`; `SELF_REPLACEMENT_DILUTOR`; `BANNED_DOMAIN_TARGET`; `SATELLITE_SIBLING_TARGET`; `UNKNOWN_CANDIDATE`; `RECENCY_VIOLATION`; `CAP_OVERFLOW`; `TITLE_COLLISION`. Stays with the operator: `MISSING_INPUT`/`INVALID_INPUT`/`NETWORK_ID_MISMATCH` at any other detail (CLI, config, ledger, citations, persona, sitemap, page bodies); `CONFIG_HASH_MISMATCH`; `UPDATE_BASELINE_MISSING`; `UPDATE_BASELINE_MISMATCH`; `PUBLISHED_PAGE_MISSING`; `UPDATE_CYCLE_OPEN` (already a named receipt status); `DRIP_APPLY_FROZEN_LEDGER`. Exactly one receipt is built, from the final engine run.
- **D8: Write-boundary evidence.** `updateNetworkLedger` runs the mutate callback inside the lock before `writeJsonAtomic`, and `drip-cadence.log.jsonl` is appended only after all validation, so a refusal before the first write leaves `ledger.json` and `drip-cadence.log.jsonl` byte-unchanged. `applyCadenceCommit`'s `PROPOSAL_BINDING_MISMATCH` and `UPDATE_CYCLE_OPEN` also raise inside the mutate callback, so they never write either; `UPDATE_CYCLE_OPEN` still goes to the operator.
- **D9: Forms-provision split.** Prep derives `key` and `owner` itself (subroutine key construction; `integrations/formspark/input.ts` raises `invalid-key`, `invalid-owner`, `duplicate-key` on those fields). A malformed key or owner that prep derives is repaired and revalidated under the repair rule before the `FORMSPARK_INPUT_PROBLEMS` halt. Problems read from `goals/conversion.md` (missing or unclear purpose, recipients, attachment-field declarations) remain operator halts; no partial create.
- **D10: Backlink repair placement.** The repair sits in `whole-skill-analysis.md` (it calls `build-disavow.ts` and `diff-vs-prior-run.ts` directly at steps 13-14) and `disavow-tail-build.md` step 6: a refusal caused by an artifact an earlier step of the same route wrote reruns that step and the refusing step under the repair rule before the HALT propagates. `diff-vs-prior-run.md` step 3 keeps only the hand-edit ban (hand-editing pulled run files or the prior pack stays forbidden); the "do not retry" wording is deleted.
- **D11: Provider finalize repair.** `build-providers-file.md` step 4: a refusal whose remedy is a corrected agent-written observation, pool or provider record (the `PROVIDERS_GBP_INVALID` corrected-or-null observation remedy, schema-invalid provider records) returns to the step of the same skill that wrote it under the repair rule; "do not retry, patch inputs, or re-rank" is deleted. `dilutor-fit.md` step 1: a `DILUTOR_FIT_PREVIEW_FAILED` whose remedy is a corrected pool or provider record goes back to the producing step; "fix the pools or providers, never the fit. Surface it verbatim and stop" is rewritten. Ranking decisions and genuine sourcing shortages still stop.
- **D12: Purchase-facts repair.** `check-purchase-facts.ts` exit 1 against a readable, complete record re-emits `inputs.purchase_facts` verbatim and reruns the checker under the repair rule; the spec is rewritten to `status: failed` only if the mismatch remains after the bound. Exit 2 (usage or input error) is routed by its cause, never labelled `PURCHASE_FACT_MISMATCH`.
- **D13: Proof scope (Q6).** No paid run. The claim is "the instructions direct repair and no text forbids it", proven by doc-boundary pins in the new test file. Criterion 6 is a code property proven at the engine's real CLI boundary.

## Read first

- `docs/reference-index.md` (grounding index)
- `.claude/skills/_shared/common-boilerplate.md` — HALT Protocol at `{#halt-protocol}`, Acceptance Criteria Template `{#acceptance-criteria}`, Dispatch Contract `{#dispatch-contract}`
- `.claude/workflow/orchestrator/halt.md` — Scope line, Missing-Input HALT steps, Missing Business Records STEP 5 (fresh handoff + `log_path` precedent), HALT Handling Flow
- `.claude/workflow/orchestrator.md` — Runbook Trigger Map rows "Skill returns HALT" and "Step ends with problems"
- `.claude/workflow/orchestrator/residue-triage.md` — Scope
- `.claude/skills/admin-satellite-publish-cadence/SKILL.md` — steps 3-5, Must Not
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` + `scripts/proposal-inputs.ts` — refusal codes, write boundary
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `updateNetworkLedger` lock/mutate/write order
- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` + `integrations/formspark/input.ts` — problem kinds
- `.claude/skills/test-audit-backlink-portfolio/subroutines/{phases/whole-skill-analysis.md,analysis/disavow-tail-build.md,analysis/diff-vs-prior-run.md}`
- `.claude/skills/arch-discover-providers/subroutines/finalize/{build-providers-file.md,dilutor-fit.md}`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` + `scripts/check-purchase-facts.ts` — exit codes 1 vs 2
- `.claude/hooks/tests/business-record-lane.test.ts` — style for the new doc test
- `learnings/LESSONS.md` — doc-rewrite vs verbatim selftest; leaf artifacts live in the registered checkout's issues/ tree

## Open questions resolved

- Producer re-dispatch supersede record: no — D6.
- Cadence retried pairs: D7 (read from `run-drip-cadence.ts` and `proposal-inputs.ts`).
- Hook/script assertions on routing-table text: none found. `business-record-lane.test.ts` asserts only `MISSING_BUSINESS_DATA`, `PRODUCT_RECORD_MISSING`, and the lane skill name in `halt.md`; `run-residue-triage-proof.ts` names `residue-triage.md` by path, not wording. Recorded transcripts containing "When in doubt, HALT" stay untouched by design. `checks.cheap` at implement time is the drift net for scans and verbatim pins.
- Forms-provision derived problems: key and owner are prep-derived; purpose, recipients, attachment declarations come from `goals/conversion.md` — D9.

## Interfaces

No code interfaces change. Text contracts added:

- `.claude/skills/_shared/common-boilerplate.md` — the repair rule (D2-D4) inside `{#halt-protocol}`; a pointer line in `{#acceptance-criteria}` and `{#dispatch-contract}`.
- `.claude/workflow/orchestrator/halt.md` — a "Producer-Defect HALT" section placed before "## Missing-Input HALT", citing `common-boilerplate.md#halt-protocol`, listing only the orchestrator actions of D5; the Scope line broadened; the HALT Handling Flow updated if it would otherwise contradict the new step.
- `.claude/skills/admin-satellite-publish-cadence/SKILL.md` — step 4 retries D7's code-and-detail pairs through the canonical lane (fresh handoff and `log_path` for the producer re-dispatch, then the engine run again, within the bound); step 5 builds exactly one receipt from the final engine run; Must Not keeps the no-template and non-live bans without banning the rerun.
- `implementation/report.md` — records any criterion proof-command correction per the standing rule.

## File checklist

| Unit | Owned paths | Criterion |
|------|-------------|-----------|
| U1 | `.claude/skills/_shared/common-boilerplate.md` | C1, C2 |
| U2 | `.claude/workflow/orchestrator/halt.md`, `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/residue-triage.md` | C3, C4 |
| U3 | `.claude/skills/admin-satellite-publish-cadence/SKILL.md` | C5 (relies on C6 property) |
| U4 | `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` | C7 |
| U5 | `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md`, `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md` | C8 |
| U6 | `.claude/skills/arch-discover-providers/subroutines/finalize/build-providers-file.md`, `.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md` | C9 |
| U7 | `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` | C10 |

No unit shares a path, test resource, or ordering prerequisite. Waves: `W1 = {U1, U2, U3}`, `W2 = {U4, U5, U6}`, `W3 = {U7}`. Workers write only in the worktree; the leaf artifacts stay in the registered checkout.

Doc lines affected: none — no agent or human doc outside the owned paths names the edited wording (checked: `run-satellite-update-replay.ts` objectives, `context-loading-coverage.md`, `_shared/subroutines/**` reference the boilerplate without duplicating the rule).

## Tests written at plan time (committed before product edits)

- New `.claude/hooks/tests/repair-rule-text.test.ts` — literal-reference pins only (codes, anchors, filenames, numbers, deleted lines) for criteria 1-5 and 7-10, corrected under check.fix F1; criterion semantics are proven by the recorded instruction review, not wording pins.
- `.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts` — new describe `producer-fixable refusals write nothing (criterion 6)`: 13 cases covering all 15 retried code-and-detail pairs of D7, each asserting `ledger.json` and `drip-cadence.log.jsonl` byte-unchanged (sha256 before/after, log pre-seeded by a non-apply run).

## Criterion → proof

- **C1** (`HALT Protocol` rule text, "When in doubt" deleted, `BLOCKING_ERROR` redefined): `bun test ./.claude/hooks/tests/repair-rule-text.test.ts` — literal pins only (`HALT: INCOMPLETE`, `BLOCKING_ERROR`, the `2` rounds bound, `#halt-protocol` anchor, deleted lines). Boundary: the boilerplate file a citing SKILL.md resolves. Failure caught: rule section missing or the cited deletions surviving; criterion semantics rest on the recorded instruction review. Size: seconds. Red at plan time: `check repair-rule-text-red: 1` (18/18 fail).
- **C2** (acceptance + dispatch pointers, no restatement): same file, C2 describes — `#halt-protocol` present, bound text absent. Seconds. Same red log.
- **C3** (`halt.md` step order and content): same file, C3 describes — `## Producer-Defect HALT` precedes `## Missing-Input HALT`, cites `common-boilerplate.md#halt-protocol`, names `log_path`, never restates the bound; old scope line gone. Semantics rest on the recorded instruction review. Seconds. Same red log.
- **C4** (orchestrator routing + residue Scope): same file, C4 describes — "Step ends with problems" row references `halt.md`; residue Scope names producer-defect remainder. Seconds. Same red log.
- **C5** (cadence retry text): same file, C5 describes — all 15 retried refusal codes plus the `drip-proposal.json` and `proposal network_id` detail gates named, `exactly once`/`more than once` absent. Semantics rest on the recorded instruction review. Seconds. Same red log.
- **C6** (per retried pair, `ledger.json` + `drip-cadence.log.jsonl` byte-unchanged): `bun test ./.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts` — real engine subprocess at the real CLI boundary on the regenerated fixture. Minutes. Green baseline recorded `check proposal-boundary-baseline-2: 0`; deliberate break red `check proposal-boundary-break-3: 1` (14 fail) — break moved the log write inside the site loop before `validateSiteEntry`, reverted; engine source byte-identical afterward.
- **C7** (forms-provision repair + kept operator halts): doc test C7 pins — `invalid-key`, `invalid-owner`, `duplicate-key`, `FORMSPARK_INPUT_PROBLEMS`, no "The operator fixes the briefs". Semantics rest on the recorded instruction review. Seconds. Same red log.
- **C8** (backlink repair, narrowed diff wording): doc test C8 pins — `_shared/common-boilerplate.md#halt-protocol` cited in the three files, `analysis/disavow-legit-marks.json` and `analysis/coverage-unclear-marks.json` named, `do not retry` gone. Semantics rest on the recorded instruction review. Seconds. Same red log.
- **C9** (provider finalize repair): doc test C9 pins — the four exit-1 HALT codes and `common-boilerplate.md#halt-protocol` named in `build-providers-file.md`, `HALT: DILUTOR_FIT_PREVIEW_FAILED` cited in `dilutor-fit.md`, both ban lines absent. Semantics rest on the recorded instruction review. Seconds. Same red log.
- **C10** (purchase-facts exit-1 re-emit/rerun; exit-2 by cause): doc test C10 pins — `check-purchase-facts.ts`, `inputs.purchase_facts`, `PURCHASE_FACT_MISMATCH`, `exit 2`, `common-boilerplate.md#halt-protocol` named. Semantics rest on the recorded instruction review. Seconds. Same red log.

Rerun trigger for every criterion: any edit to an owned file — the two bun test commands above are the leaf's own tests; `checks.cheap` runs at implement/merge as the drift net. No model or outside stage consumes these proofs; nothing is replayed.

## Implementation notes

- 2026-10-22 check.fix F1: `repair-rule-text.test.ts` previously asserted instruction prose, which the review contract rejects; corrected to literal-reference pins (codes, anchors, filenames, numbers, deleted lines) in a Test-Change commit, and this proof mapping corrected to record that semantic conformance for criteria 1-5 and 7-10 is proven by the recorded instruction review in `implementation/report.md`, not by wording pins. No brief criterion or design decision changed.

## Notes for review

- Brief/design conflict: none found; design wording wins where the brief compresses (e.g., D10 keeps the hand-edit ban while deleting "do not retry", per the leaf-review correction).
- Standing limitation (Q6): instruction direction is proven, not model compliance.
- Known adjacent defect, out of scope: `readLatestPersonaHashes` in `run-drip-cadence.ts` throws `TypeError` on a log line lacking `persona_hashes` (observed via the deliberate break); pre-existing, left for a later intake.
