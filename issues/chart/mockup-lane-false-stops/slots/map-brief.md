# Opening map brief (slots B and C)

You are a charting consultant. Write an independent territory map for three charts in the framework repo at /home/ivan/Work/infra/tamdoma/framework. Work blind: do not read any other slot's map file under these chart folders (map-A.md, map-B.md, map-C.md) and do not edit any repo file. Write only your return file.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. Choose your own evidence; source code under study is the subject of the work and may be read in full.

## Intake (read each INTAKE.md in full)

- G1 /home/ivan/Work/infra/tamdoma/framework/issues/chart/mockup-lane-false-stops/INTAKE.md: #390 trailing-slash output_dir, #391 controlled motion-probe items in a hidden tab, #392 batch-lane repair refuses a gate log that emitted repairs.
- G2 /home/ivan/Work/infra/tamdoma/framework/issues/chart/extension-manual-checkpoint/INTAKE.md: #393 extension call phase skill: manual with checkpoint: false.
- G3 /home/ivan/Work/infra/tamdoma/framework/issues/chart/cta-click-tracking/INTAKE.md: #149 CTA click goals, carried from a held chart.

## Live surfaces to start from (current main)

- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/scripts/batch-lane.ts (resolveOutdir, repair subcommand GATE_LOG_HALTED), /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/scripts/unit-outcomes.ts (unitPathOf), /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/scripts/skill-completion.ts
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs (loadState, probeControls, the scrolled branch's activateTab), its subroutines/phases/rendered-variant-review.md and composition-slot-audit.md (HALT lines)
- /home/ivan/Work/infra/tamdoma/framework/.claude/extensions/journey-strategy-buildout/extension.yaml, /home/ivan/Work/infra/tamdoma/framework/.claude/workflow/orchestrator/blueprint-call.md, /home/ivan/Work/infra/tamdoma/framework/.claude/hooks/infrastructure/hook-state-checkpoint.ts, commit f468d9f98
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-create-analytics-config (goal-to-gtm mapping, gtm-desired-state, apply/declined-import serializer to gtm-container-import.json, offer-import.md, ga4-direct)

## Existing locks

- G3: Taken decisions in /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-setup/forks/click-targets.md stay binding except where the operator's 2026-10-25 correction changes them: GTM is applied only by exporting the container JSON and importing it manually; no client uses the GTM API apply path; that path stays in the framework untouched (no removal, no new API work). The held leaf gtm-managed-reconcile existed only for the API path.
- All charts: the operator's standing values are simplicity, function over form, removing over adding, systems thinking, speed and price. Prefer the option that removes the whole problem class over guarding one case.

## Task

For each chart, map: the material forks (each a question whose answer changes the outcome, with 2-3 options), what each option could break or invite later, not only now, the questions an experienced practitioner would ask, and the pitfalls over the work's lifetime with what removes each. Ground every claim in inspected files (path and function), docs or named outside sources, each with tier (operator, practitioner, better-than-training, model-knowledge), source and date. Confirm or refute each report's suspected cause on current main, name related sites with the same mechanism (other batch lanes, other HALT-on-repair routes, other manual phases, other click paths), and say for each chart which done-criteria could be proven without a paid model run or a live outside call. Flag anything that would need an operator-supplied key, account, approval or paid run.

## Return

Write your map to exactly /home/ivan/Work/infra/tamdoma/framework/issues/chart/mockup-lane-false-stops/slots/map-<your slot letter>.md (map-B.md for B, map-C.md for C). One section per chart. When done, end your turn.
