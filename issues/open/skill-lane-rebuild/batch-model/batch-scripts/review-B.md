# Review B: batch-scripts

Base: `89113b053` (handoff-contract-slim head). Reviewed head: `5b532293e`.

## Verification evidence

- `bun run hooks:selftest` → exit 0 (includes `test-batch-scripts.ts` 7/7, `test-fork-probe.ts` 4/4)
- `bun run hooks:parity` → 34 passed, 0 failed
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only)
- AREA.md check: all 15 paths named in `.claude/skills/AREA.md` exist from repo root.
- Handoff shape verified against `validate-handoff-schema.ts` envelope: `work.items` + `deliverable_dir` coupling satisfied; no `subroutines`/`libraries`/`ownership`/`deliverable_path`/`scope` emitted; `inputs.{batch_id, manifest_path, batch_assignments_path}` satisfy `validateBatchInputs` and `manifest-enforcement`.
- `workItemsFromHandoff` filters `work.items` to strings, so object items yield `itemCount` 0 — no false `parallel-required` block; batch-only routes skip `validateParallelWorkItems` anyway.

## Findings

### Fix

- **F1 — nested probe can never produce `nested-*.log` (done-criterion 4).** `test-fork-probe/SKILL.md` instructs only "write start/end timestamps, sleep 2" for every invocation, and `allowed-tools: [Bash]` excludes `Skill`. The printed dispatch block sends `args="dispatcher-d<j>"` to the same probe skill, but nothing in the skill body branches on a dispatcher arg and nothing invokes `Skill(test-fork-probe)` twice. Result: a real run always reports `nested=0`, so the probe cannot measure whether nested forks exceed 2 — the exact question the criterion exists to answer. Fix: add `Skill` to `allowed-tools` and give the skill a dispatcher branch (when args match `dispatcher-*`, invoke `Skill(test-fork-probe)` twice with `nested-d<j>-1`/`nested-d<j>-2` instead of writing a timestamp log), or ship a separate dispatcher fixture.

### Nits

- **N1 — silent success on malformed assignments.** In `make-batch-handoffs.sh`, `jq -c '.batches[]'` on a file lacking `batches:` errors to stderr but the `while` loop runs zero times and the script exits 0 with no output. A prep-stage contract violation surfaces as "nothing to dispatch". One `jq -e '.batches | type == "array"'` guard would fail loudly.
- **N2 — stale `inputs.units` wording.** `write-content/SKILL.md:354` still says `batch/batch-writer` routes each unit in `inputs.units`; the new contract puts units in `work.items`. The subroutine itself is batch-skills' surface, but the sentence this leaf edited sits one line away and now describes a dead field name.
- **N3 — `run-dir` residue.** `prepare` writes `.claude/skills/_shared/test-fork-probe/run-dir` (untracked) and nothing removes it after a real run; the test cleans up only its own. Harmless, worth a comment in the skill or a `report`-time cleanup.

## Verdict

`fix` — F1 makes the probe's nested case structurally impossible, which fails done-criterion 4's "two dispatcher forks that each fork two workers".
