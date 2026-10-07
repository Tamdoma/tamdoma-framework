# Design: unit-outcome-evaluator

## Binding decisions, verbatim

### phase-outcomes/forks/review-outcome.md (Review-only unit completion)

#### Taken
Operator 2026-10-06: "1a | 2a | 3a"

- Q1-1a: the shared evaluator records one per-unit outcome for every existing-file unit (extraction review, satellite update application, rendered site re-judgment) from the worker's explicit unit result plus the existing domain evidence. Retry builders (one shared helper replacing batch-size-fit.ts:89-93 and prepare-briefs.ts:711-713), prep status (prepare-briefs.ts:839-847) and close read that one disposition. batch-lane sync never overwrites it. Bound to request identity and final artifact revision, so a correction does not void itself. A performed review with findings is done and its findings go to accepted-residue triage; a review that did not run or report stays unresolved.
- Q2-2a: re-running prep in the same walk and phase resumes the existing request and keeps its prepared inputs (no recapture, no reused round-1 handoff identities). Completed or accepted outcomes are reused only while request, requirements, artifact and review inputs are current. Compared-peer freshness is added to rendered review freshness (satellite-review-records.ts:736-761, 781-785; peer hashes at rendered-satellite-review.md:129). An explicit fresh review, new update cycle, changed captures or sources create new obligations with distinguishable request and attempt evidence. A dispatched rendered review still judges fresh.
- Q3-3a: a family review certifies the representative only and its evidence states the sampled scope. The extraction script's mechanical validation stays responsible for siblings.

Foreclosed: per-artifact completion certificate files (1b); Stopsol round-1-only rule; fresh request on every prep run (2b); agent review of every family member (3b).

### phase-outcomes/forks/close-rule.md (What closes a phase)

#### Taken
Operator 2026-10-06: "1a | 2a - Just make sure that we are both on the same wavelength. The default build is 3, but I want this step to be able to give me the freedom to bring in my own variation from outside or from using a direct mode, or blueprint mode (whatever) and then it an lock it in. The three should just be a good non-binding default."

- Q1-1a: a phase closes against current obligations keyed by walk, phase and unit, with evidence bound to the artifact revision. Attempt history and cost stay as evidence and never force a proven unit to rerun. Retries supply only missing or unproven units. Each unit needs its own complete outcome from the shared evaluator; a residue list alone never proves the other units (B F1 carried as binding). Context-delivery, Skill failure, HALT and effort vetoes keep their scope. The gate-envelope rule moves to the active scope; a failed gate covering the selected design reruns against the narrowed scope (B F4). Revises L02 criterion 9 coverage, supersession and gate scope; keeps checkpoint approval, entry freshness and cohort barrier. Attempt records are preserved before hot-registry cleanup.
- Q2-2a: selection records retirement, blocks new excluded dispatches, stops each excluded worker by its recorded task identity and requires confirmed termination before close or any colliding write. Mixed batches are stopped, proven selected units kept, the rest retried. New HALT/verification signals carry dispatch and unit origin; only excluded-only signals retire; unknown-origin signals keep blocking; every signal writer and reconciliation checks retirement inside its state mutation (B F3). Retirement is never recorded as accepted residue or a pass.
- Required pre-handoff proof (pending): the stop path ends a disposable worker's writes, with cleanup checked.

Foreclosed: 1b full supersession with reruns of written units; 1c Stopsol residue exemption trusting file presence; 2b letting excluded workers finish.

Door proof (A,B): worker-stop passed 2026-10-06 for a Claude Code subagent stopped by TaskStop.

Exclusions from these decisions:
- close-rule Q1-1a's close rule, gate-envelope scope and attempt-record preservation belong to phase-close-obligations. This leaf owns only the binding sentence "Each unit needs its own complete outcome from the shared evaluator; a residue list alone never proves the other units (B F1 carried as binding)" and the scope of vetoes it reports.
- close-rule Q2-2a belongs to excluded-worker-stop.
- review-outcome Q1-1a "its findings go to accepted-residue triage": the triage record and operator answer belong to residue-triage. This leaf hands findings over and records the unit complete.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth or network surface. Tests drive the real evaluator, retry helper and prep scripts against fixture batch folders and log frontmatter written in log-facts-reader's format.
- #158 and #159 are bug fixes: each shows its failing round before and passing after.
- Chain: log frontmatter (log-facts-reader) is this leaf's input and the disposition is residue-triage's, phase-close-obligations' and excluded-worker-stop's input (A,B). The reader runs real here. This leaf owns the evaluator and the retry and prep-status stages of the outcome spine (the outcome chain spine below), added in `bun run hooks:selftest` with their stand-ins deleted (A,B).
- Scope (A,B): the evaluator covers every batch unit. Ordinary generation units use the same rule as the existing-file kinds: complete needs a `done` result plus listed outputs that pass the domain validation. A present output without a `done` result stays unresolved. Outcomes from different attempts combine per unit. phase-close-obligations removes the file-presence rule (`advance-phase.ts:183-205`) and reads this disposition for every unit.
- Result meanings (A,B): `done`, `failed` and `not_run` with per-unit `findings[]`, fixed in log-facts-reader's contract. A review with a negative judgment is `done` with findings, which go to triage. A missing log, or one the reader refuses, leaves every dispatched unit of that attempt unresolved.
- Held (A, against B F1 "a valid mixed log with one omitted expected unit"): such a log cannot exist. log-facts-reader's gate refuses a log whose unit ids differ from the dispatched ids before it reaches disk, so the worker repairs it by listing the skipped unit as `not_run`. Accepting omitted ids would let a silent omission look like a short batch. The other units' facts are kept because the worker rewrites the full log.
- Model stage (A,B): the worker result is written by a model, and this leaf changes the worker instructions of the three existing-file kinds. So it records one real run per kind through its consumer: `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`) with `skipPermissions: false` in the trusted consumer `.temp/proof-34b/consumer`, with a Sonnet 5.5 child. The 2.1.292 launcher proof (verifier-boundaries chart) passed a Sonnet 5.5 child at low effort, failed a Haiku child at checkChildTier with effort-missing, and covered a positional probe only, so these runs prove the batch and log behavior themselves. Property: each worker writes a unit result the shared reader accepts and the evaluator turns into the expected disposition. Replay: recordings replayed in the blocking selftest through the real reader and evaluator. A later change to the worker instructions triggers re-recording. Recordings are never hand-patched. log-facts-reader's criterion 7 recording is reused only for the properties it proves.
- Freshness (A,B): the outcome is bound to the post-correction revision the reporting worker commits. A later edit voids it until a new evaluation.
- Writer and checker share one rule: retry builders, prep status and close import the one evaluator. No consumer keeps a private filter.
- Negative cases kept: a missing worker report (consequence: a never-run review counted done), a present output without `done` (consequence: a half-written file counted done) (A,B), a voided obligation after input change and a later artifact edit (consequence: a stale review accepted) (A,B).

## Leaf architecture
Owned surfaces:
- Shared evaluator module under `.claude/skills/_shared/` returning `{unit_id, kind, disposition: pending | failed | complete | unresolved, request_id, artifact_revision, evidence}` per unit.
- Ordinary generation path of the evaluator (A,B), consumed by phase-close-obligations for every unit.
- Unit result instructions (A,B): dev-extract-batch `SKILL.md` Turn 2 (replacing the `reviewed <unit_id>: PASS | CORRECTED | FAIL` body line) and the write-satellite-content update and rendered satellite review worker instructions, each pointing to log-facts-reader's contract.
- Recorded worker runs per existing-file kind and their replay stage (A,B).
- Shared retry helper replacing `.claude/skills/_shared/scripts/batch-size-fit.ts:89-93` and `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts:711-713`.
- Prep status (`prepare-briefs.ts:839-847`) and prep resume for the same walk and phase.
- batch-lane sync (`.claude/skills/_shared/scripts/batch-lane.ts`) preserving dispositions.
- Peer freshness in `.claude/skills/_shared/libraries/satellite-review-records.ts:736-761,781-785`, using the peer hashes recorded by rendered-satellite-review.md:129.
- Family review sample labeling in the extraction review record.

Interfaces: the evaluator reads unit results only through log-facts-reader's shared reader, never by parsing log bodies.

Exclusions: phase close rule and gate envelope (phase-close-obligations), triage and acceptance (residue-triage), excluded workers (excluded-worker-stop), the log facts contract and its result meanings (log-facts-reader) (A,B).

Dependencies: log-facts-reader (shared log reader, frontmatter unit results and result meanings) (A,B).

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
