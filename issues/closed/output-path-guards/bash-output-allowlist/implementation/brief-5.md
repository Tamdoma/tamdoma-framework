# Brief 5 (repair round 2): `..` normalization and failed-`cd` modeling

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/bash-output-allowlist`
Findings: `/home/ivan/Work/infra/tamdoma/framework/issues/open/output-path-guards/bash-output-allowlist/review-A.md` re-check section — F1 and F3 remain open at `c1f7b5fdd`.

## 1. Goal

Close two remaining bypasses in `.claude/hooks/validation/classify-spec-bash-mutation.ts` and add regression fixtures in `.claude/hooks/tests/write-lane-reachability.test.ts`.

## 2. Acceptance criteria

1. `..`/`.` segments in path tokens are collapsed before the guarded test. Apply `path.posix.normalize` to the string `normalizePath` returns inside `resolveTokenToNormalized`, and to `normalizePath(cwd)`'s result in `detectGuarded`. Verified outcomes: `sed -i 's/a/a/' .spec/administration/../administration/deliverables/x.md`, `perl -pi -e 's/a/a/' <same>`, `cat <same>` → `{allowed:false, code:'spec-bash-write'}` (the first two block on command word; `cat` blocks because the command is guarded and… wait — `cat` IS read-only, so `cat <guarded>` stays ALLOWED — do not fixture `cat` as blocked; fixture it as allowed to pin that reads still pass). Correct fixtures: `sed -i`, `perl -pi`, `truncate -s 0`, `install /tmp/x` on the `..`-spelled guarded path → blocked; `cat`/`grep` on the same spelling → allowed.
2. `effectiveCwdChain` models failed `cd`: update the effective cwd only when the resolved `cd` target exists and is a directory at classification time (`fs.existsSync` + `fs.statSync().isDirectory()` on the resolved absolute path — resolve relative targets against the current effective cwd or `repoRoot()` when null). A `cd` whose target does not exist leaves the effective cwd unchanged. Verified outcomes with `cwd` inside a guarded tree: `cd /nonexistent-dir-xyz; cat > f.md` → blocked `spec-bash-write` (runtime `cd` fails, `f.md` lands in the guarded cwd); `cd /tmp; cat > f.md` → allowed (`/tmp` exists, `f.md` lands outside the guarded tree); `cd /nonexistent-dir-xyz && cat > f.md` → blocked.
3. New fixtures in `Bash classifier blocks guarded skill-output writes`: the `sed -i`/`perl -pi`/`truncate`/`install` `..`-spellings, plus a `cd /nonexistent-dir-xyz; cat > f.md` case using a guarded `cwd` argument (absolute path under `sourceRoot` like the existing relative-write case). New allowed fixtures in the read-only test: `cat` and `grep` on the `..`-spelled guarded path, and `cd /tmp; cat > f.md` with a guarded `cwd` argument.
4. `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` green; `bun run hooks:parity && bun run contracts:verify` green.
5. `bun .claude/hooks/scripts/generate-checksums.ts` re-run after the hook edits.

## 3. Read-first list

- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — `resolveTokenToNormalized`, `detectGuarded`, `effectiveCwdChain`, `cdTargetForSegment`, `decideGuardedCommand`
- `.claude/hooks/tests/write-lane-reachability.test.ts` — the guarded-writes and read-only tests, and the existing guarded-`cwd` fixture using `path.join(sourceRoot, ...)`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/output-path-guards/bash-output-allowlist/review-A.md` — re-check section for exact reproductions
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `classify-spec-bash-mutation.ts`: `path.posix.normalize` in `resolveTokenToNormalized` and on `normalizePath(cwd)` in `detectGuarded`; existence check in `effectiveCwdChain` (needs `import * as fs from 'fs'`).
- `write-lane-reachability.test.ts`: criterion-3 fixtures.
- `checksums.json`: regenerate.

## 5. Do-not, reasons and exceptions

- Do not change `resolveMutationPath`/`decideTarget` — `decideSpecPath` already rejects `..` for non-output enforcement; exception: none.
- Do not broaden the `cd` block beyond existence modeling — `cd /tmp` in a guarded command must stay allowed (the write lands outside); exception: none.
- Do not touch the read-only set, guarded families, or block code/message — locked; exception: none.
- Do not weaken existing fixtures; exception: none.
- Conflicts with the locked design return as a mismatch with evidence, not improvisation.
- Restated: normalize `..` in the guarded-detection path only, model failed `cd` by existence, add fixtures, regenerate checksums.

## 6. Ordered steps

1. Add criterion-3 fixtures; run the test for red evidence.
2. Apply the `..` normalization (criterion 1) and `cd` existence modeling (criterion 2).
3. Run the test to green; run the changed-test command (criterion 4).
4. Regenerate checksums (criterion 5).

Advisory size: 3 files, under 15 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/bash-output-allowlist
bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts
: "${AKROGON_BASE:?AKROGON_BASE is required}" && AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when the new fixtures are green alongside everything else, checksums regenerated, and the changed-test command passes. Paste red-then-green evidence.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
