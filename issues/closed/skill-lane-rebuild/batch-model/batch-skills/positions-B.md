# Position B: batch-skills

## Recommendation

Ten forked batch skills, each a thin worker whose entire context arrives through one extended `inject-context.ts` call. The batch skill owns frontmatter, a `batch:` block declaring what to borrow from its parent, and a two-turn task. The parent keeps owning every document the worker reads. No `subroutines/` dir, no `routes:`, no `parallelizable`, no `unit_execution`, no `lane` on the batch skill.

### Batch skill names (`<prefix>-<verb>-batch`)

| Parent | Deleted subroutine | New batch skill |
|---|---|---|
| write-content | batch/batch-writer | write-batch |
| design-create-components | batch/shape-extraction-batch | design-extract-shapes-batch |
| design-create-mockup | batch/variant-batch | design-build-variants-batch |
| design-create-compositions | batch/composition-batch | design-compose-batch |
| dev-build-astro | batch/content-extraction-batch | dev-extract-content-batch |
| dev-build-astro | batch/page-assembly-batch | dev-assemble-pages-batch |
| test-audit-technical-seo | batch/meta-tag-batch | test-meta-tag-batch |
| test-audit-technical-seo | batch/schema-batch | test-schema-batch |
| test-audit-deliverable | batch/check-batch | test-check-batch |
| arch-create-wireframe | batch/template-build-batch | arch-build-templates-batch |

### Batch skill SKILL.md shape

```yaml
name: write-batch
description: <one line>
context: fork
agent: general-purpose
background: true
model: claude-opus-4-8
effort: medium
allowed-tools: [Read, Write]        # + Bash for dev-extract-content-batch, dev-assemble-pages-batch
argument-hint: "[handoff-json-path]"
output-type: log
batch:
  parent: write-content             # skill whose kit, principles prefix and subroutines this worker borrows
  libraries:                        # parent-relative paths, the old targets.subroutines[batch/<name>] set
    - libraries/humanizer-seo-reconciliation.md
  units:                            # unit_type -> parent subroutine id; emitted only for types present
    service-page: units/service-page
    ...
  repairs:                          # repair.kind -> parent targeted subroutine; emitted only when present
    missing_sections: targeted/missing-sections
    violations: targeted/violations
```

Body: handoff `cat` `!` line, one `!` line calling `inject-context.ts <batch-skill> "$ARGUMENTS"`, then the task: turn 1 reads every `work.items[].spec_path`/`path` in one message; turn 2 writes every output plus the log in one message; no verification re-read; never read or write manifest or batch-assignments; log to `outputs.log_path` verbatim; `HALT` with the exact hook message on a blocked Write; return `DONE\nLog: <path>`.

Log contract: `Route: whole-skill` plus `Turns: <n>`. `whole-skill` is the only valid form here — the run-trace spec accepts it only for skills with no `subroutines/` dir, and `local-plan` ids would resolve against the batch skill's own (nonexistent) subroutine dir. `Turns:` is contract-only; no hook validates it.

### inject-context.ts extension

When the skill's frontmatter carries `batch:`:

1. Resolve `batch.parent`; load the parent's frontmatter for `kit.quickref`/`kit.contracts` and `context_loading.always`; resolve all file paths under the parent's skill dir.
2. Emit parent `always` libraries plus `batch.libraries` (deduped).
3. Read `work.items` from the handoff. For each distinct `unit_type`, emit `## Subroutine: <id>` for `batch.units[unit_type]`; unknown types emit nothing (the task logs those units failed). For each distinct `repair.kind`, emit `batch.repairs[kind]`.
4. Principles resolve from the batch skill's own prefix — identical to the parent's in all ten cases.
5. Route resolution is skipped entirely in batch mode; batch skills declare no routes.

The `units` map must live on the batch skill, not the parent: `dev-build-astro` and `test-audit-technical-seo` each have two batch skills with disjoint unit sets, and `design-create-components` maps all 16 write-content unit types to one subroutine (`prep/content-shape-extraction`), so a per-skill map is required anyway.

### Parent skill edits

- Delete `routes.batch` and the `context_loading.targets.subroutines` `batch/*` keys. The keys cannot stay: `scan-context-loading.ts` enforces a 1:1 map between `targets.subroutines` keys and files under `subroutines/` (`library-target-token-invalid` / `library-target-uncovered`), so deleting the files while keeping the keys fails `hooks:selftest`. The batch library set moves to the batch skill's `batch.libraries`.
- `unit_execution`: `subroutine_path` value becomes the batch skill name (today it is inconsistent — `subroutines/units/` on write-content, `subroutines/batch/` on the audits). Prefer renaming the key to `batch_skill`; the only hook reader is an error-message field in `validate-parallel-execution.ts`. `units_per_agent_per_round`: 8 everywhere except test-audit-deliverable (stays 3) and test-audit-technical-seo (5 -> 3, audits rule). `parallel_max: 2` on all eight parents.
- dev-build-astro keeps `parallel_mode: internal` (mixed mode with `unit_execution` is blocked) and gets no `unit_execution` block. `parallel_max` 5 -> 2. Its `chosen_plan` drops the `batch/page-assembly-batch` step (deleted subroutine); the scoped plan becomes `prep/compute-batch-assignments` -> spawn `dev-assemble-pages-batch` agents -> `finalize/page-assembly-finalize`, with the spawn step in prose. Prep docs' hardcoded `batch_size = 5` / `parallel_max: 5` become 8 / 2.
- Subroutine tables drop the `batch/*` rows; `unit_execution` prose names the batch skill and prep subroutine.
- New `targeted/<kind>.md` files (criterion 4): write-content `missing-sections`, `violations`; design-create-compositions `missing-slots`; dev-build-astro `missing-fields` (extraction), `failing-checks` (assembly). Each gets a `targets.subroutines` key (scan requires it) and a `routes.targeted` entry.
- Deletions: all `subroutines/batch/*` under the eight parents, `_shared/subroutines/batch/batch-writer-base.md`, `_template/subroutines/_example-batch.md`, and the literal markers `INJECTED LIBRARIES`, `.libraries.md`, `round-robin`, `total_rounds` in skill text. The `BEGIN/END INJECTED LIBRARIES` markers in SKILL.md files are inert text — the idempotence check in `library-injection.ts` runs on the spawn prompt, not the skill file — so deleting them is safe and required by criterion 5.

### validate-parallel-execution.ts rewrite (criterion 6)

- Delete `validateBatchInputs`/`requiredBatchInputs` (batch_id, manifest_path, batch_assignments_path no longer required).
- `dispatchCarriesUnitEvidence`: drop `batch_assignments_path` and the `isBatchSubroutine` branch; keep `work.items`, `unit_spec_path`, `units/*` entries.
- Entry loop: delete the `batch/*` admission branch; admitted partitions for a fired mandate are `units/*` and `allowed_prep` only.
- `validateUnitExecutionGate`: delete the all-`batch/*` early return (dead once no skill declares batch routes).
- `manifest-enforcement.ts` `validateBatchExecution` fires only when a resolved route entry starts with `batch/`; with `routes.batch` gone it is unreachable. It is not in the leaf's owned surfaces — see R2.
- Tests: rewrite `test-parallel-execution-mandate.ts` (batch catalog entries, batch-route exemption, `subroutine_path` expectations), `test-batch-prep-enforcement.ts` (drop batch-input cases, keep prep allowlist), `test-manifest-enforcement-batch.ts` (delete or reduce — tied to R2), extend `test-inject-context.ts` for batch mode.
- `replay-injection.sh` must compute the expected document set through the same batch-mode path (units map filtered by handoff unit types, repairs by kind) — criterion 3 runs it against the new skills.

## Risks

- R1. Blueprint-mode batch handoffs are blocked today, not just unrouted: `validate-handoff-schema` errors `skill-not-allowed-in-phase` when `phase.skill !== handoff.skill`, and `make-batch-handoffs.sh` always emits `mode: blueprint` with the parent's phase name. Until blueprint-phase-split lands, generated batch handoffs fail schema validation. The design already scopes verification to fixtures + replay-injection, so this is a recorded limitation, not new hook work — but the plan must say plainly that live dispatch is impossible in the interim.
- R2. `manifest-enforcement.ts` keeps a dead `batch/*` branch and `test-manifest-enforcement-batch.ts` tests it. Owned surfaces name only `validate-parallel-execution.ts`. Call: delete the dead branch and its test anyway — it exists solely to validate inputs of a deleted mechanism, and leaving it is the residue this epic removes. Flagged for rebuttal/review.
- R3. `unit_type` vocabulary is the contract between batch-scripts prep output and each batch skill's `units` map. design-create-components reuses write-content's 16-type vocabulary; test-check-batch keys on check categories (`universal`, `quality-criteria`, `category-rules` -> `checks/*`); test-audit-technical-seo splits meta-tag vs schema units across two batch skills. A unit_type with no map entry is skipped by the injector and must be logged failed by the worker — the task section must say so.
- R4. `Route: whole-skill` satisfies the log contract but loses per-subroutine traceability in logs. Acceptable: the log lists unit_ids and the injected set is derivable from the handoff.
- R5. dev-build-astro's internal mode has no mandate coverage for the batch spawn step; discipline rests on prose. Same is true today for its inline batch subroutine, so no regression.

## Simpler alternative considered

`jq` `!` lines per batch skill (the write-batch reference shape). Rejected: the unit_type -> subroutine map is YAML frontmatter `jq` cannot read, so the map would be hardcoded in shell per skill, selection logic would split across script and shell, and replay-injection would reproduce two mechanisms. One injector branch is fewer moving parts and keeps the map next to the skill that owns it.

Copying unit subroutines into each batch skill's own `subroutines/` was also rejected: duplicates parent documents and drifts.

## Acceptance evidence

- `replay-injection.sh` on two fixture handoffs (one unit type only; one carrying a `repair` unit) prints exactly the expected document set — criterion 3.
- A fixture/sample log asserts `Route:` and `Turns:` lines exist — criterion 2.
- `test-inject-context.ts` batch-mode cases: parent kit + always + `batch.libraries` emitted; only present unit types emitted; repair doc emitted only with `repair.kind`; unknown unit_type emits nothing and does not error; missing mapped file exits non-zero.
- `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` exit 0 — criterion 7.
