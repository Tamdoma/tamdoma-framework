# Design: excluded-worker-stop

## Binding decisions, verbatim

### phase-outcomes/forks/close-rule.md (What closes a phase)

#### Taken
Operator 2026-10-06: "1a | 2a - Just make sure that we are both on the same wavelength. The default build is 3, but I want this step to be able to give me the freedom to bring in my own variation from outside or from using a direct mode, or blueprint mode (whatever) and then it an lock it in. The three should just be a good non-binding default."

- Q1-1a: a phase closes against current obligations keyed by walk, phase and unit, with evidence bound to the artifact revision. Attempt history and cost stay as evidence and never force a proven unit to rerun. Retries supply only missing or unproven units. Each unit needs its own complete outcome from the shared evaluator; a residue list alone never proves the other units (B F1 carried as binding). Context-delivery, Skill failure, HALT and effort vetoes keep their scope. The gate-envelope rule moves to the active scope; a failed gate covering the selected design reruns against the narrowed scope (B F4). Revises L02 criterion 9 coverage, supersession and gate scope; keeps checkpoint approval, entry freshness and cohort barrier. Attempt records are preserved before hot-registry cleanup.
- Q2-2a: selection records retirement, blocks new excluded dispatches, stops each excluded worker by its recorded task identity and requires confirmed termination before close or any colliding write. Mixed batches are stopped, proven selected units kept, the rest retried. New HALT/verification signals carry dispatch and unit origin; only excluded-only signals retire; unknown-origin signals keep blocking; every signal writer and reconciliation checks retirement inside its state mutation (B F3). Retirement is never recorded as accepted residue or a pass.
- Required pre-handoff proof (pending): the stop path ends a disposable worker's writes, with cleanup checked.

Foreclosed: 1b full supersession with reruns of written units; 1c Stopsol residue exemption trusting file presence; 2b letting excluded workers finish.

Door proof (A,B): the pre-handoff stop proof passed on 2026-10-06 (readiness proof row). It covers a Claude Code subagent stopped by TaskStop only.

### phase-outcomes/forks/selection.md (Variant count and selection)

#### Taken
Operator 2026-10-06: "1 - I want to be able to build only one. There should be no limits. 3 should be default, but there's no reason to have a set number of them required. My reason is that sometimes I go outside of the framework boundaries when building the designs. I do them in a custom way, by custom prompting, in direct mode as well. | 2a - But it doesn't have to be like an exact deterministic command. I just have to be able to tell it to the orchestrator and then it will pick that one."

Reason (operator): designs are sometimes built outside the framework by custom prompting and direct mode.

Binding decisions:
- S1 count: default 3, the operator may ask for any N >= 1, no upper limit. No gate holds a fixed count or a hidden ceiling (includes pairing.ts:20 two-digit variant names). Reopens variant-brief-planner/design.md:16-19 (Q4-A "configurable count" foreclosure) by this answer.
- S2 active artifact set (B R01): every mockup consumer (review, content pairing, finalization, repairs, publication, refine input) reads one active set, never a directory census or a count. Without a selection it is the full declared plan, missing outputs included. With a selection it is the selected artifact only. Single-candidate distinctness (P2) records an explicit not-applicable outcome, never fabricated `distinct`.
- S3 selection source (B R02): the selection names a batch variant or an operator-made design under the project's mockups directory. An operator-made design enters through an explicit operator-artifact admission branch that binds path, hash and operator provenance, discharges generation inventory without a fake dispatch record, feeds real content requirements into a single-artifact review (absent plan requirements never pass vacuously), and is accepted as an initial refine source.
- S4 evidence (B R04): selection is not proof of passing. Review freshness reuses the existing evidence set (HTML plus local asset hashes, review-variants.mjs:161-174, check-review-evidence.ts:105-131). A change to the selected artifact or its assets before refine voids that evidence and the review reruns. The delivered refine-round review exemption (rendered-variant-review/design.md:55) is unchanged. The refined final.html becomes the active artifact as today.
- S5 recording (B R05): the operator states the pick in plain words to the orchestrator, no fixed syntax. Selection fields (selected artifact path and hash, selection log with the operator's words verbatim and date) change only through one selection script, the same ownership pattern as the progression tuple guard (validate-progression-tuple.ts:87-90). Write/Edit to those fields is refused for every caller, and the script refuses forked callers (host agent_id, hook-logger.ts:152-155). The guard runs before the orchestrator-path allowance (validate-orchestrator-work.ts:324-334). The selection belongs to the active project walk and is cleared on blueprint re-entry like the extension fields (hook-state-checkpoint.ts:761-777).
- S6 no selection: all planned variants are judged and the client picks at lens-client-review. This path depends on mockup-delivery's lens-client-review route repair (local-business-website.md:91-94) (B R06).
- Moved to forks/close-rule.md (B R03): how a selection retires excluded obligations, including pending HALT/verification/effort/deferred signals and still-running excluded workers.

Foreclosed: fixed count of 3; keep-3-built-plus-selection only (1a); worker-written `chosen` in summary.json (2c); exact command syntax (2a as proposed); added checkpoint phase (2b).

#### Correction 2026-10-06
Operator (with the close-rule answer): "Just make sure that we are both on the same wavelength. The default build is 3, but I want this step to be able to give me the freedom to bring in my own variation from outside or from using a direct mode, or blueprint mode (whatever) and then it an lock it in. The three should just be a good non-binding default."

- Restates S1 (3 is a non-binding default) and S3 (operator-made designs). Adds: the design may come from any source (outside the repo, direct mode or blueprint mode). Proposed shape pending B check: locking in a design given by a path outside the project's mockups directory copies its HTML and local assets into the mockups directory first; admission binds the copied bytes, never the outside path.
- B check (slots/selection-correction-check-B.md F1-F3), accepted and binding: import resolves the outside design's relative and root-absolute references through an explicit source-root and destination mapping (query strings and fragments kept) and fails admission when a required local file cannot be resolved (review-variants.mjs:86-94, stage-publish-set.ts:44-60); the importer establishes the full local dependency set including files referenced from copied CSS and modules, and review/publication freshness covers that same set (review-variants.mjs:75-97); the import is assembled and hashed in an isolated destination, then the guarded selection writer points at the completed snapshot, and a failed import leaves the previous selection and assets untouched (stage-publish-set.ts:116-127).

Exclusions from these decisions:
- close-rule Q1-1a belongs to phase-close-obligations and unit-outcome-evaluator.
- selection S1-S6 and the correction belong to selection-active-set. This leaf consumes the selection record.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth surface. The stop path is real: criterion 2 runs one real disposable forked worker through the local harness, stops it by task id and checks for writes after confirmation. A mocked process does not prove termination.
- Signal-origin and retirement rules are proven through `bun run hooks:selftest` and the real state mutation functions.
- Negative cases kept: unknown-origin signal stays blocking (consequence: an unrelated failure silently retired), concurrent signal (consequence: a lost HALT).
- Door proof limits (A,B): the passed proof stopped a Claude Code subagent with TaskStop. It did not cover the framework's recorded-task lookup or a Bash call in flight at stop time, so criterion 2 covers both.
- Mixed batches (A,B): the kept selected units are those with a complete unit-outcome-evaluator disposition at the current revision. The selection record never proves a unit.
- Chain (A,B): this leaf owns the retirement and termination stage of the outcome spine (the outcome chain spine below). Harness termination is replayed from the recorded criterion 2 run, and the retirement and termination record runs real.

## Leaf architecture
Owned surfaces:
- Retirement record and excluded-dispatch block, written by the selection script's transition and read by dispatch admission.
- Stop by recorded task identity with confirmed termination, and the output-window guard for forked callers (`.claude/hooks/validation/validate-orchestrator-work.ts:340-343`, `.claude/hooks/infrastructure/hook-state-tracking.ts:52-57`).
- Signal origin `{dispatch_id, unit_id}` on HALT and verification signal writers, and retirement checks inside state mutation under the progression boundary (`hook-state-core.ts:501-514`, `hook-state-checkpoint.ts:478-504`) and in `.claude/hooks/scripts/effort-evidence-reconcile.ts:134-155` and `.claude/hooks/posttool/skill-completion.ts:171-185`.
- advance-phase pending-signal check (`.claude/workflow/scripts/advance-phase.ts:393-414`) honoring retirement.
- Confirmed-termination record `{dispatch_id, task_id, stopped_at, confirmed: true}` read by phase-close-obligations as its live-worker barrier (A,B).

Exclusions: selection writer and active set (selection-active-set), close rule (phase-close-obligations), acceptance (residue-triage).

Dependencies: selection-active-set, unit-outcome-evaluator (A,B).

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
