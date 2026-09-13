# Brief 1: handoff + sync scripts

## 1. Goal

Three shared scripts under `.claude/skills/_shared/scripts/` implementing plan decisions D1–D9, D12, D13: `make-batch-handoffs.sh`, `make-repair-handoffs.sh`, `sync-manifest.sh`; plus `test-batch-scripts.ts`, the `hooks:selftest` append, and the write-content cleanup.

## 2. Acceptance criteria

1. `make-batch-handoffs.sh <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>` writes one valid handoff JSON per batch in the handoff-contract-slim shape, units carrying unit_id, unit_type, path and any per-unit keys the manifest holds. Objective text is passed through the environment, not `awk -v`. Verified with `validate-handoff.ts` on a fixture manifest.
2. `make-repair-handoffs.sh <repairs-yaml-or-json> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>` writes handoffs whose units carry `repair: {kind, items}` and no spec path. A batch handoff may mix full and repair units.
3. `sync-manifest.sh <manifest>` derives the output dir from the manifest's own directory (or a `output_dir` key inside it), marks a unit complete when its file exists, pending otherwise, never in_progress. A fixture test asserts a wrong extra argument is rejected.
5. write-content/scripts/sync-manifest.sh is removed and write-content references the shared script.

## 3. Read-first

- `issues/open/skill-lane-rebuild/batch-model/batch-scripts/plan.md` (in the main checkout; binding shape is in its Interfaces section — copy it exactly)
- `.claude/hooks/tests/test-inject-context.ts`, `.claude/hooks/tests/harness/test-harness.ts`, `.claude/hooks/tests/harness/asserts.ts`
- `.claude/skills/write-content/scripts/sync-manifest.sh` (script being replaced)
- D&R references: `/home/ivan/Work/personal/Net Reach Consulting/D & R Maintenance & Office Cleaning/.claude/skills/write-content/scripts/make-batch-handoffs.sh` and `make-repair-handoffs.sh` (old contract — adapt, don't copy)
- `~/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

New files:
- `.claude/skills/_shared/scripts/make-batch-handoffs.sh`
- `.claude/skills/_shared/scripts/make-repair-handoffs.sh`
- `.claude/skills/_shared/scripts/sync-manifest.sh`
- `.claude/hooks/tests/test-batch-scripts.ts`

Edited files:
- `package.json` — append `&& bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-batch-scripts.ts` to the end of `hooks:selftest`
- `.claude/skills/write-content/SKILL.md` line ~355 — reference `_shared/scripts/sync-manifest.sh` with the one-arg signature
- `.claude/skills/write-content/subroutines/batch/batch-writer.md` line ~109 — same reference update

Deleted: `.claude/skills/write-content/scripts/sync-manifest.sh`

Script contracts (from plan, binding):

- All three: `set -eu`, usage line in header comment, exit non-zero on wrong arg count. YAML→JSON via `bun -e 'const y=require("js-yaml"),f=require("fs");console.log(JSON.stringify(y.load(f.readFileSync(process.argv[1],"utf8"))))' <file>` piped to `jq`. Repo root via `git rev-parse --show-toplevel`; emitted handoff paths are repo-relative with a leading `/`.
- `make-batch-handoffs.sh`: manifest needs top-level `blueprint:` (hard error if absent) and optional `output_dir:` (else manifest dir). Assignments file has `batches: [{batch_id, unit_ids: [...]}]`. For each batch, select manifest units whose `unit_id` ∈ `unit_ids` AND whose `<output_dir>/<unit.path>` does not exist; skip empty batches. Emit `<handoff-dir>/<id-prefix>-r<round>-b<batch_id>.json` exactly matching the plan's JSON shape: `inputs.{batch_id, manifest_path, batch_assignments_path, output_path}`, `verified_inputs`, `outputs.{deliverable_dir, log_path}`, `work.{batchId: "b<N>", parallel_max: 2, items}`. Unit objects = all manifest keys except `status`, plus `output_path`. Objective: `jq -Rs` the file into a JSON string, pass via `--argjson` or `--rawfile` to the handoff-building `jq -n` — never `awk -v`.
- `make-repair-handoffs.sh`: repairs file (`.yaml`/`.yml` via the YAML path, `.json` via `jq` direct) with optional `blueprint:` (required in practice — hard error if absent), `output_dir:` (else repairs-file dir), `units_per_batch:` or `config.units_per_agent_per_round` (default 8), `repairs: [...]`. Chunk entries in file order. Entry with `kind`+`items` → unit `{unit_id, path?, unit_type?, repair: {kind, items}}`; other entries pass through as full units (minus `status`). Write a sibling `<repairs>.batches.yaml` containing `batches: [{batch_id: N}, ...]` lines and point `inputs.batch_assignments_path` at it (manifest-enforcement requires `batch_id: N` lines in that file). Same handoff envelope as above.
- `sync-manifest.sh`: exactly one arg. Output dir = manifest `output_dir` key resolved relative to the manifest dir, else manifest dir. `awk` rewrite: track current unit's `path:`; on `status:` lines inside a unit emit `complete` if `test -f outdir/path` else `pending`; rewrite `updated:` to current UTC ISO. Print `sort | uniq -c` status summary. Never emits `in_progress`.

## 5. Do-not

- No `inputs.units`, no `subroutines`, `libraries`, `outputs.ownership`, `outputs.deliverable_path`, no `scope` field — the slim validator rejects them (plan D1, D3).
- No `yq` (not installed). No `awk -v` for the objective (criterion 1).
- Do not mutate the repairs input file; write the sibling `.batches.yaml` instead (plan D9).
- Do not add `batch_id`/`batch_sequence` synthesis — pass manifest keys through.
- Do not run the full `hooks:selftest` — B does that. Run only the Commands below.
- Return a mismatch with evidence instead of changing an interface; exception is a revised brief from B.

## 6. Ordered steps

1. Write `test-batch-scripts.ts` first (red): fixture manifest (4 units, extra keys `route`/`title`, one unit's output file pre-created), fixture assignments (2 batches via `unit_ids`), fixture repairs file (one `kind`+`items` entry, one full entry), all under a `.temp/batch-scripts-test/` dir. Tests: (a) batch script emits 2 handoffs, each `validate-handoff.ts`-VALID, units carry pass-through keys + `output_path`, pre-existing-output unit excluded; (b) objective with newline+quote survives intact; (c) repair script emits handoff with `repair: {kind, items}` unit and one full unit, no `spec_path` on repair unit; (d) sync-manifest: extra arg → non-zero; missing file → `pending`; existing → `complete`; no `in_progress`; (e) `bash -n` all three scripts. Run it, watch it fail.
2. Write the three scripts. Run the test until green.
3. Delete `write-content/scripts/sync-manifest.sh`; update the two write-content references.
4. Append the test file to `hooks:selftest` in package.json.
5. Run the Commands below; paste output in the report.

Advisory size: ~5 files, under 40 turns.

## 7. Commands

```
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-batch-scripts.ts
```

## 8. Done-when, evidence and report

All four criteria verified by the test file's green output plus `validate-handoff.ts` VALID lines; parity and contracts exit 0.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
