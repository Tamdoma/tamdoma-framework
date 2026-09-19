# Plan: content-quality-report-dir

Debate off (`debate: "no"`); synthesized directly from brief + locked design.

## Decisions

- **D1 — One exported shared resolver.** `content-quality-core.ts` gains `export function deriveReportDir(contentRoot: string): string | null`. It normalizes `\` to `/`, applies the existing regex `/^(.*?\.spec\/workspaces\/[^/]+)\/deliverables\/writing\/pages\/([^/]+)(?:\/.*)?$/`, and returns `join(match[1], 'deliverables', 'testing', 'content-quality', match[2])` — `match[1]` passed as the already-absolute prefix string, never `join(...match[1].split('/'))`, which drops the leading slash and lands reports at `<cwd>/home/...` (seed 28). Returns `null` on no match.
- **D2 — Callers keep their own failure modes.** `resolveReportDir` calls `deriveReportDir`; `null` → the existing `INVALID_HANDOFF` `ValidatorHalt`. `resolveQuarantineRunDir` calls `deriveReportDir`; `null` → `{ status: 'skipped' }`. `report_dir` precedence and `deliverable_dir` precedence are untouched. The split-and-join expression is gone from both sites.
- **D3 — Tests live in `test/run-fixtures.ts`.** New cases follow the file's conventions: `CaseResult` entries, sandbox trees under `.temp/test-content-quality/`, `writeGeneratedUnitSpecs` for specs, `Bun.spawnSync` of `run-test-content-quality.ts` whenever the handoff needs `CLAUDE_PROJECT_DIR` pointed at the sandbox (spec-rooted inputs and every quarantine case). In-process `runContentQuality` is used only where the worktree repo root is correct.
- **D4 — Absolute content root, `report_dir` omitted.** Sandbox content root at `<abs sandbox>/.spec/workspaces/website/deliverables/writing/pages/<project>` with one clean markdown file and generated specs; handoff passes the absolute `content_root` and no `report_dir`. Assert `report_json_path`/`report_md_path` equal `<sandbox>/.spec/workspaces/website/deliverables/testing/content-quality/<project>/report.{json,md}`, both exist on disk, the log file's `report_json_path`/`report_md_path` fields match, and `home/` does not exist at the worktree root or inside the sandbox (the defect's stray tree). Same assertions for a spec-rooted `content_root` (`/.spec/...`) via a spawned CLI with `CLAUDE_PROJECT_DIR=<sandbox>`, reading the log JSON for the path assertions.
- **D5 — Explicit `report_dir` still wins.** Absolute content root plus `report_dir: <sandbox>/custom-report` → report files land there; the derived `deliverables/testing/content-quality/` tree is not created.
- **D6 — Trailing slash and nested content directory.** `content_root` values `.../pages/<project>/` and `.../pages/<project>/nested` both derive `.../content-quality/<project>` (the regex's `([^/]+)` captures the project segment; `(?:\/.*)?` absorbs the rest).
- **D7 — Quarantine cases.** Spawned CLI, `CLAUDE_PROJECT_DIR=<sandbox>`, `report_dir` omitted:
  - `ValidatorHalt` after handoff load: copy the `empty-skip-reason` fixture markdown (`<!-- pv-skip: -->` with empty reason) into the sandbox content root → exit 2, stderr `EMPTY_SKIP_REASON`, the derived `.../content-quality/<project>` directory is renamed to sibling `08-content-quality.failed.<timestamp>` under the same absolute parent (exactly one such sibling, original gone).
  - Ordinary validation failure: a markdown file with an em-dash violation → exit 1, report written inside the derived directory, no `08-content-quality.failed.*` sibling.
- **D8 — No collateral moves.** Only `.temp/test-content-quality/` is created and removed by the runner; existing fixtures and `expectReportLocation` are unchanged (its relative-root case still passes — the resolved path is identical, only now absolute).

## Read-first

- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` — `resolveReportDir` :97-104 and `resolveQuarantineRunDir` :124-133 carry the defect; `runContentQuality` :62-95 is the caller surface
- `.claude/skills/test-content-quality/scripts/run-test-content-quality.ts` — `ValidatorHalt` → `quarantineRunDirectory` :10-20
- `.claude/skills/test-content-quality/test/run-fixtures.ts` — `handoff`, `writeGeneratedUnitSpecs`, `expectCliHaltQuarantine`, `expectReportLocation`, `expectCanonicalContentRootCliPass` are the patterns to extend
- `.claude/skills/test-content-quality/test/fixtures/empty-skip-reason/content/core-pages/home.md` — the `ValidatorHalt` trigger to copy
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField` :120-137 (spec-rooted `/.spec/...` → `specBaseDir()`; absolute paths pass through), `CLAUDE_PROJECT_DIR` repo-root detection :33-38
- `learnings/LESSONS.md` — leaf artifacts in the authoritative checkout; `bun test` needs `./` prefix (not applicable here — the runner is a script, not `bun test`)

## Interfaces

- `deriveReportDir(contentRoot: string): string | null` — exported from `content-quality-core.ts`; the only path-derivation site.
- Handoff fields unchanged: `outputs.report_dir` wins when present; `inputs.content_root` may be absolute or `/.spec/...`-rooted.

## Ordered checklist

1. `content-quality-core.ts` — add `deriveReportDir` (D1); rewire `resolveReportDir` and `resolveQuarantineRunDir` (D2); delete both split-and-join expressions → criterion 1
2. `test/run-fixtures.ts` — add D4 absolute + spec-rooted cases, D5 explicit-`report_dir` case, D6 trailing-slash + nested cases → criterion 2
3. `test/run-fixtures.ts` — add D7 quarantine-rename and ordinary-failure cases → criterion 3
4. `bun run test:content-quality` green, including all pre-existing fixtures → criterion 4
5. `bun run hooks:parity && bun run contracts:verify` green (configured `test` check)

## Verification

- `bun run test:content-quality` prints `PASS` for every case; the new cases fail on the unfixed code (the absolute-root case would create `<worktree>/home/`), proving they cover the defect.
- `grep -n "split('/')" .claude/skills/test-content-quality/scripts/content-quality-core.ts` → no hits in the derivation path.
- `git status` in the worktree shows only `content-quality-core.ts` and `run-fixtures.ts` modified; no `home/` directory exists at the worktree root after the run.
- `bun run hooks:parity && bun run contracts:verify` green.

## Operator actions

None — no credentials or `.env` keys (design: agent-owned, no secrets).
