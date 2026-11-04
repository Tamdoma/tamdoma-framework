# Brief 1: batch-lane.ts reconcile subcommand

## 1. Goal

Implement plan decisions D1–D8: a `reconcile` subcommand in `batch-lane.ts` that changes a closed write-content inventory in one deterministic step — retire units, add units from specs, bump `inventory_generation`, carry outcomes via `transferInventory`, publish after `fit`, and print the added+rewritten ids.

Worktree: `/home/ivan/.akrogon/worktrees/framework/unit-inventory-reconcile-u1` (detached at leaf HEAD `763a73040b`). Edit only there. The planned test file `.claude/hooks/tests/batch-lane-reconcile.test.ts` already exists on this HEAD — run it, never edit it.

## 2. Acceptance criteria

1. `reconcile <manifest> <assignments> --retire <id>[,<id>...] --add <spec-path>[,<spec-path>...] --skill <worker>`: usage exit 2 on malformed args or missing `--skill`; at least one of `--retire`/`--add` must carry ids.
2. Success on the fixture: `bun test ./.claude/hooks/tests/batch-lane-reconcile.test.ts` all 7 tests pass — publish {a,c,d} manifest with `inventory_generation: 2`, new batch row `b-g2-1` for d, `rewrite.unit_ids` = printed set [d,a], b's page+spec deleted, spec d gains `batch: {batch_id: 'b-g2-1', sequence: 0}`, `fit`/`create`/`rewrite`/`sync` all green, c stays complete via `transferInventory`, a and d pending.
3. Refusals write nothing (exit 1): retained spec `inputs.internal_links[].to_route` == a retired unit's manifest `route` and that unit is not in `rewrite.unit_ids` (stderr names unit and route); added spec `unit_id` already in `units[]`; retired id not in `units[]`; `fit` refuses the staged successor (stderr carries `reason=`). Rewrite-set members are exempt from the link check.
4. Retire-only prints empty stdout, exits 0, clears `rewrite.unit_ids` to `[]` and drops `rewrite.prep_run`.

## 3. Read-first

- `.claude/skills/_shared/scripts/batch-lane.ts` — whole file; copy its `fit` internals (`loadDeclaredBatches`, `probeFit`, `fitSlot`, `HandoffFields`), `absPath`/`relPath`/`loadYaml`/`fail`, `selectUnits`-style list parse, `groupKey`, `resolveOutdir`.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `transferInventory(manifestPath, successorPath, rewriteUnits): {request_id, carried}` (import it), `requestIdFor` hash inputs (ignores `rewrite`, `status`, top-level scalars except blueprint/output_dir/units/inventory_generation).
- `.claude/skills/_shared/scripts/repairs-envelope.ts` — `resolveUnitsPerBatch(envelope)` (manifest `units_per_batch`, else `config.units_per_agent_per_round`, else 8).
- `.claude/skills/_shared/scripts/batch-size-fit.ts` — `batchItems`, `HandoffFields`, `probeFit`, `fitSlot`, `refusalLine`, `jqRender`/`jqTruthy`.
- `.claude/hooks/tests/batch-lane-reconcile.test.ts` — the committed fixture shape and assertions (the contract).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owns: `.claude/skills/_shared/scripts/batch-lane.ts` only. No shared test resource; independent of unit 2.

Implement:

- Usage line in the header comment + `main` dispatch: `reconcile`.
- Arg parse like `fit`: positional `[manifest, assignments]`, flags `--retire`, `--add`, `--skill` (values; `--retire`/`--add` comma lists like `--units` — reject empty elements, dedupe, refuse when both lists empty; `--skill` required else usage).
- Load manifest + assignments. `rewriteSet` = `manifest.rewrite.unit_ids` string array else `[]`.
- Validations (all before any write, `fail(...)` → exit 1): every `--retire` id ∈ `units[]`; every `--add` spec parses as YAML map with a `unit_id` string not in `units[]` and not duplicated within `--add`; link guard — for each unit not retired and not in `rewriteSet`, read its `spec_path` (absPath semantics; skip units without `spec_path`), refuse `RETAINED_LINKS_TO_RETIRED:<unit_id>:<route>` on any `inputs.internal_links[].to_route` equal to a retired unit's manifest `route`.
- Successor manifest (plain JS object → `yaml.dump`): `units[]` = retained rows minus retired, `status: 'pending'` for rewrite-set members and all added rows; added rows appended in `--add` order carrying `unit_id`, `unit_type`, `path` ← spec `output_relpath`, `route`, `title`, `spec_path` ← the `--add` arg string as written, `source_paths` ← `inputs.voice.sources` array ++ `inputs.voc.research_path` when truthy (else `[]`), `batch_id`/`batch_sequence` from its new row, plus `group`/`batch_type` copied when the spec declares them. `inventory_generation` = (existing ?? 0) + 1; `total_units`, `batching.total_batches`, `updated` refreshed; `rewrite.unit_ids` = printed set (add ids then mark ids, dedup order; `[]` for retire-only, drop `rewrite.prep_run` then).
- Successor assignments: drop retired ids from every `batches[].unit_ids`, drop emptied rows; group added units by their `group` field (undefined = one implicit group, in `--add` order), chunk each group by `resolveUnitsPerBatch(manifest)` into rows `batch_id: '<prefix>-g<newGen>-<n>'` (prefix = longest shared leading non-digit run of existing batch_ids after stringification, else `b`; n = 1,2,…), `unit_ids`, `unit_count`; carry `batch_type` when the unit has one. Refresh `config.total_units`/`total_batches` when that `config` block exists.
- Stage both successors beside the targets: `<manifest>.reconcile-next` and `<assignments>.reconcile-next`.
- Fit: run the same check `fit()` runs — `loadDeclaredBatches(stagedManifestAbs, stagedAssignmentsAbs, 'reconcile')` then `probeFit` + `fitSlot` per emitted batch with `HandoffFields` (`skill` from `--skill`, `idPrefix 'reconcile'`, `round '1'`, default objective text `'Produce every unit the handoff carries.\n'`, `logDirRel '/.spec/orchestrator/logs'`, `phase 'reconcile'`, `blueprint`/`outdirRel`/`subject_identity`/`pool` as `fit` computes — reuse `workerPoolCapacity`). On any fail print `refusalLine(...)` via `fail`.
- Then `transferInventory(manifestAbs, stagedManifestAbs, rewriteSet)`; rename staged files over the real paths; write each added spec's `batch:` block (re-dump that spec YAML with `batch: {batch_id, sequence}`; a spec already carrying `batch` is overwritten); delete each retired unit's `path` (under resolved `output_dir`) and `spec_path` files (absPath) when they exist.
- Print one id per line: `--add` spec `unit_id`s in arg order, then `rewrite.unit_ids` mark ids in mark order, deduplicated (a retired id in the mark cannot appear — validation already refuses unknown retire ids before this; an added id in the mark prints once).

## 5. Do-not, reasons and exceptions

- Do not edit the test file — a red or wrong planned test is a mismatch returned to me, not a test fix.
- Do not write fallback/try-catch around failures — `fail()` throws and `main` maps to exit 1 like the other subcommands.
- Do not touch `create`/`rewrite`/`repair`/`sync`/`fit` behavior beyond extracting shared internals if needed; keep their usage/outputs identical.
- Do not invent a default for `--skill`; the manifest `skill:` names the parent, not the worker.
- Do not check added specs for links or retired-route references — the locked design names only the retained-unit guard.
- Exceptions: a revised brief from me authorizing a different interface.

## 6. Ordered steps

1. Read `batch-lane.ts` and the test file end to end.
2. Add the `reconcile` function + dispatch + usage header (~150 lines; model on `fit` + `sync`'s YAML handling).
3. `bun install --frozen-lockfile --backend=copyfile` in your worktree, then run the targeted test (section 7). Iterate until green.
4. `bun run hooks:typecheck` — the file is inside the hooks tsconfig; keep types strict (`Unit`, `Batch` types already in file).

Advisory size: 1 file, under ~25 turns.

## 7. Commands

- `akrogon run-check --name 'reconcile-tests' -- bun test ./.claude/hooks/tests/batch-lane-reconcile.test.ts`
- `akrogon run-check --name 'typecheck' -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

All 7 tests in `batch-lane-reconcile.test.ts` green through `akrogon run-check` and typecheck clean (or only pre-existing errors you did not touch). Commit only `batch-lane.ts` on your detached HEAD with message `feat(unit-inventory-reconcile): batch-lane reconcile subcommand`, return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
