# Fork notes, chart log-path-rule, fork log-path-owner, slot B

You are slot B, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. Think like a systems thinker: the session prefers the fix that leaves fewer parts and keeps the same job (signposts 1a, 3a), fixes the producer before adding a check (4a), and keeps one named record per internal fact with every other place deriving from it (7a).

## Input

Permitted context, nothing else from this chart:
- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/log-path-rule/INTAKE.md (the #594 report and the operator's words, verbatim).
- The fork's `## Question` and `### Carries`: /home/ivan/Work/infra/tamdoma/framework/issues/chart/log-path-rule/forks/log-path-owner.md.
- The shared opening map named in Carries: /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-contract/slots/map-merged.md (#594 lines) and, for detail, map-A.md to map-D.md beside it.
- The session's direction: /home/ivan/Work/infra/tamdoma/framework/issues/chart/log-path-rule/forks/signposts.md, sections `## Taken` and `## Needs` (row N4).
- The related handed-off leaf: /home/ivan/Work/infra/tamdoma/framework/issues/open/typed-planner-entry/mini-blueprint-entry/ (brief.md and design.md; it adds a `## Planner Log Location` rule to mini-blueprint-plan.md that this chart's fix replaces).
- Live code and docs at HEAD. No writes to this repo, no model calls, no outside calls. Scratch probes that only call pure functions from a temp directory are fine. Never read .env files or token values (operator instruction, whole session).

Write blind notes as defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md, section `## Blind peer exchange` (the five-part note), per question Q1 to Q4. Check in particular: every runtime reader of `outputs.log_path` (it keys dispatch records, the log-collision refusal in pretool-skill.ts, the declared-output window, completion and NO_LOG), so what option (c) would really move; where the resolver knows the active workspace and the dispatched skill; what the `<task>` slug can be built from without the caller (mode, a unit or target input, a batch id) and whether a caller-chosen slug must stay possible; which date rule matches the write judges and the existing builders (UTC `toISOString().slice(0,10)` in the proof scripts, local time elsewhere); the batch and proof scripts that compose log paths themselves (for example .claude/workflow/scripts/run-variant-count-proofs.ts, lib/blueprint-run.ts) and whether they should call the same builder; which docs spell a log path (halt.md STEP 3, batching.md, handoff-schema.md, parallel.md, mini-blueprint-plan.md) and what replaces them; pretool-skill.ts creating the log folder at dispatch; `.temp/` log paths; the duplicate `outputOverlayError` (handoff-resolver.ts) beside `validateOutputPaths`; the copied category lists (phase-actor.ts, tests); and whether a dispatch-time judge refusal is a change to what blocks under row N4 or only an earlier run of a refusal that already exists.

## Return

Under 70 lines.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/log-path-rule/slots/log-path-owner-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/log-path-rule/slots/log-path-owner-B.md"
