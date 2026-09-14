# Implementation brief: git-message-prefixes

## 1. Goal

Collapse the two `startsWith` chains in `.claude/hooks/infrastructure/git-messages.ts` into one ordered prefix classifier plus two lookup tables (plan D1–D6). Pure refactor: identical branch/commit type for every input, no signature, export, or message-template changes.

## 2. Acceptance criteria

1. A table test in `git-messages.test.ts` asserts every prefix maps to the same branch and commit type as the pre-change functions, including `dev-fix-`, `write-`, and an unknown prefix.
2. `bun test ./.claude/hooks/tests/git-messages.test.ts` passes.
3. `bun run hooks:parity` and `bun run contracts:verify` pass.
4. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write; `checksums.json` entries for both touched files match their committed bytes.

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/git-message-prefixes/.claude/hooks/infrastructure/git-messages.ts` — target; chains at top (`resolveBranchType`) and bottom (`resolveCommitType`).
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/git-message-prefixes/.claude/hooks/tests/git-messages.test.ts` — existing suite; `bun:test`, `require` import style.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/scripts/generate-checksums.ts` — regenerates `checksums.json` over all hook `.ts` files including tests.

## 4. Change list and needed interfaces

`git-messages.ts`:

- Add `type SkillPrefixKind = 'fix' | 'dev' | 'arch-design' | 'write' | 'test' | 'admin-meta' | 'cast' | 'unknown'`.
- Add `PREFIX_RULES: ReadonlyArray<readonly [string, SkillPrefixKind]>` with rows in this exact order: `dev-fix-`→fix, `dev-`→dev, `arch-`→arch-design, `design-`→arch-design, `write-`→write, `test-`→test, `admin-`→admin-meta, `meta-`→admin-meta, `cast-`→cast.
- Add private `classifySkillPrefix(skillName: string): SkillPrefixKind` — lowercase once, `find` first `startsWith` match, fall back to `'unknown'`.
- Add `BRANCH_TYPE_BY_KIND: Record<SkillPrefixKind, 'bugfix/' | 'feature/' | 'test/' | 'chore/'>` and `COMMIT_TYPE_BY_KIND: Record<SkillPrefixKind, 'fix' | 'feat' | 'docs' | 'test' | 'chore'>`; `unknown` maps to `feature/`/`feat`.
- `resolveBranchType` and `resolveCommitType` become one-line table reads. `resolveBranchType` stays exported; `resolveCommitType` stays private.

`git-messages.test.ts`: add one table test — rows of `{ skill, branch, commit }` covering all seven kinds, `dev-fix-` ordering, `write-` (feature/ + docs), and unknown. Assert branch via `resolveBranchType(skill)` and commit via `buildTaskCommitMessage({ skill })` starting with `<commit>:`.

## 5. Do-not, reasons and exceptions

- Do not change any exported signature or export `resolveCommitType` — the consumer `git-executor.ts` and the test file pin the current surface; commit type is verified through `buildTaskCommitMessage`.
- Do not touch message templates, `buildBranchName`, `buildPhaseCommitMessage`, `buildMergeCommitMessage`, or `extractLogSummary` bodies — out of scope.
- Do not edit files outside the two owned files plus generated `checksums.json` — leaf owns only these.
- Do not hand-edit `checksums.json` — regenerate from bytes.
- A conflicting requirement, interface, or scale problem returns a mismatch with evidence to B instead of a scope change; the only exception is a revised brief from B authorizing it.

These exclusions exist to keep the refactor behavior-preserving and inside the leaf's owned surface; the sole exception path is a revised brief from B.

## 6. Ordered steps

1. `git-messages.test.ts` (criterion 1): add the table test. Run `bun test ./.claude/hooks/tests/git-messages.test.ts` — green against the old code is expected; this pins behavior.
2. `git-messages.ts` (criteria 1–3): add kind type, rules, classifier, tables; rewrite both resolvers as table reads. Rerun the module test — green proves parity.
3. Run the section-7 command (criterion 3).
4. `bun .claude/hooks/scripts/generate-checksums.ts` as the last write (criterion 4). If any later edit touches a hook file, regenerate again.

Advisory size: 2 files, under 12 turns.

## 7. Commands

```bash
export AKROGON_BASE=f6fdcf4caac77d7f4ca98c836d15a5ebafd7567a && bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. The module test in step 6 is the derived changed test, not the full suite.

## 8. Done-when, evidence and report

All four criteria verified with pasted command output. Report ends with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
