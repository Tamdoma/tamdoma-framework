# Position A: batch-skills

## Recommendation

Build the ten batch skills as thin forked skills whose entire context arrives through one extended `inject-context.ts` call. The batch skill owns frontmatter, the injected block, and a two-turn task; the parent owns every document the worker reads.

### Batch skill names (seed F1 subroutine -> new skill)

| Parent skill | batch/* subroutine (deleted) | New batch skill |
|---|---|---|
| write-content | batch/batch-writer | write-batch |
| design-create-components | batch/shape-extraction-batch | design-shape-batch |
| design-create-mockup | batch/variant-batch | design-variant-batch |
| design-create-compositions | batch/composition-batch | design-compose-batch |
| dev-build-astro | batch/content-extraction-batch | dev-extract-batch |
| dev-build-astro | batch/page-assembly-batch | dev-assemble-batch |
| test-audit-technical-seo | batch/meta-tag-batch | test-meta-batch |
| test-audit-technical-seo | batch/schema-batch | test-schema-batch |
| test-audit-deliverable | batch/check-batch | test-check-batch |
| arch-create-wireframe | batch/template-build-batch | arch-template-batch |

Names follow the seed's own shipped examples (write-batch, design-compose-batch, dev-extract-batch, dev-assemble-batch in INTAKE.md F15/A66-A76).

### Batch skill SKILL.md shape

Frontmatter: `name`, `description`, `context: fork`, `agent: general-purpose`, `background: true`, `model: claude-opus-4-8`, `effort: medium`, `allowed-tools: [Read, Write]` (dev-extract-batch and dev-assemble-batch add `Bash`, per the locked allowed-tools rule and `_template` guidance), `argument-hint: "[handoff-json-path]"`, plus one new block:

```yaml
batch:
  parent: write-content            # skill whose kit, libraries and subroutines this worker borrows
  subroutine: batch/batch-writer   # key into the parent's context_loading.targets.subroutines
  units:                           # unit_type -> parent subroutine id, injected only for types present
    service-page: units/service-page
    ...
  repairs:                         # repair.kind -> parent targeted subroutine, injected only when present
    missing_sections: targeted/missing-sections
    violations: targeted/violations
```

No `subroutines/` dir, no `routes:`, no `parallelizable`, no `unit_execution`, no `lane`. The injector already skips the routes requirement when `subroutines/` is absent; the log's `Route:` line is `whole-skill` (valid under the run-trace-and-advance validator: no subroutines dir).

Body: handoff `cat` line, one `!` line calling `inject-context.ts <batch-skill> "$ARGUMENTS"`, then the task section: two turns (turn 1 reads every `work.items[].spec_path`/`path` input in one message; turn 2 writes every output plus the log in one message), no verification re-read, never read or write manifest or batch-assignments, log to `outputs.log_path` verbatim, `HALT` with the exact hook message on a blocked Write, return exactly `DONE\nLog: <path>`.

Log contract gains two required lines: `Route: whole-skill` and `Turns: <n>`.

### inject-context.ts extension (the one real mechanism change)

When the skill's frontmatter carries `batch:`:

1. Resolve `parent`; load the parent's frontmatter for `kit` and `context_loading`; resolve all file paths under the parent's skill dir.
2. Libraries = `context_loading.always` + `context_loading.targets.subroutines[batch.subroutine]` of the parent.
3. Read `work.items` from the handoff. For each distinct `unit_type`, emit `## Subroutine: <id>` for `batch.units[unit_type]`; unknown types are skipped (the task logs them failed). For each distinct `repair.kind`, emit `## Subroutine: <id>` for `batch.repairs[kind]`.
4. Principles still resolve from the batch skill's own prefix (same prefix as parent in all ten cases).

This is the design's "injector selects subroutine files from handoff data (unit types present, repair field present)" made concrete. It replaces per-skill `jq` `!` lines: `jq` cannot read the YAML `units`/`repairs` maps, so data-driven selection has to live in the script anyway; once it does, the `jq` lines are redundant.

### Parent skill edits

- `unit_execution`: `subroutine_path` repointed from `subroutines/batch/` to the batch skill name (new key shape: `batch_skill: <name>` plus the existing `allowed_prep`); `batching.units_per_agent_per_round` -> 8 (test-audit-deliverable stays 3); `parallel_max: 2` on all eight parents.
- `routes:` drop the `batch` key; `context_loading.targets.subroutines` keeps the `batch/<name>` entry (it is now the batch skill's library map, read via `batch.subroutine`).
- Delete `subroutines/batch/*` in all eight parents, `_shared/subroutines/batch/batch-writer-base.md`, `_template/subroutines/_example-batch.md`, and the old-lane markers (`INJECTED LIBRARIES`, `.libraries.md`, `round-robin`, `total_rounds`) wherever they remain in skill text.
- Subroutine tables in parent SKILL.md bodies drop the deleted `batch/*` rows and name the batch skill + prep subroutine in `unit_execution` prose.

### targeted/ repair subroutines (criterion 4)

New `subroutines/targeted/<kind>.md` under the gate-emitting parents, each reading the existing artifact plus its contract and changing only flagged parts:

- write-content: `targeted/missing-sections.md`, `targeted/violations.md`
- design-create-compositions: `targeted/missing-slots.md`
- dev-build-astro: `targeted/missing-fields.md` (extraction), `targeted/failing-checks.md` (assembly)

Each is added to the parent's `routes.targeted` list and `context_loading` as needed.

### validate-parallel-execution.ts rewrite (criterion 6)

- Delete `validateBatchInputs` and the `batch/*` branch in the entry loop; delete `batch_assignments_path` from `dispatchCarriesUnitEvidence` (keep `work.items`, `unit_spec_path`, `units/*` entries).
- `isBatchSubroutine`/`isAllowedPrepSubroutine` shrink to the new reality: admitted lanes for a fired mandate are `units/*` and `allowed_prep` only.
- Tests rewritten: `test-parallel-execution-mandate.ts` (batch catalog entries gone; catalog counts change; the batch-route exemption at line ~607 deleted), `test-batch-prep-enforcement.ts` (batch-input tests removed, prep allowlist tests kept), `test-manifest-enforcement-batch.ts` (deleted or reduced to the unit-manifest branch — see R2).

## Risks

- R1. `manifest-enforcement.ts` keeps a `batch/*` branch that becomes unreachable once no skill declares `batch/` routes. The brief's owned surfaces name only `validate-parallel-execution.ts`. Call: delete the dead batch branch and its dedicated test file anyway — it exists solely to validate inputs of a deleted mechanism, and leaving it is exactly the residue this epic removes. Flagged for rebuttal/review.
- R2. Blueprint-mode dispatch of a batch skill before blueprint-phase-split lands: `resolveHandoffPhase` requires `phase.skill === handoff.skill`, and execution phases still name the parent. Batch handoffs therefore resolve no phase and fall back to the default route — fine for the batch skill (no routes map, no entries), but any phase-skill binding check elsewhere could still block. Mitigation already in the design: this leaf is verified through fixtures and replay-injection; blueprint wiring is blueprint-phase-split's job. No extra hook work here.
- R3. `check-batch` units carry their subroutine path in the unit data (`check_category` -> `subroutines: [checks/x]` in assignments). The `units` map for test-check-batch keys on `unit_type` = check category (`universal`, `quality-criteria`, `category-rules`) -> `checks/*`. Prep must emit `unit_type` on manifest units; noted as an interface requirement on batch-scripts' output shape, already satisfied since units pass through manifest fields.
- R4. Two dev-build-astro batch skills share one parent; both need `batch.subroutine` pointing at their own deleted key (`batch/content-extraction-batch`, `batch/page-assembly-batch`) so each gets its own library set. Same pattern for test-audit-technical-seo's two skills.

## Simpler alternative considered

`jq` `!` lines in each batch skill (the write-batch.SKILL.md reference shape). Rejected: the unit_type -> subroutine map is YAML frontmatter that `jq` cannot read, so the mapping would be hardcoded per skill in shell; selection logic splits across script and shell; replay-injection.sh would need to reproduce two mechanisms. One script branch is fewer moving parts.

Copying unit subroutines into each batch skill's own `subroutines/` was also rejected: duplicates the parent's documents and drifts.

## Acceptance evidence

- `replay-injection.sh` run on two fixture handoffs (one unit type only; one carrying a `repair` unit) prints exactly the expected document set — criterion 3.
- A fixture/sample log asserts `Route:` and `Turns:` lines exist — criterion 2.
- New/rewritten tests in `test-inject-context.ts` (or a `test-batch-skills.ts`) cover: batch mode emits parent kit + mapped libraries + only present unit types + repair doc; unknown unit_type emits nothing and does not error; missing mapped file exits non-zero.
- `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` exit 0 — criterion 7.
