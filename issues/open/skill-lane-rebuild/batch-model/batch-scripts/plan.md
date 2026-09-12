# Plan: batch-scripts

## Decisions

- D1. Units live in `work.items`, not `inputs.units`. handoff-schema.md states a real unit inventory belongs in `work.items`; batch-skills design defines the unit shape `{unit_id, unit_type, path, spec_path?, output_path?, repair?: {kind, items}}` "as written by batch-scripts". The old `inputs.units` pattern died with the old handoff shape. `work.items` requires `outputs.deliverable_dir` (validator). String-filtering consumers (parallel-execution, phase-sequence) see zero items on object arrays; batch skills are the parallelization mechanism, so this is acceptable.
- D2. `blueprint` comes from a top-level `blueprint:` key in the manifest (and in the repairs file for the repair script). The script signature has no blueprint arg and `mode: blueprint` requires the field. Missing key is a hard error.
- D3. `scope` is dropped. Phase names are unique after the prep/execution/finalize split (`-prep`, `-finalize` suffixes); scope existed only for duplicate-skill phase disambiguation.
- D4. `work.batchId` is emitted as `"b<N>"` for traceability; `inputs.batch_id` (integer) and `inputs.batch_assignments_path` are also emitted because manifest-enforcement.ts blocks a `batch/` subroutine handoff without them and requires the assignments file to contain a `batch_id: N` line under `.spec/`.
- D5. `outputs.deliverable_dir` = manifest `output_dir` key if present, else the manifest's own directory; same rule in `sync-manifest.sh` and `make-repair-handoffs.sh` (repairs file `output_dir` key, else its directory). All emitted paths are repo-relative with a leading `/` (old-script convention; `resolveRepoPathField` handles it).
- D6. `outputs.log_path` = `<log-dir>/<handoff-id>.md`. Handoff id = `<id-prefix>-r<round>-b<batch>`.
- D7. YAML parsing goes through `bun -e` + `js-yaml` (repo dependency, present in consumer repos) piped to `jq`. No `yq`. `awk` is kept only for line-rewriting in `sync-manifest.sh`. Objective text is exported as `OBJ_JSON` via `jq -Rs` and read through `ENVIRON`, never `awk -v` (done-criterion 1).
- D8. Batch membership comes from explicit `batches[].unit_ids` in the assignments file. The script does no chunking inference; contiguity is an upstream prep-stage invariant. Units are filtered by on-disk output existence (`<output_dir>/<unit.path>`), not by manifest `status:` — disk is the source of truth shared with `sync-manifest.sh`.
- D9. `make-repair-handoffs.sh` accepts YAML or JSON (detected by extension). Entries with `kind`+`items` become `repair: {kind, items}` units; entries without them pass through as full units, so a handoff may mix both. Batch size from `units_per_batch` or `config.units_per_agent_per_round` in the repairs file, default 8. The repairs file doubles as the `batch_assignments_path` target: it must carry `batch_id` lines, so the script chunks in file order and the file itself satisfies manifest-enforcement.
- D10. `probe-fork-concurrency.sh` has two subcommands: `prepare <run-dir> [N]` writes the probe skill fixture's `run-dir` file and prints the dispatch block for the agent to execute (a bash script cannot invoke the Skill tool); `report <run-dir>` sweeps start/end timestamps, computes max concurrency for flat and nested runs, and prints `fork-concurrency <date> <claude-code-version> flat=<n> nested=<n>` to stdout for the operator to append to `learnings/LESSONS.md`.
- D11. The probe skill fixture is committed at `.claude/skills/_shared/test-fork-probe/SKILL.md` (registered via `findSkillFiles` recursion into `_shared`, skipped by `scan-skill-shape` which filters `_shared` at top level). Frontmatter: `name`, `description`, `context: fork`, `allowed-tools: [Bash]` — `Skill` must be allowed for the nested dispatcher case. Body: read `run-dir` sibling file, write `start <epoch-ns>` / `end <epoch-ns>` to `<run-dir>/<name>.log` via `date +%s%N`, `sleep 2` between.
- D12. One new test file `.claude/hooks/tests/test-batch-scripts.ts` appended to the `hooks:selftest` chain in package.json (same pattern as `test-inject-context.ts`). It builds fixture manifest/assignments/repairs under `.temp/`, runs the scripts via `Bun.spawnSync`, validates emitted handoffs with `bun .claude/hooks/scripts/validate-handoff.ts`, and asserts the sync-manifest extra-arg rejection.
- D13. `write-content/scripts/sync-manifest.sh` is deleted; `write-content/SKILL.md:355` and `write-content/subroutines/batch/batch-writer.md:109` are updated to reference `.claude/skills/_shared/scripts/sync-manifest.sh` with the one-arg signature.

## Read-first

- `docs/reference-index.md` — grounding index
- `learnings/LESSONS.md` — done-criteria verbatim, no live-worktree hook runs in tests
- `.claude/workflow/orchestrator/handoff-schema.md` — slim envelope, `work.items` rule
- `.claude/hooks/validation/validate-handoff-schema.ts` — envelope + `work.items`/`deliverable_dir` coupling
- `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts` — `batch_id`/`batch_assignments_path` requirement for `batch/` routes
- `.claude/hooks/infrastructure/skill-registry.ts` — `_shared` recursion registers the probe skill
- `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts` — live blocker for the probe (see Limitation)
- `.claude/hooks/tests/test-inject-context.ts` + `harness/test-harness.ts` — test pattern
- `.claude/skills/write-content/scripts/sync-manifest.sh` — script being replaced
- D&R reference scripts (old contract, `inputs.units`): `/home/ivan/Work/personal/Net Reach Consulting/D & R Maintenance & Office Cleaning/.claude/skills/write-content/scripts/{make-batch-handoffs.sh,make-repair-handoffs.sh,sync-manifest.sh}`
- Sibling contract: `issues/open/skill-lane-rebuild/batch-model/batch-skills/design.md` (unit shape, handoff-path argument)

## Interfaces

### `make-batch-handoffs.sh <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>`

Manifest YAML: top-level `blueprint:`, optional `output_dir:`, `units:` list with `unit_id`, `unit_type`, `path`, `status`, plus arbitrary per-unit keys (passed through minus `status`). Assignments YAML: `config.units_per_agent_per_round`, `batches: [{batch_id, unit_ids: [...]}]`.

Per batch: collect units whose `unit_id` is in `unit_ids` AND whose output file does not exist; skip the batch when empty. Emit `<handoff-dir>/<id>.json`:

```json
{
  "$schema": "handoff-v1",
  "id": "<prefix>-r<round>-b<batch_id>",
  "mode": "blueprint",
  "skill": "<skill>",
  "objective": "<objective-file contents>",
  "blueprint": "<manifest blueprint>",
  "phase": "<phase>",
  "inputs": {
    "batch_id": <batch_id>,
    "manifest_path": "/<manifest repo-rel>",
    "batch_assignments_path": "/<assignments repo-rel>",
    "output_path": "/<output_dir>/"
  },
  "verified_inputs": ["manifest_path", "batch_assignments_path", "output_path"],
  "outputs": { "deliverable_dir": "/<output_dir>/", "log_path": "/<log-dir>/<id>.md" },
  "work": { "batchId": "b<batch_id>", "parallel_max": 2, "items": [<unit objects>] }
}
```

Unit object: all manifest keys except `status`, plus `output_path` = `/<output_dir>/<unit.path>`.

### `make-repair-handoffs.sh <repairs-yaml-or-json> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>`

Repairs file: optional `blueprint:`, `output_dir:`, `units_per_batch:` (or `config.units_per_agent_per_round`), and `repairs: [{unit_id, kind, items, path?, unit_type?}]`. Chunk entries in file order; entry → unit `{unit_id, path?, unit_type?, repair: {kind, items}}` when `kind`+`items` present, else pass-through full unit. Same handoff shape as above with `batch_assignments_path` pointing at the repairs file itself; the script writes `batch_id: <n>` lines into a `batches:` block it appends to the repairs file only when absent — simpler alternative: emit a sibling `<repairs>.batches.yaml` carrying the `batch_id` lines and point `batch_assignments_path` at it. Prefer the sibling file (never mutate the gate's report).

### `sync-manifest.sh <manifest>`

Exactly one argument; exit non-zero with usage on any other count. Output dir = manifest `output_dir` key (resolved relative to manifest dir) else manifest dir. `awk` rewrite: inside a unit (`^- unit_id:` … next `- unit_id:` or EOF), capture `path:`, rewrite `status:` to `complete` when `test -f <outdir>/<path>` succeeds else `pending`; rewrite `updated:` timestamp. Never emits `in_progress`. Prints `sort | uniq -c` status summary.

### `probe-fork-concurrency.sh`

- `prepare <run-dir> [N=6]`: `mkdir -p <run-dir>`; write `<run-dir>` path into `.claude/skills/_shared/test-fork-probe/run-dir`; print the dispatch block: N `Skill(test-fork-probe)` calls in one message (flat), then 2 dispatcher forks each invoking `Skill(test-fork-probe)` twice (nested).
- `report <run-dir>`: parse `flat-*.log` and `nested-*.log` (`start <ns>` / `end <ns>` lines), sweep-line max overlap per group, print `fork-concurrency <date> <version> flat=<n> nested=<n>`.

## Ordered file/criterion checklist

1. `.claude/skills/_shared/scripts/make-batch-handoffs.sh` — criterion 1
2. `.claude/skills/_shared/scripts/make-repair-handoffs.sh` — criterion 2
3. `.claude/skills/_shared/scripts/sync-manifest.sh` — criterion 3
4. `.claude/skills/_shared/test-fork-probe/SKILL.md` + `.claude/skills/_shared/scripts/probe-fork-concurrency.sh` — criterion 4
5. Delete `.claude/skills/write-content/scripts/sync-manifest.sh`; update `write-content/SKILL.md:355` and `write-content/subroutines/batch/batch-writer.md:109` — criterion 5
6. `.claude/hooks/tests/test-batch-scripts.ts` + `package.json` `hooks:selftest` append — criteria 1–3 verification, criterion 6
7. Run `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` — criterion 6
8. Attempt probe `prepare`+dispatch+`report`; record result (or the documented blocker) in the leaf log — criterion 4 tail

## Verification

- Fixture manifest (3+ units, one with extra keys like `route`/`title`, one already on disk) + assignments with 2 batches → run script → `validate-handoff.ts <skill> <handoff>` prints VALID for each emitted file; assert unit pass-through keys, `work.items` shape, `inputs.batch_id`, env-passed objective with newlines/quotes intact.
- Fixture repairs file (mixed full + `repair` entries) → assert `repair: {kind, items}` units carry no `spec_path`, mixed batch allowed.
- `sync-manifest.sh` fixture: extra arg → non-zero; missing output file → `pending`; existing → `complete`; no `in_progress` in output.
- `bash -n` on all four scripts inside the test file.
- Probe: `prepare` writes fixture + prints block; `report` on synthetic timestamp logs computes correct max overlap (test with fabricated logs, e.g. 3 overlapping → flat=3).

## Limitation (review note)

The probe's live dispatch is blocked in this worktree: `skill-invocation-non-canonical` (enforcement rule, still registered) rejects any Skill-tool invocation of a registered framework skill, and `test-fork-probe` is registered. `skill-dispatch-rule` deletes that rule but is not merged and does not block this leaf. The probe can still run in a consumer repo whose installed framework predates the rule (D&R's copy lacks it). The leaf log records whichever outcome the first run produces; if blocked, the recorded result is the blocker itself and the LESSONS.md line waits for a post-`skill-dispatch-rule` run.
