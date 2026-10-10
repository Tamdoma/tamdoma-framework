# Design: phase-close-obligations

## Binding decisions, verbatim

### phase-outcomes/forks/close-rule.md (What closes a phase)

#### Taken
Operator 2026-10-06: "1a | 2a - Just make sure that we are both on the same wavelength. The default build is 3, but I want this step to be able to give me the freedom to bring in my own variation from outside or from using a direct mode, or blueprint mode (whatever) and then it an lock it in. The three should just be a good non-binding default."

- Q1-1a: a phase closes against current obligations keyed by walk, phase and unit, with evidence bound to the artifact revision. Attempt history and cost stay as evidence and never force a proven unit to rerun. Retries supply only missing or unproven units. Each unit needs its own complete outcome from the shared evaluator; a residue list alone never proves the other units (B F1 carried as binding). Context-delivery, Skill failure, HALT and effort vetoes keep their scope. The gate-envelope rule moves to the active scope; a failed gate covering the selected design reruns against the narrowed scope (B F4). Revises L02 criterion 9 coverage, supersession and gate scope; keeps checkpoint approval, entry freshness and cohort barrier. Attempt records are preserved before hot-registry cleanup.
- Q2-2a: selection records retirement, blocks new excluded dispatches, stops each excluded worker by its recorded task identity and requires confirmed termination before close or any colliding write. Mixed batches are stopped, proven selected units kept, the rest retried. New HALT/verification signals carry dispatch and unit origin; only excluded-only signals retire; unknown-origin signals keep blocking; every signal writer and reconciliation checks retirement inside its state mutation (B F3). Retirement is never recorded as accepted residue or a pass.
- Required pre-handoff proof (pending): the stop path ends a disposable worker's writes, with cleanup checked.

Foreclosed: 1b full supersession with reruns of written units; 1c Stopsol residue exemption trusting file presence; 2b letting excluded workers finish.

Door proof (A,B): worker-stop passed 2026-10-06 for a Claude Code subagent stopped by TaskStop.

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

Exclusions from these decisions:
- close-rule Q2-2a (retirement, stop and signal origin) belongs to excluded-worker-stop.
- close-rule Q1-1a's "shared evaluator" is unit-outcome-evaluator's module. This leaf consumes it.
- accepted-residue in full belongs to residue-triage, which owns the scope-aware disposition read by close. This leaf keeps that read in the rewritten close path and adds no acceptance logic.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth or network surface. Proof runs the real advance-phase script against fixture hook state and batch folders, plus `bun run hooks:selftest` for gate rules.
- #159 is a bug fix: show the never-closing partial batch before and the closing one after.
- The current replay tests r2/r3/r4 in the phase-advance suite encode the old full-history rule. Their expectations change with the cited source: this leaf's close-rule Taken. Each changed expectation names that reason.
- Negative cases kept: residue list proving other units (consequence: unrun units closed), dropped excluded repairs (consequence: a failed selected design passing).
- Chain: consumes the evaluator's disposition, the active set, residue-triage's disposition function and excluded-worker-stop's termination record from other leaves. All run real here (A,B). This leaf owns the close stage of the outcome spine (the outcome chain spine below) and runs it real with admission and reconciliation (A,B).
- File presence (A,B): `manifestMissingUnits` (`advance-phase.ts:183-205`) counts a unit done when its output file exists. This leaf removes it, and coverage reads the evaluator's disposition for every unit, ordinary generation included.
- Live-worker barrier (A,B): at HEAD close refuses any unfinished dispatch record (`advance-phase.ts:259-262`). A killed record stops blocking only when its units are proven and excluded-worker-stop's termination record confirms the worker ended. A narrowed active scope never drops this barrier.

## Leaf architecture
Owned surfaces:
- Close rule in `.claude/workflow/scripts/advance-phase.ts` (obligations keyed by walk, phase and unit; vetoes at real scope; manifest checks at :485-492; removal of `manifestMissingUnits` at :183-205 (A,B)).
- Gate-envelope scope in `advance-phase.ts:347-388`, computed over the active set.
- Attempt-record preservation before hot-registry cleanup in `.claude/hooks/infrastructure/hook-state-tracking.ts`.
- Revision of L02 criterion 9 coverage, supersession and gate-scope rules in the docs that state them.

Interfaces: obligations `{walk, phase, unit_id, revision}`. Close reads unit-outcome-evaluator's disposition, selection-active-set's active set, residue-triage's disposition function (terminal disposition per problem) and excluded-worker-stop's confirmed-termination record (A,B).

Exclusions: per-unit evaluator, retry helper and prep resume (unit-outcome-evaluator), triage and acceptance (residue-triage), selection writer (selection-active-set), excluded-worker stop (excluded-worker-stop).

Dependencies: unit-outcome-evaluator, selection-active-set, residue-triage, excluded-worker-stop (A,B).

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
