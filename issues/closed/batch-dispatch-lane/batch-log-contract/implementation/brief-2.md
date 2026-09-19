# Brief 2: generator log contract (make-batch-handoffs.sh + make-repair-handoffs.sh)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-log-contract

## 1. Goal

Implement plan decisions D1, D2, D3 for leaf `batch-log-contract`: both generators build a dated normalized log basename, validate everything before writing anything, and refuse to emit any handoff on failure.

## 2. Acceptance criteria

1. `outputs.log_path` basename is `<YYYY-MM-DD>-<normalized-id>.md` where normalized-id is the handoff id lowercased with every run of `[^a-z0-9]` collapsed to one hyphen (`tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9]\+/-/g'`, no trimming); date is `date +%F` at generation. Handoff `id` and handoff filename are unchanged.
2. Preflight-then-publish: every handoff object is computed into a `mktemp -d` staging dir (trap cleanup); all validations run before any publish; publish copies staged files into `handoff-dir` and, for the repair generator, writes `<repairs>.batches.yaml` only after all checks pass.
3. Validations (exit 1, stderr names the offender): existing blueprint/dangling-unit checks; duplicate `batch_id` in the assignments array (batch generator); two handoff ids normalizing to the same log basename (names both ids); each `outputs.log_path` must satisfy the logs lane; repair entries require `unit_id` (repair generator).
4. Lane check: `bun -e` require of `.claude/hooks/validation/validate-spec-path.ts` (`specPathFamily`, `decideSpecPath`, `normalizePath`) and `.claude/hooks/infrastructure/paths.ts` (`activeWorkspace`), resolved by absolute repo path; pass requires `specPathFamily(normalized, ws) === 'logs'` and `decideSpecPath(normalized, ws).allowed`; a null `normalizePath` result fails (N2).
5. `batch-scripts.test.ts` proves: uppercase/underscore/no-date id-prefix produces a lane-valid basename; invalid log dir exits 1 before any handoff file exists; colliding normalized ids exit 1 naming both; duplicate batch ids exit 1 naming both (batch generator); a failure on the last batch leaves no earlier handoff file on disk; each emitted `outputs.log_path` passes `specPathFamily`/`decideSpecPath` for the logs lane; the review_only/missing-path selection at `make-batch-handoffs.sh:84-86` is unchanged (a `review_only: true` unit whose output exists is still emitted; a unit with no `path` is still emitted).
6. The test fixture `logDir` moves to the root logs lane `.spec/testing/logs/test-batch-skill` (spawned scripts inherit `TAMDOMA_TEST_SPEC_ROOT` from the bunfig preload, so `.spec` resolves into the sandbox); existing assertions on `log_path` update to the dated basename.

## 3. Read-first list

- `.claude/skills/_shared/scripts/make-batch-handoffs.sh` — streaming write loop lines 80-112; selection at 84-86; `yaml2json` bun -e pattern at line 38.
- `.claude/skills/_shared/scripts/make-repair-handoffs.sh` — chunk build 75-82, `batches.yaml` write 91-95, write loop 97-112.
- `.claude/hooks/validation/validate-spec-path.ts` — `specPathFamily`, `decideSpecPath`, `normalizePath` signatures.
- `.claude/hooks/infrastructure/paths.ts` — `activeWorkspace`.
- `.claude/hooks/tests/batch-scripts.test.ts` — fixture layout, `run()`, `validateHandoff`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `make-batch-handoffs.sh`: add `log_basename()` helper, `lane_check()` helper, preflight loop building staged handoffs, collision/duplicate/lane checks, publish loop.
- `make-repair-handoffs.sh`: same restructure; `unit_id` presence check per repair entry; `batches.yaml` moves to publish stage.
- `batch-scripts.test.ts`: new cases per criterion 5; `logDir` change; `log_path` assertion update.
- stderr contract: `make-batch-handoffs: <reason>: <path-or-ids>` / `make-repair-handoffs: ...` on exit 1 (existing prefix style).

## 5. Do-not, reasons and exceptions

- Do not change handoff `id`, handoff filenames, `work.items` content, `verified_inputs`, or the review_only/missing-path selection — locked by the brief and asserted by existing tests.
- Do not widen the log lane or add a second coverage rule — foreclosed by the design.
- Do not validate `handoff-dir` or `output_path` — the leaf validates `outputs.log_path` only.
- Do not trim leading/trailing hyphens from the normalized id — the spec is lowercase + collapse only.
- Do not touch posttool-read, skill-completion, hook-state, or SKILL.md files — other briefs own them.
- A conflicting requirement, wrong interface, or scale problem is a mismatch: return it with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

Advisory size: about 3 files, under 30 turns.

1. Write the new `batch-scripts.test.ts` cases (normalization, lane failure, collisions, duplicate batch ids, last-batch failure atomicity, lane validation of emitted paths, review_only/no-path selection); change `logDir` to `.spec/testing/logs/test-batch-skill`; run `bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts` — expect red on the new cases.
2. Rewrite `make-batch-handoffs.sh` to preflight-then-publish; rerun — expect green.
3. Rewrite `make-repair-handoffs.sh` the same way; rerun — expect green.
4. Run the section-7 command.

## 7. Commands

```text
bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts
AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All criteria green with pasted outputs; both scripts still pass `bash -n`; emitted handoffs still `VALID` under `validate-handoff.ts`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
