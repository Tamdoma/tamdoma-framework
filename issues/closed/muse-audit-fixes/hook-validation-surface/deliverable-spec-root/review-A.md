# Review A: deliverable-spec-root

Base: 1fa86f5f900f36bd397d1558cf7dfac536dab419
Reviewed head: b87f80f5836266a7b7fb8a8078cb7b0b300499c1
Diff: 3 files, +56/-16 (deliverable-verification.ts, deliverable-verification.test.ts, checksums.json)
Debate: off — no positions/rebuttal artifacts expected or present.

## Findings

None.

## Verification evidence

- Module diff matches plan D1–D3 verbatim: `resolveRepoPathField` added to the existing `./paths` import, `resolveRepoRelativePath` exported, `.spec` first-segment routes through `resolveRepoPathField`, non-`.spec` branch keeps the original input and the exact base expression `resolveInRepo(inputPath.replace(/^[/\\]+/, ''))`. Interior backslashes on POSIX stay untouched in the non-spec branch.
- `resolveRepoPathField` confirmed live in `repo-paths/index.ts` (line ~120): `normalizePath` trims/unquotes/converts backslashes, first segment `.spec` joins `specBaseDir()` which honors `TAMDOMA_TEST_SPEC_ROOT`. `paths.ts` re-exports it; `setTestSpecRoot`/`resetTestSpecRoot` at lines 313/318.
- Sandbox test declares the `.spec` deliverable only via the log's `## Deliverables Created` list, never `handoff.outputs` (D4). Table test covers all 8 rows: `.spec/x`, `/.spec/x`, `\\.spec\\x` → `path.join(specRoot, 'x')`; `.specification/x`, `/home/x`, `"quoted"`, ` padded `, `//x` → base formula verbatim (D5).
- `afterAll` restores `TAMDOMA_TEST_SPEC_ROOT` via `setTestSpecRoot(orig)` when defined else `resetTestSpecRoot()`; no `return` inside `finally`.
- Red evidence in the report is consistent with the code path: pre-change, `.spec/...` resolves to `<repo>/.spec/...` which is absent, so check 4 fails.
- `checksums.json` regenerated: sha256 of both touched files matches recorded entries (`b4d868b0…`, `2f9d0b70…`). Reordering of unrelated entries is generator re-sort; no content changes to other entries.
- No AREA.md files in the diff; area-path check not applicable.
- Checks run by reviewer:
  - `bun test ./.claude/hooks/tests/deliverable-verification.test.ts` — 5 pass 0 fail
  - `bun test ./.claude/hooks/tests/hook-runtime-overhead.test.ts` — 6 pass 0 fail
  - `AKROGON_BASE=1fa86f5f900f36bd397d1558cf7dfac536dab419 bun run hooks:parity` — 13 pass 0 fail
  - `bun run contracts:verify` — ok (pre-existing warnings only)

## Acceptance criteria

1. Sandbox test passes on change; fails on pre-change module (consistent with reported red evidence). PASS
2. Table test: 3 spec forms route to spec root, 5 non-spec forms byte-identical to base. PASS
3. `hook-runtime-overhead.test.ts` green. PASS
4. `hooks:parity` + `contracts:verify` green. PASS
5. `checksums.json` regenerated last, matches committed bytes. PASS

## Verdict

ready

## Merge rebase conflict (slot A, merge phase)

Rebase of b87f80f58 onto origin/main 7ffad08ea (frontmatter-evidence-inputs fix-2) conflicts.

- Conflicting file: `.claude/hooks/checksums.json` (UU). Both sides regenerated checksums; the file is generated — resolution is to take the rebased module/test edits and rerun `bun .claude/hooks/scripts/generate-checksums.ts` as the last write before continuing the rebase.
- Clean-applied edits staged: `.claude/hooks/infrastructure/deliverable-verification.ts`, `.claude/hooks/tests/deliverable-verification.test.ts`.
- Rebase target: origin/main @ 7ffad08ea. Unfinished rebase context preserved in the worktree for B.

Resolution: `akrogon phase` refused the dirty mid-rebase worktree, so A resolved in place — took the regenerated checksums side, reran `bun .claude/hooks/scripts/generate-checksums.ts` (204 checksums), continued the rebase. New head: eb877af96.

Post-rebase checks (AKROGON_BASE refreshed to 7ffad08ea):
- `bun run hooks:parity` — 13 pass 0 fail
- `bun run contracts:verify` — ok (pre-existing warnings only)
- `bun run hooks:selftest` — 1388 pass 0 fail, 94 files
- `test_changed` (parity + contracts with AKROGON_BASE set) — green
