# Brief 1: batch-lane.ts module + check-batch-reads exports

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-lane-module`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-and-bash-lane/batch-lane-module/plan.md` (steps 1-2)

## 1. Goal

Port the three shell helpers to one bun TypeScript module with one shared handoff writer, one boundary parser, and one partition rule. Plan D1, D2, D4, D5, D8. `check-batch-reads.ts` exports the shared mode derivation and reads validator (plan D3) while keeping its CLI.

## 2. Numbered acceptance criteria

1. `create` emits the same handoff shape as `make-batch-handoffs.sh` for a valid fixture: same envelope keys, `inputs.batch_assignments_path` referencing the supplied assignments file, `verified_inputs` list, log basename `<today>-<normalized-id>.md`, stdout `<path> <unit-count>` per handoff. Verified by diffing module output against `.sh` output on one shared fixture.
2. Each partition defect exits non-zero with the offending unit ids on stderr: unassigned unit, unit in two batches, batch over cap, two units with the same output path, one batch holding two `group` values. Cap is `units_per_batch`, else `config.units_per_agent_per_round`, else 8.
3. `create` keeps disk-exclusion: a unit whose output file exists is excluded unless `review_only: true` or it has no `path`; `review_only` units are always emitted.
4. `repair` converts kind+items entries to units carrying `repair: {kind, items}` (kind/items removed from top level), passes other entries through whole, strips `status`, repo-roots `path`/`output_path`, writes the sibling `<repairs>.batches.yaml` only on success, references it in `inputs.batch_assignments_path`, chunks in file order within each `group`, never mixes groups, and emits units whose file exists when the envelope lists them.
5. `sync` changes only `status:` per unit plus `updated:`, writes `complete` iff the file exists else `pending`, never `in_progress`, and prints per-status counts.
6. `check-batch-reads.ts` exports `deriveUnitMode` and the reads validator; its CLI exit codes and stderr text are unchanged; `batch-lane.ts` imports the validator instead of spawning it.
7. Any failure leaves zero handoff files in the target dir and no sidecar file.

## 3. Read-first list

- `.claude/skills/_shared/scripts/make-batch-handoffs.sh`
- `.claude/skills/_shared/scripts/make-repair-handoffs.sh`
- `.claude/skills/_shared/scripts/sync-manifest.sh`
- `.claude/skills/_shared/scripts/check-batch-reads.ts`
- `.claude/hooks/tests/batch-scripts.test.ts` (exact assertions the module must satisfy later)
- `.claude/hooks/infrastructure/frontmatter-utils.ts` (js-yaml import pattern: `import * as yaml from 'js-yaml'`)
- `check-batch-reads.ts` extensionless import of hooks files is the pattern to copy for the lane check (`specPathFamily`, `decideSpecPath`, `normalizePath` from hooks validation, `activeWorkspace` from hooks infrastructure paths)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit `.claude/skills/_shared/scripts/check-batch-reads.ts`: export `deriveUnitMode(item: Record<string, unknown>): 'create' | 'review' | 'repair'` (repair when `repair` key present and non-null, else review when `review_only === true`, else create) and `validateBatchReads(skill: string, items: unknown[]): void` throwing `Error` with the current stderr text (`unit <id> mode <mode> missing required key <key>` / `path not found: <path>`). Guard the CLI body so importing has no side effects (bun `import.meta.main`); CLI catches and exits 1 with the same text.
- New `.claude/skills/_shared/scripts/batch-lane.ts`:
  - `create <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>` (9 args, usage exit 2)
  - `repair <repairs> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>` (8 args, usage exit 2; repairs file YAML or JSON by extension)
  - `sync <manifest>` (1 arg, usage exit 2)
  - Path rules copied from the shell: repo root via `git rev-parse --show-toplevel`, abs/rel helpers with leading-`/` repo-relative form, `output_dir` resolved against the manifest/repairs dir, log basename lowercase with `s/[^a-z0-9]+/-/g` plus `YYYY-MM-DD-` prefix, lane check requiring `logs` family and allowed path, `parallel_max` from `_shared/constants/batch-slot-pool.json`, staged emit then copy.
  - Handoff JSON identical to the shell `jq -n` template: `$schema: handoff-v1`, `mode: blueprint`, `inputs: {batch_id, manifest_path, batch_assignments_path, output_path}`, `verified_inputs: [manifest_path, batch_assignments_path, output_path]`, `outputs: {deliverable_dir, log_path}`, `work: {batchId: b<N>, parallel_max, items}`.
  - Partition validator: exact coverage against manifest `units[].unit_id`, unique membership, cap, output-path collision on the resolved repo-rooted path, single group per batch (`group` may be absent = implicit group, string, or null).
  - `group` passes through into `work.items` unchanged. Extra unit fields pass through unchanged. `status` stripped.

## 5. Do-not, reasons and exceptions

- Do not delete or edit the three `.sh` files; B deletes them last after tests are retargeted. Exception: none.
- Do not change guard policy in `classify-spec-bash-mutation.ts`; passage comes from the bun-under-`.claude/` shape. Exception: none.
- Do not add the gate run-identity argument to repair; gate-repairs owns it. Exception: a revised brief from B.
- Do not retarget `batch-scripts.test.ts` or touch `inject-context.ts`; briefs 2 and 3 own them. Exception: a revised brief from B.
- Do not widen validation beyond the plan (no new status values, no satellite-specific code). Exception: a revised brief from B.
- On any conflict between this brief and the plan or live code, return a mismatch with evidence instead of changing scope or an interface; the only way forward on a mismatch is a revised brief from B.
- Reasons restated: deletion order keeps the old path green until the new path is proven; guard and gate scope belong to other leaves; test and boundary files have their own owners so parallel edits do not collide.

## 6. Ordered steps

1. `check-batch-reads.ts` for criterion 6: add exports + `import.meta.main` guard; run the existing batch-scripts tests to prove the CLI is unchanged (file: `.claude/skills/_shared/scripts/check-batch-reads.ts`).
2. `batch-lane.ts create` for criteria 1-3 and 7: implement, then diff its handoffs against the `.sh` output on a shared scratch fixture under `.temp/`.
3. `batch-lane.ts repair` for criteria 4 and 7, same scratch-fixture method.
4. `batch-lane.ts sync` for criterion 5 on a scratch manifest copy.
5. Red/green per defect class in criterion 2: show the `.sh` behavior first where it differs (e.g. unassigned units exit 0 with a warning = red baseline), then the module exiting non-zero naming the unit ids (green), pasting both outputs.
6. Delete scratch fixtures under `.temp/`.

Advisory size: 2 files, under 16 turns.

## 7. Commands

Configured changed-test command (run as work lands):

```bash
export AKROGON_BASE=e1239972329b38c00aa8e99f4e6366e7cafcad5c
bun run hooks:parity && bun run contracts:verify
```

Targeted evidence for this brief (CLI probes, no test file changed yet):

```bash
bun test ./.claude/hooks/tests/batch-scripts.test.ts
```

plus direct `bun .claude/skills/_shared/scripts/batch-lane.ts ...` invocations with pasted output. Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted CLI output for the module-vs-shell diff and each defect class, the configured command above passes, and scratch fixtures are deleted. Report limitations and anything unverified explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
