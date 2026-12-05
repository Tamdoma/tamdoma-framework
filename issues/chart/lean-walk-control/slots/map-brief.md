# Map brief: lean-walk-control (opening territory map)

You are a consultant seat for the chart door (seat A). Map this chart independently. Do not read any other seat's map file (`slots/map-*.md` other than your own return) until you have written yours. Read-only on the repo: write nothing except your return file.

Repo: /home/ivan/Work/infra/tamdoma/framework (main at 49106eb475). Chart folder: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-walk-control.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work (here: the walk-control code below is the subject, read it as fully as you need). Name sections, never line ranges, when citing process text; cite code as path and function.

## Intake

- This chart's intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-walk-control/INTAKE.md and the `## Fog` section of CHART.md in the same folder (akrogon lean-review L4 and L5).
- What the session decided for this chart (locks, operator answers, read them; do not reopen):
  - Signposts 6a (2026-12-03), /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/forks/signposts.md `## Question` item 6 and `## Taken`: "One chart rebuilds it as the smallest design that passes existing replays and judges from current saved state; keeps a phase-end record for the portal; protection checks stay." Plus 4a with the operator's deterministic-code rule and the eleventh-message correction (few fast headless end-to-end tests; deterministic tests only where objective), 5a (check classes), 8a carried answers (fix forward, no migration layer; one implementation per job; delete legacy surfaces with no live caller; a guard goes with its part).
  - Semi-autopilot signposts (2026-12-05), /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/forks/semi-signposts.md `## Taken`. Q1 1a as presented (text in framework-lean/slots/signposts-semi-A.md, S1): "Hooks enforce only protections (the N3 list), operator approvals and phase order; everything else is recorded for review and the model decides; one pure decide function advances a phase, triggered by the advance command." Q4a, Q5a (close calls lean cut with a restore path, except protections, money, data loss and outside contracts), Q6a ("one walk at a time; rebuilt walk control takes the workspace as input; no new `activeWorkspace()` caller"), Q7a (removals reach consumers on the normal release with one clear message for old usage).
  - N3 protection list P1-P11, approved by the operator: table in framework-lean/slots/signposts-semi-B.md (section "N3 proposal"). Operator ok on the three rows: "the session lease goes, its replacement in lean-walk-control must refuse a real second writer and admit a resumed session"; browser path rule is not a protection; client-name word split stays under P11.
  - Carried from lean-check-classes (CHART.md `## Off route` there): log-form checks (`validate-log-route`, completion codes), `validate-state-transition`, `photos-placed-this-visit`, every walk-state check, and the selection and checkpoint caller check ("a fork with otherwise valid decision evidence is denied and an authorized caller allowed before the `selection-writer` branch retires") come to this chart.
  - Carried from lean-tests: kept-set 1a, the whole-blueprint walk end-to-end test is the first leaf of this chart, the acceptance test the rebuild runs against (lean-tests/forks/kept-set.md `## Taken`); cut-rule 2a, walk-control hook unit tests wait for this chart; fixtures 3a and its D3 correction, the 5 `unit-outcome` walk-control transcripts and 470 manifest-named PNGs stay until this chart.
  - Carried from lean-scoreboard (forks/bench.md `## Taken` and map-merged F11, P6): this chart's first leaf builds a walk slice run 5 times on the old code for the bench's before side; the phase-end record carries blueprint, phase, entered and closed times, dispatch and repeat-dispatch counts, blocks by code, gate failures, halt codes, session ids.
  - From framework-lean map-merged (/home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/slots/map-merged.md, sections "Agreed facts" and "After rebuttals" X2, X3): who advances a phase (X2), effort evidence record vs light pre-check (X3), the advance deletes closed-phase dispatch records today.
  - Operator standing instruction: no framework leaf dispatch or unpause until the operator says the akrogon change (subagents removed, leaves split smaller) merged.

## Live surface (start here, follow callers as needed)

- Hook entry and engine: `.claude/hooks/index.ts`, `.claude/hooks/infrastructure/enforcement/` (engine, rules), `.claude/settings.json` hooks block.
- Hook state: `.claude/hooks/infrastructure/hook-state.ts`, `hook-state-core.ts`, `hook-state-tracking.ts`, `hook-state-checkpoint.ts`, `hook-state-gates.ts`, `session-lease.ts`, `running-dispatches.ts`, `walk-receipt.ts`, `phase-actor.ts`, `effort-*.ts`, `block-ledger.ts`, `agent-ledger.ts`.
- Pre and post tool hooks: `.claude/hooks/pretool/*.ts`, `.claude/hooks/posttool/*.ts` (notably `skill-completion.ts`, `posttool-skill.ts`, `posttool-core.ts`, `subagentstop-skill.ts`, `pretool-skill.ts`, `pretool-read.ts`, `posttool-read.ts`, `pretool-bash-lease.ts`).
- Validators in walk state: `.claude/hooks/validation/validate-phase-sequence.ts`, `validate-progression-tuple.ts`, `validate-state-transition.ts`, `validate-log-route.ts`, `validate-handoff-schema.ts`, `validate-selection-fields.ts`, `validate-orchestrator-work.ts`.
- Workflow commands: `.claude/workflow/scripts/advance-phase.ts`, `enter-blueprint.ts`, `rewind-phase.ts`, `reconcile-phase.ts`, `approve-checkpoint.ts`, `release-session-lease.ts`; `.claude/workflow/state-machine.json`; orchestrator text `.claude/workflow/orchestrator.md` and `.claude/workflow/orchestrator/` (state-and-modes, interaction-checkpoints, workspace-activation, halt, verification).
- Replays and tests that pin walk control: `.claude/workflow/scripts/recordings/`, `.claude/workflow/scripts/e2e/`, `run-unit-outcome-proof.ts`, `.claude/hooks/tests/`.
- Records: `issues/timings.jsonl`, `learnings/LESSONS.md` (walk-control lines), consumer repos on GitHub only if you need live walk evidence (local checkouts are outdated, signposts N4).

## Task

Write an independent opening territory map for this chart, proportional to the work. Cover:

1. What walk control is today, in a short inventory: each job it does (admit a dispatch, track a running dispatch, judge completion, gate an advance, checkpoints and approvals, lease, effort evidence, receipts, log form), where each lives, and roughly how many lines; mark each job against Q1 1a: protection (name the P-row), operator approval, phase order, or "record only / model decides".
2. The material forks this chart must take, each as a sharp question with two or three options, what each option could break or invite later, and your pick with reason. Expected at least: who advances a phase and what the decide function reads (X2); effort evidence (X3); which completion and log-form stops stay; the lease replacement (refuse a real second writer, admit a resumed session); the phase-end record shape and who writes it (lean-deliverable-record consumes it); how a walk started on the old release continues (no migration layer); the order of leaves (acceptance walk first, walk slice for the bench) and the leaf split; what happens to the walk-control tests and the 5 transcripts. Add any fork you find that these miss.
3. Practitioner questions and pitfalls over the work's lifetime, each with what removes it.
4. Evidence: tier, source (path and function, or URL with date read), finding. For outside practice (agent harness hooks, workflow engines, state machines for agent runs), name practitioners from the last 3-4 months where you can (operator instruction), or record the search that found nothing stronger.
5. Fog: material questions you cannot yet state sharply.

Keep it compact: facts with path, picks with one-line reasons. No filler.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-walk-control/slots/map-<your slot letter>.md (for example map-B.md), then run:

hc send t4vv "done <your slot letter>: <absolute return path>"
