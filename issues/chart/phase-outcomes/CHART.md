# Chart: phase-outcomes

## Destination
A mockup or batch phase closes on the current obligations it actually owes: an operator-recorded selection narrows mockup gates to the chosen design, the number of variants is free (default 3), killed or abandoned runs never block, and partial-retry residue resolves to an explicit outcome.

## Handoff tree

Destination repo: framework. Leaves are written prerequisites first, state.yaml last.

- Issue `phase-outcomes` (sources #124, #125, #128, #152, #158, #159):
  - `selection-active-set`, blocked-by none
  - `unit-outcome-evaluator`, blocked-by log-contract `log-facts-reader`
  - `residue-triage`, blocked-by `unit-outcome-evaluator`
  - `excluded-worker-stop`, blocked-by `selection-active-set`, `unit-outcome-evaluator`
  - `phase-close-obligations`, blocked-by `unit-outcome-evaluator`, `selection-active-set`, `residue-triage`, `excluded-worker-stop`

## Spine

### Outcome chain spine (A,B, G1 review F6)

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

## Forks taken
- [Variant count and selection](forks/selection.md): count free (default 3, any N >= 1); operator tells the orchestrator in plain words; one active artifact set; operator-made designs from any source admitted honestly.
- [What closes a phase](forks/close-rule.md): per-unit current obligations (1a); excluded workers stopped and confirmed before close (2a).
- [Operator-accepted residue](forks/accepted-residue.md): separate accepted outcome; orchestrator triages every problem with a fix/harmless recommendation; the operator accepts leftovers or checker complaints per occurrence; hard breaks never acceptable.
- [Review-only unit completion](forks/review-outcome.md): one shared per-unit outcome read by retries, prep and close (1a); prep resumes with current inputs, peer freshness added (2a); family review is a labeled sample (3a).

## Open forks
None.

## Fog
None.

## Off route
- Stopsol local patches (summary.json `chosen`, hand-edited hook state): consumer-side workaround, not ported.
Handed off 2026-10-07
