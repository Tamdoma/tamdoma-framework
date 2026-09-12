# Implementation report: batch-scripts

Two sequential workers (briefs 1–2); B ran the full suite and final verification.

## Acceptance criteria results

1. `make-batch-handoffs.sh` — done. One slim handoff per non-empty batch; units in `work.items` carry all manifest keys minus `status` plus `output_path`; membership from `batches[].unit_ids`; disk existence filters finished units; objective via `jq --rawfile`, never `awk -v`. Each fixture handoff prints `VALID` under `validate-handoff.ts`.
2. `make-repair-handoffs.sh` — done. YAML or JSON repairs file; `kind`+`items` entries become `repair: {kind, items}` units, others pass through, so batches mix both. Sibling `<repairs>.batches.yaml` carries the `batch_id` lines manifest-enforcement requires; the repairs file is never mutated.
3. `sync-manifest.sh` — done. Exactly one arg (extra arg → exit 2, asserted by fixture test); output dir from `output_dir` key else manifest dir; emits only `complete`/`pending`, never `in_progress`.
4. `probe-fork-concurrency.sh` — script delivered with `prepare`/`report` split and `test-fork-probe` fixture under `_shared/`. Live dispatch is blocked in this worktree by `skill-invocation-non-canonical` until `skill-dispatch-rule` merges; the blocker is recorded in `implementation/leaf-log.md` as the first run's result.
5. `write-content/scripts/sync-manifest.sh` deleted; `write-content/SKILL.md` and `subroutines/batch/batch-writer.md` reference the shared one-arg script.
6. All three checks exit 0 — evidence below.

## Command evidence (B, final)

- `bun run hooks:selftest` → exit 0 (1078 checks incl. `test-batch-scripts.ts` 7/7 and `test-fork-probe.ts` 4/4)
- `bun run hooks:parity` → 34 passed, 0 failed
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings on `test-audit-backlink-portfolio` `outputs_written`, unrelated)

## Changed files

- New: `.claude/skills/_shared/scripts/{make-batch-handoffs.sh,make-repair-handoffs.sh,sync-manifest.sh,probe-fork-concurrency.sh}`, `.claude/skills/_shared/test-fork-probe/SKILL.md`, `.claude/hooks/tests/{test-batch-scripts.ts,test-fork-probe.ts}`
- Modified: `package.json` (selftest appends), `.claude/hooks/tests/test-hooks-selftest-sandbox-wiring.ts` (sanctioned additions), `.claude/skills/write-content/SKILL.md`, `.claude/skills/write-content/subroutines/batch/batch-writer.md`, `.claude/skills/AREA.md` (new scripts listed)
- Deleted: `.claude/skills/write-content/scripts/sync-manifest.sh`

## Known limitations

- Probe live run blocked by `skill-invocation-non-canonical` (see leaf log).
- `inputs.batch_id` requires integer batch ids in the assignments file.
- `sync-manifest.sh` assumes the two-space unit indentation convention.
- `date +%s%N` needs GNU date on the probing machine.

## Unverified criteria

Criterion 4's live-dispatch portion — blocked per plan Limitation; mechanics verified by synthetic-log tests.

## Repair round 1 (head 5b532293e → 3b7b15324)

Repaired F1 (nested probe dispatch: `Skill` in `allowed-tools`, `dispatcher-d<N>` branch invokes two `nested-d<N>-<i>` workers) and all nits: `batches:` guard (A-N2/B-N1), `inunit` reset (A-N1), `OBJ_JSON` env objective (A-N4), `work.items` wording (B-N2), `run-dir` pre-clean (A-N3/B-N3).

Evidence: `test-batch-scripts.ts` 8/8, `test-fork-probe.ts` 5/5, `hooks:selftest` exit 0, `hooks:parity` 34/0, `contracts:verify` ok.
