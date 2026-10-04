# Sub-brief U2: workflow + no-path-step audit and migration

## 1. Goal

Judge every tracked test file, runner and fixture under `.claude/workflow/**`, plus every `framework:verify:core` step that names no path (locked policy checks and scan steps), per plan decisions D1, D4, D7. Record verdicts with evidence; identify fail-fast runners for Wave-2.

## 2. Numbered acceptance criteria

1. One verdict row per tracked test/verify file under `.claude/workflow/` AND one row per owned `framework:verify:core` step (list below), written to `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-shared/implementation/verdicts-workflow.md`. Each row: verdict, guarantee, evidence (command + observed result), old-to-new proof mapping where the verdict is not keep/open.
2. For every check removed, replaced or made advisory: the named kept/added test fails on a seeded break and passes restored; paste both runs in the fragment.
3. `## Fail-fast runners` section naming every runner in your paths that stops at its own first failure (loop location, case count); `## Already collect-all` for the rest. Do NOT repair.
4. No edits outside `.claude/workflow/**`, `package.json` named entries, and root `tsconfig.*` verdict notes (tsconfigs are not edited).
5. One commit; return the commit ID.

## 3. Read-first list

- `.claude/workflow/AREA.md`, `docs/reference-index.md`
- `.claude/workflow/orchestrator.md` (top file) only if a verdict needs orchestrator context
- Collect-all pattern already inside your paths: `.claude/workflow/scripts/test-satellite-network-blueprint.ts` ~lines 600-669
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and owned paths

Owned paths: `.claude/workflow/**` (scripts, fixtures, `.spec-template`, `spec.md` is documentation, not a test), `package.json` script entries named below.

Files to judge: `scripts/contracts-verify.ts`, `scripts/test-satellite-network-blueprint.ts`, `scripts/run-satellite-update-replay.ts` + `run-satellite-update-replay.test.ts`, `scripts/fixtures/satellite-live-replay/**`, `scripts/fixtures/satellite-update-replay/**` including `fixtures-verify.test.ts`, `scripts/check-batch-lane-trace.ts` (script `trace:check-batch-lane`, not in the chain), `scripts/generate-skill-deps.ts` (script `generate:deps`).

`framework:verify:core` steps owned (verdict rows only):
- `bun run hooks:verify:core` — delegation step; verdict keep if it correctly delegates.
- `skills:typecheck`, `fingerprint:typecheck`, `lint` — no-path or multi-group steps; locked policy, verdict keep by lock.
- `hooks:typecheck`, `hooks:typecheck:state-fixtures` — inside `hooks:verify:core`; locked policy; verdict keep.
- `contracts:verify`, `skills:scan`, `sections:scan` — scripts under `.claude/hooks/` or `.claude/workflow/`; per D2 record the step verdict only; script internals under `.claude/hooks/` belong to the hooks leaf, never edited.
- `hooks:verify-libraries`, `hooks:verify-mojibake` — scan steps inside `hooks:verify:core`; step verdict only.
- `test:satellite-network-blueprint` — script is yours.
- `skills:generate-schemas`, `ahrefs:typecheck`, `test:migrate-deploy-workers:typecheck` — not in the chain; standalone scripts; `test:migrate-deploy-workers:typecheck` spans groups (shared verdict); the other two are locked policy keeps.
- `clean:state`, `clean:scratch`, `clean:all`, `integration` (delegates to `integrations/_runner.ts`; U3 owns integrations internals) — script verdict rows.

Shared test resource: none. `test-satellite-network-blueprint.ts` builds a temp project; self-contained.

## 5. Do-not, reasons and exceptions

- Do NOT edit `.claude/hooks/**` — hooks leaf owns internals even when the chain step is yours (D2). A scan step judged broken is recorded `open` with evidence, not repaired.
- Do NOT repair fail-fast runners; Wave-2 U5 owns conversion. Record only.
- Do NOT edit `framework:verify`, `framework:verify:core`, or merge_checks composition — verify-aliases leaf owns it.
- Do NOT remove a check before its replacement proof lands and passes. `delete` verdicts need evidence the check guards nothing.
- Do NOT write artifacts under the worktree `issues/` tree; use the absolute leaf path.
- `.env` never opened, printed or written.
- Mismatch rule: return `mismatch` with evidence and smallest correction rather than widening scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `bun install` in your worktree.
2. Inventory `git ls-files .claude/workflow/` for test/fixture/verify paths.
3. Run each owned script standalone; record exit + tail.
4. Judge per file/scenario by the locked guarantee question; split mixed files by concern; exact-output checks block only for named contract/consumer.
5. Repair cheap wiring for keeps; land replacement proofs for merge-replace with seeded-break evidence.
6. Enumerate fail-fast vs collect-all runners.
7. Commit; write fragment; return.

Advisory size: ~15 files audited, few edits, under 100 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All owned test files and steps carry verdict rows with evidence; removed/replaced/advisory checks carry fail-first transcripts; fail-fast enumeration present; one commit returned. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
