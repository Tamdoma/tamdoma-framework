# Review A: content-quality-report-dir

Base: 819b4bc6f29fd3080161a20baa854c0e7fc02811
Reviewed head: 9a117e1f2 (branch `content-quality-report-dir`)
Debate: off (`debate: "no"`) — no positions/rebuttal artifacts expected.

## Scope inspected

- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (diff)
- `.claude/skills/test-content-quality/test/run-fixtures.ts` (diff, +285)
- Live surface: `run-test-content-quality.ts` halt→quarantine path, `repo-paths/index.ts` `resolveRepoPathField`/`CLAUDE_PROJECT_DIR`, `empty-skip-reason` fixture, `skip-marker.ts` EMPTY_SKIP_REASON halt.
- AREA.md files in diff: none — area check vacuous.

## Done-criteria verdicts

1. One exported resolver, split-and-join gone — PASS. `deriveReportDir` exported; both `resolveReportDir` and `resolveQuarantineRunDir` call it; `match[1]` kept as absolute prefix string; `grep "split('/')"` → no hits.
2. On-disk + logged path assertions — PASS. `absolute-report-dir-derived` asserts exact `report_json_path`/`report_md_path`, log fields, file existence, and no `home/` at worktree root or sandbox. `spec-rooted-cli-derived` spawns CLI with `CLAUDE_PROJECT_DIR=<sandbox>` and asserts the same via log JSON. `explicit-report-dir-respected` asserts explicit dir wins and derived tree absent. `trailing-slash-nested-derived` covers both forms. These cases fail on the unfixed code (old join produces `<cwd>/home/...`).
3. Quarantine — PASS. `quarantine-derived-halt` copies the `empty-skip-reason` fixture (halt confirmed in `skip-marker.ts:9`, fires inside `runContentQuality` after `readHandoff`), asserts exit 2, `EMPTY_SKIP_REASON`, exactly one `08-content-quality.failed.*` sibling under the absolute parent, original gone. `quarantine-derived-validation-failure` uses an em-dash violation → exit 1, report inside derived dir, zero failed siblings.
4. Existing fixtures — PASS. 68/68 cases pass; only the two planned files modified; `git status` clean; no `home/` at worktree root.

## Verification evidence

- `bun run test:content-quality` — 68 PASS, 0 FAIL (run by A).
- `AKROGON_BASE=819b4bc6… bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok`; warnings are pre-existing malformed `outputs_written` in `test-audit-backlink-portfolio`, unrelated to this diff.
- `git status` clean; `.temp/` is gitignored; no stray trees.

## Findings

None. No Fix, no Nits.

## Verdict

ready

## Merge evidence (slot A)

- Rebase: `origin/main` @ `a94813873` (old base `819b4bc6f`), no conflicts; rebased head `e16ec65c6`.
- `bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings only).
- `bun run hooks:selftest` — 1498 pass, 0 fail.
- `bun run test:content-quality` — 68 PASS, 0 FAIL post-rebase.
