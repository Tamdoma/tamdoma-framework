# Brief: batch-lane-module

## What
Replace `make-batch-handoffs.sh`, `make-repair-handoffs.sh` and `sync-manifest.sh` in `.claude/skills/_shared/scripts/` with one TypeScript module run by bun, `batch-lane.ts`, exposing create, repair and sync commands behind a thin CLI with one shared handoff writer and one boundary parser. Create and repair use one partition rule. A malformed batch handoff halts with evidence at the injection boundary. Sync records generated coverage only. Every documented caller runs the new module, and the #55 producer and doc defects are fixed.

## Why
#56: the guard trusts only bun and node scripts under `.claude/`, so the documented shell helpers cannot run on workspace paths (classify-spec-bash-mutation.ts:62-63, 972-975). #55: a batch handoff without `work.items` or with an unmapped kind silently loads no procedure (inject-context.ts:152-164). The helpers parse YAML with awk (sync-manifest.sh:29-39), only warn on unassigned units (make-batch-handoffs.sh:87-89), chunk repairs by count across groups (make-repair-handoffs.sh:87-99) and mark any existing file complete (sync-manifest.sh:33-35).

## Done-criteria
1. `.claude/skills/_shared/scripts/batch-lane.ts` exists with the create, repair and sync commands defined in design.md "CLI and data contract". The three `.sh` helpers are deleted, and `git grep -n -E "make-batch-handoffs|make-repair-handoffs|sync-manifest\.sh" -- .claude package.json` returns no match outside history notes.
2. Every caller runs the module: `.claude/workflow/orchestrator/parallel.md`, `.claude/skills/AREA.md`, `write-content/SKILL.md`, `write-content/subroutines/finalize/sync-manifest.md` (command and path only, (B)), and the prep subroutines in arch-create-wireframe, design-create-components, design-create-compositions, design-create-mockup (variant-planner.md), dev-build-astro (both), test-audit-deliverable and test-audit-technical-seo.
3. A guard test calls `classifySpecBashMutation` with each new command form on guarded workspace paths (create with manifest, assignments, handoff and log dirs; repair; sync) and gets `allowed: true`.
4. `.claude/hooks/tests/batch-scripts.test.ts` runs against the module with its existing assertions. (B) Create keeps referencing the supplied assignments path in `inputs.batch_assignments_path`. Repair keeps generating `<repairs>.batches.yaml` and referencing it. Both keep their `verified_inputs` lists.
5. (both) Partition tests. Create validates the supplied `_batch-assignments.yaml` and never recomputes it. An unassigned unit, a unit in two batches, a batch over the cap, two units with the same output path, and a batch holding two `group` values each exit non-zero naming the offending unit ids. Repair chunks entries in file order within each `group` and never mixes groups. Units without `group` form one implicit group. A valid grouped input produces exact coverage in create and repair.
6. Boundary tests on inject-context: a `batch:` worker handoff with no `work.items`, a unit with an unmapped `unit_type`, a repair with a kind missing from the worker's `batch.repairs` map, and a unit missing its per-mode reads each halt with a named code and the offending unit. The unit's mode is derived once at admission: `repair` first, then `review_only`, otherwise create, and the same derivation serves create injection, repair and check-batch-reads.
7. (B) Sync reads disk only, as today. It keeps writing `status: complete` for a unit whose file exists and `pending` otherwise, and never writes any other manifest field. The docs it owns define `complete` as generated coverage, not acceptance. A test proves a unit whose file exists is still emitted by `repair` when an envelope lists it.
8. Fixture handoffs for write-batch, dev-extract-batch and design-variant-batch (create, repair and review-only where the worker declares them) are produced by the module and pass `validate-handoff`.
9. #55 fixes: dev-extract-batch declares its reads and prep supplies `spec_path`; `write-content/SKILL.md` runs unit-spec extraction before manifest writing; `extract-unit-specs.md:740-744` no longer caps batches at the pool size; `parallel.md:150-157` loses the `inputs.units` example; `parallel.md:290` states that manifest-enforcement.ts checks only unit_id handoffs.
10. `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Needs
None.
