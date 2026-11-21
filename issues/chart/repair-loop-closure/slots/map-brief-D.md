# Map brief, slot D: repair-loop-closure

You are slot D, a consultant for the chart-issues door (slot A, hc t1xr) on repo /home/ivan/Work/infra/tamdoma/framework (registered key `framework`, default branch main, HEAD 0fcd620852). The session runs full autopilot: A answers every fork; you give your own independent view. Do not edit any file outside your return path. Do not edit any consumer repo.

## Task

Write an independent territory map for this chart: the material forks that change the outcome, the questions a practitioner would ask, and the pitfalls over the work's lifetime, including what each option could break or invite later, not only now. Ground every claim in inspected files (path and function) on framework main, and in the consumer evidence where it helps. Look at the repair loop as a system: what flows into `repairs.json`, which producer can drain each entry inside `development-render-verify`, and where an entry or a failed record gets stuck.

Cover at least:
1. Per lock (#777, #778, #779, #792): what main still lacks, whether the Buffalo hunks apply to main's current code as written, and the main-side mechanics they must adapt to (for example `HandoffView` in `recordSuperseded`, `gate-input-scope`).
2. Whether any lock, applied on main, breaks a case its Buffalo proof did not cover (Korvat is ecommerce, formless, with a project 404 and product templates; `ecommerce-website` blueprint). The operator's words: "The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart." A finding against a lock must be a fact with evidence and a concrete consequence if built as written; a preference or doubt is not one. Include #792's two "Not verified" items.
3. #772 (no lock): `checkGateRule` refuses any non-empty `repairs` list with no acceptance path. Given signposts 4a (fix the producer of the wrong state or the false check itself; no new acceptance path unless nothing else catches the failure), and given #771/#774 fixes land in the render-coverage-truth chart, plus #779 D2's `operator_dispositions` route and #792's rerun supersession: is anything left for #772 beyond a documented exit, and where does that text live?
4. The split: one leaf or several, and any real dependency (consumed output only, never file overlap). Several leaves touch `advance-phase.ts` and `finished-site-review.md`; note the recording families whose model-facing inputs change (signposts 5a: a paid re-record only when a leaf changes a model-facing input, under an operator grant).
5. Proof: tests in `.claude/hooks/tests/` (the Buffalo copies of `failure-path-close.test.ts` and `close-attempt-records.test.ts` hold the #792 cases), `bun run hooks:verify`; no paid or live run.

Per finding: the pick with reason and cost, rejected options with reason, evidence with tier (operator, practitioner, better-than-training, model-knowledge), source and date, pitfalls with what removes each, and any question the chart should ask that the list above misses.

## Inputs

- Intake (seed reports verbatim, operator door words): /home/ivan/Work/infra/tamdoma/framework/issues/chart/repair-loop-closure/INTAKE.md
- Locks (operator seed decisions, taken, never re-asked): /home/ivan/Work/infra/tamdoma/framework/issues/chart/repair-loop-closure/forks/decision-777.md, decision-778.md, decision-779.md, decision-792.md
- Session signposts (A's picks): /home/ivan/Work/infra/tamdoma/framework/issues/chart/repair-loop-closure/forks/signposts.md, section Taken (2a land locks adapted to main, 4a, 5a, 6a)
- Live surface, framework main (/home/ivan/Work/infra/tamdoma/framework): .claude/workflow/scripts/advance-phase.ts (checkGateRule, recordSuperseded, recordSupersededByRerun, triageRefusals), .claude/hooks/infrastructure/hook-state-tracking.ts (finalizeDispatch), .claude/hooks/infrastructure/residue-triage.ts (residueDisposition), .claude/hooks/infrastructure/phase-actor.ts (phaseAdmitsSkill), .claude/skills/_shared/scripts/gate-repairs.ts, .claude/skills/test-verify/subroutines/verify/ (render-coverage.md, image-coverage.md, nav-render-coverage.md, meta-content-coverage.md, text-contrast-measurement.md, finished-site-review.md), .claude/skills/dev-build-astro/subroutines/targeted/failing-checks.md, .claude/skills/dev-assemble-batch/SKILL.md, .claude/workflow/orchestrator/parallel.md (Repair Lane, Selected-page rewrite), .claude/hooks/tests/
- Consumer evidence (read only): Buffalo Exterminators at "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" holds the applied locks at the same paths (uncommitted or in commit f772a0b07 "add issues"); diff each file against main. Korvat has no local clone (needs-sheet row N8 pending); use the seed text for its shapes.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the files above are the subject). Reads name sections, never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/repair-loop-closure/slots/map-D.md. Do not read any other map-*.md file in that folder. Then run:

hc send t1xr "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/repair-loop-closure/slots/map-D.md"
