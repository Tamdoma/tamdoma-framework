# agent-latitude: leaf draft review (B and C)

The operator approved the handoff review on 2026-10-16 with "1a | 2a | 3a |". The answers mean:
- 1a: hand off 6 leaves (block-ledger, check-defect-statements, outcome-delivery, output-dirs-after-admission, pilot-trials, new-rules-pilot), lifecycle route, debate no.
- 2a: the pilot pass mark is a rule written into the task now. The new rules win when the new arm has fewer repair rounds labelled "form only" than the old arm, every planted outcome case is still caught, and no new defect is accepted. The old arm supplies the number, recorded in the report before the first new-arm trial, with no pause. A miss means no merge: the leaf fails with a report and the operator decides. Foreclosed: 2b, the operator setting the number after the old arm. The rule is recorded in `forks/pilot.md` (handoff-review addition).
- 3a: Fog X4 and X5 move off route with reasons (CHART.md "Off route").

The trial run count per arm stays an operator decision after pilot-trials merges and one measured trial is seen. new-rules-pilot carries it as a `file` input in its `readiness.yaml`.

## Drafts to review

Folder: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/agent-latitude-drafts/`
- `ISSUE.md`
- `block-ledger/`
- `check-defect-statements/`
- `outcome-delivery/`
- `output-dirs-after-admission/`
- `pilot-trials/` (blocked-by block-ledger)
- `new-rules-pilot/` (blocked-by block-ledger, pilot-trials, outcome-delivery)

Each folder holds brief.md, design.md, readiness.yaml and state.yaml. Each design's "Binding decisions, verbatim" section copies the Taken text from the fork files.

## Context you may read

- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/CHART.md`, `INTAKE.md` and `forks/` (pilot.md, file-shapes.md, admission.md, check-retirement.md)
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/` (earlier merged notes and rebuttals)
- `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md` and `/home/ivan/.claude/skills/chart-issues/assets/shapes.md`
- The framework code the drafts name, at main 4eb9edec6
- The house style reference: `/home/ivan/Work/infra/tamdoma/framework/issues/closed/shared-contracts/recording-replay/`

Exclude `.env*` from every grep (`--exclude='.env*'`), never open `.env` files, and do not read `.spec/orchestrator`. Edit no file except your return file.

## What to check

Read each draft as the implementer who must deliver it:
1. Can each done-criterion be met within the leaf's owned surfaces and its blocked-by, with the machinery that exists on main or that a blocked-by leaf delivers?
2. Does each criterion state an observable result? It must not name a test file, an assertion or a test count, and must not claim repo health outside the leaf.
3. Does every promise one leaf makes to another have a matching owner? Does each dependent's brief say what it consumes, and from which leaf?
4. Does any Taken decision in the four fork files lack a home in these 6 leaves, or appear in two leaves with different wording? Off-route items X4 and X5 and the lesson sweep after Tamdoma/akrogon#95 (CHART.md "Pending steps") are not leaf work.
5. Is any code fact a draft states wrong at 4eb9edec6 (function names, call order, file locations, counts)?
6. Do pilot-trials and new-rules-pilot leave the implementer guessing anything the trials need: frozen inputs, planting steps, run ledger fields, the bar's arithmetic, the old arm's revision?
7. Does each `readiness.yaml` declare every outside input and proof the leaf needs, and nothing more?

## Return

Write disagreements only. Give each one evidence (path:line) and a concrete change to the draft text, naming the draft file. If you have none, write "No change." Return file:
- Slot B: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/handoff-review-B.md`
- Slot C: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/handoff-review-C.md`
