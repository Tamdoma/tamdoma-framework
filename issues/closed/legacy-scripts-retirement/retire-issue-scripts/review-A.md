# Review A: retire-issue-scripts

Base: `9b287a558` (origin/main, carries the `issues/` deletions). Reviewed head: `2abbc9d7f`. Debate off (`debate: "no"`), so no positions/rebuttal artifacts — expected.

## Diff reviewed

19 files: deletions of `.claude/hooks/tests/merge-docs-scripts.test.ts`, `.claude/workflow/fixtures/tamdoma-merge-issue/` (8 transcripts), `.claude/workflow/scripts/{check-merge-recipe-coverage,classify-merge-for-docs-review,pull-init-issues-payload}.ts`; edits to `.claude/docs/framework-overview.md`, `.claude/hooks/checksums.json`, `.claude/workflow/AREA.md`, `.gitattributes`, `docs/reference-index.md`, `package.json`. Zero `issues/` paths in the diff — the `issues/.scripts/` and `config.legacy.yaml` deletions landed on origin/main via `9b287a558` before the rebase.

## Verification evidence

- `hooks:parity`: 13 pass / 0 fail.
- `contracts:verify`: `contracts: ok` (warnings only, pre-existing malformed `outputs_written` in test-audit-backlink-portfolio).
- `hooks:selftest`: 1316 pass / 0 fail, 90 files.
- `checksums.json` and `package.json` both parse as JSON.
- Residue grep for `pull-init-issues-payload|classify-merge-for-docs-review|check-merge-recipe-coverage|merge-docs-scripts|tamdoma-merge-issue|config.legacy` outside `issues/` and `.pi-command-logs/`: empty.
- Residue grep for `issues/.scripts` outside `issues/chart|closed|history|continuity` and `.pi-command-logs/`: only `issues/open/` leaf artifacts (the brief/plan describing the deletion) — expected.
- `.claude/workflow/AREA.md` path check: all 11 named paths exist.
- `framework:verify:core` exits 1 on four failures, all reproduced and unrelated to this diff: `scan-context-loading.ts` (`write-content/SKILL.md -> finalize/sync-manifest` uncovered), `lens-closure-proof.test.ts` (Lens resolve closure boundary), `test:audit-design-impeccable` (smoke-website/smoke-landing-pages hard-fail audits), `test:satellite-network-paths` (SCHEMA_MISMATCH). None touch deleted files; the report documents them as pre-existing on base `c5ecc121c`.

## Findings

- N1 (Nit): Done criterion 3 (`framework:verify:core` exits 0) is unmet, blocked by four pre-existing base failures outside this leaf's scope. The diff removed the `lifecycle.ts --self-test` step that was the design's named red cause; the remaining reds are unrelated. Recorded as a Nit, not a Fix — no defect in this diff and no in-scope repair exists.

## Verdict

`nits` — the diff is correct, complete per plan D1–D6, and all blocking checks pass. The only gap is a done criterion blocked by pre-existing main failures, documented in the report.

## Merge evidence (slot A)

- Rebase onto `origin/main` (`9b287a558`): no-op, HEAD unchanged at `2abbc9d7f`.
- `AKROGON_BASE` refreshed to `9b287a55882a4eaae9893753f47e65227f6820bb`.
- `hooks:parity`: 13 pass / 0 fail. `contracts:verify`: `contracts: ok`. `hooks:selftest`: 1316 pass / 0 fail, 90 files.
- Push: `git push origin HEAD:main` → `9b287a558..2abbc9d7f HEAD -> main` (fast-forward).
