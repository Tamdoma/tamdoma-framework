# Brief 3: Handoff test, fixtures, preflight walkthrough

## 1. Goal

Prove the writer runs without `layout_plan_path` (criterion 2). Plan decisions D11-D12. Depends on brief 1 (writer manifests carry the 8-key required list).

## 2. Numbered acceptance criteria

1. Seven parseable fixture files exist under `write-satellite-content/test/fixtures/layout-plan-retirement/`.
2. New test `write-satellite-content/test/layout-plan-retirement.test.ts` passes: a complete direct-mode handoff without the key validates; the same handoff carrying the key yields identical errors with no key mention; the skill required list equals the 8 named keys.
3. The test leaves no trace: prior `.spec/orchestrator/state.md` bytes (or absence) restored, workspace cache reset, no new files outside the skill test dir.
4. Preflight walkthrough output for all 7 procedure steps against the fixtures is returned in the report.
5. `bun test` on the skill test dir passes (existing plus new test).
6. Changed-test command passes.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/layout-plan-contract/layout-plan-retirement/plan.md` (D11-D12, Needed interfaces).
- `.claude/hooks/validation/validate-handoff-schema.ts` (:768-791 path validation, :1214-1252 envelope, :1282-1291 outputs, :1575 validator, :1627 exports).
- `.claude/hooks/infrastructure/paths.ts:159` (`activeWorkspace`) and `resetWorkspaceCache`; `.claude/hooks/tests/harness/state-fixtures.ts:32` (fixture state frontmatter bytes to mirror with plain fs).
- `.claude/hooks/infrastructure/path-security.ts:46-112` (inputs allow `.claude/`, outputs require `.spec/`/`.temp/`).
- Copy pattern: `.claude/skills/admin-bootstrap-operator-ds/test/canonical-json-parity.test.ts` (bun:test import style for skill tests).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

In worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/layout-plan-retirement`, repo root is cwd. New files only, plus no edits to existing files:

1. Fixtures in `.claude/skills/write-satellite-content/test/fixtures/layout-plan-retirement/`: `persona.json`, `sitemap.json`, `link-plan.json`, `dilutors.json`, `satellite-network-config.json`, `banned-tokens.json`, `universal-voice-bans.json`. Minimal valid JSON; sitemap/link-plan use canonical page kinds only (no aliases), link-plan pages carry `cross_links: []`.
2. Test `.claude/skills/write-satellite-content/test/layout-plan-retirement.test.ts` (bun:test style):
   - Imports: `validateHandoffSchema`, `resolveEffectiveInputManifest` from `../../../hooks/validation/validate-handoff-schema`; `resetWorkspaceCache` from `../../../hooks/infrastructure/paths`; `test`/`expect` from `bun:test`; node fs/path.
   - Handoff: `$schema: handoff-v1`, `mode: direct`, `skill: write-satellite-content`, `objective` one line, `inputs` with the 7 fixture repo-relative paths plus `output_dir: website/_test-layout-plan-retirement/04-content`, `verified_inputs` listing all 8 keys, `outputs: {log_path: '.spec/_test-layout-plan-retirement/logs/2026-09-22-preflight.md', deliverable_dir: '.spec/_test-layout-plan-retirement/deliverable/'}`.
   - Fixture workspace: record prior `.spec/orchestrator/state.md` bytes or absence; `mkdir -p` its dir; write frontmatter naming workspace `website` (mirror `writeActiveWorkspaceState` bytes); `resetWorkspaceCache()`; try/finally restore prior bytes or remove file (and dir only if created empty); `resetWorkspaceCache()` again.
   - Assertions: (a) `result.valid` true, else print `result.errors`; (b) handoff clone plus `layout_plan_path` set to an existing fixture path validates with errors deep-equal to (a) and no error containing the key, with a comment citing the open schema (`validateInputsAgainstManifest` iterates manifest entries only); (c) `resolveEffectiveInputManifest({skill:'write-satellite-content', inputs:{}}, [])` required keys deep-equal `[persona_path, sitemap_path, link_plan_path, dilutors_path, output_dir, network_config_path, banned_token_path, universal_voice_bans_path]`.
3. Preflight walkthrough (criterion 4): execute the 7 steps from `subroutines/validation/preflight.md` by hand against the fixtures: missing-input list, parse summaries, kind-vs-enum check, alias check, `cross_links` check, sha256 per fixture, resume/drift verdict. Paste outputs into the returned report.

## 5. Do-not, reasons and exceptions

- Do not edit any existing file (briefs 1-2 own all edits; this brief is new-files-only). Exception: none.
- Do not import from `.claude/hooks/tests/harness` (test-to-harness coupling); mirror the state bytes with plain fs (D11). Exception: none.
- Do not point inputs at `.spec/` worktree state or ambient repo files; use the new fixtures (stable, self-contained). Exception: none.
- Do not cite `per-site-dispatch.ts:41-44` as execution evidence (D12; substring check, not a run). Exception: none.
- Do not leave `.spec/` or `.temp/` artifacts behind; validation checks strings only, writes nothing (criterion 3). Exception: none.
- If any step conflicts with the plan or the validator rejects the handoff shape, return a mismatch with the pasted errors instead of weakening assertions. Exception: a revised brief from B authorizing the change.
- Restated: exclusions hold because the test must be self-contained and evidence must be real runs; the only way past one is a revised brief from B.

## 6. Ordered steps

1. Fixtures (criterion 1): write the 7 files; verify each parses as JSON.
2. Test red (criterion 2): write the test, run `bun test ./.claude/skills/write-satellite-content/test/layout-plan-retirement.test.ts`, iterate the handoff shape until green without weakening assertions.
3. Suite (criterion 5): `bun test ./.claude/skills/write-satellite-content/test/` passes (existing plus new).
4. Tracelessness (criterion 3): `git status --short` shows only the new test dir files; prior state.md bytes/absent restored.
5. Walkthrough (criterion 4): run the 7 preflight steps by hand, capture outputs for the report.
6. Run section 7 command (criterion 6); repair failures inside this brief only.

Advisory size: about 8 new files, under 35 turns.

## 7. Commands

Run from the worktree root only:

```bash
AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold: fixtures parse, new test green, no trace left, walkthrough outputs captured, skill dir suite green, changed-test command green. Paste the new-test output, skill-dir suite output, `git status --short`, command result, and the 7-step walkthrough. Reread this section and fill the report below before returning.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
