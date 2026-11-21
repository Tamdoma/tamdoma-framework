# Brief: audit-blueprint

## What

The selectable audit. A new skill `test-audit-live-site` (`SKILL.md` with routes `setup`, `pull`, `analysis`, its subroutines, the fix-list record check and render script `scripts/finalize-fix-list.ts`, and its shape-tracker entry) and a new blueprint `.claude/workspaces/seo/blueprints/live-site-audit.md` with phases preflight (`checkpoint: true`, `approval_required: true`), pull, analysis and a manual user review. Setup runs the free `doctor` and audit-plan's `plan-audit.ts`; pull runs the `serp` and `business-info` commands on the approved task files with the caps in `plan.json`; analysis runs audit-evidence's `build-evidence.ts`, then the analysis model writes `fix-list.json`, then `finalize-fix-list.ts` checks it and renders `fix-list.md`.

Consumes: from audit-plan, `plan-audit.ts` and the run folder it writes (`inputs.json`, `plan.json`, `tasks/*.json`, `pages/`); from audit-evidence, `build-evidence.ts` and `evidence.json` row ids.

## Why

#782 asks for a blueprint an operator can select in any project to run the same audit with the same steps, approval gate, spend caps and fix-list output. An `approval_required` checkpoint is the one existing stop that cannot be skipped before paid calls (`resolveGateTransition` in `.claude/hooks/infrastructure/hook-state-checkpoint.ts`).

## Done-criteria

1. The blueprint `live-site-audit` is selectable in the seo workspace and its preflight checkpoint is `approval_required`: a `CHECKPOINT OVERRIDE: SKIP` at that checkpoint is refused, while an approval advances to pull.
2. End to end on committed fixtures with no outside call: starting from the empty `answers/` folder of a run folder written by `plan-audit.ts`, with the pull and analysis routes given that run folder path from the setup route's output (A,B), the pull route's two commands, served synthetic answers built from the committed recordings through `setDataforseoRuntimeForTests`, write answers and manifests; `build-evidence.ts` then writes `evidence.json`; a fix list written in the shape the analysis subroutine asks for passes `finalize-fix-list.ts`; a second pull over the filled folder reports every task reused at $0.
3. `finalize-fix-list.ts` refuses, naming the item, a fix item citing a row id absent from `evidence.json`, an empty `sources` list (A,B), a group outside the three (`pack`, `page`, `facts`), or a blank reason; it accepts a fix list with zero items; it judges no wording, length or count.
4. `fix-list.md` opens with the header lines the contracts name: organic rank not measured and `arch-extract-competition-data` as the route that reads it, volumes as recorded by the named keyword run (not re-measured), the search point, device and depth per office, and the charges row's known dollars, skipped and unanswered counts and `cost_state`. (A,B)
5. The analysis subroutine instructs the model to cite one or more evidence row ids per item, to name the surface to change only when a business-record row settles the fact and otherwise to state the difference and ask, that zero items is valid, and to read a page row's visible body text length before citing a missing phrase or field (A,D). Who decides: the analysis model; evidence: `evidence.json`; record: `fix-list.json` items with group, reason and source row ids. The choice itself stays unproven until the first real audit run.
6. The setup route stops with the plan script's halt line, including `MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml` for a business folder without that record. (A,D)
7. `bun .claude/hooks/scripts/scan-skill-shape.ts` and the section-shape scan report no finding for `test-audit-live-site`.
