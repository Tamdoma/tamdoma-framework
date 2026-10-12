# Fix brief R5: F2 — batch-lane-trace prunes consumer to receipt-bound evidence

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/check-scratch-r5

## 1. Goal

Repair review-B re-check F2 for `run-batch-lane-trace.ts`: a successful run must not retain the full copied consumer tree. The kept set is the receipt + the exact files `check-batch-lane-trace` dereferences; everything else under the run root is removed at run end.

## 2. Numbered acceptance criteria

1. After `trace-receipt.json` is written, the consumer tree under `runDir` is pruned to exactly the kept set: every absolute path the receipt records that lives inside `runDir` — all `artifact_sha256` keys under `runDir`, `manifest_path`, `assignments_path`, `batches[].handoff_path`, `repair_handoff_path`, `gates[]` paths the checker reads (`report_json_path`, `repairs_path`, `log_path`, `handoff_path`), `batches[].log_path` — audit `check-batch-lane-trace.ts` for the complete list. Paths outside `runDir` (child transcripts under `~/.claude/projects`) are never touched or rewritten.
2. Receipt paths stay absolute and unchanged — no rewriting, no export copies. The pruned consumer keeps the same paths the receipt names, so `check-batch-lane-trace --receipt` stays valid.
3. Applies to owned (default mkdtemp) AND caller-named (`--out-dir`/`--scratch-root`) roots: the copied consumer is owned scratch either way; the runDir minus consumer, the receipt, and the bound artifacts are the named evidence. Owned-root exit handler from R1 stays (removes root when no receipt exists).
4. `check-batch-lane-trace.ts` unchanged.
5. Regression proof: extend `.claude/hooks/tests/scratch-writer-cleanup.test.ts` — prove pruning at the function level or via a scripted run stub (whatever is smallest at the real boundary): after the run, `consumer/` contains only receipt-named files, `batches`/`node_modules`-scale trees are gone, receipt still parseable. A unit-level proof that enumerates a synthetic runDir + receipt and asserts only bound paths survive is acceptable if driving the full live run is infeasible.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `issues/open/worktree-isolation/check-scratch/review-B.md` — re-check section "F2 remains Fix, partially repaired"
- `.claude/workflow/scripts/run-batch-lane-trace.ts` — `main`, `artifactPaths` (~line 830), `runDir`, `consumer`, owned-root exit handler (added by R1 commit `8ad64af0c`)
- `.claude/workflow/scripts/check-batch-lane-trace.ts` — complete list of receipt fields it reads from disk: `manifest_path`, `assignments_path`, `batches[].handoff_path`, `repair_handoff_path`, `gates[].repairs_path`, `gates[].run.report_json_path` / `log_path`, `artifact_sha256` keys, `child_transcript_path` (external — `~/.claude/projects`, keep verbatim)
- `.claude/hooks/tests/scratch-writer-cleanup.test.ts` — existing driver cases (R1)

## 4. Change list and interfaces

Owned paths (edit only these):

- `.claude/workflow/scripts/run-batch-lane-trace.ts` — after the receipt write, walk `consumer/` recursively and delete every file/directory not in the kept set (ancestors of kept files stay). Build the kept set from `artifactPaths` + the full checker-dereferenced list. Log `consumer pruned to N kept files`.
- `.claude/hooks/tests/scratch-writer-cleanup.test.ts` — the pruning proof case.

Prerequisites: none. Shared resource: none. Owned paths: the 2 above.

## 5. Do-not, reasons, exceptions

- Do not touch `check-batch-lane-trace.ts` or receipt field names — checker contract is byte-sensitive.
- Do not delete or relocate `child_transcript_path` files — they live in `~/.claude/projects` (Claude project store), not scratch.
- Do not remove `runDir` itself when a receipt exists — it is the named evidence holder.
- Keep `declared_pins` in the receipt — it's data, not a path.
- `bun test` needs the `./` prefix.
- A needed file outside §4 = return mismatch with evidence.

## 6. Ordered steps

Advisory size: 1-2 files, ≤25 turns.

1. Audit the checker for every receipt path field it dereferences; build the kept set in the runner. AC1-2.
2. Implement the prune after receipt write, before the exit-handler decision. AC1-3.
3. Proof per AC5; `bun test ./.claude/hooks/tests/scratch-writer-cleanup.test.ts` green; `hooks:typecheck`.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/scratch-writer-cleanup.test.ts
bun run hooks:typecheck
```

## 8. Done-when, evidence and report

Prune proven at the real boundary or closest feasible; checker path list audibly audited. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
