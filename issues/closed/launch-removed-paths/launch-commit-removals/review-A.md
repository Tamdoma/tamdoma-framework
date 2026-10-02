# Review A: launch-commit-removals

Base: `ab700d4cc16dba4c5dd5c3ef9bbd63aa0e6136af`. Reviewed head: `85cb650e2` (commits `c2931caee`, `85cb650e2`).

## Verdict: nits

## Verification evidence

- `git diff $AKROGON_BASE...HEAD --stat`: only the two owned files, +86/-2. Scope matches design (launch-core receipt block + test file).
- `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` on the lane: 30 pass, 0 fail, 103 expects.
- `bun run hooks:parity` and `bun run contracts:verify` run green at implement end (report.md); contracts shows only pre-existing `test-audit-backlink-portfolio` warnings.
- Source inspection: `listHeadFilesReal` matches the plan sketch (ls-tree, HEAD membership, `LAUNCH_GUARD_FAILED` naming `listHeadFiles` on non-zero exit); the `removed_paths` guard throws before `commitExactFiles`; absent/empty `removed_paths` never calls `listHeadFiles`, preserving the recorded call order — confirmed by the unchanged order assertion passing.
- Producer contract checked: `write-profile.ts`/`step-record.ts` write only per-file relative paths (`path.relative` over `listFilesRecursive(distDir)` plus `src/pages/about.astro`), separator-normalized to `/`. HEAD membership matching is therefore correct for every path the real producer emits, and `commitExactFiles` needs no change (probe: `git add -- <deleted>` stages the unstaged deletion; `commit --only` commits it).
- Fail-first proof present in worker return and report: the new case fails against `launch-core.ts` at `$AKROGON_BASE` (HEAD still lists `about.astro`) and passes after restore.
- Doc check: the changed behavior (the conversion commit's file set) is described in no doc; `SKILL.md` only names the receipt's `output_path_pattern`. One line stands: no documented behavior changed.

## Findings

Nit N1 — `git ls-tree -r --name-only` output is parsed per line without `-z`. Git quotes pathnames containing non-ASCII or control characters (`"path/with\nunusual"`), so a `removed_paths` entry with such a name would be dropped from the commit and its stale file would survive in HEAD. Deferred because the only producer (`write-profile`/`removed-paths.json`) emits sanitized ASCII route slugs and `dist/` filenames, so no current realistic source supplies such a path. Promotion evidence: a real receipt carrying a quoted-for-ls-tree pathname, or a future receipt producer emitting arbitrary filenames; the fix is one `-z` flag plus NUL-split parsing.

## Fixes

None.
