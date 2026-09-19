# Brief 1: content-quality-report-dir — shared report-dir resolver + tests

## 1. Goal

Fix the derived report/quarantine directory in `test-content-quality` so an absolute content root keeps its leading slash (plan D1-D8). One exported resolver `deriveReportDir` is used by both `resolveReportDir` and `resolveQuarantineRunDir`; the `join(...match[1].split('/'))` expression is deleted.

## 2. Numbered acceptance criteria

1. `content-quality-core.ts` exports `deriveReportDir(contentRoot: string): string | null`; both `resolveReportDir` and `resolveQuarantineRunDir` call it; no `split('/')` remains in the derivation path.
2. `bun run test:content-quality` passes with new cases asserting, on disk and in the logged `report_json_path`/`report_md_path`:
   - absolute content root, `report_dir` omitted → report lands under `<sandbox>/.spec/workspaces/website/deliverables/testing/content-quality/<project>/`; no `home/` directory exists at the worktree root or inside the sandbox;
   - spec-rooted `content_root` (`/.spec/...`) via spawned CLI with `CLAUDE_PROJECT_DIR=<sandbox>` → same derived location;
   - explicit `report_dir` respected, derived tree not created;
   - trailing slash (`.../pages/<project>/`) and nested content dir (`.../pages/<project>/nested`) both derive `.../content-quality/<project>`.
3. Quarantine: spawned CLI, `report_dir` omitted, `CLAUDE_PROJECT_DIR=<sandbox>` — a `ValidatorHalt` after handoff load (copy the `empty-skip-reason` fixture markdown) exits 2 and renames the derived dir to sibling `08-content-quality.failed.<timestamp>` under the same absolute parent (exactly one sibling, original gone); an ordinary validation failure (em-dash in body) exits 1, writes the report into the derived dir, creates no `.failed` sibling.
4. All pre-existing `run-fixtures.ts` cases still pass; nothing outside `.temp/test-content-quality/` is created or deleted.

## 3. Read-first list

- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` — defect at `resolveReportDir` :97-104 and `resolveQuarantineRunDir` :124-133
- `.claude/skills/test-content-quality/scripts/run-test-content-quality.ts` — `ValidatorHalt` → `quarantineRunDirectory` :10-20
- `.claude/skills/test-content-quality/test/run-fixtures.ts` — copy the conventions of `expectCliHaltQuarantine`, `expectReportLocation`, `expectCanonicalContentRootCliPass`, `writeGeneratedUnitSpecs`, `writeHandoff`
- `.claude/skills/test-content-quality/test/fixtures/empty-skip-reason/content/core-pages/home.md` — halt trigger to copy
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField` :120-137; `CLAUDE_PROJECT_DIR` sets repo root :33-38
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `content-quality-core.ts`: add `export function deriveReportDir(contentRoot: string): string | null` — normalize `\`→`/`, apply the existing regex `/^(.*?\.spec\/workspaces\/[^/]+)\/deliverables\/writing\/pages\/([^/]+)(?:\/.*)?$/`, return `join(match[1], 'deliverables', 'testing', 'content-quality', match[2])` or `null`. `resolveReportDir`: `report_dir` wins (unchanged), else `deriveReportDir` → `null` throws the existing `INVALID_HANDOFF` halt. `resolveQuarantineRunDir`: `report_dir` wins (unchanged), else `deriveReportDir` → `null` returns `{ status: 'skipped' }`.
- `test/run-fixtures.ts`: add `CaseResult` functions per criteria 2-3 and register them in the `results` array. Spawned cases use `Bun.spawnSync([process.execPath, '.claude/skills/test-content-quality/scripts/run-test-content-quality.ts', handoffPath], { env: { ...process.env, CLAUDE_PROJECT_DIR: <abs sandbox> } })` and read the log JSON for path assertions. Absolute sandbox paths via `join(process.cwd(), tempRoot, ...)` or equivalent.

## 5. Do-not, reasons and exceptions

- Do not change handoff schema, input precedence, report content, exit codes, or the regex itself — locked design exclusions; exception: none.
- Do not touch existing fixtures or `expectReportLocation` — criterion 4; exception: none.
- Do not create files outside `.temp/test-content-quality/` during tests — the defect being fixed is exactly a stray tree; exception: none.
- Do not weaken or skip a failing pre-existing case — return a mismatch with evidence instead; exception: a revised brief from B.
- Do not write anything under `issues/` in the worktree — artifacts live in the authoritative checkout; exception: none.

Restated: schema/precedence/report/exit-code changes, fixture edits, stray trees, weakened tests, and worktree `issues/` writes are all out of scope; the only exception is a revised brief from B.

## 6. Ordered steps

1. Add `deriveReportDir` and rewire both callers in `content-quality-core.ts` → criterion 1.
2. Add the new `CaseResult` functions and register them → criteria 2-3.
3. Run `bun run test:content-quality`; demonstrate the new absolute-root case fails on the pre-fix code if you test before step 1, otherwise just show green → criteria 2-4.

Advisory size: 2 files, under 12 turns.

## 7. Commands

Changed-test command (run as work lands):

```bash
AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity && bun run contracts:verify
```

Also run `bun run test:content-quality` — it is the suite that exercises this change.

## 8. Done-when, evidence and report

All four criteria green with pasted `bun run test:content-quality` output showing every case `PASS`, plus the changed-test command output. Tests use temp dirs and real processes only; no real panes, GitHub, or sockets.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
