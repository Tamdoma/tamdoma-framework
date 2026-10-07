# Design: residue-triage

## Binding decisions, verbatim

### phase-outcomes/forks/accepted-residue.md (Operator-accepted residue)

#### Taken
Operator 2026-10-06: "1a | 2 - I'm leaning more towards B, but this needs to be automated. I'm not gonna go through every single checker myself. In fact, what I want to do is I want the orchestrator to tell me where the mistake was and then I just answer whether it's good enough so we can go or whether we should fix it. The orchestrator should just suggest to me whether the fix is worth anything or if the whole thing is harmless. | 3a |"
Follow-up 2026-10-06: "1b" (checker complaints are acceptable per occurrence, T4-wide).

Reason (operator): no manual checker review; the orchestrator triages, the operator decides, and a wrong checker never traps the project.

Binding decisions:
- Q1-1a: accepted residue is its own terminal outcome, scoped to named obligations, the artifact revision and the accepting operator. It never impersonates `Coverage: complete` and never skips unrelated gates.
- Q3-3a: recording the acceptance and attempting the allowed transition happen in one checked operation under the state boundary.
- Q2 triage (T1, T2): when a step ends with problems, the orchestrator reports every problem in plain words: what failed, where (artifact path, checker id or residue line), what it affects downstream, and a recommendation of "fix" or "harmless" with the evidence and uncertainty behind it. Unproven harmlessness means recommending a fix. Only the operator's per-problem answer ("good enough" or "fix") creates acceptance; the recommendation is recorded beside it. Batched replies map to listed problems and ambiguous ones stay open. Fix routes to the normal repair or rerun path.
- Q2 scope (T4-wide): both worker-reported leftovers and failed checker complaints are acceptable per occurrence. No per-checker acceptability flag. An accepted checker complaint is recorded as operator-accepted, never as passed. Requires per-finding gate identity (the singleton gate record replaced on write, hook-state-tracking.ts:900-911, becomes per-finding) and an operator-accepted gate/repair branch consulted by Skill admission and close (verification-gate-failure.ts:26-46, advance-phase.ts:347-388).
- Hard breaks (T3, B F1): classified in code from structured facts recorded at their originating boundary (contract or input validity, context delivery, execution, effort), never inferred from checker names or stderr wording, and never offered as acceptable.
- Completeness (B F2): triage keeps every observed problem before compression; the gate runner no longer stops at the first failure or truncates evidence before triage (skill-completion.ts:510-517, 728-741). Checks that did not run are reported as unknown, never as passed.
- Freshness (B F3): each problem has a saved identity and evidence revision. Acceptance rechecks walk, entry, attempt, requirements and artifacts under the state boundary, and a changed artifact or re-entry voids it.
- Unchanged from the round (T5): skipped required checks run against the accepted revision before close; one scope-aware disposition check is read by close, Skill admission and effort reconciliation; acceptance is never recorded as retirement.

Foreclosed: residue stays invalid (1b); leftovers-only acceptance (T4-B); per-checker acceptability flags; orchestrator-created acceptance without an operator answer.

### phase-outcomes/forks/review-outcome.md (Review-only unit completion)

#### Taken
Operator 2026-10-06: "1a | 2a | 3a"

- Q1-1a: the shared evaluator records one per-unit outcome for every existing-file unit (extraction review, satellite update application, rendered site re-judgment) from the worker's explicit unit result plus the existing domain evidence. Retry builders (one shared helper replacing batch-size-fit.ts:89-93 and prepare-briefs.ts:711-713), prep status (prepare-briefs.ts:839-847) and close read that one disposition. batch-lane sync never overwrites it. Bound to request identity and final artifact revision, so a correction does not void itself. A performed review with findings is done and its findings go to accepted-residue triage; a review that did not run or report stays unresolved.
- Q2-2a: re-running prep in the same walk and phase resumes the existing request and keeps its prepared inputs (no recapture, no reused round-1 handoff identities). Completed or accepted outcomes are reused only while request, requirements, artifact and review inputs are current. Compared-peer freshness is added to rendered review freshness (satellite-review-records.ts:736-761, 781-785; peer hashes at rendered-satellite-review.md:129). An explicit fresh review, new update cycle, changed captures or sources create new obligations with distinguishable request and attempt evidence. A dispatched rendered review still judges fresh.
- Q3-3a: a family review certifies the representative only and its evidence states the sampled scope. The extraction script's mechanical validation stays responsible for siblings.

Foreclosed: per-artifact completion certificate files (1b); Stopsol round-1-only rule; fresh request on every prep run (2b); agent review of every family member (3b).

Exclusions from these decisions:
- review-outcome Q1-1a, Q2-2a and Q3-3a belong to unit-outcome-evaluator. This leaf owns only the triage that receives a performed review's findings.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth surface. The operator answer path is a real orchestrator-recorded state change under the progression boundary, never a mocked approval.
- Proof is through the real hooks and scripts: admission, close and reconciliation verdicts through `bun run hooks:selftest`, triage and acceptance through the advance-phase and gate runner scripts against fixture state.
- The gate runner truncation and stop-at-first-failure are bug fixes: show the lost failure before and the kept failure after.
- Negative cases kept: hard-break acceptance refusal (consequence: an invalid contract shipped), voided acceptance on artifact change (consequence: an old acceptance covering new bytes), ambiguous batched reply (consequence: acceptance the operator never gave).
- Writer and checker share one rule: one disposition function imported by close, admission and reconciliation.
- Chain: the disposition is consumed by other leaves' code. Its own scripts run real in this leaf. This leaf owns the triage report and the acceptance and disposition stages of the outcome spine (the outcome chain spine below) (A,B).
- Model stage (A,B): this leaf changes the orchestrator triage instructions, so it records one real orchestrator session on a fixture step ending with two worker leftovers and one checker complaint. Launch: `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`) with `skipPermissions: false` in the trusted consumer `.temp/proof-34b/consumer`, with a Sonnet 5.5 child. The 2.1.292 launcher proof (verifier-boundaries chart) covered a positional probe only, so this run proves the triage behavior itself. Property: the orchestrator lists every problem in plain words with location, effect, recommendation, evidence and uncertainty, and recommends "fix" where harmlessness is unproven. The operator answer is a hand-written input, never model output. Replay: the recording is replayed in the blocking selftest through the real acceptance and disposition code. A later change to the triage instructions triggers re-recording. Recordings are never hand-patched.

## Leaf architecture
Owned surfaces:
- Triage record per problem: `{problem_id, kind: leftover | checker | unknown, location, effect, recommendation: fix | harmless, evidence, uncertainty, evidence_revision, answer?, answered_by?, date?}`.
- Per-finding gate identity replacing the singleton record in `.claude/hooks/infrastructure/hook-state-tracking.ts:900-911`.
- Operator-accepted branch in `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts:26-46`, `pending-halt.ts:23-30`, `.claude/workflow/scripts/advance-phase.ts:347-388` and `.claude/hooks/scripts/effort-evidence-reconcile.ts:145-155`, all through one scope-aware disposition function.
- Gate runner evidence keeping in `.claude/hooks/posttool/skill-completion.ts:510-517,728-741`.
- Hard-break facts recorded at their originating boundary (contract and input validation, context delivery, execution, effort), stored as structured fields, never derived from checker names or stderr.
- Orchestrator triage instructions in the orchestrator workflow docs: plain-words report, per-problem answer, batched-reply mapping.

Exclusions: per-unit outcome (unit-outcome-evaluator), phase close obligations (phase-close-obligations), excluded-signal retirement (excluded-worker-stop).

Dependencies: unit-outcome-evaluator (per-unit disposition names the obligations an acceptance is scoped to).

## Outcome chain spine (A,B, G1 review F6)

Spine command: `bun run hooks:selftest` (destination blocking check `selftest`). The spine test lives under `.claude/hooks/tests/`. The first stage-owning leaf to merge creates it. Each later stage-owning leaf adds its stage and deletes the stand-in its stage replaces.

Model stages replay recorded real runs. Each recording is made once with `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`) with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a Sonnet 5.5 child. The 2.1.292 launcher proof (verifier-boundaries chart) passed a Sonnet 5.5 child at low effort and failed a Haiku child at checkChildTier with effort-missing. It covered a positional probe only. Each recording carries source, revision, date and capture command. A leaf that changes a model stage's instructions re-records that stage. Recordings are never hand-patched.

| Stage | Owner leaf | Runs as |
|---|---|---|
| 1. Worker logs: one batch per existing-file kind and one ordinary generation batch, each with a `done`, a `failed` and a `not_run` unit, across two attempts | unit-outcome-evaluator (existing-file kinds), log-facts-reader (ordinary batch, its criterion 7) | Replay of recorded real worker runs. Until they land, committed log fixtures in log-facts-reader's frontmatter format stand in and are labelled hand-written. |
| 2. Shared log reader: `readLogFacts` with the dispatched handoff context | log-facts-reader | real |
| 3. Evaluator: one disposition per unit, combined across attempts, findings handed on | unit-outcome-evaluator | real |
| 4. Retry helper and prep status: the next round carries only failed and unresolved units, and prep status lists the same set | unit-outcome-evaluator | real |
| 5. Triage report over the step's problems, including the stage 3 findings | residue-triage | Replay of a recorded real orchestrator session. The operator answer is a hand-written input. |
| 6. Acceptance and disposition function | residue-triage | real |
| 7. Selection retirement and confirmed termination of an excluded worker | excluded-worker-stop | Harness termination replayed from the recorded criterion 2 run. Retirement and the termination record run real. |
| 8. Close, Skill admission and effort reconciliation over the stage 3, 6 and 7 outputs | phase-close-obligations (close), residue-triage (admission and reconciliation) | real |

Rule owners:
- log-facts-reader owns the log facts contract and the result meanings (`done`, `failed`, `not_run`, `findings[]`).
- unit-outcome-evaluator owns the disposition rule for every batch unit and the worker result instructions of the three existing-file kinds. Retry builders, prep status and close import that one rule.
- residue-triage owns the triage instructions and the one scope-aware disposition function read by close, admission and reconciliation.
- excluded-worker-stop owns retirement and the confirmed-termination record.
- phase-close-obligations owns the close rule. It keeps no private unit filter and no file-presence rule.
